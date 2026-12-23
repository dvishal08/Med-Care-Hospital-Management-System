import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Download, Eye, Search, Calendar, ChevronDown, CheckCircle2, Plus, X, Share2, Filter, HardDrive, TestTube, Stethoscope, Activity, Upload, Loader2, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/axios';
import { useAuthStore } from '../../store/authStore';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { supabase } from '../../lib/supabase';
import { ModuleHeader, ThemedSpotlightCard, ModuleReveal, Magnet } from '../../components/reactbits/MedcareModulePrimitives';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

const MedicalReports = () => {
  const { role, user } = useAuthStore();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchReports = async () => {
    try {
      const res = await api.get('/reports');
      setReports(res.data.reports || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadData, setUploadData] = useState({ title: '', type: 'Lab Result', notes: '', report_date: '', doctor_id: '', file_url: '' });
  const [doctors, setDoctors] = useState([]);
  const [uploadingFile, setUploadingFile] = useState(false);

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error('File is too large. Max size is 10MB.');
      return;
    }

    setUploadingFile(true);
    const toastId = toast.loading('Uploading file to system storage...');
    try {
      const fileExt = file.name.split('.').pop();
      const randomString = Math.random().toString(36).substring(2, 15);
      const fileName = `${Date.now()}_${randomString}.${fileExt}`;
      const filePath = `reports/${fileName}`;

      const { data, error } = await supabase.storage
        .from('reports')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from('reports')
        .getPublicUrl(filePath);

      setUploadData(prev => ({ ...prev, file_url: publicUrl }));
      toast.success('File uploaded successfully!', { id: toastId });
    } catch (err) {
      console.error('Storage Upload Error:', err);
      toast.error(err.message || 'Failed to upload file.', { id: toastId });
    } finally {
      setUploadingFile(false);
    }
  };

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const res = await api.get('/doctors');
        setDoctors(res.data.doctors || []);
      } catch (err) {
        console.error(err);
      }
    };
    fetchDoctors();
  }, []);

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/reports', uploadData);
      toast.success('Report uploaded successfully!');
      setShowUploadModal(false);
      setUploadData({ title: '', type: 'Lab Result', notes: '', report_date: '', doctor_id: '', file_url: '' });
      fetchReports();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to upload report');
    }
  };

  const [selectedReport, setSelectedReport] = useState(null);

  const handleDelete = async (report) => {
    if (!window.confirm(`Are you sure you want to delete "${report.title}"? This action cannot be undone.`)) {
      return;
    }

    const toastId = toast.loading('Deleting report...');
    try {
      // 1. Delete from Supabase storage if file_url exists
      if (report.file_url) {
        try {
          const urlParts = report.file_url.split('/reports/');
          if (urlParts.length > 1) {
            const storagePath = `reports/${urlParts[1]}`;
            await supabase.storage.from('reports').remove([storagePath]);
          }
        } catch (storageErr) {
          console.warn('Failed to delete file from storage bucket:', storageErr);
        }
      }

      // 2. Delete from database
      await api.delete(`/reports/${report.id}`);
      toast.success('Report deleted successfully!', { id: toastId });
      fetchReports();
    } catch (err) {
      console.error('Delete report error:', err);
      toast.error(err.response?.data?.error || 'Failed to delete report', { id: toastId });
    }
  };

  const handleDownload = async (report) => {
    // If no file URL or it's just a placeholder, generate a PDF
    if (!report.file_url || report.file_url.trim() === '') {
      generatePDF(report);
      return;
    }
    
    try {
      toast.loading('Preparing download...', { id: 'download-toast' });
      const response = await fetch(report.file_url);
      if (!response.ok) throw new Error('Network response was not ok');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${report.title.replace(/\s+/g, '_')}_Report.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success('Download started!', { id: 'download-toast' });
    } catch (err) {
      console.warn('Direct download failed, generating PDF instead...', err);
      generatePDF(report);
    }
  };

  const generatePDF = (report) => {
    try {
      toast.loading('Generating PDF report...', { id: 'pdf-gen' });
      const doc = new jsPDF();
      
      // Branding Header
      doc.setFillColor(124, 58, 237); // Violet-600
      doc.rect(0, 0, 210, 40, 'F');
      
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(22);
      doc.setFont('helvetica', 'bold');
      doc.text('MEDCARE HOSPITAL', 20, 25);
      
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text('OFFICIAL MEDICAL REPORT', 150, 25);

      // Report Info
      doc.setTextColor(30, 41, 59);
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text(report.title.toUpperCase(), 20, 60);

      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139);
      doc.text('REPORT DETAILS', 20, 75);
      doc.line(20, 77, 190, 77);

      doc.setTextColor(30, 41, 59);
      doc.setFont('helvetica', 'bold');
      doc.text('Patient Name:', 20, 85);
      doc.setFont('helvetica', 'normal');
      doc.text(user?.user_metadata?.full_name || 'Patient', 55, 85);

      doc.setFont('helvetica', 'bold');
      doc.text('Report Date:', 120, 85);
      doc.setFont('helvetica', 'normal');
      doc.text(new Date(report.report_date || report.created_at).toLocaleDateString(), 150, 85);

      doc.setFont('helvetica', 'bold');
      doc.text('Report Type:', 20, 95);
      doc.setFont('helvetica', 'normal');
      doc.text(report.type, 55, 95);

      doc.setFont('helvetica', 'bold');
      doc.text('Ordering Doc:', 120, 95);
      doc.setFont('helvetica', 'normal');
      doc.text(report.doctor?.profiles?.full_name || 'Self/System', 150, 95);

      // Notes
      doc.setTextColor(100, 116, 139);
      doc.text('SUMMARY & CLINICAL NOTES', 20, 110);
      doc.line(20, 112, 190, 112);
      
      doc.setTextColor(30, 41, 59);
      doc.setFont('helvetica', 'italic');
      const splitNotes = doc.splitTextToSize(report.notes || 'No summary notes available.', 170);
      doc.text(splitNotes, 20, 120);

      // Results Table
      if (report.results && report.results.length > 0) {
        autoTable(doc, {
          startY: 140,
          head: [['Parameter', 'Result', 'Reference Range', 'Status']],
          body: report.results.map(r => [r.name, r.value, r.range, r.status]),
          headStyles: { fillColor: [124, 58, 237] },
          alternateRowStyles: { fillColor: [245, 243, 255] },
          margin: { left: 20, right: 20 }
        });
      }

      // Footer
      const pageCount = doc.internal.getNumberOfPages();
      for(let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150);
        doc.text(`Medcare Hospital System - Generated on ${new Date().toLocaleString()}`, 20, 285);
        doc.text(`Page ${i} of ${pageCount}`, 180, 285);
      }

      doc.save(`${report.title.replace(/\s+/g, '_')}_Report.pdf`);
      toast.success('Medical report generated!', { id: 'pdf-gen' });
    } catch (err) {
      console.error('PDF Gen failed:', err);
      toast.error('Failed to generate PDF document', { id: 'pdf-gen' });
    }
  };

  const handleView = (report) => {
    if (report.file_url && report.file_url.trim() !== '') {
      window.open(report.file_url, '_blank');
    } else {
      setSelectedReport(report);
    }
  };

  const handleShare = (report) => {
    const text = `*Medcare Hospital - Medical Report Summary*%0A%0A` +
      `*Title:* ${report.title}%0A` +
      `*Type:* ${report.type}%0A` +
      `*Date:* ${new Date(report.report_date || report.created_at).toLocaleDateString()}%0A` +
      `*Summary:* ${report.notes || 'No notes available.'}%0A%0A` +
      `_Shared from Medcare Patient Portal_`;
    
    window.open(`https://wa.me/?text=${text}`, '_blank');
    toast.success('Opening WhatsApp...');
  };

  const [expanded, setExpanded] = useState(null);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('All');
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);

  const types = ['All', 'Lab Result', 'Imaging', 'Consultation'];

  const filtered = reports.filter(r => {
    const matchesSearch = !search || 
      r.title.toLowerCase().includes(search.toLowerCase()) ||
      (r.doctor?.profiles?.full_name || '').toLowerCase().includes(search.toLowerCase());
      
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
      <ModuleHeader
        badge="Diagnostic Records"
        title="Medical Reports"
        subtitle="Access and manage your lab results, imaging, and other documents."
        rightContent={
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="text" placeholder="Search reports..." 
                value={search} onChange={e => setSearch(e.target.value)} 
                className="input-field pl-9 pr-8 py-2 w-48 text-sm" 
              />
            </div>
            {role !== 'Family' && (
              <Magnet padding={30} magnetStrength={2.5}>
                <button onClick={() => setShowUploadModal(true)} className="btn-primary py-2 text-sm"><Plus size={14} /> Upload Report</button>
              </Magnet>
            )}
          </div>
        }
      />

      {/* Filter Chips */}
      <div className="flex flex-wrap items-center gap-2">
        {types.map(t => (
          <button
            key={t}
            onClick={() => setFilterType(t)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-200 border ${
              filterType === t
                ? 'bg-violet-600 text-white border-violet-600 shadow-sm shadow-violet-500/20'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-violet-400 hover:text-violet-600'
            }`}
          >
            {t}
          </button>
        ))}
        {(search || filterType !== 'All') && (
          <button
            onClick={() => { setSearch(''); setFilterType('All'); }}
            className="px-3 py-1.5 rounded-full text-xs font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors flex items-center gap-1"
          >
            <X size={12} /> Clear filters
          </button>
        )}
        <span className="ml-auto text-xs text-slate-400 font-medium">{filtered.length} report{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {/* Reports List */}
      <motion.div variants={container} initial="hidden" animate="show" className="space-y-4">
        {filtered.map(report => (
          <motion.div key={report.id} variants={item}>
            <div className="glass-card rounded-2xl overflow-hidden">
              <button
                onClick={() => setExpanded(expanded === report.id ? null : report.id)}
                className="w-full flex items-center gap-4 p-5 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
              >
                <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow shrink-0">
                  {getIconForType(report.type)}
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <h3 className="font-bold text-slate-900 dark:text-white">{report.title}</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {report.type} · {new Date(report.report_date || report.created_at).toLocaleDateString()}
                  </p>
                </div>
                <ChevronDown size={18} className={`text-slate-400 transition-transform ${expanded === report.id ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {expanded === report.id && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="border-t border-slate-100 dark:border-slate-800 overflow-hidden">
                    <div className="p-5 space-y-4">
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-sm text-slate-700 dark:text-slate-200">
                        {report.notes || 'No summary notes available.'}
                      </div>

                      <div className="flex gap-3 pt-2">
                        <button onClick={() => handleDownload(report)} className="btn-primary flex-1 py-2.5 text-sm justify-center gap-2"><Download size={14} /> Download PDF</button>
                        <button onClick={() => handleView(report)} className="btn-secondary flex-1 py-2.5 text-sm justify-center gap-2"><Eye size={14} /> Full View</button>
                        <button onClick={() => handleShare(report)} className="btn-secondary flex-1 py-2.5 text-sm justify-center gap-2"><Share2 size={14} /> Share</button>
                        <button 
                          onClick={() => handleDelete(report)} 
                          className="px-3.5 py-2.5 text-sm bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-900/30 text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300 font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm border border-rose-100/50 dark:border-rose-900/30"
                          title="Delete Report"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        ))}

        {filtered.length === 0 && (
          <div className="glass-card rounded-2xl py-14 text-center">
            <FileText size={40} className="mx-auto text-slate-300 mb-3" />
            <h3 className="font-bold text-slate-500">No reports found</h3>
          </div>
        )}
      </motion.div>

      {/* Upload Modal */}
      <AnimatePresence>
        {showUploadModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="glass-card rounded-2xl w-full max-w-md p-6 relative">
              <button onClick={() => setShowUploadModal(false)} className="absolute top-4 right-4 text-slate-400"><X size={20} /></button>
              <h2 className="text-xl font-bold mb-4 text-slate-900 dark:text-white">Upload Report</h2>
              <form onSubmit={handleUploadSubmit} className="space-y-4">
                <input type="text" placeholder="Title" required value={uploadData.title} onChange={e => setUploadData({...uploadData, title: e.target.value})} className="input-field w-full text-sm" />
                <select value={uploadData.type} onChange={e => setUploadData({...uploadData, type: e.target.value})} className="input-field w-full text-sm">
                  <option value="Lab Result">Lab Result</option>
                  <option value="Imaging">Imaging</option>
                  <option value="Consultation">Consultation</option>
                </select>
                <input type="date" value={uploadData.report_date} onChange={e => setUploadData({...uploadData, report_date: e.target.value})} className="input-field w-full text-sm" />
                <textarea placeholder="Notes" value={uploadData.notes} onChange={e => setUploadData({...uploadData, notes: e.target.value})} className="input-field w-full text-sm h-24" />
                
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Report Document (Optional)
                  </label>
                  {uploadData.file_url ? (
                    <div className="flex items-center justify-between p-3.5 rounded-xl border-2 border-violet-100 dark:border-violet-900/30 bg-violet-50/20 dark:bg-violet-900/10 hover:shadow-md transition-shadow">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-violet-600 text-white shadow-sm shrink-0">
                          <FileText size={18} />
                        </div>
                        <div className="text-left min-w-0">
                          <p className="text-xs font-bold text-slate-800 dark:text-white truncate">
                            {uploadData.file_url.split('/').pop().replace(/^\d+_[a-z0-9]+_/, '') || 'medical_report.pdf'}
                          </p>
                          <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">Ready to save</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setUploadData(prev => ({ ...prev, file_url: '' }))}
                        className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  ) : (
                    <label className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-4 cursor-pointer transition-all duration-200 text-center ${uploadingFile ? 'border-violet-500 bg-violet-50/5 cursor-not-allowed' : 'border-slate-200 dark:border-slate-800 hover:border-violet-500 hover:bg-violet-50/5 dark:hover:bg-violet-900/5'} group`}>
                      {uploadingFile ? (
                        <div className="flex flex-col items-center gap-2">
                          <Loader2 className="animate-spin text-violet-600" size={24} />
                          <span className="text-xs font-bold text-slate-600 dark:text-slate-300 animate-pulse">Uploading file to storage...</span>
                        </div>
                      ) : (
                        <>
                          <Upload className="text-slate-400 group-hover:text-violet-500 group-hover:scale-105 transition-all mb-1.5" size={24} />
                          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Click to select report file</span>
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">PDF, PNG, JPG (Max 10MB)</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg"
                        className="hidden"
                        disabled={uploadingFile}
                        onChange={handleFileChange}
                      />
                    </label>
                  )}
                </div>

                <button type="submit" disabled={uploadingFile} className="btn-primary w-full py-3">
                  {uploadingFile ? 'Uploading file...' : 'Save Report'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Preview Modal */}
      <AnimatePresence>
        {selectedReport && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="glass-card rounded-[2.5rem] w-full max-w-2xl p-8 relative flex flex-col max-h-[90vh]">
              <button onClick={() => setSelectedReport(null)} className="absolute top-6 right-6 text-slate-400"><X size={24} /></button>
              <div className="flex items-center gap-5 mb-8">
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center bg-white dark:bg-slate-800 border border-slate-100 shadow-lg">
                  {getIconForType(selectedReport.type)}
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-900 dark:text-white leading-none mb-1">{selectedReport.title}</h2>
                  <p className="text-sm text-slate-500 font-bold uppercase">{selectedReport.type}</p>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto space-y-6">
                <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/50 border italic text-slate-600">"{selectedReport.notes || 'No summary available.'}"</div>
                {selectedReport.results?.length > 0 && (
                  <div className="rounded-3xl border overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-100">
                        <tr><th className="px-6 py-4 text-left">Parameter</th><th className="px-6 py-4 text-left">Value</th></tr>
                      </thead>
                      <tbody className="divide-y">
                        {selectedReport.results.map((r, i) => (
                          <tr key={i}><td className="px-6 py-4 font-bold">{r.name}</td><td className="px-6 py-4 font-black">{r.value}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
              <div className="mt-8 flex gap-4">
                <button onClick={() => handleDownload(selectedReport)} className="flex-1 py-4 bg-violet-600 text-white font-black rounded-2xl shadow-lg flex items-center justify-center gap-2"><Download size={18} /> Export PDF</button>
                {role !== 'Family' && (
                  <button 
                    onClick={() => {
                      handleDelete(selectedReport);
                      setSelectedReport(null);
                    }} 
                    className="py-4 px-6 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-900/30 text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300 font-black rounded-2xl flex items-center justify-center gap-2 transition-colors border border-rose-100 dark:border-rose-900/30"
                  >
                    <Trash2 size={18} /> Delete
                  </button>
                )}
                <button onClick={() => setSelectedReport(null)} className="px-8 py-4 bg-slate-100 text-slate-600 font-bold rounded-2xl">Close</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MedicalReports;
