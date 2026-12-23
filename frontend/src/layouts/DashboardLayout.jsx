import { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import api from '../lib/axios';
import toast from 'react-hot-toast';
import {
  LayoutDashboard, Search, Calendar, ShieldAlert, FileText,
  Stethoscope, Users, ClipboardList, Car, LogOut, Bell,
  Sun, Moon, ChevronRight, Menu, X, Activity, HeartPulse,
  Ambulance, BarChart3, UserCheck, MessagesSquare,
  UserPlus, Check, Siren, MapPin, Clock, Baby, AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import AnimatedBackground from '../components/ui/AnimatedBackground';
import { ClickSpark, ShinyText } from '../components/reactbits/MedcareModulePrimitives';

const MENUS = {
  Patient: [
    { label: 'Dashboard',     path: '/dashboard',               icon: LayoutDashboard },
    { label: 'Find Doctors',  path: '/dashboard/find-doctors',  icon: Search },
    { label: 'Appointments',  path: '/dashboard/appointments',  icon: Calendar },
    { label: 'Pregnancy Care', path: '/dashboard/pregnancy',     icon: Baby },
    { label: 'Prescriptions', path: '/dashboard/prescriptions', icon: FileText },
    { label: 'Medical Reports', path: '/dashboard/reports', icon: ClipboardList },
    { label: 'Assigned Nurse', path: '/dashboard/nurse',       icon: HeartPulse },
    { label: 'Book Ambulance', path: '/dashboard/book-ambulance', icon: Ambulance },
    { label: 'Messages',      path: '/dashboard/messages',      icon: MessagesSquare },
    { label: 'Emergency SOS', path: '/dashboard/emergency',     icon: ShieldAlert, danger: true },
  ],
  Doctor: [
    { label: 'Dashboard',   path: '/doctor/dashboard',  icon: LayoutDashboard },
    { label: 'My Patients', path: '/doctor/patients',   icon: Users },
    { label: 'Nurses',      path: '/doctor/nurses',     icon: HeartPulse },
    { label: 'Schedule',    path: '/doctor/schedule',   icon: Calendar },
    { label: 'Medical Reports', path: '/doctor/reports', icon: ClipboardList },
    { label: 'Messages',    path: '/doctor/messages',   icon: MessagesSquare },
  ],
  Nurse: [
    { label: 'Dashboard',   path: '/nurse/dashboard',   icon: LayoutDashboard },
    { label: 'My Patients', path: '/nurse/patients',    icon: Users },
    { label: 'Attendance',  path: '/nurse/attendance',  icon: UserCheck },
  ],
  'Ambulance Driver': [
    { label: 'Dashboard',          path: '/driver/dashboard', icon: LayoutDashboard },
    { label: 'Ambulance Bookings', path: '/driver/bookings',  icon: Ambulance },
    { label: 'Emergency Req',      path: '/driver/requests',  icon: ShieldAlert, danger: true },
  ],
  Admin: [
    { label: 'Dashboard',       path: '/admin/dashboard',    icon: LayoutDashboard },
    { label: 'Manage Patients', path: '/admin/users',        icon: Users },
    { label: 'Manage Doctors',  path: '/admin/doctors',      icon: Stethoscope },
    { label: 'Assign Nurse',    path: '/admin/assign-nurse', icon: HeartPulse },
    { label: 'Emergencies',     path: '/admin/emergencies',  icon: ShieldAlert, danger: true },
    { label: 'Complaints',      path: '/admin/complaints',   icon: AlertCircle },
  ],
  Family: [
    { label: 'Dashboard',     path: '/family/dashboard', icon: LayoutDashboard },
    { label: 'Linked Patients',   path: '/family/members',   icon: Users },
    { label: 'Pregnancy Care', path: '/family/pregnancy',   icon: Baby },
    { label: 'Prescriptions', path: '/family/prescriptions', icon: FileText },
    { label: 'Medical Reports', path: '/family/reports', icon: ClipboardList },
    { label: 'Messages',      path: '/family/messages',  icon: MessagesSquare },
  ],
};

const ROLE_META = {
  Patient:          { grad: 'from-blue-600 to-indigo-600', text: 'text-blue-600 dark:text-blue-400', Icon: HeartPulse },
  Doctor:           { grad: 'from-sky-500 to-blue-600',    text: 'text-sky-600 dark:text-sky-400',    Icon: Stethoscope },
  Nurse:            { grad: 'from-cyan-500 to-blue-500',   text: 'text-cyan-600 dark:text-cyan-400',  Icon: Activity },
  'Ambulance Driver':{ grad: 'from-amber-500 to-orange-500', text: 'text-amber-600 dark:text-amber-400',  Icon: Ambulance },
  Admin:            { grad: 'from-slate-700 to-blue-900',  text: 'text-slate-700 dark:text-slate-300',  Icon: BarChart3 },
  Family:           { grad: 'from-blue-500 to-blue-700',   text: 'text-blue-600 dark:text-blue-400',   Icon: Users },
};

const NavItem = ({ item, isCollapsed, isActive, onClick }) => {
  const Icon = item.icon;
  return (
    <button onClick={onClick} title={isCollapsed ? item.label : undefined}
      className={`nav-item ${isActive ? 'active' : ''} ${item.danger ? '!text-rose-500 hover:!bg-rose-50/80 dark:hover:!bg-rose-900/20' : ''} ${isCollapsed ? 'justify-center !px-0' : ''}`}>
      <Icon size={17} className={`shrink-0 ${isActive ? 'text-blue-600' : item.danger ? 'text-rose-500' : 'text-slate-400'}`} />
      {!isCollapsed && <span className="flex-1 text-left">{item.label}</span>}
      {!isCollapsed && isActive && <div className="w-1.5 h-1.5 rounded-full bg-blue-600"></div>}
    </button>
  );
};

const DashboardLayout = () => {
  const { user, role, logout, profile, updateProfile } = useAuthStore();
  const { isDarkMode, toggleDarkMode } = useThemeStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [recentMessages, setRecentMessages] = useState([]);
  const [profileIncomplete, setProfileIncomplete] = useState(false);
  const [profileData, setProfileData] = useState({});
  const [activeEmergencies, setActiveEmergencies] = useState([]);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);

  const menuItems = MENUS[role] || [];
  const meta = ROLE_META[role] || ROLE_META.Patient;

  useEffect(() => {
    const check = () => { const m = window.innerWidth < 1024; setIsMobile(m); if (m) setIsCollapsed(false); };
    check(); window.addEventListener('resize', check); return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);

  useEffect(() => { setIsMobileOpen(false); }, [location.pathname]);

  useEffect(() => {
    if (user?.id) {
      // Initial fetch
      api.get('/notifications').then(res => {
        setRecentMessages(res.data.notifications || []);
      }).catch(err => console.error(err));

      // Real-time subscription (only when Supabase client is configured)
      if (!isSupabaseConfigured) return;

      const channel = supabase
        .channel(`notifications_${user.id}`)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
          (payload) => {
            console.log('🔔 New notification received:', payload.new);
            setRecentMessages(prev => [payload.new, ...prev]);
            
            // Show toast for new notification
            toast.success(payload.new.title, {
              icon: '🔔',
              style: { borderRadius: '15px', background: '#1e293b', color: '#fff' }
            });
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user?.id]);

  useEffect(() => {
    if (user?.id) {
      api.get('/profile').then(res => {
        const p = res.data.profile;
        setProfileData(p || {});
        updateProfile(p || {});
      }).catch(err => console.error(err));
    }
  }, [user?.id, role]);

  useEffect(() => {
    if (user?.id && (role === 'Family' || role === 'Ambulance Driver')) {
      const checkEmergencies = async () => {
        try {
          const endpoint = role === 'Family' ? '/family/active-emergencies' : '/driver/active-requests';
          const res = await api.get(endpoint);
          const emergencies = res.data.emergencies || [];
          
          // For drivers, we don't want to "acknowledge" in localStorage permanently 
          // because they might need to see new ones. 
          // But for this request, let's follow the "one-time" pop up per emergency ID.
          const acknowledged = JSON.parse(localStorage.getItem('acknowledged_emergencies') || '[]');
          const newEmergencies = emergencies.filter(e => !acknowledged.includes(e.id));
          
          if (newEmergencies.length > 0) {
            setActiveEmergencies(newEmergencies);
            setShowEmergencyModal(true);
          } else {
            // If the modal was showing but no new emergencies, hide it
            if (showEmergencyModal) setShowEmergencyModal(false);
          }
        } catch (err) {
          console.error('Failed to check for active emergencies', err);
        }
      };
      
      checkEmergencies();
      const interval = setInterval(checkEmergencies, 15000); // Check every 15s for drivers
      return () => clearInterval(interval);
    }
  }, [user?.id, role]);

  const handleAcceptEmergency = async (id) => {
    try {
      await api.patch(`/emergencies/${id}`, { 
        status: 'accepted', 
        driver_id: user.id,
        eta_minutes: 10 
      });
      toast.success('Emergency accepted! Please proceed to the location.');
      handleAcknowledgeEmergency();
      navigate('/driver/dashboard');
    } catch (err) {
      toast.error('Failed to accept emergency');
    }
  };

  const handleAcknowledgeEmergency = () => {
    const acknowledged = JSON.parse(localStorage.getItem('acknowledged_emergencies') || '[]');
    const currentIds = activeEmergencies.map(e => e.id);
    localStorage.setItem('acknowledged_emergencies', JSON.stringify([...new Set([...acknowledged, ...currentIds])]));
    setShowEmergencyModal(false);
  };

  const W = isCollapsed ? 68 : 248;

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 transition-colors">
      {/* Brand */}
      <div className={`flex items-center h-16 px-4 shrink-0 border-b border-slate-100 dark:border-slate-800 ${isCollapsed ? 'justify-center' : 'gap-3'}`}>
        <div className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0 shadow-md shadow-blue-500/20"
          style={{ background: 'linear-gradient(135deg, #2563eb, #0284c7)' }}>
          <HeartPulse size={17} strokeWidth={2.5} />
        </div>
        {!isCollapsed && (
          <div className="flex-1 min-w-0">
            <p className="font-black text-slate-900 dark:text-white text-sm leading-none">Medcare<span className="text-blue-600 dark:text-blue-400">Hospital</span></p>
            <p className="text-[10px] font-semibold tracking-widest uppercase mt-0.5">
              <ShinyText text="Management" speed={3} color="#94a3b8" shineColor="#38bdf8" />
            </p>
          </div>
        )}
        {!isMobile && (
          <button onClick={() => setIsCollapsed(v => !v)} className="ml-auto shrink-0 text-slate-400 hover:text-blue-600 transition-colors">
            <ChevronRight size={15} className={`transition-transform duration-300 ${isCollapsed ? '' : 'rotate-180'}`} />
          </button>
        )}
        {isMobile && <button onClick={() => setIsMobileOpen(false)} className="ml-auto text-slate-400 hover:text-slate-700"><X size={17} /></button>}
      </div>

      {/* Role badge */}
      {!isCollapsed && (
        <div className="px-3 py-3">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-blue-50/80 border border-blue-100/70">
            <meta.Icon size={13} className="text-blue-600" />
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700">{role}</span>
          </div>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 px-2.5 py-2 space-y-0.5 overflow-y-auto hide-scrollbar">
        {!isCollapsed && <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">Menu</p>}
        {menuItems.map(item => (
          <NavItem key={item.path} item={item} isCollapsed={isCollapsed}
            isActive={location.pathname === item.path} onClick={() => navigate(item.path)} />
        ))}
      </nav>

      {/* User + Logout */}
      <div className="p-2.5 shrink-0 border-t border-slate-100 space-y-1">
        {!isCollapsed && (
          <div 
            onClick={() => {
              if (role === 'Patient') navigate('/dashboard/profile');
              else if (role === 'Doctor') navigate('/doctor/profile');
              else if (role === 'Nurse') navigate('/nurse/profile');
              else if (role === 'Ambulance Driver') navigate('/driver/profile');
              else if (role === 'Family') navigate('/family/profile');
              else if (role === 'Admin') navigate('/admin/profile');
            }}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl mb-1 cursor-pointer bg-slate-50/80 border border-slate-100 hover:bg-blue-50/80 hover:border-blue-100 transition-colors">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-sm"
              style={{ background: `linear-gradient(135deg, #2563eb, #0284c7)` }}>
              {(profile?.full_name || user?.user_metadata?.full_name || role || 'U').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-800 truncate">{profile?.full_name || user?.user_metadata?.full_name || 'Demo User'}</p>
              <p className="text-[11px] text-slate-400 truncate">{profile?.email || user?.email || 'demo@thani.com'}</p>
            </div>
          </div>
        )}
        <button onClick={async () => {
          await api.post('/auth/logout').catch(() => {});
          logout();
          navigate('/login', { replace: true });
        }}
          className={`nav-item w-full !text-rose-500 hover:!bg-rose-50/80 ${isCollapsed ? 'justify-center !px-0' : ''}`}>
          <LogOut size={16} className="shrink-0" />
          {!isCollapsed && <span className="font-medium">Log Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f8fafc] dark:bg-[#060913] text-slate-800 dark:text-slate-100 relative isolate transition-colors duration-300">
      <AnimatedBackground />

      {profileIncomplete && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center text-amber-500">
                <ShieldAlert size={20} />
              </div>
              <div>
                <h2 className="text-2xl font-black text-slate-900 dark:text-white">Complete Your Profile</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">Please provide the following details to continue.</p>
              </div>
            </div>
            
            <div className="space-y-4 mt-6">
              {/* Phone */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Phone</label>
                <input
                  type="tel"
                  value={profileData.phone || ''}
                  onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-violet-500 outline-none"
                  placeholder="Enter phone number"
                />
              </div>

              {/* DOB */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Date of Birth</label>
                <input
                  type="date"
                  value={profileData.date_of_birth || ''}
                  onChange={(e) => setProfileData({ ...profileData, date_of_birth: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-violet-500 outline-none"
                />
              </div>

              {/* Blood Group */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Blood Group</label>
                <select
                  value={profileData.blood_group || ''}
                  onChange={(e) => setProfileData({ ...profileData, blood_group: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-violet-500 outline-none"
                >
                  <option value="">Select Blood Group</option>
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                </select>
              </div>

              {/* Address */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Address</label>
                <textarea
                  value={profileData.address || ''}
                  onChange={(e) => setProfileData({ ...profileData, address: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-violet-500 outline-none h-20"
                  placeholder="Enter full address"
                />
              </div>
            </div>

            <button
              onClick={async () => {
                if (!profileData.phone || !profileData.date_of_birth || !profileData.blood_group || !profileData.address) {
                  toast.error('Please fill all fields');
                  return;
                }
                try {
                  const res = await api.patch('/profile', profileData);
                  updateProfile(res.data.profile);
                  setProfileIncomplete(false);
                  toast.success('Profile completed successfully!');
                } catch (err) {
                  toast.error('Failed to update profile');
                }
              }}
              className="w-full mt-6 py-3 bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl transition-colors"
            >
              Save and Continue
            </button>
          </div>
        </div>
      )}
      {/* Desktop Sidebar */}
      <motion.aside animate={{ width: isMobile ? 0 : W }} transition={{ duration: 0.22, ease: 'easeInOut' }}
        className="hidden lg:block shrink-0 overflow-hidden">
        <div className="fixed top-0 left-0 h-full bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 shadow-[1px_0_6px_rgba(0,0,0,0.02)] flex flex-col z-30 transition-all duration-220"
          style={{ width: W }}>
          {renderSidebarContent()}
        </div>
      </motion.aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {isMobile && isMobileOpen && (
          <>
            <motion.div key="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40" onClick={() => setIsMobileOpen(false)} />
            <motion.aside key="drawer" initial={{ x: -260 }} animate={{ x: 0 }} exit={{ x: -260 }} transition={{ duration: 0.22, ease: 'easeOut' }}
              className="fixed top-0 left-0 h-full w-60 bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 shadow-2xl z-50 flex flex-col">
              {renderSidebarContent()}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        {/* Topbar */}
        <header className="h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md sticky top-0 z-20 px-4 sm:px-6 flex items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="flex items-center gap-3">
            {isMobile && (
              <button onClick={() => setIsMobileOpen(true)} className="p-2 rounded-xl hover:bg-blue-50 dark:hover:bg-slate-800 text-slate-500 hover:text-blue-600 transition-colors">
                <Menu size={19} />
              </button>
            )}
            <div className="hidden sm:flex items-center gap-2 text-sm">
              <span className="text-slate-400">Medcare Hospital</span>
              <ChevronRight size={13} className="text-slate-300 dark:text-slate-600" />
              <span className="font-bold text-slate-800 dark:text-slate-100">
                {menuItems.find(m => m.path === location.pathname)?.label || 'Dashboard'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Search pill */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl text-slate-400 bg-slate-100 dark:bg-slate-800/80 focus-within:bg-white dark:focus-within:bg-slate-900 transition-colors text-sm border border-slate-200 dark:border-slate-700/50">
              <Search size={14} />
              <input 
                type="text" 
                placeholder="Search doctors..." 
                className="bg-transparent border-none outline-none text-sm text-slate-700 dark:text-slate-200 placeholder-slate-400 w-32 focus:w-48 transition-all"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && globalSearch.trim()) {
                    navigate(`/dashboard/find-doctors?search=${encodeURIComponent(globalSearch.trim())}`);
                  }
                }}
              />
              {globalSearch && (
                <button onClick={() => setGlobalSearch('')} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                  <X size={14} />
                </button>
              )}
              <kbd className="ml-1 text-[10px] bg-white dark:bg-slate-700 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-600">↵</kbd>
            </div>

            {/* Dark mode */}
            <button onClick={toggleDarkMode}
              className="p-2 rounded-xl hover:bg-blue-50 text-slate-500 hover:text-blue-600 transition-all">
              <AnimatePresence mode="wait">
                <motion.div key={isDarkMode ? 'sun' : 'moon'} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.18 }}>
                  {isDarkMode ? <Sun size={17} /> : <Moon size={17} />}
                </motion.div>
              </AnimatePresence>
            </button>

            {/* Notifications */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 rounded-xl hover:bg-blue-50 text-slate-500 hover:text-blue-600 transition-colors relative"
              >
                <Bell size={17} />
                {recentMessages.some(m => !m.read) && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white"></span>
                )}
              </button>

              <AnimatePresence>
                {showNotifications && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 z-50 overflow-hidden"
                  >
                    <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <h3 className="font-bold text-slate-900 dark:text-white text-sm">Recent Messages</h3>
                      {recentMessages.some(m => !m.read) && (
                        <button 
                          onClick={async () => {
                            try {
                              // We could add a bulk endpoint, but for now we'll just loop or update local state
                              // Realistically we should have a bulk endpoint.
                              await api.post('/notifications/mark-all-read');
                              setRecentMessages(prev => prev.map(m => ({ ...m, read: true })));
                            } catch (err) {
                              console.error(err);
                            }
                          }}
                          className="text-[10px] font-bold text-violet-600 dark:text-violet-400 uppercase hover:underline"
                        >
                          Mark all as read
                        </button>
                      )}
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                      {recentMessages.length === 0 ? (
                        <div className="p-4 text-center text-sm text-slate-500 dark:text-slate-400">
                          No recent messages
                        </div>
                      ) : (
                        recentMessages.map(notif => {
                          const isFamilyReq = notif.metadata?.type === 'family_request';
                          
                          return (
                            <div 
                              key={notif.id}
                              className={`w-full p-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex flex-col gap-2 border-b border-slate-100 dark:border-slate-800 last:border-0 text-left ${notif.read ? 'opacity-60' : ''}`}
                            >
                              <div className="flex items-start gap-3">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                                  isFamilyReq ? 'bg-blue-100 text-blue-600' : 'bg-violet-100 text-violet-700 dark:text-violet-300'
                                }`}>
                                  {isFamilyReq ? <UserPlus size={14} /> : <Bell size={14} />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                    {notif.title}
                                  </p>
                                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                                    {notif.message}
                                  </p>
                                  <p className="text-[10px] text-slate-400 mt-0.5">
                                    {new Date(notif.created_at).toLocaleString()}
                                  </p>
                                </div>
                              </div>
                              
                              {isFamilyReq && !notif.read && role === 'Patient' && (
                                <div className="flex gap-2 pl-11">
                                  <button 
                                    onClick={async (e) => {
                                      e.stopPropagation();
                                      try {
                                        await api.patch(`/family/link-status/${notif.metadata.link_id}`, { status: 'active' });
                                        await api.patch(`/notifications/${notif.id}/read`); // Assuming this endpoint exists or we can just update local state
                                        setRecentMessages(prev => prev.map(m => m.id === notif.id ? { ...m, read: true } : m));
                                        toast.success('Request approved!');
                                      } catch (err) {
                                        toast.error('Failed to approve request');
                                      }
                                    }}
                                    className="px-3 py-1 rounded-lg bg-blue-500 text-white text-[10px] font-bold flex items-center gap-1 hover:bg-blue-600 transition-colors"
                                  >
                                    <Check size={12} /> Approve
                                  </button>
                                  <button 
                                    onClick={async (e) => {
                                      e.stopPropagation();
                                      try {
                                        await api.patch(`/family/link-status/${notif.metadata.link_id}`, { status: 'rejected' });
                                        setRecentMessages(prev => prev.map(m => m.id === notif.id ? { ...m, read: true } : m));
                                        toast.error('Request rejected');
                                      } catch (err) {
                                        console.error(err);
                                      }
                                    }}
                                    className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 text-[10px] font-bold flex items-center gap-1 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                                  >
                                    <X size={12} /> Decline
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Avatar */}
            <button 
              onClick={() => {
                if (role === 'Patient') navigate('/dashboard/profile');
                else if (role === 'Doctor') navigate('/doctor/profile');
                else if (role === 'Nurse') navigate('/nurse/profile');
                else if (role === 'Ambulance Driver') navigate('/driver/profile');
                else if (role === 'Family') navigate('/family/profile');
                else if (role === 'Admin') navigate('/admin/profile');
              }}
              className="flex items-center gap-2 pl-1 pr-3 py-1 rounded-xl hover:bg-blue-50/80 transition-colors"
            >
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold shadow-sm"
                style={{ background: 'linear-gradient(135deg, #2563eb, #0284c7)' }}>
                {(profile?.full_name || user?.user_metadata?.full_name || role || 'U').charAt(0).toUpperCase()}
              </div>
              <div className="hidden md:block text-left">
                <p className="text-xs font-bold text-slate-800 leading-none">{profile?.full_name || user?.user_metadata?.full_name || 'Demo User'}</p>
                <p className="text-[10px] text-blue-600 font-medium mt-0.5">{role}</p>
              </div>
            </button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 relative">
          <ClickSpark sparkColor="#3b82f6" sparkSize={10} sparkRadius={22} sparkCount={6} duration={420}>
            <div className="max-w-7xl mx-auto">
              <AnimatePresence mode="wait">
                <motion.div key={location.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
                  <Outlet />
                </motion.div>
              </AnimatePresence>
            </div>
          </ClickSpark>
        </main>
      </div>
      {/* Emergency Modal for Family */}
      <AnimatePresence>
        {showEmergencyModal && activeEmergencies.length > 0 && (
          <div 
            className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[200] flex items-center justify-center p-4 cursor-pointer"
            onClick={handleAcknowledgeEmergency}
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()} // Prevent closing when clicking modal content
              className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 max-w-lg w-full shadow-2xl border-4 border-rose-500/20 overflow-hidden relative cursor-default"
            >
              <div className="absolute top-0 left-0 w-full h-2 bg-rose-500 animate-pulse"></div>
              
              <div className="flex flex-col items-center text-center">
                <div className="w-24 h-24 rounded-3xl bg-rose-50 dark:bg-rose-900/20 flex items-center justify-center text-rose-500 mb-6 relative">
                  <div className="absolute inset-0 rounded-3xl bg-rose-500/20 animate-ping"></div>
                  <Siren size={48} className="relative z-10" />
                </div>
                
                <h2 className="text-3xl font-black text-slate-900 dark:text-white mb-2 leading-tight">Emergency Alert!</h2>
                <p className="text-rose-500 font-bold uppercase tracking-widest text-xs mb-6">Linked Patient Needs Help</p>
                
                <div className="w-full space-y-4 mb-8">
                  {/* Only show the most recent emergency alert */}
                  {(() => {
                    const e = activeEmergencies[0];
                    return (
                      <div key={e.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-left">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 rounded-xl bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center text-violet-600 font-bold">
                            {e.patient?.full_name?.charAt(0)}
                          </div>
                          <div>
                            <p className="text-sm font-black text-slate-900 dark:text-white">{e.patient?.full_name}</p>
                            <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Patient ID: {e.patient_id.substring(0, 8)}</p>
                          </div>
                        </div>
                        
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                            <MapPin size={14} className="text-rose-500" />
                            <span className="font-medium">{e.address || 'Location unknown'}</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                            <Clock size={14} className="text-blue-500" />
                            <span className="font-medium">Activated at: {new Date(e.created_at).toLocaleTimeString()}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                <div className="flex flex-col w-full gap-3">
                  {role === 'Ambulance Driver' ? (
                    <button
                      onClick={() => handleAcceptEmergency(activeEmergencies[0].id)}
                      className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-black rounded-2xl shadow-lg shadow-emerald-500/30 transition-all flex items-center justify-center gap-2"
                    >
                      <Check size={18} /> Accept SOS Request
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        handleAcknowledgeEmergency();
                        navigate('/family/members');
                      }}
                      className="w-full py-4 bg-rose-500 hover:bg-rose-600 text-white font-black rounded-2xl shadow-lg shadow-rose-500/30 transition-all flex items-center justify-center gap-2"
                    >
                      <Activity size={18} /> View Patient Details
                    </button>
                  )}
                  <button
                    onClick={handleAcknowledgeEmergency}
                    className="w-full py-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold rounded-2xl transition-all"
                  >
                    Close Alert
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DashboardLayout;
