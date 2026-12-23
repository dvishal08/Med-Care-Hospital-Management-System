import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, UserPlus, Activity, Calendar, FileText, 
  Heart, AlertCircle, CheckCircle2, Search, Mail,
  ArrowRight, ShieldCheck, Clock, ArrowUpRight, Baby
} from 'lucide-react';
import api from '../../lib/axios';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { ModuleHeader, StatCountUp, ThemedSpotlightCard, Magnet } from '../../components/reactbits/MedcareModulePrimitives';

const MyPatients = () => {
  const navigate = useNavigate();
  const [members, setMembers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState({ email: '', relationship: 'Parent' });
  const [pregnancyMap, setPregnancyMap] = useState({}); // patient_id -> registration obj or null

  const fetchMembers = async () => {
    try {
      const res = await api.get('/family/members');
      const list = res.data.members || [];
      setMembers(list);

      // Batch-fetch pregnancy data for all active members
      const activeMembers = list.filter(m => m.status === 'active');
      if (activeMembers.length > 0) {
        const results = await Promise.allSettled(
          activeMembers.map(m => api.get(`/pregnancy/family-data/${m.patient_id}`))
        );
        const map = {};
        results.forEach((r, i) => {
          const pid = activeMembers[i].patient_id;
          if (r.status === 'fulfilled' && r.value.data?.success && r.value.data.registration) {
            map[pid] = r.value.data.registration;
          } else {
            map[pid] = null;
          }
        });
        setPregnancyMap(map);
      }
    } catch (err) {
      toast.error('Failed to load family members');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, []);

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

  const filteredMembers = members.filter(m => 
    m.patient?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.relationship?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <ModuleHeader
        badge="Family Directory"
        title="Linked Patients"
        subtitle="Manage and view details of your linked family members."
        titleClassName="text-3xl font-black text-slate-900 dark:text-white"
        rightContent={
          <Magnet padding={30} magnetStrength={2.5}>
            <button 
              onClick={() => setShowAddModal(true)}
              className="btn-primary flex items-center justify-center gap-2 px-6 py-3 shadow-lg shadow-blue-500/20"
            >
              <UserPlus size={18} /> Link New Patient
            </button>
          </Magnet>
        }
      />

      {/* Search & Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-3 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text"
            placeholder="Search patients by name or relationship..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3.5 rounded-2xl border-2 border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-blue-500 outline-none transition-all"
          />
        </div>
        <ThemedSpotlightCard spotlightColor="rgba(59, 130, 246, 0.16)" className="rounded-2xl px-4 py-3 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600">
            <Users size={20} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Total Linked</p>
            <p className="text-lg font-black text-slate-900 dark:text-white"><StatCountUp value={members.length} /></p>
          </div>
        </ThemedSpotlightCard>
      </div>

      {/* Patient Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => <div key={i} className="h-64 bg-slate-100 dark:bg-slate-800 rounded-3xl animate-pulse" />)}
        </div>
      ) : filteredMembers.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center">
          <div className="w-20 h-20 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-6">
            <Users size={32} className="text-slate-300" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No Patients Found</h3>
          <p className="text-slate-500 max-w-sm mx-auto mb-8">
            {searchTerm ? "No patients match your search criteria." : "You haven't linked any family members yet. Send a request to get started."}
          </p>
          {!searchTerm && (
            <button onClick={() => setShowAddModal(true)} className="btn-primary px-8">Link First Patient</button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMembers.map((member) => (
            <motion.div 
              key={member.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card rounded-3xl p-6 hover:shadow-xl hover:shadow-blue-500/10 transition-all border-2 border-transparent hover:border-blue-500/20"
            >
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-black text-xl shadow-lg">
                    {member.patient?.full_name?.substring(0, 1)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-slate-900 dark:text-white">{member.patient?.full_name}</h4>
                      {pregnancyMap[member.patient_id] && (
                        <span className="inline-flex items-center gap-1 text-[9px] px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400 font-black uppercase tracking-wider border border-violet-200 dark:border-violet-800">
                          <Baby size={9} /> Pregnancy Care
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 font-black uppercase tracking-wider">
                      {member.relationship}
                    </span>
                  </div>
                </div>
                {member.status === 'active' ? (
                  <div className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center" title="Active Link">
                    <CheckCircle2 size={18} />
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center animate-pulse" title="Pending Approval">
                    <Clock size={18} />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Health Score</p>
                  <p className="text-lg font-black text-slate-800 dark:text-white">{member.patient?.health_score || 85}%</p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Status</p>
                  <p className="text-lg font-black text-blue-500">{member.patient?.health_status || 'Stable'}</p>
                </div>
              </div>

              <div className="space-y-2">
                <button 
                  onClick={() => navigate(`/family/dashboard?patient=${member.patient_id}`)}
                  className="w-full py-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-all"
                >
                  View Full Profile <ArrowRight size={16} />
                </button>
                {pregnancyMap[member.patient_id] && (
                  <button
                    onClick={() => navigate(`/family/pregnancy/${member.patient_id}`)}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-600 to-pink-500 text-white font-bold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-all shadow-lg shadow-violet-500/20"
                  >
                    <Baby size={15} /> Pregnancy Care
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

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
                <UserPlus className="text-blue-500" size={24} /> Link Patient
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
                    The patient must approve your request before you can see their health details.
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

export default MyPatients;
