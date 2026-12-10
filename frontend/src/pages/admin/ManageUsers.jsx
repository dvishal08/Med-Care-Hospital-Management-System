import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../lib/axios';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { 
  Users, Search, Filter, Trash2, X, Phone, Calendar, 
  MapPin, Mail, Activity, Stethoscope, HeartPulse, 
  Car, Shield, Award, CheckCircle2, RefreshCw, ArrowUpRight,
  Edit2, Save
} from 'lucide-react';
import toast from 'react-hot-toast';

const c = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const it = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.28 } } };

const ManageUsers = () => {
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [nurses, setNurses] = useState([]);
  const [assignForm, setAssignForm] = useState({ nurse_id: '', task: '', ward: 'General Ward', priority: 'normal', scheduled_at: '' });
  const [isAssigning, setIsAssigning] = useState(false);
  
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editForm, setEditForm] = useState({});

  const token = useAuthStore(state => state.token);

  const fetchUsers = async () => {
    try {
      const res = await api.get('/admin/users');
      setAllUsers(res.data.users || []);
    } catch (err) {
      toast.error('Failed to load registered users');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchNurses = async () => {
    try {
      const res = await api.get('/nurse/list');
      setNurses(res.data.nurses || []);
    } catch (err) {
      console.error('Failed to load nurses', err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchUsers();
      fetchNurses();
    }

    // Subscribe to database changes to keep the directory perfectly live
    const channel = supabase
      .channel('admin-manage-users-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        console.log('Directory sync: profiles table updated!');
        fetchUsers();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [token]);

  // Update selectedUser details if it was updated in allUsers list
  useEffect(() => {
    if (selectedUser) {
      const updated = allUsers.find(u => u.id === selectedUser.id);
      if (updated) setSelectedUser(updated);
    }
  }, [allUsers]);

  const handleDeleteUser = async (userId, userName) => {
    if (window.confirm(`Are you absolutely sure you want to delete ${userName}'s patient account? This action is permanent and deletes all associated appointments and clinical logs.`)) {
      setIsDeleting(true);
      try {
        await api.delete(`/admin/users/${userId}`);
        toast.success(`Account for ${userName} deleted successfully`);
        if (selectedUser?.id === userId) setSelectedUser(null);
        fetchUsers();
      } catch (err) {
        toast.error(err.response?.data?.error || 'Failed to delete user');
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const handleAssignNurse = async (e) => {
    e.preventDefault();
    if (!assignForm.nurse_id || !assignForm.task) return toast.error('Nurse and task are required');
    setIsAssigning(true);
    try {
      await api.post('/doctor/assign-nurse', {
        patient_id: selectedUser.id,
        ...assignForm
      });
      toast.success('Nurse assigned successfully to ' + selectedUser.full_name);
      setShowAssignModal(false);
      setAssignForm({ nurse_id: '', task: '', ward: 'General Ward', priority: 'normal', scheduled_at: '' });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to assign nurse');
    } finally {
      setIsAssigning(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    if (e) e.preventDefault();
    try {
      const res = await api.patch(`/admin/users/${selectedUser.id}`, editForm);
      toast.success('Profile updated successfully');
      setSelectedUser(res.data.profile);
      setIsEditingProfile(false);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update profile');
    }
  };

  // Filters logic - Exclusively Patients
  const filteredUsers = allUsers.filter(u => {
    if (u.role !== 'Patient') return false;
    
    const matchesSearch = u.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          u.phone?.includes(searchQuery);
    return matchesSearch;
  });

  // Calculate age from date of birth
  const calculateAge = (dobString) => {
    if (!dobString) return null;
    const dob = new Date(dobString);
    const diffMs = Date.now() - dob.getTime();
    const ageDate = new Date(diffMs);
    return Math.abs(ageDate.getUTCFullYear() - 1970);
  };

  // Helper for role meta details
  const getRoleMeta = (role) => {
    switch (role) {
      case 'Patient':
        return { color: 'bg-violet-100 text-violet-700 dark:bg-violet-950/40 dark:text-violet-400', grad: 'from-violet-500 to-indigo-600', icon: HeartPulse };
      case 'Doctor':
        return { color: 'bg-teal-100 text-teal-700 dark:bg-teal-950/40 dark:text-teal-400', grad: 'from-teal-500 to-cyan-600', icon: Stethoscope };
      case 'Nurse':
        return { color: 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400', grad: 'from-rose-500 to-pink-600', icon: Activity };
      case 'Ambulance Driver':
        return { color: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400', grad: 'from-amber-500 to-orange-600', icon: Car };
      case 'Admin':
        return { color: 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400', grad: 'from-blue-600 to-slate-800', icon: Shield };
      default:
        return { color: 'bg-slate-100 text-slate-700 dark:bg-slate-900/20 dark:text-slate-400', grad: 'from-slate-500 to-slate-700', icon: Users };
    }
  };

  return (
    <div className="space-y-6 relative min-h-[calc(100vh-140px)]">
      {/* Top Header */}
      <motion.div variants={it} initial="hidden" animate="show">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <p className="text-sm font-semibold text-slate-400 dark:text-slate-500 mb-1 uppercase tracking-wider">Hospital Administration</p>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">Manage Patients</h1>
          </div>
          <button onClick={fetchUsers} className="btn-secondary py-2 text-sm flex items-center gap-2">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh List
          </button>
        </div>
      </motion.div>

      {/* Main Directory Area */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Left Side: Patients List */}
        <div className="xl:col-span-2 space-y-4">
          {/* Controls Panel */}
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
              {/* Search */}
              <div className="relative flex-1">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search by patient name, email, or phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 text-slate-900 dark:text-white transition-all placeholder-slate-400"
                />
              </div>
            </div>
          </div>

          {/* Directory Card */}
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-violet-900/20 text-xs font-semibold text-slate-400 uppercase tracking-wider bg-slate-50/50 dark:bg-slate-950/20">
                    <th className="py-3 px-4">Patient</th>
                    <th className="py-3 px-4">Registered On</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-violet-900/10">
                  {loading ? (
                    <tr>
                      <td colSpan="3" className="py-16 text-center text-slate-400 text-sm">
                        <RefreshCw className="animate-spin mx-auto mb-2.5 text-violet-500" size={24} />
                        Loading patient directory...
                      </td>
                    </tr>
                  ) : filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan="3" className="py-16 text-center text-slate-400 text-sm">
                        No patient records match your criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => {
                      const { grad: roleGrad } = getRoleMeta(u.role);
                      const regDate = u.created_at ? new Date(u.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : 'N/A';
                      const isSelected = selectedUser?.id === u.id;

                      return (
                        <tr 
                          key={u.id} 
                          onClick={() => { setSelectedUser(u); setIsEditingProfile(false); setEditForm(u); }}
                          className={`group cursor-pointer transition-all duration-150 ${isSelected ? 'bg-violet-500/10 dark:bg-violet-500/5' : 'hover:bg-slate-50/50 dark:hover:bg-violet-950/5'}`}
                        >
                          <td className="py-4 px-4 flex items-center gap-3.5">
                            <div 
                              className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-sm shrink-0"
                              style={{ background: `linear-gradient(135deg, ${roleGrad.split(' ')[1]}, ${roleGrad.split(' ')[3]})` }}
                            >
                              {u.full_name?.substring(0, 2)?.toUpperCase() || 'PT'}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors truncate">{u.full_name}</p>
                              <p className="text-xs text-slate-400 dark:text-slate-500 truncate">{u.email}</p>
                            </div>
                          </td>
                          <td className="py-4 px-4 text-xs text-slate-500 dark:text-slate-400">
                            {regDate}
                          </td>
                          <td className="py-4 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex gap-2 justify-end">
                              <button
                                onClick={() => { setSelectedUser(u); setIsEditingProfile(false); setEditForm(u); setShowAssignModal(true); }}
                                className="w-8 h-8 rounded-lg bg-violet-50 dark:bg-violet-900/20 flex items-center justify-center text-violet-600 dark:text-violet-400 hover:bg-violet-100 dark:hover:bg-violet-900/40 transition-colors"
                                title="Assign Nurse"
                              >
                                <HeartPulse size={14} />
                              </button>
                              <button
                                onClick={() => { setSelectedUser(u); setIsEditingProfile(false); setEditForm(u); }}
                                className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-violet-100 dark:hover:bg-violet-950/40 hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
                                title="View Details"
                              >
                                <ArrowUpRight size={14} />
                              </button>
                              <button
                                onClick={() => handleDeleteUser(u.id, u.full_name)}
                                disabled={isDeleting}
                                className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/20 flex items-center justify-center text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/40 transition-colors disabled:opacity-50"
                                title="Delete Account"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Side: Profile Details Side-Panel/Drawer */}
        <div className="xl:col-span-1">
          <AnimatePresence mode="wait">
            {selectedUser ? (
              <motion.div
                key={selectedUser.id}
                initial={{ opacity: 0, x: 25 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 25 }}
                className="glass-card rounded-2xl overflow-hidden border-t-4 shadow-xl sticky top-6"
                style={{ borderTopColor: getRoleMeta(selectedUser.role).grad.includes('teal') ? '#0d9488' : getRoleMeta(selectedUser.role).grad.includes('violet') ? '#7c3aed' : getRoleMeta(selectedUser.role).grad.includes('rose') ? '#e11d48' : '#3b82f6' }}
              >
                {/* Header Profile Cover */}
                <div className="p-6 text-center border-b border-slate-100 dark:border-violet-900/20 relative">
                  <div className="absolute right-4 top-4 flex gap-2">
                    {!isEditingProfile && (
                      <button 
                        onClick={() => { setIsEditingProfile(true); setEditForm(selectedUser); }}
                        className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 text-blue-500 transition-colors"
                        title="Edit Profile"
                      >
                        <Edit2 size={14} />
                      </button>
                    )}
                    <button 
                      onClick={() => { setSelectedUser(null); setIsEditingProfile(false); }}
                      className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  <div 
                    className="w-20 h-20 rounded-2xl mx-auto flex items-center justify-center text-white font-extrabold text-2xl shadow-md mb-4 bg-gradient-to-br"
                    style={{ background: `linear-gradient(135deg, ${getRoleMeta(selectedUser.role).grad.split(' ')[1]}, ${getRoleMeta(selectedUser.role).grad.split(' ')[3]})` }}
                  >
                    {selectedUser.full_name?.substring(0, 2)?.toUpperCase() || 'PT'}
                  </div>

                  {isEditingProfile ? (
                    <input 
                      type="text" 
                      value={editForm.full_name || ''} 
                      onChange={e => setEditForm({...editForm, full_name: e.target.value})}
                      className="w-full text-center font-extrabold text-slate-900 dark:text-white text-lg bg-transparent border-b-2 border-violet-500 focus:outline-none focus:border-violet-600 px-2 py-1"
                    />
                  ) : (
                    <h3 className="font-extrabold text-slate-900 dark:text-white text-lg leading-tight">{selectedUser.full_name}</h3>
                  )}
                  
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">{selectedUser.email}</p>
                  
                  <div className="mt-3 flex justify-center">
                    <span className={`px-3 py-0.5 rounded-full text-xs font-bold ${getRoleMeta(selectedUser.role).color}`}>
                      {selectedUser.role}
                    </span>
                  </div>
                </div>

                {/* Profile Details List */}
                <div className="p-6 space-y-5">
                  {/* Specialized Clinical Data Block for Patient */}
                  {selectedUser.role === 'Patient' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                        {/* Blood Group */}
                        <div className="bg-slate-50 dark:bg-slate-900/40 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                          <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider mb-0.5">Blood Group</p>
                          <p className="text-sm font-bold text-rose-500 flex items-center gap-1.5">
                            <Award size={15} /> {selectedUser.blood_group || 'O+'}
                          </p>
                        </div>

                        {/* Health Status */}
                        <div className="bg-slate-50 dark:bg-slate-900/40 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                          <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider mb-0.5">Vitals Status</p>
                          <p className={`text-sm font-bold flex items-center gap-1.5 ${
                            selectedUser.health_status === 'Critical' ? 'text-rose-500' :
                            selectedUser.health_status === 'Recovering' ? 'text-amber-500' :
                            'text-emerald-500'
                          }`}>
                            <Activity size={15} /> {selectedUser.health_status || 'Stable'}
                          </p>
                        </div>
                      </div>

                      {/* Health Score Gauge */}
                      <div className="bg-gradient-to-br from-violet-500/5 to-indigo-500/5 p-4 rounded-xl border border-violet-500/10">
                        <div className="flex justify-between items-center mb-2">
                          <p className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Health Score Scorecard</p>
                          <span className="text-xs font-extrabold text-violet-600 dark:text-violet-400">{selectedUser.health_score || 85}/100</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div 
                            className="h-full bg-gradient-to-r from-violet-500 to-indigo-600 rounded-full transition-all duration-500" 
                            style={{ width: `${selectedUser.health_score || 85}%` }}
                          ></div>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-2">
                          Last Assessed: {selectedUser.last_health_assessment ? new Date(selectedUser.last_health_assessment).toLocaleString() : 'Recent'}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Demographic Grid */}
                  <div className="space-y-3.5 pt-2">
                    <h4 className="text-xs font-black uppercase text-slate-400 tracking-wider border-b border-slate-100 dark:border-violet-900/10 pb-1.5">Demographics</h4>

                    {/* Email */}
                    <div className="flex items-start gap-3">
                      <Mail size={16} className="text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                      <div className="min-w-0 w-full">
                        <p className="text-[10px] font-bold text-slate-400 uppercase leading-none mb-1">Email address</p>
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 break-all">{selectedUser.email}</p>
                      </div>
                    </div>

                    {/* Phone */}
                    <div className="flex items-start gap-3">
                      <Phone size={16} className="text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                      <div className="w-full">
                        <p className="text-[10px] font-bold text-slate-400 uppercase leading-none mb-1">Phone Number</p>
                        {isEditingProfile ? (
                          <input type="tel" value={editForm.phone || ''} onChange={e => setEditForm({...editForm, phone: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-900 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:border-violet-500" />
                        ) : (
                          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">{selectedUser.phone || 'N/A'}</p>
                        )}
                      </div>
                    </div>

                    {/* Age / DOB */}
                    <div className="flex items-start gap-3">
                      <Calendar size={16} className="text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                      <div className="w-full">
                        <p className="text-[10px] font-bold text-slate-400 uppercase leading-none mb-1">Date of Birth / Age</p>
                        {isEditingProfile ? (
                          <input type="date" value={editForm.date_of_birth || ''} onChange={e => setEditForm({...editForm, date_of_birth: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-900 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:border-violet-500" />
                        ) : (
                          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                            {selectedUser.date_of_birth ? (
                              <>
                                {new Date(selectedUser.date_of_birth).toLocaleDateString()} 
                                <span className="text-xs text-slate-400 font-normal"> ({calculateAge(selectedUser.date_of_birth)} yrs old)</span>
                              </>
                            ) : 'N/A'}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Gender */}
                    <div className="flex items-start gap-3">
                      <Award size={16} className="text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                      <div className="w-full">
                        <p className="text-[10px] font-bold text-slate-400 uppercase leading-none mb-1">Gender</p>
                        {isEditingProfile ? (
                          <select value={editForm.gender || ''} onChange={e => setEditForm({...editForm, gender: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-900 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:border-violet-500">
                            <option value="">Select Gender</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                          </select>
                        ) : (
                          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 capitalize">{selectedUser.gender || 'Not specified'}</p>
                        )}
                      </div>
                    </div>

                    {/* Address */}
                    <div className="flex items-start gap-3">
                      <MapPin size={16} className="text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                      <div className="w-full">
                        <p className="text-[10px] font-bold text-slate-400 uppercase leading-none mb-1">Home Address</p>
                        {isEditingProfile ? (
                          <textarea value={editForm.address || ''} onChange={e => setEditForm({...editForm, address: e.target.value})} rows="2" className="w-full bg-slate-50 dark:bg-slate-900 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:border-violet-500" />
                        ) : (
                          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 leading-normal">{selectedUser.address || 'N/A'}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions Cover */}
                  <div className="pt-4 border-t border-slate-100 dark:border-violet-900/20 space-y-2">
                    {isEditingProfile ? (
                      <div className="flex gap-2">
                        <button
                          onClick={handleUpdateProfile}
                          className="flex-1 btn-primary py-2.5 rounded-xl text-sm font-bold flex justify-center items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white transition-colors shadow-lg shadow-emerald-500/20"
                        >
                          <Save size={15} /> Save Changes
                        </button>
                        <button
                          onClick={() => { setIsEditingProfile(false); setEditForm(selectedUser); }}
                          className="flex-1 btn-secondary bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 py-2.5 rounded-xl text-sm font-bold flex justify-center items-center transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        {selectedUser.role === 'Patient' && (
                          <button
                            onClick={() => setShowAssignModal(true)}
                            className="w-full btn-primary py-2.5 rounded-xl text-sm font-bold flex justify-center items-center gap-2 transition-colors shadow-lg shadow-violet-500/20"
                            style={{ background: 'linear-gradient(135deg, #7c3aed, #0d9488)' }}
                          >
                            <HeartPulse size={15} className="text-white" /> <span className="text-white">Assign Nurse</span>
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteUser(selectedUser.id, selectedUser.full_name)}
                          disabled={isDeleting}
                          className="w-full btn-secondary bg-rose-50 dark:bg-rose-950/10 hover:bg-rose-100 dark:hover:bg-rose-950/30 text-rose-600 dark:text-rose-400 py-2.5 rounded-xl text-sm font-bold flex justify-center items-center gap-2 border-rose-100/50 transition-colors disabled:opacity-50"
                        >
                          <Trash2 size={15} /> Delete Patient Account
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="glass-card rounded-2xl p-8 text-center text-slate-400 dark:text-slate-500 border border-dashed border-slate-200 dark:border-slate-800"
              >
                <Users size={32} className="mx-auto mb-3 text-slate-300 dark:text-slate-600" />
                <h4 className="font-bold text-slate-700 dark:text-slate-300 mb-1">Select an Account</h4>
                <p className="text-xs">Click a user in the directory to inspect their full profile, clinical vitals, and home diagnostics.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {showAssignModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
            onClick={e => { if (e.target === e.currentTarget) setShowAssignModal(false); }}
          >
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-950 rounded-3xl shadow-2xl w-full max-w-lg border border-slate-100 dark:border-slate-800 overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between"
                style={{ background: 'linear-gradient(135deg, #7c3aed15, #0d948815)' }}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl flex items-center justify-center text-white" style={{ background: 'linear-gradient(135deg, #7c3aed, #0d9488)' }}>
                    <HeartPulse size={18} />
                  </div>
                  <div>
                    <h2 className="font-black text-slate-900 dark:text-white">Assign Nurse</h2>
                    <p className="text-xs text-slate-500">To {selectedUser?.full_name}</p>
                  </div>
                </div>
                <button onClick={() => setShowAssignModal(false)} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                  <X size={18} className="text-slate-400" />
                </button>
              </div>

              <form onSubmit={handleAssignNurse} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">Select Nurse *</label>
                  <select value={assignForm.nurse_id} onChange={e => setAssignForm(p => ({...p, nurse_id: e.target.value}))} required
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500">
                    <option value="">-- Choose a Nurse --</option>
                    {nurses.map(n => <option key={n.id} value={n.id}>{n.full_name} {n.gender ? `(${n.gender})` : ''}</option>)}
                  </select>
                </div>
                
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">Task Description *</label>
                  <input type="text" value={assignForm.task} onChange={e => setAssignForm(p => ({...p, task: e.target.value}))} required placeholder="e.g. Daily Checkup, Medication Administration"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">Ward</label>
                    <input type="text" value={assignForm.ward} onChange={e => setAssignForm(p => ({...p, ward: e.target.value}))} placeholder="General Ward"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">Priority</label>
                    <select value={assignForm.priority} onChange={e => setAssignForm(p => ({...p, priority: e.target.value}))}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500">
                      <option value="normal">Normal</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">Scheduled At</label>
                  <input type="datetime-local" value={assignForm.scheduled_at} onChange={e => setAssignForm(p => ({...p, scheduled_at: e.target.value}))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
                </div>

                <button type="submit" disabled={isAssigning}
                  className="w-full py-3 mt-2 rounded-xl font-bold text-white shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  style={{ background: 'linear-gradient(135deg, #7c3aed, #0d9488)' }}>
                  {isAssigning ? 'Assigning...' : 'Assign Nurse'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ManageUsers;
