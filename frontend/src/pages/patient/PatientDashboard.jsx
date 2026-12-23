import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import api from '../../lib/axios';
import { 
  Calendar, FileText, HeartPulse, ShieldAlert, Clock, 
  MapPin, Video, TrendingUp, Plus, ArrowUpRight, Star, 
  Pill, Activity, X, Sparkles, Ambulance, Phone, UserPlus, ArrowRight,
  Search, Baby, MessageSquare, UserCog
} from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../../lib/supabase';
import { BlurText, StatCountUp, ThemedSpotlightCard, ModuleReveal, Magnet, ShinyText } from '../../components/reactbits/MedcareModulePrimitives';

const STATS_CONFIG = [
  { key: 'upcoming_apt', label: 'Upcoming Appointments', icon: Calendar, grad: 'from-violet-500 to-purple-600', bg: 'bg-violet-50 dark:bg-violet-900/20', tc: 'text-violet-600 dark:text-violet-400' },
  { key: 'active_rx', label: 'Active Prescriptions', icon: Pill, grad: 'from-teal-500 to-cyan-500', bg: 'bg-teal-50 dark:bg-teal-900/20', tc: 'text-teal-600 dark:text-teal-400' },
  { key: 'reports', label: 'Medical Reports', icon: FileText, grad: 'from-amber-500 to-orange-500', bg: 'bg-amber-50 dark:bg-amber-900/20', tc: 'text-amber-600 dark:text-amber-400' },
  { key: 'messages', label: 'Recent Messages', icon: MessageSquare, grad: 'from-blue-500 to-indigo-500', bg: 'bg-blue-50 dark:bg-blue-900/20', tc: 'text-blue-600 dark:text-blue-400' },
];

const c = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const i = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

