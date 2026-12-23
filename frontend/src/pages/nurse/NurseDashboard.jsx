import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../lib/axios';
import { useAuthStore } from '../../store/authStore';
import { Users, Clock, CheckCircle2, AlertCircle, ArrowUpRight, Activity, TrendingUp, Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { BlurText, StatCountUp, ThemedSpotlightCard, ShinyText } from '../../components/reactbits/MedcareModulePrimitives';

const c = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const it = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } };

const NurseDashboard = () => {
  const { user } = useAuthStore();
  const [tasks, setTasks] = useState([]);
  const [showVitalsModal, setShowVitalsModal] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [vitalsData, setVitalsData] = useState({ bp_systolic: '', bp_diastolic: '', pulse: '', temperature: '', spo2: '' });
  
  const [requests, setRequests] = useState([]);
  const [activeSubTab, setActiveSubTab] = useState('tasks'); // 'tasks' | 'bookings'
  
  const fetchTasksAndRequests = () => {
    api.get('/nurse-tasks').then(res => setTasks(res.data.tasks || [])).catch(() => setTasks([]));
    api.get('/nurse/requests').then(res => setRequests(res.data.requests || [])).catch(() => setRequests([]));
  };

  useEffect(() => {
    fetchTasksAndRequests();
  }, []);

  const handleAcceptRequest = async (reqId) => {
    try {
      await api.patch(`/nurse/requests/${reqId}`, { status: 'accepted' });
      toast.success('Booking request accepted!');
      fetchTasksAndRequests();
    } catch (err) {
      toast.error('Failed to accept request');
    }
  };

  const handleRejectRequest = async (reqId) => {
    try {
      await api.patch(`/nurse/requests/${reqId}`, { status: 'rejected' });
      toast.success('Booking request rejected.');
      fetchTasksAndRequests();
    } catch (err) {
      toast.error('Failed to reject request');
    }
  };

  const handleVitals = async (e) => {
    e.preventDefault();
    try {
      await api.post('/vitals', {
        patient_id: selectedPatient.id,
        ...vitalsData
      });
      toast.success('Vitals recorded!');
      setShowVitalsModal(false);
      setVitalsData({ bp_systolic: '', bp_diastolic: '', pulse: '', temperature: '', spo2: '' });
    } catch (err) {
      toast.error('Failed to record vitals');
    }
  };

  return (
  <motion.div variants={c} initial="hidden" animate="show" className="space-y-6">
    {/* Hero */}
    <motion.div variants={it}>
      <div className="hero-rose rounded-3xl p-6 md:p-8 text-white relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #f43f5e, #be123c)' }}>
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at 75% 50%, rgba(255,255,255,0.12), transparent 60%)' }} />
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <p className="text-rose-200 text-sm font-medium mb-1">
              <ShinyText text="Good morning 👩‍⚕️" speed={3.5} color="#fecdd3" shineColor="#ffffff" />
            </p>
            <BlurText
              text={user?.user_metadata?.full_name || 'Nurse'}
              trigger="load"
              animateBy="words"
              delay={45}
              stepDuration={0.22}
              className="text-2xl md:text-3xl font-black mb-2 text-white"
            />
            <p className="text-rose-100 text-sm max-w-md">Wing B · <span className="font-bold text-white">{tasks.length} tasks</span> pending · <span className="font-bold text-white">{requests.filter(r => r.status === 'pending').length} bookings</span> to review.</p>
          </div>
          <div className="flex items-center gap-2 bg-white/15 border border-white/20 backdrop-blur-sm px-4 py-2.5 rounded-xl">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></div>
            <span className="text-sm font-bold">On Duty</span>
          </div>
        </div>
      </div>
    </motion.div>

    {/* Stats */}
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {[
        { label: 'Tasks Today',       value: tasks.length,  icon: CheckCircle2,  grad: 'from-violet-500 to-purple-600', trend: '' },
        { label: 'Assigned Patients', value: new Set(tasks.map(t => t.patient_id)).size, icon: Users,         grad: 'from-rose-500 to-pink-600',    trend: 'Wing B' },
        { label: 'Shift Hours',       value: '8h', icon: Clock,         grad: 'from-teal-500 to-cyan-500',    trend: '4h left' },
        { label: 'Booking Requests',   value: requests.filter(r => r.status === 'pending').length,  icon: AlertCircle,   grad: 'from-amber-500 to-orange-500', trend: 'Action needed' },
      ].map(s => {
        const Icon = s.icon;
        return (
          <motion.div key={s.label} variants={it}>
            <ThemedSpotlightCard spotlightColor="rgba(244, 63, 94, 0.16)" className="rounded-2xl">
              <div className="stat-card !border-0 !shadow-none !bg-transparent">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 bg-gradient-to-br ${s.grad}`}>
                  <Icon size={18} className="text-white" />
                </div>
                <p className="text-2xl font-black text-slate-900 dark:text-white mb-0.5">
                  {typeof s.value === 'number' ? <StatCountUp value={s.value} /> : s.value}
                </p>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">{s.label}</p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">{s.trend}</p>
              </div>
            </ThemedSpotlightCard>
          </motion.div>
        );
      })}
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Ward List / Tabs */}
      <motion.div variants={it} className="lg:col-span-2">
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-violet-900/30">
            <div className="flex bg-slate-100 dark:bg-slate-900/60 p-1 rounded-xl border border-slate-200/50 dark:border-slate-800/50">
              <button onClick={() => setActiveSubTab('tasks')}
                className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                  activeSubTab === 'tasks' ? 'bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 shadow-sm' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}>
                Pending Tasks ({tasks.length})
              </button>
              <button onClick={() => setActiveSubTab('bookings')}
                className={`px-4 py-2 text-xs font-bold rounded-lg transition-all relative ${
                  activeSubTab === 'bookings' ? 'bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 shadow-sm' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}>
                Patient Bookings ({requests.filter(r => r.status === 'pending').length})
                {requests.filter(r => r.status === 'pending').length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-black text-white">
                    {requests.filter(r => r.status === 'pending').length}
                  </span>
                )}
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-violet-900/20">
            {activeSubTab === 'tasks' ? (
              <>
                {tasks.map(p => (
                  <div key={p.id} className="flex items-center gap-4 px-5 py-4 hover:bg-rose-50/30 dark:hover:bg-rose-900/10 transition-colors group">
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow shrink-0 bg-rose-500">
                      {p.patient?.full_name?.substring(0,2) || 'PT'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <h4 className="font-bold text-slate-900 dark:text-white text-sm">{p.patient?.full_name || 'Patient'}</h4>
                        <span className={`badge ${p.priority === 'High' ? 'badge-rose' : 'badge-violet'}`}>{p.priority}</span>
                      </div>
                      <p className="text-xs text-slate-400 flex items-center gap-2"><CheckCircle2 size={11} /> {p.task}</p>
                    </div>
                    <div className="flex flex-col sm:flex-row items-center gap-2 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => { setSelectedPatient(p.patient); setShowVitalsModal(true); }} className="btn-secondary py-1.5 px-3 text-xs">Record Vitals</button>
                      <button onClick={() => api.patch(`/nurse-tasks/${p.id}`, { status: 'done' }).then(() => api.get('/nurse-tasks').then(res => setTasks(res.data.tasks || [])))} className="btn-primary py-1.5 px-3 text-xs">Complete</button>
                    </div>
                  </div>
                ))}
                {tasks.length === 0 && <div className="p-5 text-center text-slate-500 text-sm">No pending tasks.</div>}
              </>
            ) : (
              <>
                {requests.map(req => {
                  const isPending = req.status === 'pending';
                  return (
                    <div key={req.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-5 hover:bg-slate-50/50 dark:hover:bg-slate-800/10 transition-colors">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow shrink-0 bg-violet-600">
                          {req.patient?.full_name?.substring(0,2) || 'PT'}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <h4 className="font-bold text-slate-900 dark:text-white text-sm">{req.patient?.full_name}</h4>
                            <span className="text-[10px] font-black uppercase bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-400 px-2 py-0.5 rounded-full">{req.service_type}</span>
                            {!isPending && <span className="text-[10px] font-black uppercase bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 px-2 py-0.5 rounded-full">{req.status}</span>}
                          </div>
                          {req.reason && <p className="text-xs text-slate-600 dark:text-slate-400 mb-1.5">{req.reason}</p>}
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400 font-medium">
                            <span>Preferred Date: {req.preferred_date || 'Any Date'}{req.preferred_time ? ` at ${req.preferred_time}` : ''}</span>
                            {req.patient?.blood_group && <span>Blood Group: {req.patient.blood_group}</span>}
                          </div>
                        </div>
                      </div>

                      {isPending && (
                        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                          <button onClick={() => handleRejectRequest(req.id)}
                            className="px-3.5 py-2 rounded-xl text-xs font-bold text-rose-600 border border-rose-200 dark:border-rose-800/50 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-all">
                            Reject
                          </button>
                          <button onClick={() => handleAcceptRequest(req.id)}
                            className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-500/10 transition-all">
                            Accept Request
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
                {requests.length === 0 && <div className="p-5 text-center text-slate-500 text-sm">No nurse booking requests at the moment.</div>}
              </>
            )}
          </div>
        </div>
      </motion.div>


      {/* Availability + Mini Chart */}
      <motion.div variants={it} className="space-y-4">
        <div className="glass-card rounded-2xl p-5">
          <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2"><Activity size={15} className="text-rose-500" /> Availability</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Status</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" defaultChecked className="sr-only peer" />
                <div className="w-11 h-6 bg-slate-200 peer-focus:ring-4 peer-focus:ring-rose-300 dark:peer-focus:ring-rose-800 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-rose-500"></div>
              </label>
            </div>
            {[['Shift Start','8:00 AM'],['Shift End','4:00 PM'],['Break','12:00–1:00 PM']].map(([l,v]) => (
              <div key={l} className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-violet-900/20 last:border-0">
                <span className="text-xs text-slate-500 dark:text-slate-400">{l}</span>
                <span className="text-xs font-bold text-slate-800 dark:text-white">{v}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <h3 className="font-bold text-slate-900 dark:text-white mb-3 text-sm">This Week</h3>
          <div className="flex justify-between items-end gap-1 h-20">
            {['M','T','W','T','F'].map((d, idx) => {
              const h = [80,55,90,42,70][idx];
              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full rounded-t-lg" style={{ height: `${h}%`, background: idx === 2 ? 'linear-gradient(to top, #e11d48, #fb7185)' : 'rgba(139,92,246,0.15)', minHeight: 8 }}></div>
                  <span className="text-[10px] font-bold text-slate-400">{d}</span>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>
    </div>

    {/* Vitals Modal */}
    <AnimatePresence>
      {showVitalsModal && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="glass-card rounded-2xl w-full max-w-md p-6 relative">
            <button onClick={() => setShowVitalsModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"><X size={20} /></button>
            <h2 className="text-xl font-bold mb-4 text-slate-900 dark:text-white">Record Vitals - {selectedPatient?.full_name}</h2>
            
            <form onSubmit={handleVitals} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-1 dark:text-slate-300">Pulse (bpm)</label>
                  <input type="number" required value={vitalsData.pulse} onChange={e => setVitalsData({...vitalsData, pulse: e.target.value})} className="input-field w-full text-sm" placeholder="e.g. 72" />
                </div>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <label className="block text-sm font-semibold mb-1 dark:text-slate-300">Sys (mmHg)</label>
                    <input type="number" required value={vitalsData.bp_systolic} onChange={e => setVitalsData({...vitalsData, bp_systolic: e.target.value})} className="input-field w-full text-sm" placeholder="120" />
                  </div>
                  <div className="flex-1">
                    <label className="block text-sm font-semibold mb-1 dark:text-slate-300">Dia (mmHg)</label>
                    <input type="number" required value={vitalsData.bp_diastolic} onChange={e => setVitalsData({...vitalsData, bp_diastolic: e.target.value})} className="input-field w-full text-sm" placeholder="80" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1 dark:text-slate-300">Temperature (°F)</label>
                  <input type="number" step="0.1" required value={vitalsData.temperature} onChange={e => setVitalsData({...vitalsData, temperature: e.target.value})} className="input-field w-full text-sm" placeholder="e.g. 98.6" />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1 dark:text-slate-300">SpO2 (%)</label>
                  <input type="number" required value={vitalsData.spo2} onChange={e => setVitalsData({...vitalsData, spo2: e.target.value})} className="input-field w-full text-sm" placeholder="e.g. 98" />
                </div>
              </div>
              <button type="submit" className="btn-primary w-full py-3">Save Vitals</button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  </motion.div>
  );
};

export default NurseDashboard;
