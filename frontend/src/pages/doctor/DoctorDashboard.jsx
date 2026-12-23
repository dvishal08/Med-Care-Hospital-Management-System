import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../../store/authStore';
import api from '../../lib/axios';
import { Users, Calendar, Activity, Clock, TrendingUp, Star, Video, ArrowUpRight, CheckCircle2, Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../../lib/supabase';
import { BlurText, StatCountUp, ThemedSpotlightCard, Magnet, ShinyText } from '../../components/reactbits/MedcareModulePrimitives';

const STATUS = {
  completed:  { label: 'Done',        badge: 'badge-emerald' },
  inprogress: { label: 'In Progress', badge: 'badge-violet' },
  upcoming:   { label: 'Upcoming',    badge: 'badge-amber' },
  cancelled:  { label: 'Cancelled',   badge: 'badge-red' },
};

const c = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const it = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.3 } } };

const DoctorProfileForm = ({ onComplete }) => {
  const [formData, setFormData] = useState({
    specialty: '',
    experience_years: '',
    fee: '',
    bio: '',
    hospital: 'Medcare Main Hospital'
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/doctors/profile', formData);
      toast.success('Profile completed successfully!');
      onComplete();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to complete profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto glass-card rounded-3xl p-8 border-2 border-primary-100 dark:border-primary-900/30">
      <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-2">Complete Your Profile</h2>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">Please provide your professional details to start receiving appointments.</p>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Specialty</label>
          <input type="text" value={formData.specialty} onChange={e => setFormData({...formData, specialty: e.target.value})} placeholder="e.g. Cardiologist" className="input-field" required />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Experience (Years)</label>
            <input type="number" value={formData.experience_years} onChange={e => setFormData({...formData, experience_years: e.target.value})} placeholder="e.g. 5" className="input-field" required />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Consultation Fee ($)</label>
            <input type="number" value={formData.fee} onChange={e => setFormData({...formData, fee: e.target.value})} placeholder="e.g. 100" className="input-field" required />
          </div>
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Bio / Description</label>
          <textarea value={formData.bio} onChange={e => setFormData({...formData, bio: e.target.value})} placeholder="Tell patients about your experience..." className="input-field h-24 pt-2" required />
        </div>
        
        <button type="submit" disabled={loading} className="btn-primary w-full py-3">
          {loading ? 'Saving...' : 'Complete Profile'}
        </button>
      </form>
    </div>
  );
};

const DoctorDashboard = () => {
  const { user } = useAuthStore();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showPrescribeModal, setShowPrescribeModal] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [prescriptionData, setPrescriptionData] = useState({ diagnosis: '', medicines: [] });
  const [medInput, setMedInput] = useState({ name: '', dosage: '', frequency: '', duration: '', notes: '' });
  const [isProfileComplete, setIsProfileComplete] = useState(true);

  useEffect(() => {
    const checkProfile = async () => {
      if (!user?.id) return;
      try {
        const res = await api.get(`/doctors/${user.id}`);
        if (!res.data.doctor || !res.data.doctor.specialty) {
          setIsProfileComplete(false);
        }
      } catch (err) {
        if (err.response?.status === 404) {
          setIsProfileComplete(false);
        }
      }
    };
    
    checkProfile();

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

    fetchAppts();

    // Poll every 5 seconds to catch new bookings reliably
    const pollInterval = setInterval(fetchAppts, 5000);

    // Also subscribe via Supabase Realtime for instant push
    const channel = supabase
      .channel(`doctor-appts-${user?.id}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'appointments',
        filter: `doctor_id=eq.${user?.id}`
      }, async () => {
        const res = await api.get('/appointments');
        setAppointments(res.data.appointments || []);
        toast.success('New appointment booked! 📅');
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
      const res = await api.get('/appointments');
      setAppointments(res.data.appointments || []);
    } catch (err) {}
  };

  const handleAddMed = () => {
    if (!medInput.name || !medInput.dosage) return;
    setPrescriptionData({ ...prescriptionData, medicines: [...prescriptionData.medicines, medInput] });
    setMedInput({ name: '', dosage: '', frequency: '', duration: '', notes: '' });
  };

  const handlePrescribe = async (e) => {
    e.preventDefault();
    if (!selectedPatient) {
      toast.error('No patient selected');
      return;
    }
    try {
      await api.post('/prescriptions', {
        patient_id: selectedPatient.id,
        diagnosis: prescriptionData.diagnosis,
        medicines: prescriptionData.medicines
      });
      toast.success('Prescription added!');
      setShowPrescribeModal(false);
      setPrescriptionData({ diagnosis: '', medicines: [] });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add prescription');
    }
  };

  const todayAppts = appointments.filter(a => new Date(a.scheduled_at).toDateString() === new Date().toDateString());

  if (!isProfileComplete) {
    return <DoctorProfileForm onComplete={() => setIsProfileComplete(true)} />;
  }

  return (
  <motion.div variants={c} initial="hidden" animate="show" className="space-y-6">
    {/* Hero */}
    <motion.div variants={it}>
      <div className="hero-teal rounded-3xl p-6 md:p-8 text-white">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <p className="text-teal-200 text-sm font-medium mb-1">
              <ShinyText text="Good morning 👨‍⚕️" speed={3.5} color="#99f6e4" shineColor="#ffffff" />
            </p>
            <BlurText
              text={user?.user_metadata?.full_name || 'Doctor'}
              trigger="load"
              animateBy="words"
              delay={45}
              stepDuration={0.22}
              className="text-2xl md:text-3xl font-black mb-2 text-white"
            />
            <p className="text-teal-100 text-sm max-w-md">You have <span className="font-bold text-white">{todayAppts.length} appointments</span> today.</p>
          </div>
          <Magnet padding={30} magnetStrength={2.5}>
            <button className="flex items-center gap-2 bg-white/15 hover:bg-white/25 border border-white/20 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-all shrink-0">
              <Video size={15} /> Start Online Consult
            </button>
          </Magnet>
        </div>
      </div>
    </motion.div>

    {/* Stats */}
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {[
        { label: 'Total Patients',     value: new Set(appointments.map(a => a.patient_id)).size, trend: '', icon: Users,    grad: 'from-teal-500 to-cyan-500' },
        { label: "Today's Appts",      value: todayAppts.length,     trend: '',       icon: Calendar, grad: 'from-violet-500 to-purple-600' },
        { label: 'Total Appts',    value: appointments.length,     trend: '',  icon: Activity, grad: 'from-amber-500 to-orange-500' },
        { label: 'Avg Rating',         value: user?.user_metadata?.rating || '4.8',   trend: '',    icon: Star,     grad: 'from-rose-500 to-pink-500' },
      ].map((s, idx) => {
        const Icon = s.icon;
        return (
          <motion.div key={s.label} variants={it}>
            <ThemedSpotlightCard spotlightColor="rgba(13, 148, 136, 0.16)" className="rounded-2xl">
              <div className="stat-card !border-0 !shadow-none !bg-transparent">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 bg-gradient-to-br ${s.grad}`}>
                  <Icon size={18} className="text-white" />
                </div>
                <p className="text-2xl font-black text-slate-900 dark:text-white mb-0.5"><StatCountUp value={s.value} /></p>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">{s.label}</p>
                <p className="text-[11px] font-semibold text-teal-600 dark:text-teal-400 flex items-center gap-1"><TrendingUp size={10} /> {s.trend}</p>
              </div>
            </ThemedSpotlightCard>
          </motion.div>
        );
      })}
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Schedule */}
      <motion.div variants={it} className="lg:col-span-2">
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-violet-900/30">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center">
                <Calendar size={15} className="text-teal-600 dark:text-teal-400" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white">Today's Schedule</h3>
            </div>
            <button className="text-xs font-semibold text-violet-600 dark:text-violet-400 flex items-center gap-1">Full Schedule <ArrowUpRight size={12} /></button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-violet-900/20">
            {appointments.map(p => {
              const sc = STATUS[p.status] || STATUS.upcoming;
              return (
                <div key={p.id} className="flex items-center gap-4 px-5 py-4 hover:bg-violet-50/30 dark:hover:bg-violet-900/10 transition-colors group">
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow shrink-0 bg-primary-500">
                    {p.patient?.full_name?.substring(0,2) || 'PT'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm">{p.patient?.full_name || 'Patient'}</h4>
                      <span className={`badge ${sc.badge}`}>{sc.label}</span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-3">
                      <span className="flex items-center gap-1"><Clock size={11} /> {new Date(p.scheduled_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                      <span>{p.reason}</span>
                    </p>
                  </div>
                  <div className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                    <button onClick={() => { setSelectedPatient({ id: p.patient_id, full_name: p.patient?.full_name || 'Patient' }); setShowPrescribeModal(true); }} className="btn-secondary py-1.5 px-3 text-xs">Prescribe</button>
                    {p.status === 'upcoming' && <button onClick={() => updateStatus(p.id, 'completed')} className="btn-primary py-1.5 px-3 text-xs">Mark Done</button>}
                  </div>
                </div>
              );
            })}
            {appointments.length === 0 && <div className="p-5 text-center text-slate-500 text-sm">No appointments.</div>}
          </div>
        </div>
      </motion.div>

      {/* Recent Patients */}
      <motion.div variants={it}>
        <div className="glass-card rounded-2xl p-5">
          <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Users size={15} className="text-teal-500" /> My Patients
          </h3>
          <div className="space-y-3">
            {(() => {
              const realPatients = Array.from(new Map(appointments.map(a => [a.patient?.id, a.patient])).values()).filter(Boolean);
              const dummyPatients = [
                { id: 'dummy-1', full_name: 'John Doe (Demo)' },
                { id: 'dummy-2', full_name: 'Jane Smith (Demo)' },
                { id: 'dummy-3', full_name: 'Angath (Demo)' }
              ];
              const displayPatients = realPatients.length > 0 ? realPatients : dummyPatients;
              
              return displayPatients.slice(0, 4).map((pt, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-violet-900/20 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center text-teal-600 dark:text-teal-400 font-bold text-xs">
                    {pt.full_name?.substring(0, 2)?.toUpperCase() || 'PT'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-800 dark:text-white truncate">{pt.full_name}</p>
                  </div>
                </div>
              ));
            })()}
          </div>
        </div>
      </motion.div>
    </div>

    {/* Prescribe Modal */}
    <AnimatePresence>
      {showPrescribeModal && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="glass-card rounded-2xl w-full max-w-2xl p-6 relative max-h-[90vh] overflow-y-auto">
            <button onClick={() => setShowPrescribeModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"><X size={20} /></button>
            <h2 className="text-xl font-bold mb-4 text-slate-900 dark:text-white">Prescribe to {selectedPatient?.full_name}</h2>
            
            <form onSubmit={handlePrescribe} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-1 dark:text-slate-300">Diagnosis</label>
                <input required value={prescriptionData.diagnosis} onChange={e => setPrescriptionData({...prescriptionData, diagnosis: e.target.value})} className="input-field w-full" placeholder="e.g. Viral Fever" />
              </div>

              <div className="border border-slate-200 dark:border-slate-700 p-4 rounded-xl space-y-3">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">Add Medicine</h3>
                <div className="grid grid-cols-2 gap-3">
                  <input placeholder="Medicine Name" value={medInput.name} onChange={e => setMedInput({...medInput, name: e.target.value})} className="input-field w-full text-sm py-2" />
                  <input placeholder="Dosage (e.g. 500mg)" value={medInput.dosage} onChange={e => setMedInput({...medInput, dosage: e.target.value})} className="input-field w-full text-sm py-2" />
                  <input placeholder="Frequency (e.g. 1-0-1)" value={medInput.frequency} onChange={e => setMedInput({...medInput, frequency: e.target.value})} className="input-field w-full text-sm py-2" />
                  <input placeholder="Duration (days)" type="number" value={medInput.duration} onChange={e => setMedInput({...medInput, duration: e.target.value})} className="input-field w-full text-sm py-2" />
                  <input placeholder="Instructions" value={medInput.notes} onChange={e => setMedInput({...medInput, notes: e.target.value})} className="input-field w-full text-sm py-2 col-span-2" />
                </div>
                <button type="button" onClick={handleAddMed} className="btn-secondary w-full py-2 text-sm"><Plus size={14} /> Add Medicine</button>
              </div>

              {prescriptionData.medicines.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-semibold text-sm text-slate-700 dark:text-slate-300">Added Medicines</h4>
                  {prescriptionData.medicines.map((m, i) => (
                    <div key={i} className="flex justify-between items-center p-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-sm">
                      <span>{m.name} - {m.dosage}</span>
                      <span className="text-xs text-slate-500">{m.frequency} x {m.duration} days</span>
                    </div>
                  ))}
                </div>
              )}

              <button type="submit" className="btn-primary w-full py-3">Issue Prescription</button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  </motion.div>
  );
};

export default DoctorDashboard;
