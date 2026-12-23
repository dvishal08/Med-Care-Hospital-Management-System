import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../../lib/axios';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { FileText, Download, Eye, Pill, Search, Calendar, CheckCircle2, Plus, X, ChevronDown } from 'lucide-react';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ModuleHeader, StatCountUp, ThemedSpotlightCard, ModuleReveal, Magnet } from '../../components/reactbits/MedcareModulePrimitives';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

const Prescriptions = () => {
  const { user } = useAuthStore();
  const [expanded, setExpanded] = useState(1);
  const [search, setSearch] = useState('');
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showRefillModal, setShowRefillModal] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [refillMessage, setRefillMessage] = useState('');
  const [viewingRx, setViewingRx] = useState(null);

  const fetchRx = async () => {
    try {
      const res = await api.get('/prescriptions');
      setPrescriptions(res.data.prescriptions || []);
    } catch (err) {
      console.error('Failed to load prescriptions', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestRefill = async (rx) => {
    try {
      await api.post('/notifications', {
        user_id: rx.doctor_id,
        title: '💊 Prescription Refill Request',
        message: `Patient ${user?.full_name} is requesting a refill for ${rx.diagnosis || 'prescription'} (ID: RX-${rx.id}). Issued on ${new Date(rx.issued_at).toLocaleDateString()}.`,
        type: 'info',
        metadata: { rx_id: rx.id, type: 'refill_request', patient_name: user?.full_name }
      });
      toast.success('Refill request sent to the doctor!');
    } catch (err) {
      console.error('Failed to send refill request', err);
      toast.error('Failed to send refill request');
    }
  };

  useEffect(() => {
    fetchRx();

    // Poll every 5 seconds
    const pollInterval = setInterval(fetchRx, 5000);

    // Subscribe via Supabase Realtime
    const channel = supabase
      .channel(`patient-rx-${user?.id}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'prescriptions',
        filter: `patient_id=eq.${user?.id}`
      }, async () => {
        fetchRx();
        toast.success('New prescription issued! 💊');
      })
      .subscribe();

    return () => {
      clearInterval(pollInterval);
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  const filtered = prescriptions.filter(r => {
    const dateStr = new Date(r.issued_at).toLocaleDateString();
    const isoStr = new Date(r.issued_at).toISOString().split('T')[0];
    return !search || 
      r.doctor?.profiles?.full_name?.toLowerCase().includes(search.toLowerCase()) || 
      r.diagnosis?.toLowerCase().includes(search.toLowerCase()) ||
      r.medicines?.some(m => m.name?.toLowerCase().includes(search.toLowerCase())) ||
      dateStr.includes(search) ||
      isoStr.includes(search);
  });

  const uniqueDoctors = Array.from(
    new Map(
      prescriptions
        .map(r => r.doctor)
        .filter(Boolean)
        .map(d => [d.id, d])
    ).values()
  );

  const handleTopRefillSubmit = async () => {
    if (!selectedDoctor) {
      toast.error('Please select a doctor');
      return;
    }
    try {
      await api.post('/notifications', {
        user_id: selectedDoctor,
        title: '💊 General Refill Inquiry',
        message: refillMessage || `Patient ${user?.full_name} is inquiring about a prescription refill.`,
        type: 'info',
        metadata: { type: 'refill_inquiry', patient_name: user?.full_name }
      });
      toast.success('Refill inquiry sent to the doctor!');
      setShowRefillModal(false);
      setSelectedDoctor('');
      setRefillMessage('');
    } catch (err) {
      console.error('Failed to send refill request', err);
      toast.error('Failed to send refill request');
    }
  };

  const handleDownloadPDF = (rx) => {
    try {
      const doc = new jsPDF();
      
      // Header
      doc.setFontSize(22);
      doc.setTextColor(30, 41, 59); // slate-800
      doc.text('MEDCARE HOSPITAL', 105, 20, { align: 'center' });
      
      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139); // slate-500
      doc.text('Digital Healthcare Services | www.medcare.com', 105, 27, { align: 'center' });
      
      doc.setDrawColor(226, 232, 240); // slate-200
      doc.line(20, 35, 190, 35);
      
      // Doctor & Patient Info
      doc.setFontSize(11);
      doc.setTextColor(71, 85, 105); // slate-600
      
      doc.setFont(undefined, 'bold');
      doc.text('Doctor Information:', 20, 45);
      doc.setFont(undefined, 'normal');
      doc.text(`${rx.doctor?.profiles?.full_name}`, 20, 50);
      doc.setFontSize(9);
      doc.text(`${rx.doctor?.specialty}`, 20, 54);
      
      doc.setFontSize(11);
      doc.setFont(undefined, 'bold');
      doc.text('Patient Information:', 90, 45);
      doc.setFont(undefined, 'normal');
      doc.text(`${user?.full_name || 'Patient'}`, 90, 50);
      doc.setFontSize(9);
      doc.text(`Email: ${user?.email || 'N/A'}`, 90, 54);
      
      doc.setFontSize(11);
      doc.setFont(undefined, 'bold');
      doc.text('Prescription Details:', 150, 45);
      doc.setFont(undefined, 'normal');
      doc.text(`ID: RX-${rx.id}`, 150, 50);
      doc.text(`Date: ${new Date(rx.issued_at).toLocaleDateString()}`, 150, 54);
      
      doc.line(20, 62, 190, 62);
      
      // Diagnosis
      doc.setFontSize(12);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(59, 130, 246); // blue-500
      doc.text('Diagnosis:', 20, 72);
      doc.setFont(undefined, 'normal');
      doc.setTextColor(30, 41, 59);
      doc.text(rx.diagnosis || 'General Checkup', 45, 72);
      
      if (rx.notes) {
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text(`Clinical Notes: ${rx.notes}`, 20, 78, { maxWidth: 170 });
      }
      
      // Medicines Table
      const tableData = (rx.medicines || []).map(m => [
        m.name,
        m.dosage,
        m.frequency,
        `${m.duration} days`,
        m.notes || '-'
      ]);
      
      autoTable(doc, {
        startY: rx.notes ? 85 : 80,
        head: [['Medicine', 'Dosage', 'Frequency', 'Duration', 'Notes']],
        body: tableData,
        theme: 'striped',
        headStyles: { fillColor: [59, 130, 246], textColor: [255, 255, 255], fontStyle: 'bold' },
        styles: { fontSize: 9, cellPadding: 4 },
        columnStyles: {
          0: { fontStyle: 'bold', cellWidth: 50 },
          4: { cellWidth: 'auto' }
        }
      });
      
      // Footer
      const finalY = doc.lastAutoTable?.finalY || 100;
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184); // slate-400
      doc.text('This is a computer-generated medical record and does not require a physical signature.', 105, finalY + 20, { align: 'center' });
      doc.text('Powered by Medcare Digital Health System', 105, finalY + 25, { align: 'center' });
      
      doc.save(`Prescription_RX-${rx.id}.pdf`);
      toast.success('Prescription downloaded successfully!');
    } catch (err) {
      console.error('PDF Generation Error:', err);
      toast.error('Failed to generate PDF. Please try again.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <ModuleHeader
        badge="Pharmacy & Rx"
        title="Prescriptions"
        subtitle="Your complete medication history and active prescriptions."
        rightContent={
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input type="text" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} className="input-field pl-9 pr-8 py-2 w-48 text-sm" />
              {search && (
                <button 
                  onClick={() => setSearch('')} 
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X size={14} />
                </button>
              )}
            </div>
            <Magnet padding={30} magnetStrength={2.5}>
              <button onClick={() => setShowRefillModal(true)} className="btn-secondary py-2 text-sm"><Plus size={14} /> Request Refill</button>
            </Magnet>
          </div>
        }
      />

      {/* Summary Stats */}
      <ModuleReveal delay={0.05}>
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Prescriptions', value: prescriptions.length, color: 'text-primary-600 dark:text-primary-400', bg: 'bg-primary-50 dark:bg-primary-900/20' },
          { label: 'Active Medicines', value: prescriptions.reduce((acc, r) => acc + (r.medicines?.length || 0), 0), color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
          { label: 'Refills Due', value: 0, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-900/20' },
        ].map(s => (
          <ThemedSpotlightCard key={s.label} spotlightColor="rgba(16, 185, 129, 0.14)" className={`rounded-2xl p-4 text-center ${s.bg}`}>
            <p className={`text-3xl font-black ${s.color} mb-1`}><StatCountUp value={s.value} /></p>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{s.label}</p>
          </ThemedSpotlightCard>
        ))}
      </div>
      </ModuleReveal>

      {/* Prescription Accordion Cards */}
      <motion.div variants={container} initial="hidden" animate="show" className="space-y-4">
        {filtered.map(rx => (
          <motion.div key={rx.id} variants={item}>
            <div className="glass-card rounded-2xl overflow-hidden">
              {/* Card Header */}
              <button
                onClick={() => setExpanded(expanded === rx.id ? null : rx.id)}
                className="w-full flex items-center gap-4 p-5 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
              >
                {/* Avatar */}
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow shrink-0 bg-primary-500"
                >
                  {rx.doctor?.profiles?.full_name?.substring(0,2) || 'DR'}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0 text-left">
                  <div className="flex flex-wrap items-center gap-2 mb-0.5">
                    <h3 className="font-bold text-slate-900 dark:text-white">{rx.doctor?.profiles?.full_name}</h3>
                    <span className="badge badge-blue">
                      <FileText size={10} /> RX-{rx.id}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{rx.doctor?.specialty} · {new Date(rx.issued_at).toLocaleDateString()}</p>
                  <p className="text-sm font-semibold mt-1 text-primary-500">{rx.diagnosis}</p>
                </div>

                {/* Medicine count */}
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right hidden sm:block">
                    <p className="text-xl font-black text-slate-900 dark:text-white">{rx.medicines?.length || 0}</p>
                    <p className="text-xs text-slate-400">medicines</p>
                  </div>
                  <ChevronDown
                    size={18}
                    className={`text-slate-400 transition-transform duration-300 ${expanded === rx.id ? 'rotate-180' : ''}`}
                  />
                </div>
              </button>

              {/* Expanded: Medicine List */}
              {expanded === rx.id && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="border-t border-slate-100 dark:border-slate-800"
                >
                  <div className="p-5 space-y-3">
                    {(rx.medicines || []).map((med, i) => (
                      <div key={i} className="flex items-start gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                        <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-primary-50">
                          <Pill size={17} className="text-primary-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-slate-900 dark:text-white text-sm">{med.name}</p>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-xs text-slate-500 dark:text-slate-400">
                            <span className="flex items-center gap-1"><Calendar size={11} /> {med.duration} days</span>
                            <span className="flex items-center gap-1"><CheckCircle2 size={11} className="text-emerald-500" /> {med.dosage} - {med.frequency}</span>
                          </div>
                          {med.notes && (
                            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 italic">💡 {med.notes}</p>
                          )}
                        </div>
                      </div>
                    ))}

                    {/* Download actions */}
                    <div className="flex gap-3 pt-2">
                      <button 
                        onClick={() => handleDownloadPDF(rx)}
                        className="btn-primary flex-1 py-2.5 text-sm justify-center"
                      >
                        <Download size={14} /> Download PDF
                      </button>
                      <button 
                        onClick={() => setViewingRx(rx)}
                        className="btn-secondary flex-1 py-2.5 text-sm justify-center"
                      >
                        <Eye size={14} /> Full View
                      </button>
                      <button 
                        onClick={() => handleRequestRefill(rx)}
                        className="btn-secondary flex-1 py-2.5 text-sm justify-center"
                      >
                        <Pill size={14} /> Request Refill
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          </motion.div>
        ))}

        {filtered.length === 0 && (
          <div className="glass-card rounded-2xl py-14 text-center">
            <FileText size={40} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
            <h3 className="font-bold text-slate-600 dark:text-slate-400">No prescriptions found</h3>
          </div>
        )}
      </motion.div>
        {/* Refill Modal */}
        {showRefillModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 w-full max-w-md p-6 space-y-4">
              <div className="flex justify-between items-center mb-2">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Request Refill</h2>
                <button onClick={() => setShowRefillModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X size={18} />
                </button>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Select Doctor</label>
                <select 
                  value={selectedDoctor} 
                  onChange={e => setSelectedDoctor(e.target.value)}
                  className="input-field w-full"
                >
                  <option value="">Select a doctor...</option>
                  {uniqueDoctors.map(d => (
                    <option key={d.id} value={d.id}>{d.profiles?.full_name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Message (Optional)</label>
                <textarea 
                  value={refillMessage} 
                  onChange={e => setRefillMessage(e.target.value)}
                  placeholder="E.g., I need a refill for my blood pressure medicine."
                  className="input-field w-full h-24 resize-none"
                />
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button onClick={() => setShowRefillModal(false)} className="btn-secondary py-2">Cancel</button>
                <button onClick={handleTopRefillSubmit} className="btn-primary py-2">Send Request</button>
              </div>
            </div>
          </div>
        )}

        {/* Full View Prescription Modal */}
        {viewingRx && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[60] flex items-center justify-center p-4 overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-2xl relative overflow-hidden"
            >
              {/* Banner */}
              <div className="h-2 bg-primary-500" />
              
              <div className="p-8">
                <button 
                  onClick={() => setViewingRx(null)}
                  className="absolute top-6 right-6 p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition-colors"
                >
                  <X size={20} />
                </button>
                
                {/* Header */}
                <div className="flex justify-between items-start mb-8">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-10 h-10 rounded-xl bg-primary-500 flex items-center justify-center text-white">
                        <Pill size={20} />
                      </div>
                      <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Prescription</h2>
                    </div>
                    <p className="text-slate-500 text-sm font-medium">Medcare Digital Health Record</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Receipt Number</p>
                    <p className="text-lg font-black text-primary-600 dark:text-primary-400">#RX-{viewingRx.id}</p>
                  </div>
                </div>
                
                {/* Details Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                  <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                    <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">Issued By</h4>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                        {viewingRx.doctor?.profiles?.full_name?.substring(0,2)}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">{viewingRx.doctor?.profiles?.full_name}</p>
                        <p className="text-xs text-slate-500">{viewingRx.doctor?.specialty}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                    <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">Patient Info</h4>
                    <p className="font-bold text-slate-900 dark:text-white">{user?.full_name}</p>
                    <p className="text-xs text-slate-500">{new Date(viewingRx.issued_at).toLocaleDateString()} · {new Date(viewingRx.issued_at).toLocaleTimeString()}</p>
                  </div>
                </div>
                
                {/* Diagnosis */}
                <div className="mb-8">
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Diagnosis & Findings</h4>
                  <div className="p-4 rounded-xl bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100/50 dark:border-blue-900/20">
                    <p className="text-lg font-bold text-slate-800 dark:text-slate-200">{viewingRx.diagnosis}</p>
                    {viewingRx.notes && <p className="text-sm text-slate-500 mt-2 italic">{viewingRx.notes}</p>}
                  </div>
                </div>
                
                {/* Medicines Table */}
                <div className="mb-8">
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">Medication Schedule</h4>
                  <div className="overflow-hidden rounded-2xl border border-slate-100 dark:border-slate-800">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 font-bold text-[10px] uppercase">
                        <tr>
                          <th className="px-4 py-3">Medicine</th>
                          <th className="px-4 py-3">Dosage</th>
                          <th className="px-4 py-3">Frequency</th>
                          <th className="px-4 py-3">Duration</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {viewingRx.medicines?.map((med, idx) => (
                          <tr key={idx} className="bg-white dark:bg-slate-900">
                            <td className="px-4 py-4">
                              <p className="font-bold text-slate-900 dark:text-white">{med.name}</p>
                              {med.notes && <p className="text-[10px] text-slate-400 mt-0.5">{med.notes}</p>}
                            </td>
                            <td className="px-4 py-4 text-slate-600 dark:text-slate-400 font-medium">{med.dosage}</td>
                            <td className="px-4 py-4 text-slate-600 dark:text-slate-400 font-medium">{med.frequency}</td>
                            <td className="px-4 py-4 text-primary-600 font-bold">{med.duration} days</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                
                {/* Footer Actions */}
                <div className="flex flex-wrap gap-3">
                  <button 
                    onClick={() => handleDownloadPDF(viewingRx)}
                    className="btn-primary flex-1 py-3 justify-center gap-2"
                  >
                    <Download size={18} /> Download PDF
                  </button>
                  <button 
                    onClick={() => handleRequestRefill(viewingRx)}
                    className="btn-secondary flex-1 py-3 justify-center gap-2"
                  >
                    <Pill size={18} /> Request Refill
                  </button>
                  <button 
                    onClick={() => setViewingRx(null)}
                    className="btn-secondary px-8 py-3 justify-center"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
    </div>
  );
};

export default Prescriptions;
