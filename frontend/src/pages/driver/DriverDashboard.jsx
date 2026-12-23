import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuthStore } from '../../store/authStore';
import api from '../../lib/axios';
import { Car, MapPin, AlertTriangle, Clock, CheckCircle2, XCircle, Phone, Radio, TrendingUp, Navigation } from 'lucide-react';
import toast from 'react-hot-toast';
import { BlurText, StatCountUp, ThemedSpotlightCard, ShinyText } from '../../components/reactbits/MedcareModulePrimitives';

const PRIO = {
  P1: { badge: 'badge-rose',   dot: 'bg-rose-500',   label: 'Priority 1' },
  P2: { badge: 'badge-amber',  dot: 'bg-amber-500',  label: 'Priority 2' },
};

const c = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const it = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } };

const DriverDashboard = () => {
  const { user } = useAuthStore();
  const [status, setStatus] = useState('available');
  const [accepted, setAccepted] = useState(null);
  const [requests, setRequests] = useState([]);

  const fetchEmergencies = async () => {
    try {
      const res = await api.get('/emergencies');
      const all = res.data.emergencies || [];
      const declined = JSON.parse(localStorage.getItem('declined_emergencies') || '[]');
      
      const pending = all.filter(e => e.status === 'pending' && !declined.includes(e.id));
      const active = all.find(e => e.driver_id === user?.id && ['accepted', 'dispatched', 'arrived'].includes(e.status));
      const completedTripsCount = all.filter(e => e.driver_id === user?.id && e.status === 'completed').length;
      
      setRequests(pending);
      // We can use a simple state or just compute it
      if (active && !accepted) {
        setAccepted(active);
        setStatus('busy');
      } else if (!active && accepted) {
        setAccepted(null);
        setStatus('available');
      }
      
      // Compute stats
      setTripsToday(completedTripsCount);
    } catch (err) {}
  };

  const [tripsToday, setTripsToday] = useState(0);

  useEffect(() => {
    fetchEmergencies();
    const interval = setInterval(fetchEmergencies, 5000);
    return () => clearInterval(interval);
  }, [accepted, user?.id]);

  useEffect(() => {
    const updateLocation = () => {
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            try {
              await api.post('/driver/location', {
                latitude: position.coords.latitude,
                longitude: position.coords.longitude
              });
            } catch (err) {
              console.error('Failed to update driver location', err);
            }
          },
          (error) => console.error('Geolocation error:', error),
          { enableHighAccuracy: true }
        );
      }
    };

    updateLocation(); // Run once on mount
    const interval = setInterval(updateLocation, 10000); // Update every 10 seconds

    return () => clearInterval(interval);
  }, []);

  const acceptRequest = async (req) => {
    try {
      await api.patch(`/emergencies/${req.id}`, { 
        status: 'accepted',
        driver_id: user?.id,
        eta_minutes: 10
      });
      setAccepted(req);
      setStatus('busy');
      toast.success('Request accepted! Proceed to location.');
    } catch (err) {
      toast.error('Failed to accept request');
    }
  };

  const declineRequest = (id) => {
    const declined = JSON.parse(localStorage.getItem('declined_emergencies') || '[]');
    localStorage.setItem('declined_emergencies', JSON.stringify([...new Set([...declined, id])]));
    setRequests(prev => prev.filter(r => r.id !== id));
    toast.error('Request declined');
  };

  const completeTrip = async () => {
    if (accepted) {
      try {
        await api.patch(`/emergencies/${accepted.id}`, { status: 'completed' });
        setAccepted(null);
        setStatus('available');
        toast.success('Trip completed');
      } catch (err) {}
    }
  };

  const SS = {
    available: { label: 'Available', dot: 'bg-emerald-500', border: 'border-emerald-500/30 bg-emerald-50 dark:bg-emerald-900/15 text-emerald-700 dark:text-emerald-400' },
    busy:      { label: 'On Duty',   dot: 'bg-rose-500',    border: 'border-rose-500/30 bg-rose-50 dark:bg-rose-900/15 text-rose-700 dark:text-rose-400' },
    offline:   { label: 'Offline',   dot: 'bg-slate-400',   border: 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400' },
  };
  const ss = SS[status];

  return (
    <motion.div variants={c} initial="hidden" animate="show" className="space-y-6">
      {/* Hero */}
      <motion.div variants={it}>
        <div className="rounded-3xl p-6 md:p-8 text-white relative overflow-hidden"
          style={{ background: 'linear-gradient(135deg, #78350f 0%, #d97706 45%, #e11d48 100%)' }}>
          <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at 80% 20%, rgba(255,255,255,0.12), transparent 60%)' }} />
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Car size={17} className="text-amber-300" />
                <ShinyText text="Unit #A-421 · BLS Ambulance" speed={3.5} color="#fde68a" shineColor="#ffffff" className="text-sm font-semibold" />
              </div>
              <BlurText
                text={user?.user_metadata?.full_name || 'Michael Driver'}
                trigger="load"
                animateBy="words"
                delay={45}
                stepDuration={0.22}
                className="text-2xl md:text-3xl font-black mb-1.5 text-white"
              />
              <p className="text-amber-100 text-sm">Ambulance Driver · 5 yrs exp</p>
            </div>
            <div className="flex gap-2">
              {['available','busy','offline'].map(s => (
                <button key={s} onClick={() => setStatus(s)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold capitalize transition-all border ${status === s ? 'bg-white/25 border-white/40 text-white' : 'bg-white/10 border-white/15 text-white/60 hover:bg-white/20'}`}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Status + Stats */}
      <div className="flex flex-col sm:flex-row gap-4">
        <motion.div variants={it}>
          <div className={`glass-card rounded-2xl p-5 flex items-center gap-4 border-2 ${ss.border}`}>
            <div className="relative w-14 h-14 rounded-full flex items-center justify-center shadow-lg shrink-0"
              style={{ background: 'linear-gradient(135deg, #d97706, #e11d48)' }}>
              <Car size={24} className="text-white" />
              <div className={`absolute bottom-0 right-0 w-4 h-4 rounded-full ${ss.dot} border-2 border-white dark:border-[#0a0a14]`}></div>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Status</p>
              <p className="text-xl font-black">{ss.label}</p>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-3 gap-4 flex-1">
          {[
            { label: 'Trips Today',    value: tripsToday,     icon: Navigation,  grad: 'from-amber-500 to-orange-500' },
            { label: 'Response Avg',   value: '7 min', icon: Clock,       grad: 'from-violet-500 to-purple-600' },
            { label: 'Total Trips',    value: tripsToday + 34,   icon: TrendingUp,  grad: 'from-teal-500 to-cyan-500' },
          ].map(s => {
            const Icon = s.icon;
            return (
              <motion.div key={s.label} variants={it}>
                <ThemedSpotlightCard spotlightColor="rgba(245, 158, 11, 0.16)" className="rounded-2xl h-full">
                  <div className="stat-card h-full !border-0 !shadow-none !bg-transparent">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-2 bg-gradient-to-br ${s.grad}`}>
                      <Icon size={16} className="text-white" />
                    </div>
                    <p className="text-xl font-black text-slate-900 dark:text-white">
                      {typeof s.value === 'number' ? <StatCountUp value={s.value} /> : s.value}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">{s.label}</p>
                  </div>
                </ThemedSpotlightCard>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Active case */}
      {accepted && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          className="glass-card rounded-2xl overflow-hidden border-2 border-rose-500">
          <div className="flex items-center gap-3 px-5 py-3 text-white" style={{ background: 'linear-gradient(135deg, #be123c, #e11d48)' }}>
            <Radio size={17} className="animate-pulse" /><span className="font-bold">Active Case — En Route</span>
          </div>
          <div className="p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div>
              <h4 className="font-black text-slate-900 dark:text-white text-lg mb-1">{accepted.type}</h4>
              <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-1"><MapPin size={13} /> {accepted.address}</p>
              {accepted.latitude && accepted.longitude && (
                <div className="text-xs text-rose-500 font-bold mb-2 flex items-center gap-1.5">
                  <Navigation size={12} /> Live Coordinates: {parseFloat(accepted.latitude).toFixed(6)}, {parseFloat(accepted.longitude).toFixed(6)}
                </div>
              )}
              <div className="flex gap-4 text-sm font-semibold">
                <span className="text-violet-600 dark:text-violet-400 flex items-center gap-1.5"><Clock size={13} /> ETA: {accepted.eta_minutes || 10} mins</span>
                <span className="text-slate-600 dark:text-slate-300 flex items-center gap-1.5"><Navigation size={13} /> 3 km</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {accepted.latitude && accepted.longitude && (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${accepted.latitude},${accepted.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-teal py-2 text-sm flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 rounded-xl shadow-md transition-all hover:scale-[1.02]"
                >
                  <Navigation size={13} /> Live Location / Navigate
                </a>
              )}
              <button className="btn-secondary py-2 text-sm"><Phone size={13} /> Hospital</button>
              <button onClick={completeTrip} className="btn-secondary py-2 text-sm text-slate-400">Complete Trip</button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Incoming Requests */}
      {!accepted && (
        <motion.div variants={it}>
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100 dark:border-violet-900/30">
              <div className="w-8 h-8 rounded-lg bg-rose-100 dark:bg-rose-900/30 flex items-center justify-center">
                <AlertTriangle size={15} className="text-rose-600 dark:text-rose-400" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white">Incoming Emergency Requests</h3>
              <span className="ml-auto badge badge-rose">{requests.length} new</span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-violet-900/20">
              {requests.slice(0, 5).map(req => {
                const pc = PRIO[req.priority] || PRIO['P1'];
                return (
                  <div key={req.id} className="p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${req.priority === 'P1' ? 'bg-rose-100 dark:bg-rose-900/20' : 'bg-amber-100 dark:bg-amber-900/20'}`}>
                      <AlertTriangle size={22} className={req.priority === 'P1' ? 'text-rose-600 dark:text-rose-400 animate-pulse' : 'text-amber-600 dark:text-amber-400'} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <h4 className="font-black text-slate-900 dark:text-white">{req.type}</h4>
                        <span className={`badge ${pc.badge}`}><div className={`w-1.5 h-1.5 rounded-full ${pc.dot}`}></div>{pc.label}</span>
                      </div>
                      <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-1">
                        <MapPin size={12} /> {req.address}
                        {req.latitude && req.longitude && (
                          <span className="text-xs text-rose-500 font-bold ml-2">
                            ({parseFloat(req.latitude).toFixed(4)}, {parseFloat(req.longitude).toFixed(4)})
                          </span>
                        )}
                      </p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                        <span className="flex items-center gap-1"><Clock size={11} /> ETA 10 mins</span>
                        <span className="flex items-center gap-1"><Navigation size={11} /> 5 km</span>
                        <span>{req.patient?.full_name || 'Patient'}</span>
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button onClick={() => acceptRequest(req)}
                        className="btn-teal py-2.5 text-sm"><CheckCircle2 size={14} /> Accept</button>
                      <button onClick={() => declineRequest(req.id)} className="btn-secondary py-2.5 text-sm text-rose-500">
                        <XCircle size={14} /> Decline</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};

export default DriverDashboard;
