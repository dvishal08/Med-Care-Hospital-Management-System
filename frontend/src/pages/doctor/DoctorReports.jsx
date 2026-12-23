import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Download, Eye, Search, Calendar, ChevronDown, CheckCircle2, Plus, X, Share2, Filter, HardDrive, TestTube, Stethoscope, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/axios';
import { BlurText, ShinyText } from '../../components/reactbits/MedcareModulePrimitives';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

const DoctorReports = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState('');
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('All');
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [expanded, setExpanded] = useState(null);

  const types = ['All', 'Lab Result', 'Imaging', 'Consultation'];

  useEffect(() => {
    const fetchPatients = async () => {
      try {
        const res = await api.get('/patients');
        setPatients(res.data.patients || []);
      } catch (err) {
        console.error(err);
        toast.error('Failed to load patients');
      }
    };
    fetchPatients();
  }, []);

  useEffect(() => {
    const fetchReports = async () => {
      setLoading(true);
      try {
        const url = selectedPatient ? `/reports?patient_id=${selectedPatient}` : '/reports';
        const res = await api.get(url);
        setReports(res.data.reports || []);
      } catch (err) {
        console.error(err);
        toast.error('Failed to load reports');
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, [selectedPatient]);

  const filtered = reports.filter(r => {
    const matchesSearch = !search || 
      r.title.toLowerCase().includes(search.toLowerCase()) ||
      r.patient?.full_name?.toLowerCase().includes(search.toLowerCase());
      
    const matchesType = filterType === 'All' || r.type === filterType;
    
    return matchesSearch && matchesType;
  });

  const getIconForType = (type) => {
    switch(type) {
      case 'Lab Result': return <TestTube size={16} className="text-pink-500" />;
      case 'Imaging': return <HardDrive size={16} className="text-amber-500" />;
      case 'Consultation': return <Stethoscope size={16} className="text-emerald-500" />;
      default: return <FileText size={16} className="text-blue-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest mb-1">
            <ShinyText text="Diagnostic Archive" speed={3.5} color="#94a3b8" shineColor="#0ea5e9" />
          </p>
          <BlurText
            text="Patient Medical Reports"
            trigger="load"
            animateBy="words"
            delay={45}
            stepDuration={0.22}
            className="text-2xl font-black text-slate-900 dark:text-white mb-1"
          />
          <p className="text-sm text-slate-500 dark:text-slate-400">View and manage medical reports for your patients.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Patient Selector */}
          <div className="relative">
            <select
              value={selectedPatient}
              onChange={e => setSelectedPatient(e.target.value)}
              className="input-field py-2 text-sm pl-3 pr-8"
            >
              <option value="">All My Reports</option>
              {patients.map(p => (
                <option key={p.id} value={p.id}>{p.profiles?.full_name || 'Unknown'}</option>
              ))}
            </select>
          </div>

          {/* Search */}
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input 
              type="text" 
              placeholder="Search reports..." 
              value={search} 
              onChange={e => setSearch(e.target.value)} 
              className="input-field pl-9 pr-8 py-2 w-48 text-sm" 
            />
            {search && (
              <button 
                onClick={() => setSearch('')} 
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Filter */}
          <div className="relative">
            <button 
              onClick={() => setShowFilterDropdown(!showFilterDropdown)}
              className="btn-secondary py-2 text-sm flex items-center gap-2"
            >
              <Filter size={14} /> {filterType}
            </button>
            {showFilterDropdown && (
              <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-100 dark:border-slate-800 z-50 overflow-hidden">
                {types.map(t => (
                  <button
                    key={t}
                    onClick={() => {
                      setFilterType(t);
                      setShowFilterDropdown(false);
                    }}
                    className={`w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors ${filterType === t ? 'font-bold text-violet-600 bg-violet-50/50 dark:bg-violet-900/20' : 'text-slate-700 dark:text-slate-300'}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Reports List */}
      <motion.div variants={container} initial="hidden" animate="show" className="space-y-4">
        {filtered.map(report => (
          <motion.div key={report.id} variants={item}>
            <div className="glass-card rounded-2xl overflow-hidden">
              {/* Card Header */}
              <button
                onClick={() => setExpanded(expanded === report.id ? null : report.id)}
                className="w-full flex items-center gap-4 p-5 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
              >
                {/* Icon */}
                <div className="w-12 h-12 rounded-xl flex items-center justify-center shadow shrink-0 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
                  {getIconForType(report.type)}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0 text-left">
                  <div className="flex flex-wrap items-center gap-2 mb-0.5">
                    <h3 className="font-bold text-slate-900 dark:text-white">{report.title}</h3>
                    <span className="badge-green">{report.status || 'Final'}</span>
                  </div>
                  <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                    Patient: {report.patient?.full_name || 'Unknown'} · {report.type} · {new Date(report.report_date || report.created_at).toLocaleDateString()}
                  </p>
                </div>

                {/* Arrow */}
                <div className="flex items-center gap-3 shrink-0">
                  <ChevronDown
                    size={18}
                    className={`text-slate-400 transition-transform duration-300 ${expanded === report.id ? 'rotate-180' : ''}`}
                  />
                </div>
              </button>

              {/* Expanded: Details */}
              {expanded === report.id && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="border-t border-slate-100 dark:border-slate-800"
                >
                  <div className="p-5 space-y-4">
                    {/* Summary */}
                    <div>
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Summary / Notes</h4>
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                        <p className="text-sm text-slate-700 dark:text-slate-200">{report.notes || 'No notes available.'}</p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-2">
                      <button className="btn-primary flex-1 py-2.5 text-sm justify-center">
                        <Download size={14} /> Download PDF
                      </button>
                      <button className="btn-secondary flex-1 py-2.5 text-sm justify-center">
                        <Eye size={14} /> Full View
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          </motion.div>
        ))}

        {filtered.length === 0 && !loading && (
          <div className="glass-card rounded-2xl py-14 text-center">
            <FileText size={40} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
            <h3 className="font-bold text-slate-600 dark:text-slate-400">No reports found</h3>
            <p className="text-sm text-slate-400 mt-1">Try adjusting your search or filter.</p>
          </div>
        )}

        {loading && (
          <div className="text-center py-10 text-slate-500">Loading reports...</div>
        )}
      </motion.div>
    </div>
  );
};

export default DoctorReports;
