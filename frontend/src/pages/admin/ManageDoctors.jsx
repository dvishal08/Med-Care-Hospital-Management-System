import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../lib/axios';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { 
  Search, Filter, Trash2, X, Phone, Mail, Award, 
  Activity, Stethoscope, Star, DollarSign, Calendar, 
  MapPin, Shield, RefreshCw, ArrowUpRight, GraduationCap
} from 'lucide-react';
import toast from 'react-hot-toast';

const c = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const it = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.28 } } };

const ManageDoctors = () => {
  const [allDoctors, setAllDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('All');
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const token = useAuthStore(state => state.token);

  const fetchDoctors = async () => {
    try {
      const res = await api.get('/doctors');
      setAllDoctors(res.data.doctors || []);
    } catch (err) {
      toast.error('Failed to load registered doctors');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchDoctors();
    }

    // Subscribe to databases to keep doctor stats live
    const channel = supabase
      .channel('admin-manage-doctors-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'doctors' }, () => {
        console.log('Doctors directory sync: doctors table updated!');
        fetchDoctors();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        console.log('Doctors directory sync: profiles table updated!');
        fetchDoctors();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [token]);

  // Update selectedDoctor details if updated in the directory list
  useEffect(() => {
    if (selectedDoctor) {
      const updated = allDoctors.find(d => d.id === selectedDoctor.id);
      if (updated) setSelectedDoctor(updated);
    }
  }, [allDoctors]);

  const handleDeleteDoctor = async (doctorId, doctorName) => {
    if (window.confirm(`Are you absolutely sure you want to delete ${doctorName}'s physician credentials? This will permanently delete their schedules, appointments, prescriptions, and administrative profile.`)) {
      setIsDeleting(true);
      try {
        await api.delete(`/admin/users/${doctorId}`);
        toast.success(`Physician account for ${doctorName} successfully deleted`);
        if (selectedDoctor?.id === doctorId) setSelectedDoctor(null);
        fetchDoctors();
      } catch (err) {
        toast.error(err.response?.data?.error || 'Failed to delete physician account');
      } finally {
        setIsDeleting(false);
      }
    }
  };

  // Unique list of specialties for filter
  const specialties = ['All', ...new Set(allDoctors.map(d => d.specialty).filter(Boolean))];

  // Filters logic
  const filteredDoctors = allDoctors.filter(d => {
    const name = d.profiles?.full_name || '';
    const email = d.profiles?.email || '';
    const specialty = d.specialty || '';
    
    const matchesSearch = name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          specialty.toLowerCase().includes(searchQuery.toLowerCase());
                          
    const matchesSpecialty = selectedSpecialty === 'All' || d.specialty === selectedSpecialty;
    return matchesSearch && matchesSpecialty;
  });

  return (
    <div className="space-y-6 relative min-h-[calc(100vh-140px)]">
      {/* Top Header */}
      <motion.div variants={it} initial="hidden" animate="show">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <p className="text-sm font-semibold text-slate-400 dark:text-slate-500 mb-1 uppercase tracking-wider">Hospital Administration</p>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">Manage Doctors</h1>
          </div>
          <button onClick={fetchDoctors} className="btn-secondary py-2 text-sm flex items-center gap-2">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh Directory
          </button>
        </div>
      </motion.div>

      {/* Main Directory Area */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Left Side: Doctors List */}
        <div className="xl:col-span-2 space-y-4">
          {/* Controls Panel */}
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
              {/* Search */}
              <div className="relative flex-1">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search by physician name, specialty, or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 text-slate-900 dark:text-white transition-all placeholder-slate-400"
                />
              </div>

              {/* Specialty filter dropdown */}
              <div className="relative flex gap-2">
                <select
                  value={selectedSpecialty}
                  onChange={(e) => setSelectedSpecialty(e.target.value)}
                  className="w-full md:w-56 px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 text-slate-900 dark:text-white cursor-pointer pr-9"
                >
                  {specialties.map(spec => (
                    <option key={spec} value={spec}>
                      {spec === 'All' ? 'All Specialties' : spec}
                    </option>
                  ))}
                </select>
                <Filter className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Directory Card */}
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-violet-900/20 text-xs font-semibold text-slate-400 uppercase tracking-wider bg-slate-50/50 dark:bg-slate-950/20">
                    <th className="py-3 px-4">Physician</th>
                    <th className="py-3 px-4">Rating</th>
                    <th className="py-3 px-4">Consultation Fee</th>
                    <th className="py-3 px-4">Availability</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-violet-900/10">
                  {loading ? (
                    <tr>
                      <td colSpan="5" className="py-16 text-center text-slate-400 text-sm">
                        <RefreshCw className="animate-spin mx-auto mb-2.5 text-teal-500" size={24} />
                        Loading physician directory...
                      </td>
                    </tr>
                  ) : filteredDoctors.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="py-16 text-center text-slate-400 text-sm">
                        No physicians match your criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredDoctors.map((d) => {
                      const name = d.profiles?.full_name || 'Dr. Physician';
                      const email = d.profiles?.email || 'N/A';
                      const isSelected = selectedDoctor?.id === d.id;

                      return (
                        <tr 
                          key={d.id} 
                          onClick={() => setSelectedDoctor(d)}
                          className={`group cursor-pointer transition-all duration-150 ${isSelected ? 'bg-teal-500/10 dark:bg-teal-500/5' : 'hover:bg-slate-50/50 dark:hover:bg-violet-950/5'}`}
                        >
                          <td className="py-4 px-4 flex items-center gap-3.5">
                            <div 
                              className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-sm shrink-0 bg-gradient-to-br from-teal-500 to-cyan-600"
                            >
                              {name.substring(0, 2)?.toUpperCase() || 'DR'}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors truncate">{name}</p>
                              <p className="text-xs text-slate-400 dark:text-slate-500 truncate">{d.specialty} · {d.experience_years || 0} yrs exp</p>
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <span className="text-xs font-bold text-amber-500 flex items-center gap-1">
                              <Star size={13} fill="currentColor" /> {Number(d.rating || 4.5).toFixed(1)} <span className="text-slate-400 font-normal">({d.reviews_count || 0})</span>
                            </span>
                          </td>
                          <td className="py-4 px-4 text-xs font-bold text-slate-700 dark:text-slate-300">
                            ${d.fee} / visit
                          </td>
                          <td className="py-4 px-4">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              d.available 
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400' 
                                : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                            }`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${d.available ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}></span>
                              {d.available ? 'Active' : 'Offline'}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex gap-2 justify-end">
                              <button
                                onClick={() => setSelectedDoctor(d)}
                                className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-teal-100 dark:hover:bg-teal-950/40 hover:text-teal-600 dark:hover:text-teal-400 transition-colors"
                                title="View details"
                              >
                                <ArrowUpRight size={14} />
                              </button>
                              <button
                                onClick={() => handleDeleteDoctor(d.id, name)}
                                disabled={isDeleting}
                                className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/20 flex items-center justify-center text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/40 transition-colors disabled:opacity-50"
                                title="Delete credentials"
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

        {/* Right Side: Doctor Profile Details Panel */}
        <div className="xl:col-span-1">
          <AnimatePresence mode="wait">
            {selectedDoctor ? (
              <motion.div
                key={selectedDoctor.id}
                initial={{ opacity: 0, x: 25 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 25 }}
                className="glass-card rounded-2xl overflow-hidden border-t-4 border-teal-500 shadow-xl sticky top-6"
              >
                {/* Header Profile Cover */}
                <div className="p-6 text-center border-b border-slate-100 dark:border-violet-900/20 relative bg-gradient-to-b from-teal-500/5 to-transparent">
                  <button 
                    onClick={() => setSelectedDoctor(null)}
                    className="absolute right-4 top-4 p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
                  >
                    <X size={14} />
                  </button>

                  <div 
                    className="w-20 h-20 rounded-2xl mx-auto flex items-center justify-center text-white font-extrabold text-2xl shadow-md mb-4 bg-gradient-to-br from-teal-500 to-cyan-600"
                  >
                    {(selectedDoctor.profiles?.full_name || 'Dr').substring(0, 2)?.toUpperCase()}
                  </div>

                  <h3 className="font-extrabold text-slate-900 dark:text-white text-lg leading-tight">{selectedDoctor.profiles?.full_name}</h3>
                  <p className="text-xs font-semibold text-teal-600 dark:text-teal-400 mt-1">{selectedDoctor.specialty} Specialist</p>
                  
                  <div className="mt-3 flex justify-center">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-bold ${
                      selectedDoctor.available 
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400' 
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${selectedDoctor.available ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
                      {selectedDoctor.available ? 'Available Now' : 'Offline'}
                    </span>
                  </div>
                </div>

                {/* Profile Details List */}
                <div className="p-6 space-y-5">
                  {/* Physician Credentials Summary */}
                  <div className="grid grid-cols-3 gap-2.5">
                    {/* Experience */}
                    <div className="bg-slate-50 dark:bg-slate-900/40 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 text-center">
                      <p className="text-[9px] font-black uppercase text-slate-400 tracking-wider mb-0.5">Practice</p>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{selectedDoctor.experience_years || 0} yrs</p>
                    </div>

                    {/* Fee */}
                    <div className="bg-slate-50 dark:bg-slate-900/40 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 text-center">
                      <p className="text-[9px] font-black uppercase text-slate-400 tracking-wider mb-0.5">Consult Fee</p>
                      <p className="text-xs font-bold text-teal-600 dark:text-teal-400">${selectedDoctor.fee}</p>
                    </div>

                    {/* Rating */}
                    <div className="bg-slate-50 dark:bg-slate-900/40 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 text-center">
                      <p className="text-[9px] font-black uppercase text-slate-400 tracking-wider mb-0.5">Rating</p>
                      <p className="text-xs font-bold text-amber-500 flex items-center justify-center gap-0.5">
                        <Star size={11} fill="currentColor" /> {Number(selectedDoctor.rating || 4.5).toFixed(1)}
                      </p>
                    </div>
                  </div>

                  {/* Bio statement */}
                  {selectedDoctor.bio && (
                    <div className="space-y-1.5">
                      <h4 className="text-xs font-black uppercase text-slate-400 tracking-wider border-b border-slate-100 dark:border-violet-900/10 pb-1">Professional Bio</h4>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed italic">
                        "{selectedDoctor.bio}"
                      </p>
                    </div>
                  )}

                  {/* Specialty tag cloud */}
                  {selectedDoctor.tags && selectedDoctor.tags.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-black uppercase text-slate-400 tracking-wider border-b border-slate-100 dark:border-violet-900/10 pb-1">Specialties & Tags</h4>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedDoctor.tags.map(tag => (
                          <span key={tag} className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/20 text-teal-600 dark:text-teal-400 border border-teal-100/55 dark:border-teal-950/40">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Demographic Grid */}
                  <div className="space-y-3.5 pt-2">
                    <h4 className="text-xs font-black uppercase text-slate-400 tracking-wider border-b border-slate-100 dark:border-violet-900/10 pb-1.5">Affiliation & Contact</h4>

                    {/* Hospital */}
                    <div className="flex items-start gap-3">
                      <GraduationCap size={16} className="text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase leading-none">Affiliation / Hospital</p>
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">{selectedDoctor.hospital || 'Thani Main Hospital'}</p>
                      </div>
                    </div>

                    {/* Email */}
                    <div className="flex items-start gap-3">
                      <Mail size={16} className="text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold text-slate-400 uppercase leading-none">Professional Email</p>
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 break-all">{selectedDoctor.profiles?.email || 'N/A'}</p>
                      </div>
                    </div>

                    {/* Phone */}
                    <div className="flex items-start gap-3">
                      <Phone size={16} className="text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase leading-none">Contact Number</p>
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">{selectedDoctor.profiles?.phone || 'N/A'}</p>
                      </div>
                    </div>
                  </div>

                  {/* Actions Cover */}
                  <div className="pt-4 border-t border-slate-100 dark:border-violet-900/20">
                    <button
                      onClick={() => handleDeleteDoctor(selectedDoctor.id, selectedDoctor.profiles?.full_name || 'Physician')}
                      disabled={isDeleting}
                      className="w-full btn-secondary bg-rose-50 dark:bg-rose-950/10 hover:bg-rose-100 dark:hover:bg-rose-950/30 text-rose-600 dark:text-rose-400 py-2.5 rounded-xl text-sm font-bold flex justify-center items-center gap-2 border-rose-100/50 transition-colors disabled:opacity-50"
                    >
                      <Trash2 size={15} /> Delete Physician Credentials
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="glass-card rounded-2xl p-8 text-center text-slate-400 dark:text-slate-500 border border-dashed border-slate-200 dark:border-slate-800"
              >
                <Stethoscope size={32} className="mx-auto mb-3 text-slate-300 dark:text-slate-600" />
                <h4 className="font-bold text-slate-700 dark:text-slate-300 mb-1">Select a Physician</h4>
                <p className="text-xs">Select a registered doctor from the directory to review experience, consult charges, patients rating, availability, and professional bio details.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default ManageDoctors;
