import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../lib/axios';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';
import SlotPicker from '../../components/SlotPicker';
import {
  Calendar, Clock, MapPin, Video, Search, Plus,
  MoreHorizontal, CheckCircle2, XCircle, ChevronRight, Filter, X, FileText
} from 'lucide-react';
import { ModuleHeader, StatCountUp, ThemedSpotlightCard, ModuleReveal, Magnet } from '../../components/reactbits/MedcareModulePrimitives';

const STATUS_CONFIG = {
  upcoming: { label: 'Upcoming', badge: 'badge-blue', dot: 'bg-blue-500' },
  completed: { label: 'Completed', badge: 'badge-green', dot: 'bg-emerald-500' },
  cancelled: { label: 'Cancelled', badge: 'badge-red', dot: 'bg-red-500' },
};

const FILTERS = ['all', 'upcoming', 'completed', 'cancelled'];

const container = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const item = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.3 } } };

const Appointments = () => {
  const { user } = useAuthStore();
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [doctors, setDoctors] = useState([]);
  
  const [formData, setFormData] = useState({ doctor_id: '', scheduled_at: '', type: 'In-Person', reason: '' });
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [rescheduleAptId, setRescheduleAptId] = useState(null);
  const [showSummary, setShowSummary] = useState(false);
  const [summaryData, setSummaryData] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [cancelConfirmId, setCancelConfirmId] = useState(null);

  const fetchAppointments = async () => {
    try {
      const [aptRes, docRes] = await Promise.allSettled([
        api.get('/appointments'),
        api.get('/doctors')
      ]);
      if (aptRes.status === 'fulfilled') setAppointments(aptRes.value?.data?.appointments || []);
      if (docRes.status === 'fulfilled') setDoctors(docRes.value?.data?.doctors || []);
    } catch (err) {
      console.error('Failed to load appointments', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();

    if (!user?.id) return;

    // Subscribe to real-time changes to the appointments table for this patient
    const channel = supabase
      .channel(`patient-appointments-${user.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'appointments',
        filter: `patient_id=eq.${user.id}`
      }, () => {
        console.log('Realtime change in patient appointments! Refreshing...');
        fetchAppointments();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  const handleBook = async (e) => {
    e.preventDefault();
    try {
      if (isRescheduling) {
        await api.patch(`/appointments/${rescheduleAptId}`, { scheduled_at: formData.scheduled_at });
        toast.success('Appointment rescheduled successfully!');
      } else {
        await api.post('/appointments', formData);
        toast.success('Appointment booked successfully!');
      }
      setShowModal(false);
      setIsRescheduling(false);
      setRescheduleAptId(null);
      fetchAppointments();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Action failed');
    }
  };

  const handleCancel = async (id) => {
    try {
      await api.patch(`/appointments/${id}`, { status: 'cancelled' });
      toast.success('Appointment cancelled successfully!');
      setCancelConfirmId(null);
      fetchAppointments();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to cancel appointment');
    }
  };
  const handleViewSummary = async (id) => {
    setLoadingSummary(true);
    setShowSummary(true);
    try {
      const res = await api.get(`/appointments/${id}/summary`);
      setSummaryData(res.data.summary);
    } catch (err) {
      toast.error('Failed to load appointment summary');
      setShowSummary(false);
    } finally {
      setLoadingSummary(false);
    }
  };

  const filtered = appointments.filter(a => {
    const matchFilter = filter === 'all' || a.status === filter;
    const matchSearch = !search || a.doctor?.profiles?.full_name?.toLowerCase().includes(search.toLowerCase()) || a.doctor?.specialty?.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  const counts = {
    all: appointments.length,
    upcoming: appointments.filter(a => a.status === 'upcoming').length,
    completed: appointments.filter(a => a.status === 'completed').length,
    cancelled: appointments.filter(a => a.status === 'cancelled').length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <ModuleHeader
        badge="Care Schedule"
        title="My Appointments"
        subtitle="Track and manage all your medical visits."
        rightContent={
          <Magnet padding={36} magnetStrength={3}>
            <button className="btn-primary" onClick={() => setShowModal(true)}>
              <Plus size={16} /> Book Appointment
            </button>
          </Magnet>
        }
      />

      {/* Stats Row */}
      <ModuleReveal delay={0.05}>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {FILTERS.map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`p-4 rounded-2xl text-left transition-all duration-200 border-2 ${
              filter === f
                ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                : 'border-transparent glass-card hover:border-slate-200 dark:hover:border-slate-700'
            }`}
          >
            <p className={`text-2xl font-black mb-0.5 ${filter === f ? 'text-primary-600 dark:text-primary-400' : 'text-slate-900 dark:text-white'}`}>
              <StatCountUp value={counts[f]} />
            </p>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 capitalize">{f === 'all' ? 'Total' : f}</p>
          </button>
        ))}
      </div>
      </ModuleReveal>

      {/* Search bar */}
      <div className="flex gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input type="text" placeholder="Search by doctor or specialty..." value={search} onChange={e => setSearch(e.target.value)} className="input-field pl-10" />
        </div>
      </div>

      {/* Appointment List */}
      <motion.div variants={container} initial="hidden" animate="show" className="space-y-3">
        {loading ? (
          <div className="text-center py-10 text-slate-500">Loading appointments...</div>
        ) : filtered.length === 0 ? (
          <div className="glass-card rounded-2xl py-16 text-center">
            <Calendar size={40} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
            <h3 className="font-bold text-slate-600 dark:text-slate-400">No {filter !== 'all' ? filter : ''} appointments</h3>
            <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">Book a new appointment to get started.</p>
          </div>
        ) : filtered.map(apt => {
          const sc = STATUS_CONFIG[apt.status] || STATUS_CONFIG.upcoming;
          const aptDate = new Date(apt.scheduled_at);
          const month = aptDate.toLocaleString('default', { month: 'short' });
          const day = aptDate.getDate();
          const time = aptDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

          return (
            <motion.div key={apt.id} variants={item}>
              <div className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row gap-4 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group">
                {/* Date Badge */}
                <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex flex-col items-center justify-center shrink-0 border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">{month}</span>
                  <span className="text-2xl font-black text-slate-900 dark:text-white leading-none">{day}</span>
                </div>

                {/* Doctor Info */}
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow shrink-0 hidden sm:flex"
                    style={{ background: `linear-gradient(135deg, #3b82f6, #1d4ed8)` }}
                  >
                    {apt.doctor?.profiles?.full_name?.substring(0,2) || 'DR'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <h3 className="font-bold text-slate-900 dark:text-white">{apt.doctor?.profiles?.full_name || 'Doctor'}</h3>
                      <span className={`badge ${sc.badge}`}>
                        <div className={`w-1.5 h-1.5 rounded-full ${sc.dot}`}></div>
                        {sc.label}
                      </span>
                    </div>
                    <p className="text-sm font-medium mb-2 text-blue-500">{apt.doctor?.specialty || 'Specialist'}</p>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 font-medium">
                      <span className="flex items-center gap-1.5"><Clock size={12} /> {time}</span>
                      <span className="flex items-center gap-1.5">{apt.type === 'Online' ? <Video size={12} /> : <MapPin size={12} />} {apt.location || 'Hospital'}</span>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide ${apt.type === 'Online' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/20 dark:text-purple-400' : 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400'}`}>
                        {apt.type}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className={`shrink-0 flex items-center gap-2 transition-opacity duration-200 ${apt.status === 'upcoming' ? '' : 'opacity-0 group-hover:opacity-100'}`}>
                  {apt.status === 'upcoming' && (
                    <>
                      {apt.type === 'Online' && (
                        <a href={apt.meeting_link || '#'} target="_blank" className="btn-primary py-2 text-xs flex items-center gap-1">
                          <Video size={13} /> Join
                        </a>
                      )}
                      <button 
                        onClick={() => {
                          setIsRescheduling(true);
                          setRescheduleAptId(apt.id);
                          setFormData({ 
                            doctor_id: apt.doctor_id, 
                            scheduled_at: apt.scheduled_at ? apt.scheduled_at.substring(0, 16) : '', 
                            type: apt.type, 
                            reason: apt.reason || '' 
                          });
                          setShowModal(true);
                        }} 
                        className="btn-secondary py-2 text-xs"
                      >
                        Reschedule
                      </button>
                      {cancelConfirmId === apt.id ? (
                        <div className="flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800/50 rounded-xl px-3 py-1.5">
                          <span className="text-[10px] text-rose-600 font-bold">Confirm cancel?</span>
                          <button onClick={() => handleCancel(apt.id)} className="text-[10px] font-black text-white bg-rose-500 hover:bg-rose-600 rounded-lg px-2 py-0.5 transition-colors">Yes</button>
                          <button onClick={() => setCancelConfirmId(null)} className="text-[10px] font-black text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 px-1 transition-colors">No</button>
                        </div>
                      ) : (
                        <button 
                          onClick={() => setCancelConfirmId(apt.id)} 
                          className="btn-secondary py-2 text-xs text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 border-rose-200 dark:border-rose-800"
                        >
                          Cancel
                        </button>
                      )}
                    </>
                  )}
                  {apt.status === 'completed' && (
                    <button 
                      onClick={() => handleViewSummary(apt.id)}
                      className="btn-secondary py-2 text-xs flex items-center gap-1"
                    >
                      <FileText size={13} /> View Summary
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Booking / Reschedule Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="glass-card rounded-2xl w-full max-w-lg p-6 relative max-h-[92vh] overflow-y-auto">
              <button onClick={() => { setShowModal(false); setIsRescheduling(false); setRescheduleAptId(null); }} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"><X size={20} /></button>
              <h2 className="text-xl font-bold mb-1 text-slate-900 dark:text-white">{isRescheduling ? '📅 Reschedule Appointment' : '📅 Book Appointment'}</h2>
              <p className="text-xs text-slate-400 mb-5">{isRescheduling ? 'Pick a new available slot for your appointment.' : 'Choose a doctor, pick an open slot, and confirm.'}</p>

              <form onSubmit={handleBook} className="space-y-5">
                {/* Doctor selector (only when not rescheduling) */}
                {!isRescheduling ? (
                  <div>
                    <label className="block text-sm font-semibold mb-1 dark:text-slate-300">Doctor</label>
                    <select required value={formData.doctor_id} onChange={e => setFormData({...formData, doctor_id: e.target.value})} className="input-field w-full">
                      <option value="">Select a Doctor</option>
                      {doctors.map(d => (
                        <option key={d.id} value={d.id}>
                          {d.profiles?.full_name || `Doctor ${d.id.substring(0,4)}`} ({d.specialty})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                    <div className="w-10 h-10 rounded-xl bg-blue-500 flex items-center justify-center text-white font-bold text-sm">
                      {doctors.find(d => d.id === formData.doctor_id)?.profiles?.full_name?.substring(0,2) || 'DR'}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        Dr. {doctors.find(d => d.id === formData.doctor_id)?.profiles?.full_name || 'Doctor'}
                      </p>
                      <p className="text-xs text-blue-500 font-medium">{doctors.find(d => d.id === formData.doctor_id)?.specialty}</p>
                    </div>
                  </div>
                )}

                {/* Slot Picker */}
                {(formData.doctor_id) && (
                  <div>
                    <SlotPicker
                      doctorId={formData.doctor_id}
                      value={formData.scheduled_at}
                      onChange={(iso) => setFormData({ ...formData, scheduled_at: iso || '' })}
                      excludeAptId={isRescheduling ? rescheduleAptId : null}
                    />
                  </div>
                )}

                {/* Type */}
                <div>
                  <label className="block text-sm font-semibold mb-1 dark:text-slate-300">Type</label>
                  <select required value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})} className="input-field w-full">
                    <option value="In-Person">In-Person</option>
                    <option value="Online">Online Video Call</option>
                  </select>
                </div>

                {/* Reason */}
                {!isRescheduling && (
                  <div>
                    <label className="block text-sm font-semibold mb-1 dark:text-slate-300">Reason</label>
                    <textarea required value={formData.reason} onChange={e => setFormData({...formData, reason: e.target.value})} className="input-field w-full h-20" placeholder="Briefly describe your symptoms..."></textarea>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!formData.scheduled_at}
                  className="btn-primary w-full py-3 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isRescheduling ? 'Confirm Reschedule' : 'Confirm Booking'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Summary Modal */}
      <AnimatePresence>
        {showSummary && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="glass-card rounded-2xl w-full max-w-2xl p-6 relative max-h-[90vh] overflow-y-auto">
              <button onClick={() => setShowSummary(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 z-10"><X size={20} /></button>
              
              {loadingSummary ? (
                <div className="py-20 text-center">
                  <div className="w-10 h-10 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mx-auto mb-4" />
                  <p className="text-slate-500">Fetching summary...</p>
                </div>
              ) : summaryData && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-1">Visit Summary</h2>
                    <p className="text-sm text-slate-500">Details of your appointment on {new Date(summaryData.scheduled_at).toLocaleDateString()}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50">
                        <h4 className="text-[10px] font-bold text-slate-400 uppercase mb-2">Doctor Information</h4>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-blue-500 flex items-center justify-center text-white font-bold">
                            {summaryData.doctor?.profiles?.full_name?.substring(0,2)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white">{summaryData.doctor?.profiles?.full_name}</p>
                            <p className="text-xs text-blue-500 font-medium">{summaryData.doctor?.specialty}</p>
                          </div>
                        </div>
                      </div>

                      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50">
                        <h4 className="text-[10px] font-bold text-slate-400 uppercase mb-2">Visit Details</h4>
                        <div className="space-y-2">
                          <p className="text-sm text-slate-700 dark:text-slate-300 font-medium flex items-center gap-2"><Clock size={14} className="text-slate-400" /> {new Date(summaryData.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                          <p className="text-sm text-slate-700 dark:text-slate-300 font-medium flex items-center gap-2"><MapPin size={14} className="text-slate-400" /> {summaryData.location || 'Hospital Branch'}</p>
                          <p className="text-sm text-slate-700 dark:text-slate-300 font-medium">Reason: <span className="text-slate-500">{summaryData.reason}</span></p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/20">
                        <h4 className="text-[10px] font-bold text-blue-500 uppercase mb-2 flex items-center gap-2"><FileText size={12} /> Diagnosis</h4>
                        <p className="text-lg font-black text-slate-900 dark:text-white">
                          {summaryData.prescription?.[0]?.diagnosis || 'No diagnosis recorded'}
                        </p>
                        {summaryData.prescription?.[0]?.notes && (
                          <p className="text-xs text-slate-500 mt-2 italic">Notes: {summaryData.prescription[0].notes}</p>
                        )}
                      </div>

                      {summaryData.prescription?.[0]?.medicines?.length > 0 && (
                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50">
                          <h4 className="text-[10px] font-bold text-slate-400 uppercase mb-3">Prescribed Medicines</h4>
                          <div className="space-y-3">
                            {summaryData.prescription[0].medicines.map((med, idx) => (
                              <div key={idx} className="flex justify-between items-start pb-2 border-b border-slate-100 dark:border-slate-700 last:border-0">
                                <div>
                                  <p className="text-sm font-bold text-slate-900 dark:text-white">{med.name}</p>
                                  <p className="text-[10px] text-slate-500">{med.dosage} • {med.frequency}</p>
                                </div>
                                <span className="text-[10px] font-bold text-blue-500">{med.duration}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex justify-end pt-4">
                    <button onClick={() => setShowSummary(false)} className="btn-primary px-8">Close Summary</button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Appointments;
