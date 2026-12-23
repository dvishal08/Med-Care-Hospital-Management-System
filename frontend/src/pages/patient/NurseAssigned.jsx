import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../lib/axios';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../lib/supabase';
import {
  HeartPulse, Activity, User, Mail, Phone, Clock, ClipboardList,
  CheckCircle2, AlertCircle, ArrowUpRight, ShieldCheck, Thermometer,
  Percent, Scale, Ruler, Heart, Plus, X, CalendarClock, Loader2,
  Stethoscope, ListChecks
} from 'lucide-react';
import { ModuleHeader, Magnet } from '../../components/reactbits/MedcareModulePrimitives';

const SERVICE_TYPES = [
  'General Care', 'Wound Dressing', 'Medication Administration',
  'Blood Pressure Monitoring', 'Diabetes Care', 'Post-Surgery Care',
  'Elderly Care', 'IV / Drip Management', 'Physiotherapy Assistance', 'Other'
];

const PRIORITY_CONFIG = {
  normal: { label: 'Normal', badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
  high: { label: 'High', badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400' },
  critical: { label: 'Critical', badge: 'bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400 font-bold animate-pulse' },
};

const STATUS_CONFIG = {
  pending: { label: 'Pending', badge: 'bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400', icon: Clock },
  'in-progress': { label: 'In Progress', badge: 'bg-violet-50 text-violet-700 dark:bg-violet-950/30 dark:text-violet-400', icon: Activity },
  done: { label: 'Completed', badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400', icon: CheckCircle2 },
};

const container = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const item = { hidden: { opacity: 0, y: 15 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

const NurseAssigned = () => {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [assignedNurses, setAssignedNurses] = useState([]);
  const [vitals, setVitals] = useState([]);
  const [activeTab, setActiveTab] = useState('nurse'); // 'nurse' | 'vitals' | 'requests'

  // Book Nurse modal state
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  // Complaint state
  const [showComplaintModal, setShowComplaintModal] = useState(false);
  const [complaintTarget, setComplaintTarget] = useState(null);
  const [complaintMessage, setComplaintMessage] = useState('');
  const [complaintSubmitting, setComplaintSubmitting] = useState(false);

  const [bookForm, setBookForm] = useState({
    service_type: 'General Care',
    reason: '',
    preferred_date: '',
    preferred_time: '',
    notes: '',
    nurse_id: ''
  });
  const [nurses, setNurses] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(false);

  const fetchData = async () => {
    try {
      const res = await api.get('/patient/assigned-nurse');
      setAssignedNurses(res.data.assigned || []);
      setVitals(res.data.vitals || []);
    } catch (err) {
      toast.error('Failed to retrieve assigned nurse information');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchNurses = async () => {
    try {
      const res = await api.get('/nurse/list');
      setNurses(res.data.nurses || []);
    } catch (err) {
      console.error('Failed to load nurses list', err);
    }
  };

  const fetchRequests = async () => {
    try {
      setRequestsLoading(true);
      const res = await api.get('/patient/nurse-requests');
      setMyRequests(res.data.requests || []);
    } catch (err) {
      toast.error('Failed to load nurse requests');
    } finally {
      setRequestsLoading(false);
    }
  };

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    if (!bookForm.preferred_date) return toast.error('Please select a preferred date');
    setSubmitting(true);
    try {
      await api.post('/nurse/book-request', bookForm);
      toast.success('Nurse booking request submitted! A nurse will confirm shortly.');
      setShowModal(false);
      setBookForm({ service_type: 'General Care', reason: '', preferred_date: '', preferred_time: '', notes: '', nurse_id: '' });
      fetchRequests();
      setActiveTab('requests');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelRequest = async (id) => {
    try {
      await api.patch(`/patient/nurse-requests/${id}/cancel`);
      toast.success('Request cancelled');
      fetchRequests();
    } catch (err) {
      toast.error('Failed to cancel request');
    }
  };

  const handleSubmitComplaint = async (e) => {
    e.preventDefault();
    if (!complaintMessage.trim()) return toast.error('Please enter your complaint');
    setComplaintSubmitting(true);
    try {
      await api.post('/complaints', {
        target_role: 'Nurse',
        target_id: complaintTarget.id,
        message: complaintMessage
      });
      toast.success('Complaint submitted to the admin successfully.');
      setShowComplaintModal(false);
      setComplaintMessage('');
    } catch (err) {
      toast.error('Failed to submit complaint');
    } finally {
      setComplaintSubmitting(false);
    }
  };

  useEffect(() => {
    fetchData();
    fetchRequests();
    fetchNurses();

    if (user?.id) {
      const channel = supabase
        .channel('nurse_tasks_assigned')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'nurse_tasks', filter: `patient_id=eq.${user.id}` }, fetchData)
        .subscribe();
      return () => supabase.removeChannel(channel);
    }
  }, [user?.id]);

  const REQUEST_STATUS = {
    pending:   { label: 'Pending',   cls: 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400' },
    accepted:  { label: 'Accepted',  cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400' },
    rejected:  { label: 'Rejected',  cls: 'bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400' },
    completed: { label: 'Completed', cls: 'bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400' },
    cancelled: { label: 'Cancelled', cls: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400' },
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <ModuleHeader
        badge="Bedside Care & Vitals"
        title="Your Clinical Care Team"
        subtitle="View assigned nurses, vitals history, and book nursing care services."
        rightContent={
          <div className="flex flex-wrap items-center gap-3">
            {/* Book Nurse CTA */}
            <Magnet padding={30} magnetStrength={2.5}>
              <button
                onClick={() => setShowModal(true)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white shadow-lg shadow-violet-500/20 hover:opacity-90 transition-all"
                style={{ background: 'linear-gradient(135deg, #7c3aed, #0d9488)' }}
              >
                <Plus size={16} /> Book a Nurse
              </button>
            </Magnet>

            {/* Tab Controls */}
            <div className="flex bg-slate-100 dark:bg-slate-900/60 p-1 rounded-xl border border-slate-200/50 dark:border-slate-800/50">
              {[['nurse','Care Team'],['vitals','Vitals'],['requests','My Requests']].map(([tab, label]) => (
                <button key={tab} onClick={() => setActiveTab(tab)}
                  className={`px-3 py-2 text-xs font-bold rounded-lg transition-all ${
                    activeTab === tab ? 'bg-white dark:bg-slate-800 text-violet-600 dark:text-violet-400 shadow-sm' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}>
                  {label}{tab === 'requests' && myRequests.length > 0 && <span className="ml-1 bg-violet-500 text-white text-[9px] font-black rounded-full px-1.5 py-0.5">{myRequests.length}</span>}
                </button>
              ))}
            </div>
          </div>
        }
      />

      {/* ── Book Nurse Modal ── */}
      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}
            onClick={e => { if (e.target === e.currentTarget) setShowModal(false); }}
          >
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-950 rounded-3xl shadow-2xl w-full max-w-lg border border-slate-100 dark:border-slate-800 overflow-hidden"
            >
              {/* Modal Header */}
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between"
                style={{ background: 'linear-gradient(135deg, #7c3aed15, #0d948815)' }}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl flex items-center justify-center text-white" style={{ background: 'linear-gradient(135deg, #7c3aed, #0d9488)' }}>
                    <Stethoscope size={18} />
                  </div>
                  <div>
                    <h2 className="font-black text-slate-900 dark:text-white">Book a Nurse</h2>
                    <p className="text-xs text-slate-500">Request professional nursing care at your ward</p>
                  </div>
                </div>
                <button onClick={() => setShowModal(false)} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                  <X size={18} className="text-slate-400" />
                </button>
              </div>

              {/* Modal Form */}
              <form onSubmit={handleBookSubmit} className="p-6 space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">Service Type *</label>
                  <select value={bookForm.service_type} onChange={e => setBookForm(p => ({ ...p, service_type: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500">
                    {SERVICE_TYPES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">Preferred Nurse (Optional)</label>
                  <select value={bookForm.nurse_id} onChange={e => setBookForm(p => ({ ...p, nurse_id: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500">
                    <option value="">Any Available Nurse</option>
                    {nurses.map(n => (
                      <option key={n.id} value={n.id}>
                        {n.full_name} {n.gender ? `(${n.gender})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">Reason / Chief Complaint</label>
                  <textarea value={bookForm.reason} onChange={e => setBookForm(p => ({ ...p, reason: e.target.value }))}
                    placeholder="Describe your medical need or symptoms briefly…"
                    rows={2} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">Preferred Date *</label>
                    <input type="date" required value={bookForm.preferred_date} onChange={e => setBookForm(p => ({ ...p, preferred_date: e.target.value }))}
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">Preferred Time</label>
                    <input type="time" value={bookForm.preferred_time} onChange={e => setBookForm(p => ({ ...p, preferred_time: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">Additional Notes</label>
                  <textarea value={bookForm.notes} onChange={e => setBookForm(p => ({ ...p, notes: e.target.value }))}
                    placeholder="Any special requirements or instructions for the nurse…"
                    rows={2} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none" />
                </div>

                <button type="submit" disabled={submitting}
                  className="w-full py-3 rounded-xl font-bold text-white shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  style={{ background: 'linear-gradient(135deg, #7c3aed, #0d9488)' }}>
                  {submitting ? <><Loader2 size={16} className="animate-spin" /> Submitting…</> : <><CalendarClock size={16} /> Confirm Booking Request</>}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {loading ? (
        <div className="py-20 text-center">
          <div className="w-10 h-10 border-4 border-violet-500/20 border-t-violet-600 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-slate-500 dark:text-slate-400">Loading care team details...</p>
        </div>
      ) : activeTab === 'nurse' ? (
        <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
          {assignedNurses.length === 0 ? (
            <motion.div variants={item} className="glass-card rounded-3xl py-20 text-center">
              <div className="w-16 h-16 bg-slate-50 dark:bg-slate-900/50 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-slate-200/30">
                <HeartPulse size={28} className="text-slate-400" />
              </div>
              <h3 className="font-bold text-slate-700 dark:text-slate-300 text-lg">No Nurse Assigned</h3>
              <p className="text-sm text-slate-400 dark:text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
                You are currently not assigned to any specific nursing ward. Your primary attending doctor manages your care instructions.
              </p>
            </motion.div>
          ) : (
            assignedNurses.map((assigned, index) => {
              const nurse = assigned.profile;
              return (
                <motion.div key={nurse.id} variants={item} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Nurse Card */}
                  <div className="glass-card rounded-3xl p-6 flex flex-col justify-between border-t-4 border-t-violet-500 relative overflow-hidden group">
                    <div className="absolute right-0 top-0 w-24 h-24 bg-violet-500/5 rounded-bl-[5rem] group-hover:scale-110 transition-transform duration-300 pointer-events-none" />
                    
                    <div>
                      {/* Badge / Ward */}
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-violet-50 dark:bg-violet-950/20 text-violet-600 dark:text-violet-400 text-xs font-bold mb-5">
                        <ShieldCheck size={12} />
                        Assigned Ward: {assigned.ward}
                      </div>

                      {/* Profile details */}
                      <div className="flex items-center gap-4 mb-6">
                        <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-white text-xl font-bold shadow-lg"
                          style={{ background: 'linear-gradient(135deg, #7c3aed, #0d9488)' }}>
                          {nurse.full_name?.substring(0, 2).toUpperCase() || 'NS'}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h2 className="text-lg font-black text-slate-900 dark:text-white truncate">{nurse.full_name}</h2>
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-0.5">Nursing Officer</p>
                          <p className="text-xs text-slate-500 mt-1 capitalize">Gender: {nurse.gender || 'Not specified'}</p>
                        </div>
                      </div>

                      {/* Contacts */}
                      <div className="space-y-3 border-t border-slate-100 dark:border-slate-800/80 pt-5">
                        <div className="flex items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-400">
                          <div className="w-8 h-8 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-400 shrink-0">
                            <Mail size={13} />
                          </div>
                          <span className="truncate">{nurse.email || 'N/A'}</span>
                        </div>
                        <div className="flex items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-400">
                          <div className="w-8 h-8 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-400 shrink-0">
                            <Phone size={13} />
                          </div>
                          <span>{nurse.phone || 'No phone listed'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-8 flex gap-2">
                      {nurse.email && (
                        <a
                          href={`mailto:${nurse.email}`}
                          className="flex-1 py-3 bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-2xl transition-all text-xs flex items-center justify-center gap-1.5 shadow-md shadow-violet-500/10"
                        >
                          <Mail size={13} /> Email Nurse
                        </a>
                      )}
                      {nurse.phone && (
                        <a
                          href={`tel:${nurse.phone}`}
                          className="px-4 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-2xl transition-all text-xs flex items-center justify-center"
                        >
                          <Phone size={13} />
                        </a>
                      )}
                      <button
                        onClick={() => { setComplaintTarget(nurse); setShowComplaintModal(true); }}
                        className="px-4 py-3 bg-rose-50 hover:bg-rose-100 dark:bg-rose-900/20 dark:hover:bg-rose-900/40 text-rose-600 font-bold rounded-2xl transition-all text-xs flex items-center justify-center gap-1.5 border border-rose-100 dark:border-rose-800/50"
                      >
                        <AlertCircle size={13} /> Complain
                      </button>
                    </div>
                  </div>

                  {/* Tasks List for Nurse */}
                  <div className="lg:col-span-2 glass-card rounded-3xl p-6 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-5 border-b border-slate-100 dark:border-slate-800/80 pb-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-500">
                            <ClipboardList size={15} />
                          </div>
                          <h3 className="font-bold text-slate-900 dark:text-white">Active Care Schedule</h3>
                        </div>
                        <span className="text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded-lg">
                          {assigned.tasks.length} {assigned.tasks.length === 1 ? 'task' : 'tasks'}
                        </span>
                      </div>

                      <div className="space-y-3.5 max-h-[400px] overflow-y-auto pr-1">
                        {assigned.tasks.map(task => {
                          const statusCfg = STATUS_CONFIG[task.status] || STATUS_CONFIG.pending;
                          const priorityCfg = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.normal;
                          const StatusIcon = statusCfg.icon;

                          return (
                            <div
                              key={task.id}
                              className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/20 border border-slate-100 dark:border-slate-800/40 flex flex-col sm:flex-row justify-between sm:items-center gap-3 hover:-translate-y-0.5 transition-all duration-200 group"
                            >
                              <div className="flex items-start gap-3 min-w-0">
                                <div className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center text-white ${
                                  task.priority === 'critical'
                                    ? 'bg-rose-500 shadow-md shadow-rose-500/20'
                                    : task.priority === 'high'
                                    ? 'bg-amber-500 shadow-md shadow-amber-500/20'
                                    : 'bg-slate-400'
                                }`}>
                                  <Heart size={14} className={task.priority === 'critical' ? 'animate-pulse' : ''} />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-bold text-slate-800 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors leading-snug">
                                    {task.task}
                                  </p>
                                  <div className="flex items-center gap-3 text-[11px] text-slate-400 dark:text-slate-500 mt-1.5 font-medium">
                                    <span className="flex items-center gap-1">
                                      <Clock size={11} /> Scheduled: {new Date(task.scheduled_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                                    </span>
                                    {task.completed_at && (
                                      <span className="text-emerald-500 flex items-center gap-1 font-bold">
                                        <CheckCircle2 size={11} /> Completed: {new Date(task.completed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                                <span className={`px-2.5 py-1 rounded-xl text-[10px] font-bold uppercase tracking-wide ${priorityCfg.badge}`}>
                                  {priorityCfg.label}
                                </span>
                                <span className={`px-2.5 py-1 rounded-xl text-[10px] font-bold flex items-center gap-1 ${statusCfg.badge}`}>
                                  <StatusIcon size={11} />
                                  {statusCfg.label}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="border-t border-slate-100 dark:border-slate-800/80 pt-5 mt-6 flex justify-between items-center text-xs text-slate-400">
                      <span>Care plans are authorized by doctors and delivered by nurses.</span>
                      <span className="font-bold text-violet-600 dark:text-violet-400 flex items-center gap-0.5">
                        Patient Safety Certified <ShieldCheck size={14} />
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </motion.div>
      ) : activeTab === 'requests' ? (
        /* My Nurse Requests Tab */
        <motion.div variants={container} initial="hidden" animate="show" className="space-y-4">
          {requestsLoading ? (
            <div className="py-20 text-center"><Loader2 size={32} className="animate-spin text-violet-500 mx-auto mb-3" /><p className="text-sm text-slate-400">Loading requests…</p></div>
          ) : myRequests.length === 0 ? (
            <motion.div variants={item} className="glass-card rounded-3xl py-20 text-center">
              <ListChecks size={40} className="text-slate-300 dark:text-slate-700 mx-auto mb-4" />
              <h3 className="font-bold text-slate-700 dark:text-slate-300 text-lg">No Requests Yet</h3>
              <p className="text-sm text-slate-400 mt-1 max-w-xs mx-auto">Click <strong>Book a Nurse</strong> to submit your first nursing care request.</p>
              <button onClick={() => setShowModal(true)} className="mt-5 px-6 py-2.5 rounded-xl font-bold text-white text-sm" style={{ background: 'linear-gradient(135deg,#7c3aed,#0d9488)' }}>
                <Plus size={14} className="inline mr-1" />Book a Nurse
              </button>
            </motion.div>
          ) : (
            myRequests.map(req => {
              const sc = REQUEST_STATUS[req.status] || REQUEST_STATUS.pending;
              const canCancel = ['pending'].includes(req.status);
              return (
                <motion.div key={req.id} variants={item} className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Stethoscope size={15} className="text-violet-500 shrink-0" />
                      <h4 className="font-bold text-slate-900 dark:text-white truncate">{req.service_type}</h4>
                      <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full shrink-0 ${sc.cls}`}>{sc.label}</span>
                    </div>
                    {req.reason && <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5 line-clamp-1">{req.reason}</p>}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400 font-medium">
                      <span className="flex items-center gap-1"><Clock size={11} /> {req.preferred_date || 'Any date'}{req.preferred_time ? ` at ${req.preferred_time}` : ''}</span>
                      <span className="flex items-center gap-1"><CalendarClock size={11} /> Submitted {new Date(req.created_at).toLocaleDateString()}</span>
                      {req.nurse && <span className="flex items-center gap-1 text-violet-500 font-bold"><ShieldCheck size={11} /> {req.status === 'accepted' ? 'Assigned' : 'Requested'}: {req.nurse.full_name}</span>}
                    </div>
                  </div>
                  {canCancel && (
                    <button onClick={() => handleCancelRequest(req.id)}
                      className="shrink-0 px-4 py-2 rounded-xl text-xs font-bold text-rose-500 border border-rose-200 dark:border-rose-800/50 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors">
                      Cancel
                    </button>
                  )}
                </motion.div>
              );
            })
          )}
        </motion.div>
      ) : (
        /* Vitals Log Tab */
        <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
          <motion.div variants={item} className="glass-card rounded-3xl p-6">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-500">
                  <Activity size={15} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white">Historical Vitals Recorded by Nurses</h3>
                  <p className="text-xs text-slate-400">Clinical physical readings logged during rounds.</p>
                </div>
              </div>
            </div>

            {vitals.length === 0 ? (
              <div className="text-center py-16 text-slate-500">
                <Activity size={40} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                <h4 className="font-bold text-slate-600 dark:text-slate-400">No recorded vitals</h4>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Vitals recorded during your nursing cycles will be listed here.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-semibold">
                  <thead>
                    <tr className="text-slate-400 dark:text-slate-500 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800">
                      <th className="py-3.5 px-4">Date & Time</th>
                      <th className="py-3.5 px-4">Blood Pressure</th>
                      <th className="py-3.5 px-4">Heart Rate</th>
                      <th className="py-3.5 px-4">SpO2</th>
                      <th className="py-3.5 px-4">Temperature</th>
                      <th className="py-3.5 px-4">Weight & Height</th>
                      <th className="py-3.5 px-4">Recorded By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {vitals.map(vital => (
                      <tr key={vital.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/10 transition-colors group">
                        <td className="py-4 px-4 font-bold text-slate-900 dark:text-white">
                          <div className="flex flex-col">
                            <span>{new Date(vital.recorded_at).toLocaleDateString()}</span>
                            <span className="text-[10px] text-slate-400 font-medium mt-0.5">{new Date(vital.recorded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-1.5">
                            <span className="font-black text-slate-900 dark:text-white">{vital.bp_systolic}/{vital.bp_diastolic}</span>
                            <span className="text-[10px] text-slate-400">mmHg</span>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-1">
                            <span className="font-black text-slate-900 dark:text-white">{vital.pulse}</span>
                            <span className="text-[10px] text-rose-500 font-bold">bpm</span>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-1">
                            <span className="font-black text-slate-900 dark:text-white">{vital.spo2}</span>
                            <span className="text-[10px] text-blue-500 font-bold">%</span>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-1">
                            <Thermometer size={12} className="text-amber-500" />
                            <span className="font-black text-slate-900 dark:text-white">{vital.temperature}</span>
                            <span className="text-[10px] text-slate-400">°C</span>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex flex-col gap-0.5 font-bold">
                            <span className="text-slate-800 dark:text-slate-200">{vital.weight ? `${vital.weight} kg` : 'N/A'}</span>
                            <span className="text-[10px] text-slate-400">{vital.height ? `${vital.height} cm` : 'N/A'}</span>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-lg bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center text-violet-600 font-black text-[10px]">
                              {vital.nurse?.full_name?.substring(0, 2).toUpperCase() || 'NS'}
                            </div>
                            <span className="text-slate-700 dark:text-slate-300 font-bold truncate max-w-[120px]">{vital.nurse?.full_name || 'Nursing Staff'}</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}

      {/* ── Complain Modal ── */}
      <AnimatePresence>
        {showComplaintModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}
            onClick={e => { if (e.target === e.currentTarget) setShowComplaintModal(false); }}
          >
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-950 rounded-3xl shadow-2xl w-full max-w-md border border-slate-100 dark:border-slate-800 overflow-hidden"
            >
              <div className="p-6 border-b border-rose-100 dark:border-rose-900/30 flex items-center justify-between"
                style={{ background: 'linear-gradient(135deg, rgba(225,29,72,0.05), rgba(225,29,72,0.1))' }}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-rose-500/20 bg-gradient-to-br from-rose-500 to-red-600">
                    <AlertCircle size={18} />
                  </div>
                  <div>
                    <h2 className="font-black text-slate-900 dark:text-white">Report an Issue</h2>
                    <p className="text-xs text-slate-500">Submit a complaint to the administration</p>
                  </div>
                </div>
                <button onClick={() => setShowComplaintModal(false)} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                  <X size={18} className="text-slate-400" />
                </button>
              </div>

              <form onSubmit={handleSubmitComplaint} className="p-6 space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">Issue Description *</label>
                  <textarea value={complaintMessage} onChange={e => setComplaintMessage(e.target.value)} required
                    placeholder={`Please describe the issue you faced with ${complaintTarget?.full_name || 'the nurse'}...`}
                    rows={4} className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 resize-none shadow-sm" />
                </div>

                <button type="submit" disabled={complaintSubmitting}
                  className="w-full py-3.5 rounded-xl font-bold text-white shadow-lg shadow-rose-500/20 transition-all disabled:opacity-50 flex items-center justify-center gap-2 bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700">
                  {complaintSubmitting ? <><Loader2 size={16} className="animate-spin" /> Submitting…</> : 'Submit Complaint'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default NurseAssigned;
