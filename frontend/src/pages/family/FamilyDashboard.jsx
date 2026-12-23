import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, UserPlus, Activity, Calendar, FileText, 
  ArrowUpRight, Heart, AlertCircle, CheckCircle2, 
  ChevronRight, Search, Clock, Plus, Mail,
  ShieldCheck, ArrowRight, User, ShieldAlert, Phone, X, Baby
} from 'lucide-react';
import api from '../../lib/axios';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { BlurText, ShinyText, Magnet } from '../../components/reactbits/MedcareModulePrimitives';

// ── Pregnancy Care Summary Card (used inside FamilyDashboard) ──────────────
const RISK_STYLES = {
  Low:    { bg: 'bg-emerald-50 dark:bg-emerald-900/10', text: 'text-emerald-600', border: 'border-emerald-100 dark:border-emerald-900/20', dot: 'bg-emerald-500' },
  Medium: { bg: 'bg-amber-50 dark:bg-amber-900/10',    text: 'text-amber-600',   border: 'border-amber-100 dark:border-amber-900/20',   dot: 'bg-amber-500'   },
  High:   { bg: 'bg-rose-50 dark:bg-rose-900/10',      text: 'text-rose-600',    border: 'border-rose-100 dark:border-rose-900/20',      dot: 'bg-rose-500'    },
};

