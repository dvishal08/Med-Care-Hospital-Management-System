import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../../lib/axios';
import { Clock, Calendar as CalendarIcon, CheckCircle2, TrendingUp, AlertCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { BlurText, ShinyText, ThemedSpotlightCard } from '../../components/reactbits/MedcareModulePrimitives';

const c = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const it = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } };

const DEFAULT_ATTENDANCE = {
  status: 'On Duty',
  hours_logged_this_week: 0,
  upcoming_shifts: [],
  weekly_chart: [
    { day: 'Mon', hours: 0 },
    { day: 'Tue', hours: 0 },
    { day: 'Wed', hours: 0 },
    { day: 'Thu', hours: 0 },
    { day: 'Fri', hours: 0 },
    { day: 'Sat', hours: 0 },
    { day: 'Sun', hours: 0 },
  ],
};

const NurseAttendance = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isClockedIn, setIsClockedIn] = useState(true);

  useEffect(() => {
    let active = true;
    api.get('/nurse/attendance')
      .then(res => {
        if (!active) return;
        const att = res.data?.attendance || DEFAULT_ATTENDANCE;
        setData(att);
        setIsClockedIn(att.status !== 'Off Duty');
      })
      .catch(err => {
        if (!active) return;
        console.error('Failed to load attendance data:', err);
        setError('Could not fetch attendance schedule. Showing default view.');
        setData(DEFAULT_ATTENDANCE);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  if (loading) return <div className="p-8 text-center text-slate-500">Loading attendance data...</div>;

  const attendance = data || DEFAULT_ATTENDANCE;
  const TT = { contentStyle: { borderRadius:'12px', border:'none', boxShadow:'0 10px 25px rgba(0,0,0,0.12)', fontSize:'12px' } };

  return (
    <motion.div variants={c} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <motion.div variants={it} className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <p className="text-sm font-semibold mb-1 uppercase tracking-wider">
            <ShinyText text="Time & Schedule" speed={3.5} color="#94a3b8" shineColor="#10b981" />
          </p>
          <BlurText
            text="Attendance"
            trigger="load"
            animateBy="words"
            delay={45}
            stepDuration={0.22}
            className="text-2xl font-black text-slate-900 dark:text-white"
          />
        </div>
        {error && (
          <div className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 text-xs font-semibold flex items-center gap-1.5">
            <AlertCircle size={14} /> {error}
          </div>
        )}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Clock In/Out Widget */}
        <motion.div variants={it}>
          <div className="glass-card rounded-2xl p-6 text-center border-t-4" style={{ borderTopColor: isClockedIn ? '#10b981' : '#64748b' }}>
            <div className={`mx-auto w-20 h-20 rounded-full flex items-center justify-center mb-4 transition-colors ${isClockedIn ? 'bg-emerald-100 dark:bg-emerald-900/30' : 'bg-slate-100 dark:bg-slate-800'}`}>
              <Clock size={32} className={isClockedIn ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'} />
            </div>
            
            <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-1">
              {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </h2>
            <p className="text-sm font-semibold text-slate-500 mb-6">
              {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>

            <button 
              onClick={() => setIsClockedIn(!isClockedIn)}
              className={`w-full py-4 rounded-xl font-bold text-lg shadow-sm transition-all ${
                isClockedIn 
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700' 
                : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/25'
              }`}
            >
              {isClockedIn ? 'Clock Out' : 'Clock In'}
            </button>
            
            <p className={`mt-4 text-xs font-semibold flex items-center justify-center gap-1.5 ${isClockedIn ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
              {isClockedIn ? <><CheckCircle2 size={14}/> Currently On Duty — Wing B</> : <><AlertCircle size={14}/> Currently Off Duty</>}
            </p>
          </div>
        </motion.div>

        {/* Stats & Upcoming */}
        <motion.div variants={it} className="lg:col-span-2 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="glass-card rounded-2xl p-5">
              <div className="w-10 h-10 rounded-xl bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400 flex items-center justify-center mb-3">
                <TrendingUp size={18} />
              </div>
              <p className="text-3xl font-black text-slate-900 dark:text-white mb-1">{attendance.hours_logged_this_week ?? 0}h</p>
              <p className="text-xs font-semibold text-slate-500">Logged this week</p>
            </div>
            
            <div className="glass-card rounded-2xl p-5">
              <div className="w-10 h-10 rounded-xl bg-teal-100 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 flex items-center justify-center mb-3">
                <CalendarIcon size={18} />
              </div>
              <p className="text-3xl font-black text-slate-900 dark:text-white mb-1">{attendance.upcoming_shifts?.length || 0}</p>
              <p className="text-xs font-semibold text-slate-500">Upcoming Shifts</p>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5">
            <h3 className="font-bold text-slate-900 dark:text-white mb-4">Upcoming Schedule</h3>
            <div className="space-y-3">
              {(attendance.upcoming_shifts || []).map((shift, idx) => (
                <div key={idx} className="flex justify-between items-center p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-700/50">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold text-xs">
                      {(shift.date || 'DAY').substring(0,3).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white text-sm">{shift.date}</p>
                      <p className="text-xs text-slate-500">{shift.ward}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="badge badge-violet">{shift.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Chart */}
      <motion.div variants={it}>
        <div className="glass-card rounded-2xl p-5">
          <div className="mb-6 flex justify-between items-end">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white">Weekly Hours</h3>
              <p className="text-xs text-slate-400 mt-1">Hours logged per day</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendance.weekly_chart || []} margin={{ top:5, right:5, left:-20, bottom:0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(139,92,246,0.10)" />
                <XAxis dataKey="day" tick={{ fontSize:11, fill:'#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize:11, fill:'#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip {...TT} cursor={{fill: 'transparent'}} />
                <Bar dataKey="hours" radius={[6,6,0,0]} name="Hours Logged">
                  {(attendance.weekly_chart || []).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.hours > 0 ? '#10b981' : 'rgba(139,92,246,0.15)'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default NurseAttendance;
