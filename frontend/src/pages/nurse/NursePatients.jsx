import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../lib/axios';
import { Users, Search, Activity, Droplet, ArrowRight, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { BlurText, ShinyText } from '../../components/reactbits/MedcareModulePrimitives';

const c = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const it = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } };

const NursePatients = () => {
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [vitalsHistory, setVitalsHistory] = useState([]);
  const [showVitalsModal, setShowVitalsModal] = useState(false);

  useEffect(() => {
    api.get('/nurse/patients').then(res => setPatients(res.data.patients || []));
  }, []);

  const fetchVitalsHistory = async (patient) => {
    setSelectedPatient(patient);
    try {
      const res = await api.get(`/vitals/${patient.id}`);
      setVitalsHistory(res.data.vitals || []);
      setShowVitalsModal(true);
    } catch (err) {
      toast.error('Failed to load vitals history');
    }
  };

  const filteredPatients = patients.filter(p => p.full_name?.toLowerCase().includes(search.toLowerCase()));

  return (
    <motion.div variants={c} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <motion.div variants={it} className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <p className="text-sm font-semibold mb-1 uppercase tracking-wider">
            <ShinyText text="Ward Management" speed={3.5} color="#94a3b8" shineColor="#f43f5e" />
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
      <motion.div variants={it} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredPatients.map((p, idx) => (
          <div key={p.id || idx} className="glass-card rounded-2xl p-5 hover:-translate-y-1 hover:shadow-lg transition-all duration-300 border-t-4" style={{ borderTopColor: '#e11d48' }}>
            <div className="flex justify-between items-start mb-4">
              <div className="flex gap-3 items-center">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-sm bg-rose-500">
                  {p.full_name?.substring(0, 2)?.toUpperCase() || 'PT'}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-lg">{p.full_name}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1"><Users size={12}/> Wing B</p>
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-700">
                <p className="text-[10px] uppercase font-bold text-slate-400 mb-0.5">Blood Group</p>
                <p className="text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                  <Droplet size={14} className="text-rose-500"/> {p.blood_group || 'Unknown'}
                </p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-700">
                <p className="text-[10px] uppercase font-bold text-slate-400 mb-0.5">Status</p>
                <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <Activity size={14} /> Stable
                </p>
              </div>
            </div>

            <button onClick={() => fetchVitalsHistory(p)} className="w-full btn-secondary py-2 text-sm flex justify-center items-center gap-2">
              View Vitals History <ArrowRight size={14} />
            </button>
          </div>
        ))}
        {filteredPatients.length === 0 && (
          <div className="col-span-full py-10 text-center text-slate-500">
            No patients found matching "{search}".
          </div>
        )}
      </motion.div>

      {/* Vitals History Modal */}
      <AnimatePresence>
        {showVitalsModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="glass-card rounded-2xl w-full max-w-2xl p-6 relative max-h-[90vh] flex flex-col">
              <button onClick={() => setShowVitalsModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"><X size={20} /></button>
              
              <h2 className="text-xl font-bold mb-1 text-slate-900 dark:text-white">Vitals History</h2>
              <p className="text-sm text-slate-500 mb-6">Patient: {selectedPatient?.full_name}</p>
              
              <div className="overflow-y-auto flex-1 pr-2">
                {vitalsHistory.length === 0 ? (
                  <p className="text-center py-8 text-slate-500">No vitals recorded for this patient yet.</p>
                ) : (
                  <div className="space-y-3">
                    {vitalsHistory.map((v, i) => (
                      <div key={i} className="bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-700/50 rounded-xl p-4 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
                        <div>
                          <p className="text-xs font-bold text-slate-400 mb-2">
                            {new Date(v.recorded_at).toLocaleDateString()} at {new Date(v.recorded_at).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}
                          </p>
                          <div className="flex flex-wrap gap-4 text-sm font-semibold text-slate-700 dark:text-slate-200">
                            <span className="flex items-center gap-1.5"><Activity size={14} className="text-rose-500"/> {v.pulse} bpm</span>
                            <span className="flex items-center gap-1.5"><Droplet size={14} className="text-rose-500"/> {v.bp_systolic}/{v.bp_diastolic} mmHg</span>
                            <span className="flex items-center gap-1.5">🌡️ {v.temperature}°F</span>
                            <span className="flex items-center gap-1.5">💨 {v.spo2}% SpO2</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default NursePatients;