const PatientDashboard = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [reports, setReports] = useState([]);
  const [messages, setMessages] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [showBookModal, setShowBookModal] = useState(false);
  const [bookData, setBookData] = useState({ doctor_id: '', scheduled_at: '', reason: '', type: 'In-Person' });
  const [isRefreshingScore, setIsRefreshingScore] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [showAllDoctorsModal, setShowAllDoctorsModal] = useState(false);
  const [familyRequests, setFamilyRequests] = useState([]);
  const [activeSOS, setActiveSOS] = useState(null);
  const [assignedNurse, setAssignedNurse] = useState(null);
  const [healthScore, setHealthScore] = useState(92);
  const [healthStatus, setHealthStatus] = useState('Excellent');

  useEffect(() => {
    if (user?.id) {
      api.get('/patient/family-requests').then(res => setFamilyRequests(res.data.requests || [])).catch(() => {});
    }
  }, [user?.id]);


  const handleBookSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/appointments', bookData);
      toast.success('Appointment booked successfully!');
      setShowBookModal(false);
      setBookData({ doctor_id: '', scheduled_at: '', reason: '', type: 'In-Person' });
      const res = await api.get('/appointments?status=upcoming');
      setAppointments(res.data.appointments || []);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to book appointment');
    }
  };

  const handleSOS = () => {
    navigate('/dashboard/emergency?autoActivate=true');
  };

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [aptRes, rxRes, repRes, docRes, nurseRes, msgRes] = await Promise.allSettled([
          api.get('/appointments?status=upcoming'),
          api.get('/prescriptions'),
          api.get('/reports'),
          api.get('/doctors'),
          api.get('/patient/assigned-nurse'),
          api.get('/messages')
        ]);
        if (aptRes.status === 'fulfilled') setAppointments(aptRes.value?.data?.appointments || []);
        if (rxRes.status === 'fulfilled') setPrescriptions(rxRes.value?.data?.prescriptions || []);
        if (repRes.status === 'fulfilled') setReports(repRes.value?.data?.reports || []);
        if (docRes.status === 'fulfilled') setDoctors(docRes.value?.data?.doctors || []);
        if (msgRes.status === 'fulfilled') setMessages(msgRes.value?.data?.messages || []);
        
        if (nurseRes.status === 'fulfilled' && nurseRes.value?.data?.assigned && nurseRes.value.data.assigned.length > 0) {
          setAssignedNurse(nurseRes.value.data.assigned[0]);
        } else {
          setAssignedNurse(null);
        }

        // Fetch family requests
        try {
          const { data } = await api.get('/patient/family-requests');
          setFamilyRequests(data.requests || []);
        } catch (_) {}

        // Fetch active SOS
        try {
          const { data: sosRes } = await api.get('/emergencies');
          const acknowledged = JSON.parse(localStorage.getItem('acknowledged_emergencies') || '[]');
          const mySOS = sosRes?.emergencies?.find(e => 
            e.patient_id === user?.id && 
            !['completed', 'cancelled', 'resolved'].includes(e.status) &&
            !acknowledged.includes(e.id) &&
            (new Date() - new Date(e.created_at)) < 2 * 60 * 60 * 1000
          );
          setActiveSOS(mySOS);
        } catch (_) {}
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    const sosInterval = setInterval(async () => {
      try {
        const { data: sosRes } = await api.get('/emergencies');
        const acknowledged = JSON.parse(localStorage.getItem('acknowledged_emergencies') || '[]');
        const mySOS = sosRes.emergencies?.find(e => 
          e.patient_id === user.id && 
          !['completed', 'cancelled', 'resolved'].includes(e.status) &&
          !acknowledged.includes(e.id) &&
          (new Date() - new Date(e.created_at)) < 2 * 60 * 60 * 1000
        );
        setActiveSOS(mySOS);
      } catch (err) {}
    }, 10000);

    // ── Real-time Health Score Subscription ──
    if (user?.id) {
      const channel = supabase
        .channel(`profile_updates_${user.id}`)
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${user.id}` },
          (payload) => {
            console.log('🔄 Profile Update Received:', payload.new);
            if (payload.new.health_score !== undefined) {
              setHealthScore(payload.new.health_score);
              setHealthStatus(payload.new.health_status);

              // Visual feedback
              setIsRefreshingScore(true);
              setTimeout(() => setIsRefreshingScore(false), 2000);

              toast.success('Health score updated by AI!', {
                icon: '🤖',
                style: { borderRadius: '15px', background: '#1e293b', color: '#fff' }
              });
            }
          }
        )
        .subscribe();

      // Listen for family link changes
      const familyChannel = supabase
        .channel('family_links')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'family_links', filter: `patient_id=eq.${user.id}` }, 
          async () => {
            const { data } = await api.get('/patient/family-requests');
            setFamilyRequests(data.requests || []);
          }
        )
        .subscribe();

      // Listen for assigned nurse changes
      const nurseTasksChannel = supabase
        .channel('nurse_tasks_dashboard')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'nurse_tasks', filter: `patient_id=eq.${user.id}` }, 
          async () => {
            try {
              const nurseRes = await api.get('/patient/assigned-nurse');
              if (nurseRes.data.assigned && nurseRes.data.assigned.length > 0) {
                setAssignedNurse(nurseRes.data.assigned[0]);
              } else {
                setAssignedNurse(null);
              }
            } catch (err) {
              console.error(err);
            }
          }
        )
        .subscribe();

      // Listen for appointments changes to refresh dashboard upcoming appointments
      const appointmentsChannel = supabase
        .channel(`patient_appointments_dashboard_${user.id}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments', filter: `patient_id=eq.${user.id}` }, 
          async () => {
            try {
              console.log('Real-time appointments update on dashboard!');
              const res = await api.get('/appointments?status=upcoming');
              setAppointments(res.data.appointments || []);
            } catch (err) {
              console.error(err);
            }
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
        supabase.removeChannel(familyChannel);
        supabase.removeChannel(nurseTasksChannel);
        supabase.removeChannel(appointmentsChannel);
      };
    }
  }, [user?.id]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const stats = [
    { ...STATS_CONFIG[0], value: appointments.length, sub: 'Upcoming', trend: '' },
    { ...STATS_CONFIG[1], value: prescriptions.length, sub: 'Active', trend: '' },
    { ...STATS_CONFIG[2], value: reports.length, sub: 'Total Records', trend: '' },
    { ...STATS_CONFIG[3], value: messages.length, sub: messages.length === 1 ? 'Message' : 'Messages', trend: messages.length > 0 ? 'View all' : '', path: '/dashboard/messages' },
  ];

  return (
    <>
      <motion.div variants={c} initial="hidden" animate="show" className="space-y-6">

        {/* ── Active SOS Status ── */}
        <AnimatePresence>
          {activeSOS && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="p-1 rounded-[2rem] bg-gradient-to-r from-rose-500 via-rose-600 to-rose-500 shadow-xl shadow-rose-500/20"
            >
              <div className="bg-white dark:bg-slate-900 rounded-[1.9rem] p-6 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-6 text-center md:text-left flex-1">
                  <div className="w-16 h-16 rounded-3xl bg-rose-50 dark:bg-rose-900/20 flex items-center justify-center text-rose-500 shrink-0 relative">
                    <div className="absolute inset-0 rounded-3xl bg-rose-500/20 animate-ping"></div>
                    <Ambulance size={32} className="relative z-10" />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-slate-900 dark:text-white leading-tight">SOS Active — Help is on the way!</h2>
                    <p className="text-slate-500 dark:text-slate-400 font-medium">
                      Status: <span className="text-rose-500 font-bold capitalize">{activeSOS.status}</span> 
                      {activeSOS.eta_minutes && ` · Estimated arrival in ${activeSOS.eta_minutes} mins`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => {
                      const acknowledged = JSON.parse(localStorage.getItem('acknowledged_emergencies') || '[]');
                      localStorage.setItem('acknowledged_emergencies', JSON.stringify([...new Set([...acknowledged, activeSOS.id])]));
                      setActiveSOS(null);
                      navigate('/dashboard/emergency');
                    }}
                    className="px-8 py-3.5 bg-rose-500 hover:bg-rose-600 text-white font-black rounded-2xl transition-all shadow-lg shadow-rose-500/30 flex items-center justify-center gap-2"
                  >
                    View Dispatch Map
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>




        {/* ── Family Link Requests ── */}
        <AnimatePresence>
          {familyRequests.length > 0 && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <div className="glass-card rounded-2xl p-4 border-2 border-blue-500/30 bg-blue-50/10 dark:bg-blue-900/10">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white">
                    <UserPlus size={14} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">Family Link Requests</h4>
                    <p className="text-[11px] text-slate-500">People who want to monitor your health data.</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {familyRequests.map(req => (
                    <div key={req.id} className="flex items-center justify-between bg-white dark:bg-slate-900/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 font-bold text-sm uppercase">
                          {req.family?.full_name?.substring(0, 2) || 'FA'}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-800 dark:text-white">{req.family?.full_name || 'Family Member'}</p>
                          <p className="text-[10px] text-blue-500 font-bold uppercase">{req.relationship}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button 
                          onClick={async () => {
                            try {
                              await api.patch(`/family/link-status/${req.id}`, { status: 'rejected' });
                              setFamilyRequests(prev => prev.filter(r => r.id !== req.id));
                              toast.error('Request rejected');
                            } catch (err) {
                              toast.error('Failed to reject request');
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg text-[10px] font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          Decline
                        </button>
                        <button 
                          onClick={async () => {
                            try {
                              await api.patch(`/family/link-status/${req.id}`, { status: 'active' });
                              setFamilyRequests(prev => prev.filter(r => r.id !== req.id));
                              toast.success('Request approved!');
                            } catch (err) {
                              toast.error('Failed to approve request');
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg text-[10px] font-bold text-white bg-blue-500 hover:bg-blue-600 transition-colors"
                        >
                          Approve
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <motion.div variants={i}>
          <div className="hero-violet rounded-3xl p-6 md:p-8 text-white">
            <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
              <div>
                <p className="text-violet-200 text-sm font-medium mb-1">
                  <ShinyText text={`${greeting} 👋`} speed={3.5} color="#ddd6fe" shineColor="#ffffff" />
                </p>
                <BlurText
                  text={user?.user_metadata?.full_name || 'Welcome back!'}
                  trigger="load"
                  animateBy="words"
                  delay={55}
                  stepDuration={0.22}
                  distance={14}
                  blur={6}
                  className="text-2xl md:text-3xl font-black mb-2 text-white"
                />
                <p className="text-violet-100 text-sm max-w-lg">You have <span className="font-bold text-white">{appointments.length} upcoming appointments</span> and <span className="font-bold text-white">{prescriptions.length} active prescriptions</span> to review.</p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <Magnet padding={36} magnetStrength={3}>
                  <button onClick={() => { setBookData({ ...bookData, doctor_id: '' }); setShowBookModal(true); }} className="flex items-center gap-2 bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/20 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-all">
                    <Calendar size={15} /> Book Appointment
                  </button>
                </Magnet>
                <Magnet padding={36} magnetStrength={3}>
                  <button onClick={handleSOS} className="flex items-center gap-2 bg-rose-500/30 hover:bg-rose-500/45 border border-rose-400/30 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-all">
                    <ShieldAlert size={15} /> Emergency SOS
                  </button>
                </Magnet>
              </div>
            </div>
            {/* Decorative */}
            <div className="absolute right-10 top-1/2 -translate-y-1/2 hidden xl:block opacity-15 pointer-events-none">
              {[1, 2, 3].map(n => <div key={n} className="absolute rounded-full border-2 border-white/30" style={{ width: n * 64, height: n * 64, top: -n * 32 + 16, left: -n * 32 + 16 }} />)}
              <div className="relative w-16 h-16 flex items-center justify-center"><HeartPulse size={36} className="text-white" /></div>
            </div>
          </div>
        </motion.div>

        {/* ── Stats ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map(s => {
            const Icon = s.icon;
            return (
              <motion.div key={s.label} variants={i}>
                <ThemedSpotlightCard
                  spotlightColor="rgba(37, 99, 235, 0.16)"
                  className={`rounded-2xl ${s.path ? 'cursor-pointer hover:scale-[1.02] transition-transform duration-200' : ''}`}
                  onClick={s.path ? () => navigate(s.path) : undefined}
                >
                  <div className="stat-card !border-0 !shadow-none !bg-transparent">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 bg-gradient-to-br ${s.grad}`}>
                      <Icon size={19} className="text-white" />
                    </div>
                    <p className="text-3xl font-black text-slate-900 dark:text-white mb-1">
                      <StatCountUp value={s.value} />
                    </p>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">{s.label}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-slate-400">{s.sub}</span>
                      <span className="text-[11px] font-bold flex items-center gap-0.5 text-blue-500">
                        {s.trend && <TrendingUp size={10} />}
                        {s.trend}
                      </span>
                    </div>
                  </div>
                </ThemedSpotlightCard>
              </motion.div>

            );
          })}
        </div>

        {/* ── Quick Access Grid ── */}
        <ModuleReveal delay={0.08}>
          <ThemedSpotlightCard className="rounded-2xl p-5" spotlightColor="rgba(14, 165, 233, 0.14)">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-900 dark:text-white">Quick Access</h3>
              <span className="text-[11px] text-slate-400 font-medium">All modules</span>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-3">
              {[
                { label: 'Appointments', icon: Calendar, path: '/dashboard/appointments', color: 'bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400' },
                { label: 'Prescriptions', icon: Pill, path: '/dashboard/prescriptions', color: 'bg-teal-100 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400' },
                { label: 'Reports', icon: FileText, path: '/dashboard/reports', color: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400' },
                { label: 'Find Doctors', icon: Search, path: '/dashboard/find-doctors', color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' },
                { label: 'Nurse', icon: UserCog, path: '/dashboard/nurse', color: 'bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400' },
                { label: 'Ambulance', icon: Ambulance, path: '/dashboard/book-ambulance', color: 'bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400' },
                { label: 'Pregnancy', icon: Baby, path: '/dashboard/pregnancy', color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400' },
                { label: 'Messages', icon: MessageSquare, path: '/dashboard/messages', color: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400' },
              ].map(m => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.label}
                    onClick={() => navigate(m.path)}
                    className="flex flex-col items-center gap-2 p-2 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all duration-200 group"
                  >
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 duration-200 ${m.color}`}>
                      <Icon size={20} />
                    </div>
                    <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 text-center leading-tight">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </ThemedSpotlightCard>
        </ModuleReveal>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* ── Appointments ── */}
          <motion.div variants={i} className="lg:col-span-2">
            <div className="glass-card rounded-2xl overflow-hidden">
              <div className="flex items-center justify-between p-5 pb-4 border-b border-slate-100 dark:border-violet-900/30">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center">
                    <Calendar size={15} className="text-violet-600 dark:text-violet-400" />
                  </div>
                  <h3 className="font-bold text-slate-900 dark:text-white">Upcoming Appointments</h3>
                </div>
                <button onClick={() => navigate('/dashboard/appointments')} className="text-xs font-semibold text-violet-600 dark:text-violet-400 flex items-center gap-1">View All <ArrowUpRight size={13} /></button>
              </div>

              <div className="p-5 space-y-3">
                {loading ? (
                  <div className="text-center py-5 text-slate-500 text-sm">Loading appointments...</div>
                ) : appointments.length === 0 ? (
                  <div className="text-center py-5 text-slate-500 text-sm">No upcoming appointments.</div>
                ) : appointments.map(apt => (
                  <div key={apt.id} className="flex gap-4 p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-800/30 border border-slate-100 dark:border-violet-900/20 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow shrink-0"
                      style={{ background: `linear-gradient(135deg, #7c3aed, #7c3aed99)` }}>
                      {apt.doctor?.profiles?.full_name?.substring(0, 2) || 'DR'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h4 className="font-bold text-slate-900 dark:text-white text-sm">{apt.doctor?.profiles?.full_name || 'Doctor'}</h4>
                        <span className={`badge shrink-0 ${apt.type === 'Online' ? 'badge-teal' : 'badge-violet'}`}>
                          {apt.type === 'Online' ? <Video size={11} /> : <MapPin size={11} />} {apt.type}
                        </span>
                      </div>
                      <p className="text-xs font-semibold mb-2 text-violet-500">{apt.doctor?.specialty || 'Specialist'}</p>
                      <div className="flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400 font-medium">
                        <span className="flex items-center gap-1"><Calendar size={11} /> {new Date(apt.scheduled_at).toLocaleDateString()}</span>
                        <span className="flex items-center gap-1"><Clock size={11} /> {new Date(apt.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        <span className="flex items-center gap-1"><MapPin size={11} /> {apt.location || 'Hospital'}</span>
                      </div>
                    </div>
                    <div className="shrink-0 flex flex-col gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      {apt.type === 'Online'
                        ? <a href={apt.meeting_link || '#'} target="_blank" className="btn-teal py-1.5 px-3 text-xs flex gap-1"><Video size={12} /> Join</a>
                        : <button onClick={() => setSelectedAppointment(apt)} className="btn-secondary py-1.5 px-3 text-xs">Details</button>}
                    </div>
                  </div>
                ))}
                <button onClick={() => setShowBookModal(true)} className="w-full py-3 rounded-2xl border-2 border-dashed border-slate-200 dark:border-violet-900/40 text-slate-400 dark:text-slate-500 hover:border-violet-400 hover:text-violet-600 dark:hover:border-violet-600 dark:hover:text-violet-400 transition-colors text-sm font-semibold flex items-center justify-center gap-2">
                  <Plus size={15} /> Book New Appointment
                </button>
              </div>
            </div>
          </motion.div>

          {/* ── Right Column ── */}
          <div className="space-y-5">
            {/* SOS */}
            <motion.div variants={i}>
              <div className="glass-card rounded-2xl overflow-hidden border-t-4" style={{ borderTopColor: '#e11d48' }}>
                <div className="p-5 text-center">
                  <div className="relative inline-flex items-center justify-center mb-4">
                    <div className="absolute w-16 h-16 rounded-full bg-rose-500/20 animate-ping opacity-60"></div>
                    <div className="relative w-14 h-14 rounded-full bg-rose-50 dark:bg-rose-900/20 border-2 border-rose-200 dark:border-rose-800/40 flex items-center justify-center">
                      <ShieldAlert size={25} className="text-rose-600 dark:text-rose-400" />
                    </div>
                  </div>
                  <h3 className="font-bold text-slate-900 dark:text-white mb-1">Emergency SOS</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">Instant ambulance dispatch in one tap.</p>
                  <button onClick={handleSOS} className="btn-danger w-full py-3 text-sm"><HeartPulse size={16} className="animate-pulse" /> Activate SOS</button>
                </div>
              </div>
            </motion.div>

            {/* Assigned Nurse Card */}
            <motion.div variants={i}>
              <div className="glass-card rounded-2xl p-5 border-t-4" style={{ borderTopColor: '#7c3aed' }}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Assigned Nurse</h3>
                  <button onClick={() => navigate('/dashboard/nurse')} className="text-xs font-semibold text-violet-600 dark:text-violet-400 flex items-center gap-1">Details <ArrowRight size={12} /></button>
                </div>
                {assignedNurse ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-xs font-bold shadow shrink-0"
                        style={{ background: 'linear-gradient(135deg, #7c3aed, #0d9488)' }}>
                        {assignedNurse.profile?.full_name?.substring(0, 2).toUpperCase() || 'NS'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-800 dark:text-white truncate">{assignedNurse.profile?.full_name}</p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{assignedNurse.ward || 'General Ward'}</p>
                      </div>
                    </div>
                    {assignedNurse.tasks && assignedNurse.tasks.length > 0 ? (
                      <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800/60">
                        <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider mb-1">Active Task</p>
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 line-clamp-1">{assignedNurse.tasks[0].task}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider ${
                            assignedNurse.tasks[0].priority === 'critical' ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}>
                            {assignedNurse.tasks[0].priority}
                          </span>
                          <span className="text-[9px] text-slate-400">Scheduled: {new Date(assignedNurse.tasks[0].scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 italic">No tasks currently scheduled.</p>
                    )}
                    <button onClick={() => navigate('/dashboard/nurse')} className="w-full py-2.5 bg-violet-500/10 hover:bg-violet-500/20 text-violet-600 dark:text-violet-400 font-bold rounded-xl transition-all text-xs flex items-center justify-center gap-1">
                      View Care Schedule <ArrowRight size={12} />
                    </button>
                  </div>
                ) : (
                  <div className="py-4 text-center">
                    <HeartPulse size={24} className="mx-auto text-slate-300 dark:text-slate-700 mb-2" />
                    <p className="text-xs text-slate-500 dark:text-slate-400">No nurse currently assigned.</p>
                    <p className="text-[10px] text-slate-400 mt-1 max-w-[200px] mx-auto leading-relaxed">Attending staff will assign a nurse upon ward admission.</p>
                  </div>
                )}
              </div>
            </motion.div>

            {/* Top Doctors */}
            <motion.div variants={i}>
              <div className="glass-card rounded-2xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Top Doctors</h3>
                  <button onClick={() => setShowAllDoctorsModal(true)} className="text-xs font-semibold text-violet-600 dark:text-violet-400 flex items-center gap-1">All <ArrowUpRight size={12} /></button>
                </div>
                <div className="space-y-2.5">
                  {doctors.slice(0, 2).map((doc, j) => (
                    <div key={doc.id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-violet-50/60 dark:hover:bg-violet-900/15 transition-colors cursor-pointer"
                      onClick={() => {
                        setBookData({ ...bookData, doctor_id: doc.id });
                        setShowBookModal(true);
                      }}>
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-xs font-bold shadow shrink-0"
                        style={{ background: `linear-gradient(135deg, #7c3aed, #7c3aed99)` }}>
                        {doc.profiles?.full_name?.substring(0, 2)?.toUpperCase() || 'DR'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-800 dark:text-white truncate">{doc.profiles?.full_name || 'Doctor'}</p>
                        <p className="text-xs text-slate-400">{doc.specialty}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Star size={11} className="text-amber-400 fill-current" />
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{doc.rating}</span>
                      </div>
                    </div>
                  ))}
                  {doctors.length === 0 && <div className="text-xs text-slate-500 text-center py-2">No doctors available.</div>}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </motion.div>

      {/* Book Appointment Modal */}
      <AnimatePresence>
        {showBookModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="glass-card rounded-2xl w-full max-w-md p-6 relative">
              <button onClick={() => setShowBookModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"><X size={20} /></button>
              <h2 className="text-xl font-bold mb-4 text-slate-900 dark:text-white">Book Appointment</h2>

              <form onSubmit={handleBookSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold mb-1 dark:text-slate-300">Doctor</label>
                  {bookData.doctor_id ? (
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-sm font-bold text-slate-800 dark:text-white">
                      Dr. {doctors.find(d => d.id === bookData.doctor_id)?.profiles?.full_name || 'Selected Doctor'}
                    </div>
                  ) : (
                    <select required value={bookData.doctor_id} onChange={e => setBookData({ ...bookData, doctor_id: e.target.value })} className="input-field w-full text-sm">
                      <option value="">Choose a doctor...</option>
                      {doctors.map(d => (
                        <option key={d.id} value={d.id}>
                          Dr. {d.profiles?.full_name || `Unknown (${d.id.substring(0, 4)})`} ({d.specialty})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1 dark:text-slate-300">Date & Time</label>
                  <input type="datetime-local" required value={bookData.scheduled_at} onChange={e => setBookData({ ...bookData, scheduled_at: e.target.value })} className="input-field w-full text-sm" />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1 dark:text-slate-300">Reason for Visit</label>
                  <input required value={bookData.reason} onChange={e => setBookData({ ...bookData, reason: e.target.value })} className="input-field w-full text-sm" placeholder="e.g. Regular checkup, Fever..." />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1 dark:text-slate-300">Consultation Type</label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                      <input type="radio" name="type" value="In-Person" checked={bookData.type === 'In-Person'} onChange={e => setBookData({ ...bookData, type: e.target.value })} className="accent-violet-600" />
                      In-Person
                    </label>
                    <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                      <input type="radio" name="type" value="Online" checked={bookData.type === 'Online'} onChange={e => setBookData({ ...bookData, type: e.target.value })} className="accent-violet-600" />
                      Online Video
                    </label>
                  </div>
                </div>

                <button type="submit" className="btn-primary w-full py-3 mt-2">Confirm Booking</button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Appointment Details Modal */}
      <AnimatePresence>
        {selectedAppointment && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="glass-card rounded-2xl w-full max-w-md p-6 relative">
              <button onClick={() => setSelectedAppointment(null)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"><X size={20} /></button>
              
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow"
                  style={{ background: `linear-gradient(135deg, #7c3aed, #7c3aed99)` }}>
                  {selectedAppointment.doctor?.profiles?.full_name?.substring(0, 2) || 'DR'}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">{selectedAppointment.doctor?.profiles?.full_name || 'Doctor'}</h2>
                  <p className="text-sm font-semibold text-violet-500">{selectedAppointment.doctor?.specialty || 'Specialist'}</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50">
                    <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Date</p>
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                      <Calendar size={14} className="text-violet-500" />
                      {new Date(selectedAppointment.scheduled_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50">
                    <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Time</p>
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                      <Clock size={14} className="text-violet-500" />
                      {new Date(selectedAppointment.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50">
                  <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Status & Type</p>
                  <div className="flex gap-2">
                    <span className="badge badge-violet capitalize">{selectedAppointment.status}</span>
                    <span className={`badge ${selectedAppointment.type === 'Online' ? 'badge-teal' : 'badge-violet'}`}>
                      {selectedAppointment.type === 'Online' ? <Video size={11} /> : <MapPin size={11} />} {selectedAppointment.type}
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50">
                  <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Location / Link</p>
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-300 flex items-start gap-1.5">
                    {selectedAppointment.type === 'Online' ? <Video size={14} className="text-teal-500 mt-0.5" /> : <MapPin size={14} className="text-violet-500 mt-0.5" />}
                    {selectedAppointment.type === 'Online' 
                      ? (selectedAppointment.meeting_link ? <a href={selectedAppointment.meeting_link} target="_blank" className="text-teal-600 hover:underline break-all">{selectedAppointment.meeting_link}</a> : 'Link will be available soon') 
                      : (selectedAppointment.location || 'Medcare Main Hospital, 4th Floor')}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50">
                  <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Reason for Visit</p>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed italic">
                    "{selectedAppointment.reason || 'General checkup'}"
                  </p>
                </div>

                {selectedAppointment.notes && (
                  <div className="p-3 rounded-xl bg-violet-50/50 dark:bg-violet-900/10 border border-violet-100 dark:border-violet-900/20">
                    <p className="text-[10px] uppercase font-bold text-violet-500 mb-1">Doctor's Notes</p>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {selectedAppointment.notes}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-6 flex gap-3">
                {selectedAppointment.type === 'Online' && selectedAppointment.meeting_link && (
                  <a href={selectedAppointment.meeting_link} target="_blank" className="btn-teal flex-1 py-3 text-center flex items-center justify-center gap-2">
                    <Video size={16} /> Join Consultation
                  </a>
                )}
                <button onClick={() => setSelectedAppointment(null)} className="btn-secondary flex-1 py-3">Close Details</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* All Doctors Modal */}
      <AnimatePresence>
        {showAllDoctorsModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="glass-card rounded-3xl w-full max-w-2xl p-6 relative flex flex-col max-h-[85vh]">
              <button onClick={() => setShowAllDoctorsModal(null)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 z-10"><X size={20} /></button>
              
              <div className="mb-6">
                <h2 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Star className="text-amber-400 fill-current" size={24} /> Top Specialists
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">Handpicked top-rated doctors for your healthcare needs.</p>
              </div>

              <div className="flex-1 overflow-y-auto pr-2 space-y-4 custom-scrollbar">
                {doctors.map((doc, idx) => (
                  <motion.div 
                    key={doc.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-800/30 border border-slate-100 dark:border-violet-900/20 hover:border-violet-300 dark:hover:border-violet-700/50 transition-all group"
                  >
                    <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow shrink-0"
                      style={{ background: `linear-gradient(135deg, #7c3aed, #7c3aed99)` }}>
                      {doc.profiles?.full_name?.substring(0, 2)?.toUpperCase() || 'DR'}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <div>
                          <h4 className="font-bold text-slate-900 dark:text-white text-base leading-none mb-1">{doc.profiles?.full_name || 'Doctor'}</h4>
                          <p className="text-xs font-semibold text-violet-500">{doc.specialty}</p>
                        </div>
                        <div className="flex items-center gap-1.5 bg-amber-50 dark:bg-amber-900/20 px-2 py-1 rounded-lg">
                          <Star size={12} className="text-amber-500 fill-current" />
                          <span className="text-xs font-bold text-amber-700 dark:text-amber-400">{doc.rating}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
                        <span className="flex items-center gap-1"><Clock size={12} className="text-slate-400" /> {doc.experience_years || 5} Years Exp.</span>
                        <span className="flex items-center gap-1 font-bold text-slate-700 dark:text-slate-300">$ {doc.fee || 100} Consultation</span>
                        <span className="flex items-center gap-1"><MapPin size={12} className="text-slate-400" /> Medcare Main</span>
                      </div>
                    </div>

                    <div className="shrink-0 w-full sm:w-auto">
                      <button 
                        onClick={() => {
                          setBookData({ ...bookData, doctor_id: doc.id });
                          setShowAllDoctorsModal(false);
                          setShowBookModal(true);
                        }}
                        className="btn-primary w-full py-2.5 px-6 text-sm flex items-center justify-center gap-2"
                      >
                        Book Visit <ArrowRight size={14} />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 dark:border-violet-900/30 flex justify-between items-center">
                <p className="text-xs text-slate-500 font-medium">Showing {doctors.length} specialists</p>
                <button 
                  onClick={() => navigate('/dashboard/find-doctors')}
                  className="text-xs font-bold text-violet-600 hover:underline flex items-center gap-1"
                >
                  Explore all doctors <ArrowUpRight size={12} />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default PatientDashboard;
