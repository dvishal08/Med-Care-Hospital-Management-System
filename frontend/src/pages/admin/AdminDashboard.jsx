import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../../lib/axios';
import { supabase } from '../../lib/supabase';
import { Users, Stethoscope, Activity, Car, ShieldAlert, Calendar, ArrowUpRight, CheckCircle2, UserCheck, BarChart3, Trash2, Search, Filter, Building, BedDouble, DollarSign, TrendingUp } from 'lucide-react';
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ModuleHeader, StatCountUp, ThemedSpotlightCard, Magnet } from '../../components/reactbits/MedcareModulePrimitives';

const AREA = [
  { month:'Jan', patients:3200, emergencies:180 }, { month:'Feb', patients:4100, emergencies:240 },
  { month:'Mar', patients:3800, emergencies:200 }, { month:'Apr', patients:5200, emergencies:310 },
  { month:'May', patients:4800, emergencies:280 }, { month:'Jun', patients:6100, emergencies:350 },
];

const DEFAULT_BARS = [
  { day: 'Mon', v: 0 },
  { day: 'Tue', v: 0 },
  { day: 'Wed', v: 0 },
  { day: 'Thu', v: 0 },
  { day: 'Fri', v: 0 },
  { day: 'Sat', v: 0 },
  { day: 'Sun', v: 0 },
];



const TT = { contentStyle: { borderRadius:'12px', border:'none', boxShadow:'0 10px 25px rgba(0,0,0,0.12)', fontSize:'12px' } };



