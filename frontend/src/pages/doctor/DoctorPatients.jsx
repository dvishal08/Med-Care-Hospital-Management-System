import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../lib/axios';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { Users, Search, Activity, Droplet, ArrowRight, X, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import { BlurText, ThemedSpotlightCard, ShinyText } from '../../components/reactbits/MedcareModulePrimitives';

const c = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const it = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } };

const DoctorPatients = () => {
  const { user, token, refreshToken } = useAuthStore();
  const userId = user?.id;
  const [appointments, setAppointments] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchAppts = async () => {
    try {
      const res = await api.get('/appointments');
      setAppointments(res.data.appointments || []);
    } catch (err) {
      console.error('Failed to load appointments', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return;

    let channel;

    const init = async () => {
      if (isSupabaseConfigured && refreshToken) {
        try {
          await supabase.auth.setSession({ access_token: token, refresh_token: refreshToken });
        } catch (err) {
          console.error('Failed to sync Supabase session:', err);
        }
      }
      fetchAppts();

      // Subscribe via Supabase Realtime only when Supabase is configured
      if (isSupabaseConfigured && userId) {
        channel = supabase
          .channel(`doctor-patients-${userId}`)
          .on('postgres_changes', {
            event: 'INSERT',
            schema: 'public',
            table: 'appointments',
            filter: `doctor_id=eq.${userId}`
          }, async () => {
            fetchAppts();
            toast.success('New patient appointment! 📅');
          })
          .subscribe();
      }
    };

    init();

    // Poll every 5 seconds
    const pollInterval = setInterval(fetchAppts, 5000);

    return () => {
      clearInterval(pollInterval);
      if (channel) supabase.removeChannel(channel);
    };
  }, [token, userId]);

  // Extract unique patients from appointments
  const realPatients = Array.from(
    new Map(
      appointments
        .map(a => {
          const p = Array.isArray(a.patient) ? a.patient[0] : a.patient;
          return p ? [p.id, p] : null;
        })
        .filter(Boolean)
    ).values()
  );

  const patients = realPatients;

  const filteredPatients = patients.filter(p => 
    p.full_name?.toLowerCase().includes(search.toLowerCase())
  );

  try { return (
    <motion.div variants={c} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <motion.div variants={it} className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <p className="text-sm font-semibold mb-1 uppercase tracking-wider">
            <ShinyText text="Medical Management" speed={3.5} color="#94a3b8" shineColor="#14b8a6" />
          </p>
          <BlurText
            text="My Patients"
            trigger="load"
            animateBy="words"
            delay={45}
            stepDuration={0.22}
            className="text-2xl font-black text-slate-900 dark:text-white"
          />
        </div>
        <div className="relative w-full sm:w-64">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search patients..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field w-full pl-9 py-2 text-sm"
          />
        </div>
      </motion.div>

      {/* Grid */}
      {loading ? (
        <div className="text-center py-10 text-slate-500">Loading patients...</div>
      ) : filteredPatients.length === 0 ? (
        <div className="text-center py-10 text-slate-500">No patients found.</div>
      ) : (
        <motion.div variants={it} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredPatients.map((p, idx) => {
            // Find latest appointment for this patient
            const latestApt = appointments.find(a => a.patient_id === p.id);
            
            return (
              <div key={p.id || idx} className="glass-card rounded-2xl p-5 hover:-translate-y-1 hover:shadow-lg transition-all duration-300 border-t-4" style={{ borderTopColor: '#0d9488' }}>
                <div className="flex justify-between items-start mb-4">
                  <div className="flex gap-3 items-center">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-sm bg-teal-500">
                      {p.full_name?.substring(0, 2)?.toUpperCase() || 'PT'}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white text-lg">{p.full_name}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <Clock size={12}/> Last Visit: {latestApt ? new Date(latestApt.scheduled_at).toLocaleDateString() : 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-700">
                    <p className="text-[10px] uppercase font-bold text-slate-400 mb-0.5">Blood Group</p>
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                      <Droplet size={14} className="text-rose-500"/> {p.blood_group || 'O+'}
                    </p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-700">
                    <p className="text-[10px] uppercase font-bold text-slate-400 mb-0.5">Condition</p>
                    <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <Activity size={14} /> {latestApt?.reason?.substring(0,15) || 'Regular Checkup'}
                    </p>
                  </div>
                </div>

                <div className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                  <p><strong>Email:</strong> {p.email}</p>
                  <p><strong>Phone:</strong> {p.phone || 'N/A'}</p>
                </div>

                <button className="w-full btn-secondary py-2 text-sm flex justify-center items-center gap-2">
                  View Patient History <ArrowRight size={14} />
                </button>
              </div>
            );
          })}
          {filteredPatients.length === 0 && (
            <div className="col-span-full py-10 text-center text-slate-500">
              {search ? `No patients found matching "${search}".` : "You don't have any patients yet."}
            </div>
          )}
        </motion.div>
      )}
    </motion.div>
  );
  } catch (err) {
    return (
      <div className="p-5 text-red-500 bg-red-50 rounded-xl m-5 border border-red-200">
        <h3 className="font-bold mb-2">Rendering Error</h3>
        <p className="text-sm">{err.message}</p>
        <pre className="text-xs mt-2 opacity-70">{err.stack}</pre>
      </div>
    );
  }
};

export default DoctorPatients;
