import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../lib/axios';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../lib/supabase';
import { HeartPulse, Users, Search, Clock, Plus, X, Activity, ClipboardList, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';
import { BlurText, ShinyText } from '../../components/reactbits/MedcareModulePrimitives';

const c = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const it = { hidden: { opacity: 0, y: 15 }, show: { opacity: 1, y: 0, transition: { duration: 0.3 } } };

const DoctorNurses = () => {
  const { user } = useAuthStore();
  const [nurses, setNurses] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [searchNurse, setSearchNurse] = useState('');
  const [searchPatient, setSearchPatient] = useState('');
  
  // Assignment Modal State
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [selectedNurse, setSelectedNurse] = useState(null);
  const [taskData, setTaskData] = useState({
    task: '',
    ward: 'General Ward',
    priority: 'normal',
    scheduled_at: new Date().toISOString().substring(0, 16)
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async (isManualRefresh = false) => {
    // Read the latest token directly from the store at call time to avoid stale closures
    const currentToken = useAuthStore.getState().token;
    if (!currentToken) {
      console.log('🩺 DoctorNurses: No token available, skipping fetch.');
      setLoading(false);
      setFetchError('Not authenticated. Please log in again.');
      return;
    }
    try {
      setLoading(true);
      setFetchError(null);
      console.log('🩺 DoctorNurses: Fetching data...');
      const [nursesRes, apptsRes] = await Promise.all([
        api.get('/doctor/nurses'),
        api.get('/appointments')
      ]);
      console.log('🩺 DoctorNurses: Nurses API Response:', nursesRes.data);
      const loadedNurses = Array.isArray(nursesRes.data) ? nursesRes.data : (nursesRes.data.nurses || []);
      setNurses(loadedNurses);
      setAppointments(apptsRes.data.appointments || []);
      if (isManualRefresh) {
        toast.success(`Loaded ${loadedNurses.length} active nurses! 🩺`);
      }
    } catch (err) {
      console.error('Failed to load doctor nurses data', err);
      const errMsg = err.response?.data?.error || err.message;
      setFetchError(errMsg);
      toast.error(`Failed to load nurse data: ${errMsg}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user?.id) return;
    fetchData();
  }, [user?.id]);

  // Extract unique patients who have booked appointments with this doctor
  const patients = Array.from(
    new Map(
      appointments
        .map(a => {
          if (!a) return null;
          const p = Array.isArray(a.patient) ? a.patient[0] : a.patient;
          return p ? [p.id, p] : null;
        })
        .filter(Boolean)
    ).values()
  );

  const filteredNurses = nurses.filter(n => {
    const fullName = n?.full_name || '';
    const email = n?.email || '';
    return fullName.toLowerCase().includes((searchNurse || '').toLowerCase()) ||
           email.toLowerCase().includes((searchNurse || '').toLowerCase());
  });

  const filteredPatients = patients.filter(p => {
    const fullName = p?.full_name || '';
    const email = p?.email || '';
    return fullName.toLowerCase().includes((searchPatient || '').toLowerCase()) ||
           email.toLowerCase().includes((searchPatient || '').toLowerCase());
  });

  const openAssignModal = (patient) => {
    setSelectedPatient(patient);
    setSelectedNurse(nurses[0] || null);
    setTaskData({
      task: '',
      ward: 'Ward B',
      priority: 'normal',
      scheduled_at: new Date().toISOString().substring(0, 16)
    });
    setShowAssignModal(true);
  };

  const handleAssignNurse = async (e) => {
    e.preventDefault();
    if (!selectedPatient || !selectedNurse) {
      toast.error('Please select both a patient and a nurse');
      return;
    }
    if (!taskData.task.trim()) {
      toast.error('Please describe the clinical task');
      return;
    }

    setSubmitting(false);
    try {
      setSubmitting(true);
      await api.post('/doctor/assign-nurse', {
        nurse_id: selectedNurse.id,
        patient_id: selectedPatient.id,
        task: taskData.task,
        ward: taskData.ward,
        priority: taskData.priority,
        scheduled_at: new Date(taskData.scheduled_at).toISOString()
      });
      toast.success(`Assigned Nurse ${selectedNurse.full_name} to ${selectedPatient.full_name} successfully! 🩺`);
      setShowAssignModal(false);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to assign nurse');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div variants={c} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <motion.div variants={it} className="hero-teal rounded-3xl p-6 md:p-8 text-white">
        <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <p className="text-teal-200 text-sm font-medium mb-1">
              <ShinyText text="Ward Care Coordination 🩺" speed={3.5} color="#99f6e4" shineColor="#ffffff" />
            </p>
            <BlurText
              text="Nurse Care Management"
              trigger="load"
              animateBy="words"
              delay={45}
              stepDuration={0.22}
              className="text-2xl md:text-3xl font-black mb-1 text-white"
            />
            <p className="text-teal-100 text-xs md:text-sm">Coordinate patient bedside care, monitor vitals, and assign on-duty nurses.</p>
          </div>
          <div className="flex gap-2">
            <span className="bg-white/15 px-3 py-1.5 rounded-xl border border-white/10 text-xs font-semibold flex items-center gap-1.5">
              <HeartPulse size={14} className="text-teal-200" /> {nurses.length} Active Nurses
            </span>
            <button
              onClick={() => fetchData(true)}
              disabled={loading}
              className="bg-white/15 px-3 py-1.5 rounded-xl border border-white/10 text-xs font-semibold flex items-center gap-1.5 hover:bg-white/25 transition-colors disabled:opacity-50"
            >
              <Activity size={13} className="text-teal-200" /> {loading ? 'Loading...' : 'Refresh'}
            </button>
          </div>
        </div>
      </motion.div>

      {/* Grid containing Nurses & Patients */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Active Nurses List */}
        <motion.div variants={it} className="lg:col-span-2 glass-card rounded-2xl p-6 flex flex-col h-[650px]">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Active Nurses</h2>
              <p className="text-xs text-slate-400">Available ward nursing care accounts</p>
            </div>
            
            {/* Search Nurse */}
            <div className="relative w-48 sm:w-64">
              <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search nurses..." 
                value={searchNurse}
                onChange={(e) => setSearchNurse(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-slate-900 dark:text-white transition-all placeholder-slate-400"
              />
            </div>
          </div>

          {loading ? (
            <div className="text-center py-10 text-slate-500 flex-1 flex items-center justify-center">
              <div className="flex flex-col items-center gap-2">
                <div className="w-6 h-6 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
                <span className="text-sm">Loading nurses...</span>
              </div>
            </div>
          ) : fetchError ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 py-10 text-center">
              <div className="w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-950/20 flex items-center justify-center">
                <ShieldAlert size={20} className="text-rose-500" />
              </div>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Failed to load nurses</p>
              <p className="text-xs text-slate-400 max-w-[200px]">{fetchError}</p>
              <button 
                onClick={() => fetchData(true)} 
                className="mt-1 px-4 py-1.5 text-xs font-semibold rounded-xl bg-teal-500 text-white hover:bg-teal-600 transition-colors"
              >
                Retry
              </button>
            </div>
          ) : filteredNurses.length === 0 ? (
            <div className="text-center py-10 text-slate-500 flex-1 flex items-center justify-center">No active nurse accounts found.</div>
          ) : (
            <div className="overflow-y-auto flex-1 pr-1 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredNurses.map((n) => (
                  <div key={n.id} className="p-4 bg-slate-50/50 dark:bg-slate-900/30 border border-slate-100 dark:border-slate-800 rounded-2xl flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow bg-gradient-to-tr from-rose-500 to-pink-500 shrink-0">
                      {n.full_name?.substring(0, 2)?.toUpperCase() || 'NS'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{n.full_name}</p>
                      <p className="text-xs text-slate-400 truncate">{n.email}</p>
                      <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-700 dark:bg-rose-950/20 dark:text-rose-400">
                        <Activity size={8} /> On Duty
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>

        {/* Patients awaiting Assignment */}
        <motion.div variants={it} className="glass-card rounded-2xl p-6 flex flex-col h-[650px]">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Active Patients</h2>
            <p className="text-xs text-slate-400 mb-4">Select a patient to assign nursing bedside care</p>
            
            {/* Search Patient */}
            <div className="relative w-full">
              <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search patient by name..." 
                value={searchPatient}
                onChange={(e) => setSearchPatient(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-slate-900 dark:text-white transition-all placeholder-slate-400"
              />
            </div>
          </div>

          {loading ? (
            <div className="text-center py-10 text-slate-500 flex-1 flex items-center justify-center">Loading patients...</div>
          ) : filteredPatients.length === 0 ? (
            <div className="text-center py-10 text-slate-500 flex-1 flex items-center justify-center">
              {searchPatient ? 'No matching patients' : 'No patients booked currently'}
            </div>
          ) : (
            <div className="overflow-y-auto flex-1 pr-1 space-y-3">
              {filteredPatients.map((p) => (
                <div key={p.id} className="p-3.5 bg-slate-50/30 dark:bg-slate-900/20 border border-slate-100 dark:border-slate-800/50 rounded-2xl flex flex-col gap-3">
                  <div className="flex gap-2.5 items-center">
                    <div className="w-8.5 h-8.5 rounded-lg flex items-center justify-center text-white font-bold text-xs shadow bg-teal-500 shrink-0">
                      {p.full_name?.substring(0, 2)?.toUpperCase() || 'PT'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{p.full_name}</p>
                      <p className="text-[10px] text-slate-400 truncate">{p.email}</p>
                    </div>
                  </div>
                  
                  <button 
                    onClick={() => openAssignModal(p)}
                    className="w-full py-1.5 text-xs font-semibold rounded-xl bg-teal-50 dark:bg-teal-950/20 text-teal-600 dark:text-teal-400 hover:bg-teal-100 dark:hover:bg-teal-950/40 transition-colors flex justify-center items-center gap-1"
                  >
                    <Plus size={12} /> Assign Nurse
                  </button>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      {/* Assignment Modal */}
      <AnimatePresence>
        {showAssignModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="glass-card rounded-3xl w-full max-w-lg p-6 relative">
              <button 
                onClick={() => setShowAssignModal(false)} 
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              >
                <X size={18} />
              </button>
              
              <h2 className="text-xl font-black text-slate-900 dark:text-white mb-1 flex items-center gap-2">
                <HeartPulse className="text-rose-500" /> Bedside Care Assignment
              </h2>
              <p className="text-xs text-slate-500 mb-6">Assign a ward nurse to supervise clinical procedures for patient {selectedPatient?.full_name}.</p>
              
              <form onSubmit={handleAssignNurse} className="space-y-4">
                {/* Select Nurse */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Select Nurse</label>
                  <select
                    value={selectedNurse?.id || ''}
                    onChange={(e) => setSelectedNurse(nurses.find(n => n.id === e.target.value))}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-slate-900 dark:text-white cursor-pointer"
                    required
                  >
                    <option value="" disabled>-- Choose an on-duty nurse --</option>
                    {nurses.map((n) => (
                      <option key={n.id} value={n.id}>{n.full_name} ({n.email})</option>
                    ))}
                  </select>
                </div>

                {/* Clinical Task */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Clinical Instruction / Task</label>
                  <textarea
                    value={taskData.task}
                    onChange={(e) => setTaskData({ ...taskData, task: e.target.value })}
                    placeholder="e.g. Bedside care, check blood pressure every 2 hours, monitor saline drip..."
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-slate-900 dark:text-white h-20 pt-2"
                    required
                  />
                </div>

                {/* Ward & Priority */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Ward / Location</label>
                    <input
                      type="text"
                      value={taskData.ward}
                      onChange={(e) => setTaskData({ ...taskData, ward: e.target.value })}
                      placeholder="e.g. Ward B, Room 402"
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-slate-900 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Priority Level</label>
                    <select
                      value={taskData.priority}
                      onChange={(e) => setTaskData({ ...taskData, priority: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-slate-900 dark:text-white cursor-pointer"
                    >
                      <option value="normal">Normal</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                    </select>
                  </div>
                </div>

                {/* Scheduled At */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Scheduled Care Time</label>
                  <input
                    type="datetime-local"
                    value={taskData.scheduled_at}
                    onChange={(e) => setTaskData({ ...taskData, scheduled_at: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-slate-900 dark:text-white cursor-pointer"
                    required
                  />
                </div>

                <button 
                  type="submit" 
                  disabled={submitting} 
                  className="w-full btn-primary py-2.5 text-xs font-bold flex justify-center items-center gap-1.5 mt-2 bg-gradient-to-r from-teal-500 to-cyan-600 hover:from-teal-600 hover:to-cyan-700"
                >
                  {submitting ? 'Assigning...' : 'Assign Bedside Nurse'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default DoctorNurses;
