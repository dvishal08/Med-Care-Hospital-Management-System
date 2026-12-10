import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../../lib/axios';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import {
  FileText, Download, Eye, Pill, Search, Calendar,
  CheckCircle2, X, ChevronDown
} from 'lucide-react';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

const FamilyPrescriptions = () => {
  const { user } = useAuthStore();
  const [members, setMembers] = useState([]);
  const [selectedMember, setSelectedMember] = useState(null);
  const [prescriptions, setPrescriptions] = useState([]);
  const [expanded, setExpanded] = useState(null);
  const [search, setSearch] = useState('');
  const [loadingMembers, setLoadingMembers] = useState(true);
  const [loadingRx, setLoadingRx] = useState(false);
  const [viewingRx, setViewingRx] = useState(null);

  // ── Fetch all linked family members ──────────────────────────
  const fetchMembers = async () => {
    setLoadingMembers(true);
    try {
      const res = await api.get('/family/members');
      const active = (res.data.members || []).filter(m => m.status === 'active');
      setMembers(active);
      // Auto-select first active member
      if (active.length > 0) setSelectedMember(active[0]);
    } catch (err) {
      console.error('Failed to load family members', err);
      toast.error('Failed to load linked family members');
    } finally {
      setLoadingMembers(false);
    }
  };

  // ── Fetch prescriptions for the currently selected member ────
  const fetchRx = async (member) => {
    if (!member) return;
    setLoadingRx(true);
    try {
      const res = await api.get(`/family/patient-data/${member.patient_id}`);
      setPrescriptions(res.data.prescriptions || []);
    } catch (err) {
      console.error('Failed to load prescriptions', err);
      toast.error('Failed to load prescriptions');
    } finally {
      setLoadingRx(false);
    }
  };

  // ── On mount: load members ───────────────────────────────────
  useEffect(() => {
    fetchMembers();
  }, []);

  // ── When selected member changes: load RX + subscribe realtime
  useEffect(() => {
    if (!selectedMember) return;

    fetchRx(selectedMember);

    // Supabase realtime subscription
    const channel = supabase
      .channel(`family-rx-${selectedMember.patient_id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'prescriptions',
        filter: `patient_id=eq.${selectedMember.patient_id}`
      }, () => {
        fetchRx(selectedMember);
        toast.success(`${selectedMember.patient?.full_name}'s prescriptions updated! 💊`);
      })
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [selectedMember]);

  // ── Refill request ───────────────────────────────────────────
  const handleRequestRefill = async (rx) => {
    try {
      await api.post('/notifications', {
        user_id: rx.doctor_id,
        title: '💊 Prescription Refill Request (Family)',
        message: `Family member ${user?.full_name} is requesting a refill on behalf of ${selectedMember?.patient?.full_name} for ${rx.diagnosis || 'prescription'} (RX-${rx.id.substring(0,8)}).`,
        type: 'info',
        metadata: { rx_id: rx.id, type: 'refill_request', patient_name: selectedMember?.patient?.full_name }
      });
      toast.success('Refill request sent to the doctor!');
    } catch (err) {
      console.error('Failed to send refill request', err);
      toast.error('Failed to send refill request');
    }
  };

  // ── PDF download ─────────────────────────────────────────────
  const handleDownloadPDF = (rx) => {
    try {
      const doc = new jsPDF();

      doc.setFontSize(22);
      doc.setTextColor(30, 41, 59);
      doc.text('MEDCARE HOSPITAL', 105, 20, { align: 'center' });

      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139);
      doc.text('Digital Healthcare Services | www.medcare.com', 105, 27, { align: 'center' });

      doc.setDrawColor(226, 232, 240);
      doc.line(20, 35, 190, 35);

      doc.setFontSize(11);
      doc.setFont(undefined, 'bold');
      doc.text('Doctor:', 20, 45);
      doc.setFont(undefined, 'normal');
      doc.text(`${rx.doctor?.profiles?.full_name || 'N/A'}`, 20, 50);
      doc.setFontSize(9);
      doc.text(`${rx.doctor?.specialty || 'General Practitioner'}`, 20, 54);

      doc.setFontSize(11);
      doc.setFont(undefined, 'bold');
      doc.text('Patient:', 90, 45);
      doc.setFont(undefined, 'normal');
      doc.text(`${selectedMember?.patient?.full_name || 'Patient'}`, 90, 50);

      doc.setFontSize(11);
      doc.setFont(undefined, 'bold');
      doc.text('Date:', 150, 45);
      doc.setFont(undefined, 'normal');
      doc.text(`${new Date(rx.issued_at).toLocaleDateString()}`, 150, 50);

      doc.line(20, 62, 190, 62);

      doc.setFontSize(12);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(59, 130, 246);
      doc.text('Diagnosis:', 20, 72);
      doc.setFont(undefined, 'normal');
      doc.setTextColor(30, 41, 59);
      doc.text(rx.diagnosis || 'General Checkup', 55, 72);

      if (rx.notes) {
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text(`Notes: ${rx.notes}`, 20, 78, { maxWidth: 170 });
      }

      const tableData = (rx.medicines || []).map(m => [
        m.name, m.dosage, m.frequency, `${m.duration} days`, m.notes || '-'
      ]);

      autoTable(doc, {
        startY: rx.notes ? 85 : 80,
        head: [['Medicine', 'Dosage', 'Frequency', 'Duration', 'Notes']],
        body: tableData,
        theme: 'striped',
        headStyles: { fillColor: [59, 130, 246], textColor: [255, 255, 255], fontStyle: 'bold' },
        styles: { fontSize: 9, cellPadding: 4 },
      });

      const finalY = doc.lastAutoTable?.finalY || 100;
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text('Computer-generated record. Powered by Medcare Digital Health System.', 105, finalY + 20, { align: 'center' });

      doc.save(`Prescription_RX-${rx.id}.pdf`);
      toast.success('Prescription downloaded!');
    } catch (err) {
      console.error('PDF error:', err);
      toast.error('Failed to generate PDF');
    }
  };

  // ── Filter prescriptions by search ──────────────────────────
  const filtered = prescriptions.filter(r => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      r.doctor?.profiles?.full_name?.toLowerCase().includes(q) ||
      r.diagnosis?.toLowerCase().includes(q) ||
      r.medicines?.some(m => m.name?.toLowerCase().includes(q)) ||
      new Date(r.issued_at).toLocaleDateString().includes(q)
    );
  });

  // ─────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white mb-1">Family Prescriptions</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            View and manage prescription histories for your linked family members.
          </p>
        </div>
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search prescriptions..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="input-field pl-9 pr-8 py-2 w-48 text-sm"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* ── Member Selector Bar ── */}
      {loadingMembers ? (
        <div className="text-sm text-slate-400 italic">Loading linked members...</div>
      ) : members.length === 0 ? (
        <div className="glass-card rounded-2xl py-10 text-center text-slate-400">
          No active linked family members. Add a link under <strong>Linked Patients</strong>.
        </div>
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-1">
          {members.map(member => {
            const isSelected = selectedMember?.id === member.id;
            return (
              <button
                key={member.id}
                onClick={() => {
                  setSelectedMember(member);
                  setExpanded(null);
                  setPrescriptions([]);
                }}
                className={`flex items-center gap-3 px-4 py-3 rounded-2xl border transition-all duration-300 whitespace-nowrap ${
                  isSelected
                    ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-500/25'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${
                  isSelected ? 'bg-white/20 text-white' : 'bg-blue-50 dark:bg-blue-900/30 text-blue-600'
                }`}>
                  {member.patient?.full_name?.charAt(0)?.toUpperCase() || '?'}
                </div>
                <div className="text-left">
                  <p className="text-xs font-bold leading-none mb-0.5">{member.patient?.full_name || 'Patient'}</p>
                  <p className={`text-[10px] uppercase tracking-wider font-semibold ${isSelected ? 'text-blue-200' : 'text-slate-400'}`}>
                    {member.relationship}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* ── Stats + List (only when a member is selected) ── */}
      {selectedMember && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Total Prescriptions', value: prescriptions.length, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-900/20' },
              { label: 'Active Medicines', value: prescriptions.reduce((a, r) => a + (r.medicines?.length || 0), 0), color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
              { label: 'Relationship', value: selectedMember.relationship, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-900/20' },
            ].map(s => (
              <div key={s.label} className={`glass-card rounded-2xl p-4 text-center ${s.bg}`}>
                <p className={`text-2xl font-black ${s.color} mb-1`}>{s.value}</p>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Prescription List */}
          {loadingRx ? (
            <div className="flex justify-center items-center py-20 text-slate-400 text-sm gap-2">
              <span className="animate-spin w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full inline-block" />
              Loading prescriptions...
            </div>
          ) : (
            <motion.div variants={container} initial="hidden" animate="show" className="space-y-4">
              {filtered.map(rx => (
                <motion.div key={rx.id} variants={item}>
                  <div className="glass-card rounded-2xl overflow-hidden">
                    {/* Card Header */}
                    <button
                      onClick={() => setExpanded(expanded === rx.id ? null : rx.id)}
                      className="w-full flex items-center gap-4 p-5 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow shrink-0 bg-blue-500">
                        {rx.doctor?.profiles?.full_name?.substring(0, 2).toUpperCase() || 'DR'}
                      </div>

                      <div className="flex-1 min-w-0 text-left">
                        <div className="flex flex-wrap items-center gap-2 mb-0.5">
                          <h3 className="font-bold text-slate-900 dark:text-white">
                            {rx.doctor?.profiles?.full_name || 'Doctor'}
                          </h3>
                          <span className="badge badge-blue">
                            <FileText size={10} /> RX-{rx.id.substring(0, 8)}
                          </span>
                        </div>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          {rx.doctor?.specialty || 'General Medicine'} · {new Date(rx.issued_at).toLocaleDateString()}
                        </p>
                        <p className="text-sm font-semibold mt-0.5 text-blue-500">{rx.diagnosis}</p>
                      </div>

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

                    {/* Expanded Medicine List */}
                    {expanded === rx.id && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="border-t border-slate-100 dark:border-slate-800"
                      >
                        <div className="p-5 space-y-3">
                          {rx.medicines?.length > 0 ? rx.medicines.map((med, i) => (
                            <div key={i} className="flex items-start gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                              <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-blue-50 dark:bg-blue-900/20">
                                <Pill size={17} className="text-blue-500" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-bold text-slate-900 dark:text-white text-sm">{med.name}</p>
                                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-xs text-slate-500 dark:text-slate-400">
                                  <span className="flex items-center gap-1"><Calendar size={11} /> {med.duration} days</span>
                                  <span className="flex items-center gap-1"><CheckCircle2 size={11} className="text-emerald-500" /> {med.dosage} — {med.frequency}</span>
                                </div>
                                {med.notes && (
                                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 italic">💡 {med.notes}</p>
                                )}
                              </div>
                            </div>
                          )) : (
                            <p className="text-sm text-slate-400 italic text-center py-2">No medicines listed for this prescription.</p>
                          )}

                          <div className="flex gap-3 pt-2">
                            <button onClick={() => handleDownloadPDF(rx)} className="btn-primary flex-1 py-2.5 text-sm justify-center">
                              <Download size={14} /> Download PDF
                            </button>
                            <button onClick={() => setViewingRx(rx)} className="btn-secondary flex-1 py-2.5 text-sm justify-center">
                              <Eye size={14} /> Full View
                            </button>
                            <button onClick={() => handleRequestRefill(rx)} className="btn-secondary flex-1 py-2.5 text-sm justify-center">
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
                  <h3 className="font-bold text-slate-600 dark:text-slate-400">
                    {search ? 'No prescriptions match your search' : 'No prescriptions found for this patient'}
                  </h3>
                </div>
              )}
            </motion.div>
          )}
        </>
      )}

      {/* ── Full View Modal ── */}
      {viewingRx && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[60] flex items-center justify-center p-4 overflow-y-auto">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-2xl relative overflow-hidden"
          >
            <div className="h-2 bg-blue-500" />
            <div className="p-8">
              <button
                onClick={() => setViewingRx(null)}
                className="absolute top-6 right-6 p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition-colors"
              >
                <X size={20} />
              </button>

              <div className="flex justify-between items-start mb-8">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-10 h-10 rounded-xl bg-blue-500 flex items-center justify-center text-white">
                      <Pill size={20} />
                    </div>
                    <h2 className="text-2xl font-black text-slate-900 dark:text-white">Prescription</h2>
                  </div>
                  <p className="text-slate-500 text-sm">Medcare Digital Health Record</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Receipt No.</p>
                  <p className="text-lg font-black text-blue-600 dark:text-blue-400">#RX-{viewingRx.id.substring(0, 8)}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Issued By</p>
                  <p className="font-bold text-slate-900 dark:text-white">{viewingRx.doctor?.profiles?.full_name}</p>
                  <p className="text-xs text-slate-500">{viewingRx.doctor?.specialty || 'General Medicine'}</p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Patient</p>
                  <p className="font-bold text-slate-900 dark:text-white">{selectedMember?.patient?.full_name}</p>
                  <p className="text-xs text-slate-500">{new Date(viewingRx.issued_at).toLocaleDateString()} · {selectedMember?.relationship}</p>
                </div>
              </div>

              <div className="mb-6 p-4 rounded-xl bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100/50 dark:border-blue-800/20">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Diagnosis</p>
                <p className="text-lg font-bold text-slate-800 dark:text-slate-200">{viewingRx.diagnosis}</p>
                {viewingRx.notes && <p className="text-sm text-slate-500 mt-1 italic">{viewingRx.notes}</p>}
              </div>

              <div className="mb-6 overflow-hidden rounded-2xl border border-slate-100 dark:border-slate-800">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 dark:bg-slate-800/50 text-[10px] font-bold text-slate-500 uppercase">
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
                        <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">
                          {med.name}
                          {med.notes && <p className="text-[10px] text-slate-400 font-normal mt-0.5">{med.notes}</p>}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{med.dosage}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{med.frequency}</td>
                        <td className="px-4 py-3 text-blue-600 font-bold">{med.duration} days</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap gap-3">
                <button onClick={() => handleDownloadPDF(viewingRx)} className="btn-primary flex-1 py-3 justify-center gap-2">
                  <Download size={18} /> Download PDF
                </button>
                <button onClick={() => handleRequestRefill(viewingRx)} className="btn-secondary flex-1 py-3 justify-center gap-2">
                  <Pill size={18} /> Request Refill
                </button>
                <button onClick={() => setViewingRx(null)} className="btn-secondary px-8 py-3 justify-center">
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

export default FamilyPrescriptions;
