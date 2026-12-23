import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../../lib/axios';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { Calendar as CalendarIcon, Clock, CheckCircle2, XCircle, Search, Filter } from 'lucide-react';
import toast from 'react-hot-toast';
import { BlurText, ShinyText } from '../../components/reactbits/MedcareModulePrimitives';

const c = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const it = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };

const STATUS = {
  upcoming: { label: 'Upcoming', badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400' },
  completed: { label: 'Completed', badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400' },
  cancelled: { label: 'Cancelled', badge: 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400' },
  'no-show': { label: 'No Show', badge: 'bg-slate-100 text-slate-700 dark:bg-slate-900/20 dark:text-slate-400' }
};

const DoctorSchedule = () => {
  const { user } = useAuthStore();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, upcoming, completed
  const [search, setSearch] = useState('');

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
    fetchAppts();
    const pollInterval = setInterval(fetchAppts, 5000);

    const channel = supabase
      .channel(`doctor-schedule-${user?.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'appointments',
        filter: `doctor_id=eq.${user?.id}`
      }, () => {
        fetchAppts();
      })
      .subscribe();

    return () => {
      clearInterval(pollInterval);
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/appointments/${id}`, { status });
      toast.success(`Appointment marked as ${status}`);
      fetchAppts();
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const filteredAppts = appointments.filter(a => {
    const matchesFilter = filter === 'all' || a.status === filter;
    const matchesSearch = !search || a.patient?.full_name?.toLowerCase().includes(search.toLowerCase()) || a.reason?.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <motion.div variants={c} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <motion.div variants={it} className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <p className="text-sm font-semibold mb-1 uppercase tracking-wider">
            <ShinyText text="Time Management" speed={3.5} color="#94a3b8" shineColor="#0ea5e9" />
          </p>
          <BlurText
            text="My Schedule"
            trigger="load"
            animateBy="words"
            delay={45}
            stepDuration={0.22}
            className="text-2xl font-black text-slate-900 dark:text-white"
          />
        </div>
        
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-initial">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search appointments..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-9 py-2 text-sm w-full sm:w-64"
            />
          </div>
          
          <div className="flex bg-slate-100 dark:bg-slate-800 rounded-xl p-1 border border-slate-200 dark:border-slate-700">
            <button onClick={() => setFilter('all')} className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${filter === 'all' ? 'bg-white dark:bg-slate-700 text-primary-600 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}>All</button>
            <button onClick={() => setFilter('upcoming')} className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${filter === 'upcoming' ? 'bg-white dark:bg-slate-700 text-primary-600 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}>Upcoming</button>
            <button onClick={() => setFilter('completed')} className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${filter === 'completed' ? 'bg-white dark:bg-slate-700 text-primary-600 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}>Completed</button>
          </div>
        </div>
      </motion.div>

      {/* List */}
      {loading ? (
        <div className="text-center py-10 text-slate-500">Loading schedule...</div>
      ) : (
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredAppts.map(p => {
              const sc = STATUS[p.status] || STATUS.upcoming;
              return (
                <div key={p.id} className="flex flex-col sm:flex-row sm:items-center gap-4 px-5 py-4 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors group">
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow shrink-0 bg-primary-500">
                      {(p.patient?.[0]?.full_name || p.patient?.full_name || 'PT').substring(0,2)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <h4 className="font-bold text-slate-900 dark:text-white text-sm">{p.patient?.[0]?.full_name || p.patient?.full_name || 'Patient'}</h4>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${sc.badge}`}>{sc.label}</span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-3">
                        <span className="flex items-center gap-1"><Clock size={11} /> {new Date(p.scheduled_at).toLocaleString([], {dateStyle: 'medium', timeStyle: 'short'})}</span>
                        <span className="truncate">Reason: {p.reason}</span>
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    {p.status === 'upcoming' && (
                      <>
                        <button onClick={() => updateStatus(p.id, 'completed')} className="btn-primary py-1.5 px-3 text-xs flex items-center gap-1">
                          <CheckCircle2 size={12} /> Mark Done
                        </button>
                        <button onClick={() => updateStatus(p.id, 'cancelled')} className="btn-secondary py-1.5 px-3 text-xs flex items-center gap-1 text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300">
                          <XCircle size={12} /> Cancel
                        </button>
                      </>
                    )}
                    {p.status === 'completed' && (
                      <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                        <CheckCircle2 size={12} /> Completed
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
            
            {filteredAppts.length === 0 && (
              <div className="p-10 text-center text-slate-500">
                <CalendarIcon size={40} className="mx-auto mb-3 text-slate-300 dark:text-slate-600" />
                <p>{search ? `No appointments found matching "${search}".` : "No appointments scheduled."}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default DoctorSchedule;