const c = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const it = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } };

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState('All');
  const [loadingUsers, setLoadingUsers] = useState(true);

  const fetchStats = () => {
    api.get('/admin/stats')
      .then(res => setStats(res.data.stats))
      .catch(err => console.error('Failed to fetch admin stats:', err));
  };

  const fetchAllUsers = () => {
    setLoadingUsers(true);
    api.get('/admin/users')
      .then(res => {
        setAllUsers(res.data.users || []);
        setLoadingUsers(false);
      })
      .catch(err => {
        console.error(err);
        setLoadingUsers(false);
      });
  };

  useEffect(() => {
    fetchStats();
    api.get('/admin/users?role=Doctor').then(res => setUsers(res.data.users || [])).catch(() => setUsers([]));
    fetchAllUsers();

    // Subscribe to real-time changes to keep dashboard stats fully live
    const channel = supabase
      .channel('admin-dashboard-stats-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments' }, () => {
        console.log('Realtime change in appointments! Refreshing stats...');
        fetchStats();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'emergencies' }, () => {
        console.log('Realtime change in emergencies! Refreshing stats...');
        fetchStats();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        console.log('Realtime change in profiles! Refreshing stats / users...');
        fetchStats();
        fetchAllUsers();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleDeleteUser = async (userId, userName) => {
    if (window.confirm(`Are you absolutely sure you want to delete the account for ${userName}? This action cannot be undone and will permanently delete all associated medical records, appointments, and vitals.`)) {
      try {
        await api.delete(`/admin/users/${userId}`);
        // Refresh users list and stats
        fetchAllUsers();
        api.get('/admin/stats').then(res => setStats(res.data.stats));
      } catch (err) {
        alert(err.response?.data?.error || 'Failed to delete user');
      }
    }
  };

  const filteredUsers = allUsers.filter(u => {
    const matchesSearch = u.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          u.email?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = selectedRole === 'All' || u.role === selectedRole;
    return matchesSearch && matchesRole;
  });


  const PIE_DATA = stats ? [
    { name:'Patients', value:stats.total_users - stats.doctors - stats.nurses - stats.drivers, color:'#7c3aed' },
    { name:'Doctors',  value:stats.doctors,   color:'#0d9488' },
    { name:'Nurses',   value:stats.nurses,   color:'#e11d48' },
    { name:'Drivers',  value:stats.drivers,    color:'#d97706' },
  ] : [];

  return (
  <motion.div variants={c} initial="hidden" animate="show" className="space-y-6">
    {/* Header */}
    <motion.div variants={it}>
      <ModuleHeader
        badge="Hospital Command Telemetry"
        title="Admin Dashboard"
        subtitle="Real-time clinical operations, staff roster, and emergency dispatch analytics."
        rightContent={
          <div className="flex gap-2">
            <button className="btn-secondary py-2 text-sm"><BarChart3 size={14} /> Export Report</button>
            <Magnet padding={28} magnetStrength={2.5}>
              <button className="btn-primary py-2 text-sm"><UserCheck size={14} /> Approve Doctors</button>
            </Magnet>
          </div>
        }
      />
    </motion.div>

    {/* Stats */}
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      {[
        { label:'Total Users',    value: stats?.total_users || 0, icon:Users,       grad:'from-violet-500 to-purple-600' },
        { label:'Doctors',        value: stats?.doctors || 0,    icon:Stethoscope, grad:'from-teal-500 to-cyan-500' },
        { label:'Patients',       value: (stats?.total_users - stats?.doctors - stats?.nurses - stats?.drivers) || 0,    icon:Activity,    grad:'from-rose-500 to-pink-500' },
        { label:'Ambulances',     value: stats?.drivers || 0,     icon:Car,         grad:'from-amber-500 to-orange-500' },
        { label:'Emergencies',    value: stats?.emergencies || 0,  icon:ShieldAlert, grad:'from-red-500 to-rose-600' },
        { label:'Appointments',   value: stats?.appointments || 0,  icon:Calendar,    grad:'from-emerald-500 to-teal-500' },
      ].map(s => {
        const Icon = s.icon;
        return (
          <motion.div key={s.label} variants={it}>
            <ThemedSpotlightCard spotlightColor="rgba(59, 130, 246, 0.16)" className="rounded-2xl">
              <div className="stat-card text-center !border-0 !shadow-none !bg-transparent">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 mx-auto bg-gradient-to-br ${s.grad}`}>
                  <Icon size={18} className="text-white" />
                </div>
                <p className="text-xl font-black text-slate-900 dark:text-white"><StatCountUp value={Number.isFinite(s.value) ? s.value : 0} /></p>
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">{s.label}</p>
              </div>
            </ThemedSpotlightCard>
          </motion.div>
        );
      })}
    </div>

    {/* Charts row 1 */}
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Area */}
      <motion.div variants={it} className="lg:col-span-2">
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white">Patient Traffic & Emergencies</h3>
              <p className="text-xs text-slate-400 mt-0.5">6-month overview</p>
            </div>
            <button className="btn-secondary py-1.5 text-xs">Monthly <ArrowUpRight size={12} /></button>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={AREA} margin={{ top:5, right:5, left:-20, bottom:0 }}>
                <defs>
                  <linearGradient id="gV" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#7c3aed" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gR" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#e11d48" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#e11d48" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(139,92,246,0.10)" />
                <XAxis dataKey="month" tick={{ fontSize:11, fill:'#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize:11, fill:'#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip {...TT} />
                <Area type="monotone" dataKey="patients"    stroke="#7c3aed" strokeWidth={2} fill="url(#gV)" name="Patients" />
                <Area type="monotone" dataKey="emergencies" stroke="#e11d48" strokeWidth={2} fill="url(#gR)" name="Emergencies" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </motion.div>

      {/* Pie */}
      <motion.div variants={it}>
        <div className="glass-card rounded-2xl p-5">
          <h3 className="font-bold text-slate-900 dark:text-white mb-0.5">Role Distribution</h3>
          <p className="text-xs text-slate-400 mb-4">All registered users</p>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={PIE_DATA} cx="50%" cy="50%" innerRadius={42} outerRadius={72} paddingAngle={3} dataKey="value">
                  {PIE_DATA.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip {...TT} formatter={v => [v.toLocaleString(), 'Count']} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2">
            {PIE_DATA.map(d => (
              <div key={d.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-sm" style={{ background: d.color }}></div>
                  <span className="font-medium text-slate-600 dark:text-slate-400">{d.name}</span>
                </div>
                <span className="font-bold text-slate-900 dark:text-white">{d.value.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>

    {/* Charts row 2 */}
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Bar */}
      <motion.div variants={it} className="lg:col-span-2">
        <div className="glass-card rounded-2xl p-5">
          <div className="mb-5">
            <h3 className="font-bold text-slate-900 dark:text-white">Appointments This Week</h3>
            <p className="text-xs text-slate-400 mt-0.5">Daily booking counts</p>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.appointments_chart || DEFAULT_BARS} margin={{ top:5, right:5, left:-20, bottom:0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(139,92,246,0.10)" />
                <XAxis dataKey="day" tick={{ fontSize:11, fill:'#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize:11, fill:'#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip {...TT} />
                <Bar dataKey="v" radius={[6,6,0,0]} name="Appointments">
                  {(stats?.appointments_chart || DEFAULT_BARS).map((entry, i) => {
                    const todayDayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date().getDay()];
                    const isToday = entry.day === todayDayName;
                    return (
                      <Cell
                        key={i}
                        fill={isToday ? '#7c3aed' : 'rgba(139,92,246,0.25)'}
                        className="transition-all duration-300 hover:opacity-80"
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </motion.div>

      {/* Pending Approvals */}
      <motion.div variants={it}>
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-violet-900/30">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                <UserCheck size={15} className="text-amber-600 dark:text-amber-400" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">Pending Approvals</h3>
            </div>
            <span className="badge badge-amber">{users.length}</span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-violet-900/20">
            {users.slice(0, 4).map((d, i) => (
              <div key={d.id} className="flex items-center gap-3 px-5 py-4">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow shrink-0"
                  style={{ background: 'linear-gradient(135deg, #7c3aed, #0d9488)' }}>
                  {d.full_name?.substring(0, 2)?.toUpperCase() || 'DR'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{d.full_name}</p>
                  <p className="text-xs text-slate-400">{d.email} · Pending Approval</p>
                </div>
                <button className="w-7 h-7 rounded-lg bg-teal-100 dark:bg-teal-900/20 flex items-center justify-center text-teal-600 dark:text-teal-400 hover:bg-teal-200 transition-colors">
                  <CheckCircle2 size={13} />
                </button>
              </div>
            ))}
            {users.length === 0 && <div className="p-5 text-center text-sm text-slate-500">No pending approvals.</div>}
          </div>
          <div className="px-5 py-3 border-t border-slate-100 dark:border-violet-900/30">
            <button className="text-sm font-semibold text-violet-600 dark:text-violet-400 flex items-center gap-1">View All <ArrowUpRight size={13} /></button>
          </div>
        </div>
      </motion.div>
    </div>

    {/* Registered Users Management */}
    <motion.div variants={it}>
      <div className="glass-card rounded-2xl p-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-lg">Registered Accounts Directory</h3>
            <p className="text-xs text-slate-400 mt-0.5">Manage and audit all hospital user credentials and profiles</p>
          </div>
          
          {/* Controls */}
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            {/* Search */}
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all text-slate-900 dark:text-white placeholder-slate-400"
              />
            </div>
            
            {/* Role Filter */}
            <div className="relative">
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="w-full sm:w-44 px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all text-slate-900 dark:text-white cursor-pointer pr-8"
              >
                <option value="All">All Roles</option>
                <option value="Patient">Patients</option>
                <option value="Doctor">Doctors</option>
                <option value="Nurse">Nurses</option>
                <option value="Ambulance Driver">Ambulance Drivers</option>
                <option value="Admin">Administrators</option>
              </select>
              <Filter className="absolute right-3 top-3 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Table / List */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-violet-900/20 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="pb-3 pl-2">User Details</th>
                <th className="pb-3">Role</th>
                <th className="pb-3">Registered On</th>
                <th className="pb-3 text-right pr-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-violet-900/10">
              {loadingUsers ? (
                <tr>
                  <td colSpan="4" className="py-8 text-center text-slate-400 text-sm">
                    Loading registered accounts...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="4" className="py-8 text-center text-slate-400 text-sm">
                    No matching registered accounts found.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  let roleColor = 'bg-slate-100 text-slate-700 dark:bg-slate-900/20 dark:text-slate-400';
                  if (u.role === 'Patient') roleColor = 'bg-violet-100 text-violet-700 dark:bg-violet-900/20 dark:text-violet-400';
                  else if (u.role === 'Doctor') roleColor = 'bg-teal-100 text-teal-700 dark:bg-teal-900/20 dark:text-teal-400';
                  else if (u.role === 'Nurse') roleColor = 'bg-rose-100 text-rose-700 dark:bg-rose-900/20 dark:text-rose-400';
                  else if (u.role === 'Ambulance Driver') roleColor = 'bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400';
                  else if (u.role === 'Admin') roleColor = 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400';

                  const regDate = u.created_at ? new Date(u.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : 'N/A';

                  return (
                    <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-violet-950/5 transition-colors">
                      <td className="py-4 pl-2 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-xs shadow shrink-0"
                          style={{ background: u.role === 'Admin' ? 'linear-gradient(135deg, #3b82f6, #1d4ed8)' : u.role === 'Doctor' ? 'linear-gradient(135deg, #0d9488, #14b8a6)' : 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}>
                          {u.full_name?.substring(0, 2)?.toUpperCase() || 'US'}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{u.full_name}</p>
                          <p className="text-xs text-slate-400 dark:text-slate-500 truncate">{u.email}</p>
                        </div>
                      </td>
                      <td className="py-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${roleColor}`}>{u.role}</span>
                      </td>
                      <td className="py-4 text-xs text-slate-500 dark:text-slate-400">
                        {regDate}
                      </td>
                      <td className="py-4 text-right pr-4">
                        <button
                          onClick={() => handleDeleteUser(u.id, u.full_name)}
                          className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/20 flex items-center justify-center text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/40 transition-colors ml-auto"
                          title="Delete Account"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>

    {/* NEW SUB-MODULE: Hospital Operations & Financials */}
    <motion.div variants={it} className="mt-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-emerald-500/10 rounded-2xl">
          <Building className="w-6 h-6 text-emerald-500" />
        </div>
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">Operations & Resource Management</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Detailed overview of hospital logistics, financials, and active ward capacities.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Ward Occupancy */}
        <div className="glass-card rounded-3xl p-6 border border-slate-200 dark:border-slate-800 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-bl-full"></div>
          <h3 className="font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
            <BedDouble className="w-5 h-5 text-indigo-500" /> Ward Occupancy
          </h3>
          <div className="space-y-5">
            {[
              { label: 'Intensive Care Unit (ICU)', current: 42, max: 50, color: 'bg-red-500' },
              { label: 'General Maternity', current: 85, max: 100, color: 'bg-blue-500' },
              { label: 'Pediatrics Wing', current: 28, max: 40, color: 'bg-amber-500' },
              { label: 'Emergency Trauma', current: 15, max: 20, color: 'bg-indigo-500' }
            ].map(ward => {
              const percentage = (ward.current / ward.max) * 100;
              return (
                <div key={ward.label}>
                  <div className="flex justify-between text-sm font-medium mb-1.5">
                    <span className="text-slate-700 dark:text-slate-300">{ward.label}</span>
                    <span className="text-slate-900 dark:text-white">{ward.current} / {ward.max}</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden">
                    <div className={`${ward.color} h-full rounded-full transition-all duration-1000`} style={{ width: `${percentage}%` }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Financial Overview */}
        <div className="glass-card rounded-3xl p-6 border border-slate-200 dark:border-slate-800 lg:col-span-2">
          <div className="flex justify-between items-start mb-6">
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-emerald-500" /> Financial Overview (MTD)
            </h3>
            <span className="px-3 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold rounded-full flex items-center gap-1">
              <TrendingUp className="w-3 h-3" /> +14.5% vs Last Month
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
              <p className="text-xs font-bold text-slate-500 uppercase mb-1">Gross Revenue</p>
              <p className="text-2xl font-black text-slate-900 dark:text-white">$1.2M</p>
            </div>
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
              <p className="text-xs font-bold text-slate-500 uppercase mb-1">Total Claims</p>
              <p className="text-2xl font-black text-slate-900 dark:text-white">845</p>
            </div>
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
              <p className="text-xs font-bold text-slate-500 uppercase mb-1">Avg Bill Size</p>
              <p className="text-2xl font-black text-slate-900 dark:text-white">$1,420</p>
            </div>
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-rose-100 dark:border-rose-900/30">
              <p className="text-xs font-bold text-rose-500 uppercase mb-1">Pending Pay</p>
              <p className="text-2xl font-black text-rose-600 dark:text-rose-400">$184K</p>
            </div>
          </div>

          <div className="h-4">
            {/* Minimal abstract representation of financial health */}
            <div className="w-full flex h-full rounded-full overflow-hidden opacity-80">
              <div className="bg-emerald-500 h-full" style={{ width: '65%' }} title="Paid"></div>
              <div className="bg-amber-400 h-full" style={{ width: '25%' }} title="Processing"></div>
              <div className="bg-rose-500 h-full" style={{ width: '10%' }} title="Overdue"></div>
            </div>
            <div className="flex justify-between mt-2 text-[10px] font-bold text-slate-400 uppercase">
              <span>Paid (65%)</span>
              <span>Processing (25%)</span>
              <span>Overdue (10%)</span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>

  </motion.div>
);
};

export default AdminDashboard;

