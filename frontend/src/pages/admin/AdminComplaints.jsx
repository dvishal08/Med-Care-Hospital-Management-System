import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../lib/axios';
import toast from 'react-hot-toast';
import { ShieldAlert, AlertCircle, CheckCircle2, Clock, Search, X, Loader2, User } from 'lucide-react';

const AdminComplaints = () => {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Modal state
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [resolving, setResolving] = useState(false);

  const fetchComplaints = async () => {
    try {
      const res = await api.get('/admin/complaints');
      setComplaints(res.data.complaints || []);
    } catch (err) {
      toast.error('Failed to load complaints');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  const handleResolve = async (e) => {
    e.preventDefault();
    if (!resolutionNotes.trim()) return toast.error('Resolution notes are required');
    setResolving(true);
    try {
      await api.patch(`/admin/complaints/${selectedComplaint.id}/resolve`, {
        resolution_notes: resolutionNotes
      });
      toast.success('Complaint resolved successfully');
      setSelectedComplaint(null);
      setResolutionNotes('');
      fetchComplaints();
    } catch (err) {
      toast.error('Failed to resolve complaint');
    } finally {
      setResolving(false);
    }
  };

  const filtered = complaints.filter(c => 
    (c.message || '').toLowerCase().includes(search.toLowerCase()) || 
    c.patient?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    c.target?.full_name?.toLowerCase().includes(search.toLowerCase())
  );

  const STATUS_CONFIG = {
    pending: { label: 'Pending', icon: Clock, badge: 'bg-amber-100 text-amber-700 border-amber-200' },
    resolved: { label: 'Resolved', icon: CheckCircle2, badge: 'bg-emerald-100 text-emerald-700 border-emerald-200' }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white mb-1">User Complaints</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Review and resolve issues reported by patients.</p>
        </div>
        
        <div className="relative w-full sm:w-64">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="text" placeholder="Search complaints..." value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="py-20 text-center"><Loader2 size={32} className="animate-spin text-violet-500 mx-auto" /></div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-3xl py-20 text-center border-dashed">
          <ShieldAlert size={40} className="text-slate-300 dark:text-slate-700 mx-auto mb-4" />
          <h3 className="font-bold text-slate-700 dark:text-slate-300 text-lg">No Complaints</h3>
          <p className="text-sm text-slate-400 mt-1">No complaints match your current filters.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filtered.map(c => {
            const sc = STATUS_CONFIG[c.status] || STATUS_CONFIG.pending;
            const Icon = sc.icon;
            return (
              <div key={c.id} className="glass-card rounded-2xl p-5 border border-slate-200/50 dark:border-slate-800/50 hover:shadow-md transition-shadow">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${sc.badge} flex items-center gap-1`}>
                        <Icon size={10} /> {sc.label}
                      </span>
                      <span className="text-xs text-slate-400 font-medium">{new Date(c.created_at).toLocaleString()}</span>
                    </div>
                    
                    <p className="font-medium text-slate-800 dark:text-slate-200 mb-3">{c.message}</p>
                    
                    <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-500">
                      <div className="flex items-center gap-1.5"><User size={14} className="text-violet-500" /> <b>Reported by:</b> {c.patient?.full_name}</div>
                      <div className="flex items-center gap-1.5"><AlertCircle size={14} className="text-rose-500" /> <b>Against {c.target_role}:</b> {c.target?.full_name || 'Unknown'}</div>
                    </div>
                  </div>

                  <button 
                    onClick={() => setSelectedComplaint(c)}
                    className="shrink-0 px-5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-xl text-sm transition-colors"
                  >
                    View Details
                  </button>
                  
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Details / Resolve Modal */}
      <AnimatePresence>
        {selectedComplaint && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
            onClick={e => { if (e.target === e.currentTarget) setSelectedComplaint(null); }}
          >
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-950 rounded-3xl shadow-2xl w-full max-w-lg border border-slate-100 dark:border-slate-800 overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h2 className="font-black text-xl text-slate-900 dark:text-white">Complaint Details</h2>
                  <p className="text-xs text-slate-500">Against {selectedComplaint.target_role}</p>
                </div>
                <button onClick={() => setSelectedComplaint(null)} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                  <X size={18} className="text-slate-400" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                
                {/* Details Grid */}
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Patient</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300">{selectedComplaint.patient?.full_name}</span>
                    <span className="block text-xs text-slate-500 truncate">{selectedComplaint.patient?.email}</span>
                    <span className="block text-xs text-slate-500">{selectedComplaint.patient?.phone}</span>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Target ({selectedComplaint.target_role})</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300">{selectedComplaint.target?.full_name || 'N/A'}</span>
                    <span className="block text-xs text-slate-500 truncate">{selectedComplaint.target?.email}</span>
                  </div>
                </div>

                <div>
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Message</span>
                  <div className="p-4 bg-rose-50 dark:bg-rose-950/20 text-rose-900 dark:text-rose-200 rounded-xl border border-rose-100 dark:border-rose-900/50 text-sm leading-relaxed">
                    "{selectedComplaint.message}"
                  </div>
                </div>

                {selectedComplaint.status === 'resolved' ? (
                  <div>
                    <span className="block text-[10px] font-bold text-emerald-500 uppercase tracking-wider mb-2">Resolution Notes</span>
                    <div className="p-4 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-200 rounded-xl border border-emerald-100 dark:border-emerald-900/50 text-sm leading-relaxed">
                      {selectedComplaint.resolution_notes}
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleResolve} className="pt-4 border-t border-slate-100 dark:border-slate-800">
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">Resolution Action Taken *</label>
                    <textarea value={resolutionNotes} onChange={e => setResolutionNotes(e.target.value)} required
                      placeholder="Detail the actions taken to resolve this complaint..."
                      rows={3} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none mb-4" />
                    
                    <button type="submit" disabled={resolving}
                      className="w-full py-3 rounded-xl font-bold text-white shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700">
                      {resolving ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />} 
                      Mark as Resolved
                    </button>
                  </form>
                )}

              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default AdminComplaints;