const PregnancyCareCard = ({ pregnancyData, patientId, onNavigate }) => {
  const reg = pregnancyData?.registration;

  // Calculate gestational week from LMP
  const getWeekInfo = () => {
    if (!reg?.last_period_date) return null;
    const lmp = new Date(reg.last_period_date);
    const today = new Date();
    const weeks = Math.max(1, Math.min(40, Math.floor((today - lmp) / (7 * 24 * 60 * 60 * 1000))));
    const trimester = weeks <= 12 ? 1 : weeks <= 26 ? 2 : 3;
    const edd = reg.edd ? new Date(reg.edd).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A';
    const daysLeft = reg.edd ? Math.max(0, Math.floor((new Date(reg.edd) - today) / (24 * 60 * 60 * 1000))) : null;
    return { weeks, trimester, edd, daysLeft };
  };

  const weekInfo = getWeekInfo();
  const risk = reg?.risk_level || 'Low';
  const riskStyle = RISK_STYLES[risk] || RISK_STYLES.Low;
  const doctorName = reg?.doctor?.profiles?.full_name || null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card rounded-3xl p-5 border-2 border-violet-100/60 dark:border-violet-900/20"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center text-white shadow-md">
            <Baby size={14} />
          </div>
          Pregnancy Care
        </h3>
        {reg && (
          <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border flex items-center gap-1.5 ${riskStyle.bg} ${riskStyle.text} ${riskStyle.border}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${riskStyle.dot}`} />
            {risk} Risk
          </span>
        )}
      </div>

      {!reg ? (
        /* Not enrolled */
        <div className="flex flex-col items-center py-6 text-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-center mb-3 text-slate-300">
            <Baby size={24} />
          </div>
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Not enrolled in Pregnancy Care</p>
          <p className="text-xs text-slate-400 mt-1">The patient has not registered for the maternity programme.</p>
        </div>
      ) : (
        /* Enrolled — show details */
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            <div className="p-3 rounded-2xl bg-violet-50/60 dark:bg-violet-900/10 border border-violet-100/50 dark:border-violet-900/20 text-center">
              <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Week</p>
              <p className="text-xl font-black text-violet-600 dark:text-violet-400">{weekInfo?.weeks ?? '—'}</p>
            </div>
            <div className="p-3 rounded-2xl bg-pink-50/60 dark:bg-pink-900/10 border border-pink-100/50 dark:border-pink-900/20 text-center">
              <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Trimester</p>
              <p className="text-xl font-black text-pink-500">{weekInfo?.trimester ?? '—'}</p>
            </div>
            <div className="p-3 rounded-2xl bg-teal-50/60 dark:bg-teal-900/10 border border-teal-100/50 dark:border-teal-900/20 text-center">
              <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">EDD</p>
              <p className="text-[11px] font-black text-teal-600 dark:text-teal-400 leading-tight mt-0.5">{weekInfo?.edd ?? 'N/A'}</p>
            </div>
            <div className="p-3 rounded-2xl bg-amber-50/60 dark:bg-amber-900/10 border border-amber-100/50 dark:border-amber-900/20 text-center">
              <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Days Left</p>
              <p className="text-xl font-black text-amber-500">{weekInfo?.daysLeft ?? '—'}</p>
            </div>
          </div>

          {/* Extra info row */}
          <div className="flex flex-wrap items-center gap-3 mb-4 text-xs text-slate-500 dark:text-slate-400">
            {reg.blood_group && (
              <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold">
                🩸 {reg.blood_group}
              </span>
            )}
            {doctorName && (
              <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-semibold">
                👩‍⚕️ {doctorName.startsWith('Dr.') ? doctorName : `Dr. ${doctorName}`}
              </span>
            )}
            {reg.allergies && (
              <span className="px-2 py-0.5 rounded-lg bg-rose-50 dark:bg-rose-900/20 text-rose-600 font-semibold">
                ⚠️ Allergies: {reg.allergies}
              </span>
            )}
          </div>

          <button
            onClick={onNavigate}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-violet-600 to-pink-500 text-white font-black text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-all shadow-lg shadow-violet-500/20"
          >
            <Baby size={16} /> View Full Pregnancy Dashboard <ArrowRight size={15} />
          </button>
        </>
      )}
    </motion.div>
  );
};

const FamilyDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [members, setMembers] = useState([]);
  const [activeEmergencies, setActiveEmergencies] = useState([]);
  const [selectedMember, setSelectedMember] = useState(null);
  const [memberData, setMemberData] = useState(null);
  const [pregnancyData, setPregnancyData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDataLoading, setIsDataLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [addForm, setAddForm] = useState({ email: '', relationship: 'Parent' });

  const fetchActiveEmergencies = async () => {
    try {
      const res = await api.get('/family/active-emergencies');
      const acknowledged = JSON.parse(localStorage.getItem('acknowledged_emergencies') || '[]');
      const filtered = (res.data.emergencies || []).filter(e => !acknowledged.includes(e.id));
      setActiveEmergencies(filtered);
    } catch (err) {
      console.error('Failed to load emergencies', err);
    }
  };

  const handleMemberSelect = async (member) => {
    if (member.status !== 'active') {
      toast.error('Link is pending patient approval');
      return;
    }
    setSelectedMember(member);
    setPregnancyData(null);
    setIsDataLoading(true);
    try {
      const [patientRes, pregnancyRes] = await Promise.allSettled([
        api.get(`/family/patient-data/${member.patient_id}`),
        api.get(`/pregnancy/family-data/${member.patient_id}`)
      ]);
      if (patientRes.status === 'fulfilled') setMemberData(patientRes.value.data);
      else toast.error('Failed to load patient data');
      if (pregnancyRes.status === 'fulfilled' && pregnancyRes.value.data?.success) {
        setPregnancyData(pregnancyRes.value.data);
      }
    } catch (err) {
      toast.error('Failed to load patient data');
    } finally {
      setIsDataLoading(false);
    }
  };

  const fetchMembers = async () => {
    try {
      const res = await api.get('/family/members');
      const list = res.data.members || [];
      setMembers(list);
      
      // Auto-select member from ?patient= query param or first active member
      const active = list.filter(m => m.status === 'active');
      const requestedId = new URLSearchParams(window.location.search).get('patient');
      const preferred = requestedId ? active.find(m => m.patient_id === requestedId) : null;
      if (active.length > 0 && !selectedMember) {
        handleMemberSelect(preferred || active[0]);
      }
    } catch (err) {
      toast.error('Failed to load family members');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
    fetchActiveEmergencies();
    const interval = setInterval(fetchActiveEmergencies, 15000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!selectedMember) return;

    // Subscribe via Supabase Realtime to patient's prescriptions
    const channel = supabase
      .channel(`family-rx-${selectedMember.patient_id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'prescriptions',
        filter: `patient_id=eq.${selectedMember.patient_id}`
      }, async () => {
        // Reload patient data in real-time
        try {
          const res = await api.get(`/family/patient-data/${selectedMember.patient_id}`);
          setMemberData(res.data);
          toast.success('Patient prescriptions updated in real-time! 💊');
        } catch (err) {
          console.error('Failed to reload patient data on real-time update', err);
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedMember]);

  const handleAddMember = async (e) => {
    e.preventDefault();
    try {
      await api.post('/family/link-request', {
        patient_email: addForm.email,
        relationship: addForm.relationship
      });
      toast.success('Link request sent to patient');
      setShowAddModal(false);
      setAddForm({ email: '', relationship: 'Parent' });
      fetchMembers();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send request');
    }
  };

  // Variants for animations
  const container = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest mb-1">
            <ShinyText text="Connected Care Monitoring" speed={3.5} color="#94a3b8" shineColor="#3b82f6" />
          </p>
          <div className="flex items-center gap-3">
            <Users className="text-blue-500 shrink-0" size={30} />
            <BlurText
              text="Family Care Dashboard"
              trigger="load"
              animateBy="words"
              delay={45}
              stepDuration={0.22}
              className="text-3xl font-black text-slate-900 dark:text-white"
            />
          </div>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Monitor and manage the health of your loved ones in one place.</p>
        </div>
        <Magnet padding={30} magnetStrength={2.5}>
          <button 
            onClick={() => setShowAddModal(true)}
            className="btn-primary flex items-center justify-center gap-2 px-6 py-3 shadow-lg shadow-blue-500/20"
          >
            <UserPlus size={18} /> Link Family Member
          </button>
        </Magnet>
      </div>

      {/* Emergency Banner */}
      <AnimatePresence>
        {activeEmergencies.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="p-1 rounded-[2rem] bg-gradient-to-r from-rose-500 via-rose-600 to-rose-500 shadow-xl shadow-rose-500/20"
          >
            <div className="bg-white dark:bg-slate-900 rounded-[1.9rem] p-6 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-6 text-center md:text-left flex-1">
                <div className="w-16 h-16 rounded-3xl bg-rose-50 dark:bg-rose-900/20 flex items-center justify-center text-rose-500 shrink-0 relative">
                  <div className="absolute inset-0 rounded-3xl bg-rose-500/20 animate-ping"></div>
                  <ShieldAlert size={32} className="relative z-10" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white leading-tight">Emergency SOS Active</h2>
                  <p className="text-slate-500 dark:text-slate-400 font-medium">
                    {activeEmergencies[0].patient?.full_name} is in an emergency at {activeEmergencies[0].address}.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 w-full md:w-auto">
                <button 
                  onClick={() => {
                    const acknowledged = JSON.parse(localStorage.getItem('acknowledged_emergencies') || '[]');
                    localStorage.setItem('acknowledged_emergencies', JSON.stringify([...new Set([...acknowledged, activeEmergencies[0].id])]));
                    handleMemberSelect(members.find(m => m.patient_id === activeEmergencies[0].patient_id));
                    setActiveEmergencies([]);
                  }}
                  className="flex-1 md:flex-none px-8 py-3.5 bg-rose-500 hover:bg-rose-600 text-white font-black rounded-2xl transition-all shadow-lg shadow-rose-500/30 flex items-center justify-center gap-2"
                >
                  View Live Status
                </button>
                <a 
                  href={`tel:${activeEmergencies[0].patient?.phone}`}
                  className="p-3.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-2xl hover:bg-slate-200 transition-all"
                >
                  <Phone size={20} />
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Member List */}
        <div className="lg:col-span-4 space-y-4">
          <div className="glass-card rounded-2xl p-4">
            <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <Users size={18} className="text-blue-500" /> Linked Members
            </h3>
            
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2].map(i => <div key={i} className="h-20 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />)}
              </div>
            ) : members.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Users size={24} className="text-slate-300" />
                </div>
                <p className="text-sm text-slate-500">No family members linked yet.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {members.map((member) => (
                  <button
                    key={member.id}
                    onClick={() => handleMemberSelect(member)}
                    className={`w-full text-left p-4 rounded-2xl border-2 transition-all duration-200 group ${
                      selectedMember?.id === member.id 
                      ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-900/10' 
                      : 'border-transparent bg-white dark:bg-slate-900/50 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="relative">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-lg shadow">
                          {member.patient?.full_name?.substring(0, 1)}
                        </div>
                        {member.status === 'active' && (
                          <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 border-2 border-white dark:border-slate-900 rounded-full flex items-center justify-center">
                            <CheckCircle2 size={12} className="text-white" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-slate-900 dark:text-white truncate">{member.patient?.full_name}</h4>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 font-bold uppercase">{member.relationship}</span>
                          {member.status === 'pending' && <span className="text-[10px] text-amber-500 font-bold uppercase animate-pulse">Pending</span>}
                        </div>
                      </div>
                      <ChevronRight size={18} className={`text-slate-300 group-hover:text-blue-500 transition-colors ${selectedMember?.id === member.id ? 'rotate-90 text-blue-500' : ''}`} />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quick Stats / Info */}
          <div className="glass-card rounded-2xl p-5 bg-gradient-to-br from-blue-600 to-indigo-700 text-white overflow-hidden relative">
            <div className="relative z-10">
              <h4 className="font-bold mb-2">Family Care Info</h4>
              <p className="text-xs text-blue-100 leading-relaxed">
                As a family member, you can monitor vitals, track appointments, and view medical reports for linked patients once they approve your request.
              </p>
            </div>
            <Users size={80} className="absolute -bottom-4 -right-4 text-white/10 rotate-12" />
          </div>
        </div>

        {/* Right Column: Member Details */}
        <div className="lg:col-span-8">
          <AnimatePresence mode="wait">
            {!selectedMember ? (
              <motion.div 
                key="empty"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="glass-card rounded-3xl h-full min-h-[500px] flex flex-col items-center justify-center p-8 text-center"
              >
                <div className="w-24 h-24 bg-blue-50 dark:bg-blue-900/20 rounded-full flex items-center justify-center mb-6">
                  <Heart size={40} className="text-blue-500 animate-pulse" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No Family Member Selected</h3>
                <p className="text-slate-500 dark:text-slate-400 max-w-sm">
                  Select a linked family member from the list to view their real-time health data and manage their care.
                </p>
              </motion.div>
            ) : isDataLoading ? (
              <motion.div 
                key="loading"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="glass-card rounded-3xl h-full min-h-[500px] flex flex-col items-center justify-center p-8"
              >
                <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mb-4" />
                <p className="text-slate-500">Loading health data...</p>
              </motion.div>
            ) : (
              <motion.div 
                key="content"
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
                className="space-y-6"
              >
                {/* Member Header Info */}
                <div className="glass-card rounded-3xl p-6 flex flex-col md:flex-row items-center gap-6">
                  <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-black text-3xl shadow-xl shadow-blue-500/20">
                    {selectedMember.patient?.full_name?.substring(0, 1)}
                  </div>
                  <div className="flex-1 text-center md:text-left">
                    <div className="flex flex-col md:flex-row md:items-center gap-2 mb-2">
                      <h2 className="text-2xl font-black text-slate-900 dark:text-white">{selectedMember.patient?.full_name}</h2>
                      <span className="badge badge-blue">{selectedMember.relationship}</span>
                      <button 
                        onClick={() => setShowProfileModal(true)}
                        className="md:ml-auto text-xs font-bold text-blue-500 hover:text-blue-600 uppercase tracking-wider"
                      >
                        View Full Profile
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
                      <div className="text-center md:text-left">
                        <p className="text-[10px] uppercase font-bold text-slate-400 mb-0.5">Blood Group</p>
                        <p className="font-bold text-slate-700 dark:text-slate-200">{selectedMember.patient?.blood_group || 'N/A'}</p>
                      </div>
                      <div className="text-center md:text-left">
                        <p className="text-[10px] uppercase font-bold text-slate-400 mb-0.5">Health Score</p>
                        <div className="flex items-center justify-center md:justify-start gap-1.5">
                          <span className={`w-2 h-2 rounded-full ${selectedMember.patient?.health_score > 70 ? 'bg-green-500' : 'bg-amber-500'}`} />
                          <p className="font-bold text-slate-700 dark:text-slate-200">{selectedMember.patient?.health_score || 85}%</p>
                        </div>
                      </div>
                      <div className="text-center md:text-left">
                        <p className="text-[10px] uppercase font-bold text-slate-400 mb-0.5">Status</p>
                        <p className="font-bold text-blue-500">{selectedMember.patient?.health_status || 'Stable'}</p>
                      </div>
                      <div className="text-center md:text-left">
                        <p className="text-[10px] uppercase font-bold text-slate-400 mb-0.5">Access</p>
                        <p className="font-bold text-slate-700 dark:text-slate-200 capitalize">{selectedMember.access_level}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Health Monitoring Sections */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Latest Vitals */}
                  <div className="glass-card rounded-3xl p-5">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Activity className="text-rose-500" size={18} /> Recent Vitals
                      </h3>
                      <button className="text-[10px] font-bold text-blue-500 uppercase tracking-wider">History</button>
                    </div>
                    {memberData?.vitals?.length > 0 ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50">
                            <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Blood Pressure</p>
                            <p className="text-lg font-black text-slate-800 dark:text-white">
                              {memberData.vitals[0].bp_systolic}/{memberData.vitals[0].bp_diastolic} <span className="text-xs font-normal text-slate-400">mmHg</span>
                            </p>
                          </div>
                          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50">
                            <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Heart Rate</p>
                            <p className="text-lg font-black text-slate-800 dark:text-white">
                              {memberData.vitals[0].pulse} <span className="text-xs font-normal text-slate-400">BPM</span>
                            </p>
                          </div>
                        </div>
                        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50 flex items-center justify-between">
                          <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Oxygen (SpO2)</p>
                            <p className="text-lg font-black text-slate-800 dark:text-white">{memberData.vitals[0].spo2}%</p>
                          </div>
                          <div className={`px-2 py-1 rounded-lg text-[10px] font-bold ${memberData.vitals[0].spo2 > 94 ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                            {memberData.vitals[0].spo2 > 94 ? 'OPTIMAL' : 'LOW'}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-6 text-sm text-slate-400 italic">No recent vitals recorded.</div>
                    )}
                  </div>

                  {/* Upcoming Appointments */}
                  <div className="glass-card rounded-3xl p-5">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Calendar className="text-violet-500" size={18} /> Appointments
                      </h3>
                      <button className="text-[10px] font-bold text-blue-500 uppercase tracking-wider">Book New</button>
                    </div>
                    {memberData?.appointments?.length > 0 ? (
                      <div className="space-y-3">
                        {memberData.appointments.slice(0, 2).map((apt) => (
                          <div key={apt.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50 flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center text-violet-600 dark:text-violet-400">
                              <Calendar size={18} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                {apt.doctor?.profiles?.full_name?.startsWith('Dr.')
                                  ? apt.doctor.profiles.full_name
                                  : `Dr. ${apt.doctor?.profiles?.full_name || 'Doctor'}`}
                              </p>
                              <p className="text-[10px] text-slate-500 flex items-center gap-1">
                                <Clock size={10} /> {new Date(apt.scheduled_at).toLocaleDateString()} at {new Date(apt.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-100 text-violet-600 font-bold uppercase">{apt.type}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-6 text-sm text-slate-400 italic">No upcoming appointments.</div>
                    )}
                  </div>
                </div>

                {/* Medical Reports & Prescriptions */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Latest Reports */}
                  <div className="glass-card rounded-3xl p-5">
                    <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                      <FileText className="text-teal-500" size={18} /> Lab Reports
                    </h3>
                    {memberData?.reports?.length > 0 ? (
                      <div className="space-y-3">
                        {memberData.reports.slice(0, 3).map((report) => (
                          <div 
                            key={report.id} 
                            onClick={() => navigate('/family/reports')}
                            className="flex items-center justify-between p-3 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-900/20 flex items-center justify-center text-teal-600">
                                <FileText size={14} />
                              </div>
                              <div>
                                <p className="text-xs font-bold text-slate-900 dark:text-white">{report.title}</p>
                                <p className="text-[10px] text-slate-400">{new Date(report.report_date).toLocaleDateString()}</p>
                              </div>
                            </div>
                            <button 
                              onClick={() => navigate('/family/reports')}
                              className="p-2 rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-400 hover:text-blue-500 transition-all"
                            >
                              <ArrowUpRight size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-6 text-sm text-slate-400 italic">No reports available.</div>
                    )}
                  </div>

                  {/* Active Prescriptions */}
                  <div className="glass-card rounded-3xl p-5">
                    <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                      <AlertCircle className="text-amber-500" size={18} /> Prescriptions
                    </h3>
                    {memberData?.prescriptions?.length > 0 ? (
                      <div className="space-y-3">
                        {memberData.prescriptions.slice(0, 3).map((rx) => (
                          <div 
                            key={rx.id} 
                            onClick={() => navigate('/family/prescriptions')}
                            className="p-3 rounded-2xl bg-amber-50/30 dark:bg-amber-900/10 border border-amber-100/50 dark:border-amber-900/20 hover:bg-amber-100/30 dark:hover:bg-amber-900/30 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center justify-between mb-1.5">
                              <p className="text-[10px] font-black text-amber-600 uppercase">{rx.diagnosis}</p>
                              <p className="text-[10px] text-slate-400">{new Date(rx.issued_at).toLocaleDateString()}</p>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {rx.medicines?.map((m, i) => (
                                <span key={i} className="text-[9px] px-2 py-0.5 bg-white dark:bg-slate-800 rounded-md border border-amber-100 dark:border-amber-900/30 text-slate-600 dark:text-slate-300">
                                  {m.name}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-6 text-sm text-slate-400 italic">No active prescriptions.</div>
                    )}
                  </div>
                </div>

                {/* ── Pregnancy Care Card ── */}
                <PregnancyCareCard
                  pregnancyData={pregnancyData}
                  patientId={selectedMember.patient_id}
                  onNavigate={() => navigate(`/family/pregnancy/${selectedMember.patient_id}`)}
                />

              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Profile Modal */}
      <AnimatePresence>
        {showProfileModal && memberData?.profile && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
              className="glass-card rounded-3xl w-full max-w-lg p-6 relative shadow-2xl shadow-blue-500/10 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <User className="text-blue-500" size={24} /> Patient Profile
                </h2>
                <button 
                  onClick={() => setShowProfileModal(false)}
                  className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-6">
                <div className="flex items-center gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-black text-2xl shadow-xl shadow-blue-500/20">
                    {memberData.profile.full_name?.substring(0, 1)}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white">{memberData.profile.full_name}</h3>
                    <p className="text-sm text-slate-500">{memberData.profile.email}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Phone Number</label>
                    <p className="font-bold text-slate-800 dark:text-slate-200">{memberData.profile.phone || 'Not provided'}</p>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Date of Birth</label>
                    <p className="font-bold text-slate-800 dark:text-slate-200">
                      {memberData.profile.date_of_birth ? new Date(memberData.profile.date_of_birth).toLocaleDateString() : 'Not provided'}
                    </p>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Gender</label>
                    <p className="font-bold text-slate-800 dark:text-slate-200">{memberData.profile.gender || 'Not provided'}</p>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Blood Group</label>
                    <p className="font-bold text-slate-800 dark:text-slate-200">{memberData.profile.blood_group || 'Not provided'}</p>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Address</label>
                    <p className="font-bold text-slate-800 dark:text-slate-200">{memberData.profile.address || 'Not provided'}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Member Modal */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
              className="glass-card rounded-3xl w-full max-w-md p-6 relative shadow-2xl shadow-blue-500/10"
            >
              <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-1 flex items-center gap-2">
                <UserPlus className="text-blue-500" size={24} /> Link Family Member
              </h2>
              <p className="text-sm text-slate-500 mb-6">Enter the patient's registered email to send a care link request.</p>

              <form onSubmit={handleAddMember} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5 ml-1">Patient Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input 
                      type="email" 
                      required
                      placeholder="patient@example.com"
                      value={addForm.email}
                      onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                      className="w-full pl-10 pr-4 py-3 rounded-2xl border-2 border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-blue-500 outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5 ml-1">Your Relationship</label>
                  <select
                    value={addForm.relationship}
                    onChange={(e) => setAddForm({ ...addForm, relationship: e.target.value })}
                    className="w-full px-4 py-3 rounded-2xl border-2 border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-blue-500 outline-none transition-all"
                  >
                    <option value="Parent">Parent</option>
                    <option value="Spouse">Spouse</option>
                    <option value="Child">Child</option>
                    <option value="Sibling">Sibling</option>
                    <option value="Guardian">Guardian</option>
                  </select>
                </div>

                <div className="bg-blue-50 dark:bg-blue-900/10 p-4 rounded-2xl flex gap-3 border border-blue-100 dark:border-blue-900/20">
                  <ShieldCheck className="text-blue-500 shrink-0" size={20} />
                  <p className="text-xs text-blue-600 dark:text-blue-400 leading-relaxed">
                    Privacy Note: The patient will receive a notification and must approve your request before you can see their health data.
                  </p>
                </div>

                <div className="flex gap-3 pt-2">
                  <button 
                    type="button" 
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 py-3 font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-[2] btn-primary py-3 flex items-center justify-center gap-2"
                  >
                    Send Request <ArrowRight size={16} />
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FamilyDashboard;
