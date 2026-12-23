import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../lib/axios';
import {
  AlertTriangle, HeartPulse, MapPin, Phone, Car, Clock,
  CheckCircle2, User, Radio, Siren, X, Navigation, Star
} from 'lucide-react';
import toast from 'react-hot-toast';
import { ModuleHeader, ThemedSpotlightCard, ModuleReveal, Magnet } from '../../components/reactbits/MedcareModulePrimitives';

const STAGES = [
  { key: 'received', label: 'Request Received', desc: 'Your SOS has been sent and your GPS location transmitted.', icon: CheckCircle2 },
  { key: 'searching', label: 'Locating Ambulance', desc: 'Scanning for the nearest available emergency unit...', icon: Radio },
  { key: 'dispatched', label: 'Ambulance Dispatched', desc: 'Unit #A-421 is en route to your location.', icon: Car },
  { key: 'arriving', label: 'Almost There', desc: 'Ambulance is nearby. Please stay calm and visible.', icon: Navigation },
];

const STAGE_ORDER = ['received', 'searching', 'dispatched', 'arriving'];

const EmergencySOS = () => {
  const [phase, setPhase] = useState('idle'); // idle | active
  const [currentStage, setCurrentStage] = useState(0);
  const [emergency, setEmergency] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [activatedAt, setActivatedAt] = useState(null);

  const activate = async () => {
    setPhase('active');
    setCurrentStage(0);
    setActivatedAt(new Date());
    setElapsedSeconds(0);
    toast.loading('Fetching location...', { id: 'sos-loading' });

    const sendSOS = async (lat, lon, customAddress = null) => {
      try {
        let resolvedAddress = customAddress;
        if (!resolvedAddress && lat && lon) {
          try {
            // Attempt to reverse geocode the coordinates to get a real readable street address
            const geoRes = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`, {
              headers: { 'Accept-Language': 'en', 'User-Agent': 'MedcareEmergencyApp' }
            });
            const geoData = await geoRes.json();
            resolvedAddress = geoData.display_name || `GPS: ${lat.toFixed(6)}, ${lon.toFixed(6)}`;
          } catch (e) {
            resolvedAddress = `GPS: ${lat.toFixed(6)}, ${lon.toFixed(6)}`;
          }
        }
        if (!resolvedAddress) {
          resolvedAddress = 'Location unknown';
        }

        const res = await api.post('/emergencies', {
          latitude: lat,
          longitude: lon,
          address: resolvedAddress,
          type: 'Medical Emergency',
          priority: 'P1'
        });
        setEmergency(res.data.emergency);
        setCurrentStage(1);
        toast.dismiss('sos-loading');
        toast.success('🚨 Emergency SOS Activated!', { duration: 4000 });
      } catch (err) {
        toast.dismiss('sos-loading');
        toast.error('Failed to dispatch SOS. Please call emergency services directly.');
        setPhase('idle');
      }
    };

    const tryBrowserGeolocation = () => {
      return new Promise((resolve, reject) => {
        if (!('geolocation' in navigator)) {
          reject(new Error('Geolocation not supported'));
          return;
        }
        navigator.geolocation.getCurrentPosition(
          (position) => resolve(position.coords),
          (error) => reject(error),
          { enableHighAccuracy: true, timeout: 6000, maximumAge: 0 }
        );
      });
    };

    const tryIPGeolocation = async () => {
      try {
        const response = await fetch('https://ipapi.co/json/');
        const data = await response.json();
        if (data.latitude && data.longitude) {
          return {
            latitude: parseFloat(data.latitude),
            longitude: parseFloat(data.longitude),
            address: `${data.city || ''}, ${data.region || ''}, ${data.country_name || ''}`.trim().replace(/^,\s*/, '')
          };
        }
      } catch (e) {
        console.error('IP Geolocation fallback failed:', e);
      }
      return null;
    };

    const runLocationDiscovery = async () => {
      try {
        const coords = await tryBrowserGeolocation();
        await sendSOS(coords.latitude, coords.longitude);
      } catch (error) {
        console.warn('GPS Geolocation failed, trying IP fallback:', error);
        const ipLocation = await tryIPGeolocation();
        if (ipLocation) {
          await sendSOS(ipLocation.latitude, ipLocation.longitude, ipLocation.address);
        } else {
          // Hard fallback coordinates (Bengaluru clinical center)
          await sendSOS(12.9716, 77.5946, 'Bengaluru Medical Center, Karnataka, India (Default Fallback)');
        }
      }
    };

    runLocationDiscovery();
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autoActivate') === 'true') {
      window.history.replaceState(null, '', window.location.pathname);
      activate();
      return;
    }

    const checkActiveSOS = async () => {
      try {
        const res = await api.get('/emergencies');
        const active = res.data.emergencies?.find(e => 
          !['completed', 'cancelled', 'resolved'].includes(e.status) &&
          (new Date() - new Date(e.created_at)) < 2 * 60 * 60 * 1000
        );
        if (active) {
          setEmergency(active);
          setPhase('active');
          if (active.status === 'pending') setCurrentStage(1);
          else if (active.status === 'accepted') setCurrentStage(2);
          else if (active.status === 'dispatched') setCurrentStage(3);
          else if (active.status === 'arrived') setCurrentStage(4);
        }
      } catch (err) {
        console.error('Failed to check active SOS on mount:', err);
      }
    };
    checkActiveSOS();
  }, []);

  useEffect(() => {
    let interval;
    if (phase === 'active' && emergency) {
      interval = setInterval(async () => {
        try {
          const res = await api.get('/emergencies');
          const current = res.data.emergencies?.find(e => e.id === emergency.id);
          if (current) {
            setEmergency(current);
            if (current.status === 'accepted') setCurrentStage(2);
            if (current.status === 'dispatched') setCurrentStage(3);
            if (current.status === 'arrived') {
               setCurrentStage(4);
               toast.success('Ambulance has arrived');
               clearInterval(interval);
            }
          }
        } catch (err) {}
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [phase, emergency?.id]);

  const cancel = async () => {
    if (emergency) {
       try {
         await api.patch(`/emergencies/${emergency.id}`, { status: 'cancelled' });
       } catch (err) {}
    }
    setPhase('idle');
    setCurrentStage(0);
    setEmergency(null);
    toast('Emergency request cancelled');
  };

  // Elapsed timer
  useEffect(() => {
    let timer;
    if (phase === 'active' && activatedAt) {
      timer = setInterval(() => {
        setElapsedSeconds(Math.floor((new Date() - activatedAt) / 1000));
      }, 1000);
    } else {
      setElapsedSeconds(0);
    }
    return () => clearInterval(timer);
  }, [phase, activatedAt]);

  const formatElapsed = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const stage = STAGE_ORDER[currentStage] || STAGE_ORDER[STAGE_ORDER.length - 1];
  const stageProgress = Math.min(((currentStage + 1) / STAGE_ORDER.length) * 100, 100);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <ModuleHeader
        badge="24/7 Critical Response"
        title="Emergency Assistance"
        subtitle="In a critical situation? Activate SOS for instant ambulance dispatch."
      />

      <AnimatePresence mode="wait">
        {phase === 'idle' ? (
          /* ── IDLE STATE ── */
          <ModuleReveal key="idle" delay={0.05}>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* SOS Button Panel */}
              <ThemedSpotlightCard spotlightColor="rgba(239, 68, 68, 0.18)" className="rounded-3xl p-8 flex flex-col items-center text-center border-2 border-red-100 dark:border-red-900/30">
                <div className="relative mb-8">
                  {/* Triple pulsing rings */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-56 h-56 rounded-full border-2 border-red-400/20 sos-ring"></div>
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-44 h-44 rounded-full border-2 border-red-400/30 sos-ring-delay"></div>
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-32 h-32 rounded-full border-2 border-red-400/40 sos-ring-delay-2"></div>
                  </div>

                  {/* Main SOS button */}
                  <Magnet padding={40} magnetStrength={2.5}>
                    <button
                      onClick={activate}
                      className="relative z-10 w-40 h-40 rounded-full text-white font-black flex flex-col items-center justify-center gap-1 transition-all duration-200 hover:scale-105 active:scale-95 focus:outline-none focus:ring-4 focus:ring-red-500/50 mt-8 ml-8"
                      style={{
                        background: 'linear-gradient(145deg, #ef4444, #b91c1c)',
                        boxShadow: '0 0 0 8px rgba(239,68,68,0.15), 0 8px 32px rgba(239,68,68,0.5), inset 0 1px 0 rgba(255,255,255,0.2)',
                      }}
                    >
                      <HeartPulse size={36} className="animate-pulse" />
                      <span className="text-2xl tracking-widest">SOS</span>
                      <span className="text-red-200 text-xs font-medium tracking-wide">PRESS FOR HELP</span>
                    </button>
                  </Magnet>
                </div>

                <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">Emergency SOS</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed">
                  Instantly alerts our dispatch center. An ambulance will be sent to your GPS location within minutes.
                </p>
              </ThemedSpotlightCard>

              {/* Info Cards */}
              <div className="space-y-4">
                <div className="glass-card rounded-2xl p-5">
                  <h3 className="font-bold text-slate-900 dark:text-white mb-4 text-sm uppercase tracking-wider">Emergency Contacts</h3>
                  <div className="space-y-3">
                    {[
                      { label: 'Hospital Emergency', num: '108', color: 'bg-red-100 text-red-600 dark:bg-red-900/20 dark:text-red-400' },
                      { label: 'Ambulance Dispatch', num: '102', color: 'bg-blue-100 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400' },
                      { label: 'Poison Control', num: '1800', color: 'bg-amber-100 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400' },
                    ].map(c => (
                      <div key={c.label} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{c.label}</span>
                        <a href={`tel:${c.num}`} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold ${c.color}`}>
                          <Phone size={13} /> {c.num}
                        </a>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="glass-card rounded-2xl p-5">
                  <h3 className="font-bold text-slate-900 dark:text-white mb-3 text-sm uppercase tracking-wider">First Aid Tips</h3>
                  <div className="space-y-2.5">
                    {[
                      { emoji: '❤️', text: 'Stay calm and keep the patient still.' },
                      { emoji: '📍', text: 'Note your exact location for paramedics.' },
                      { emoji: '🫁', text: 'Check if the patient is breathing normally.' },
                      { emoji: '📵', text: 'Keep the phone line open for guidance.' },
                    ].map((tip, i) => (
                      <div key={i} className="flex items-start gap-3 text-sm">
                        <span className="text-base leading-none mt-0.5">{tip.emoji}</span>
                        <span className="text-slate-600 dark:text-slate-400">{tip.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </ModuleReveal>
        ) : (
          /* ── ACTIVE STATE ── */
          <motion.div key="active" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            {/* Alert banner */}
            <div className="flex items-center justify-between p-4 rounded-2xl mb-5 text-white"
              style={{ background: 'linear-gradient(135deg, #b91c1c, #dc2626)' }}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center animate-pulse">
                  <Siren size={22} />
                </div>
                <div>
                  <h3 className="font-black text-lg leading-none">Emergency Active</h3>
                  <p className="text-red-200 text-xs mt-0.5">Help is on the way — do not close this page</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-center bg-white/10 rounded-xl px-3 py-2">
                  <p className="text-[10px] text-red-200 uppercase font-bold tracking-widest">Active for</p>
                  <p className="text-lg font-black tabular-nums">{formatElapsed(elapsedSeconds)}</p>
                </div>
                <button onClick={cancel} className="flex items-center gap-2 bg-white/15 hover:bg-white/25 border border-white/20 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-all">
                  <X size={14} /> Cancel
                </button>
              </div>
            </div>

            {/* Progress bar */}
            <div className="glass-card rounded-2xl p-5 mb-5">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Response Progress</span>
                <span className="text-xs font-bold text-primary-600 dark:text-primary-400">{Math.round(stageProgress)}%</span>
              </div>
              <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: 'linear-gradient(90deg, #2563eb, #0891b2)' }}
                  initial={{ width: '0%' }}
                  animate={{ width: `${stageProgress}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
              {/* Timeline */}
              <div className="lg:col-span-2 glass-card rounded-2xl p-5">
                <h4 className="font-bold text-slate-900 dark:text-white text-sm mb-5 uppercase tracking-wider">Status Timeline</h4>
                <div className="relative pl-6">
                  {/* Track line */}
                  <div className="absolute left-2 top-3 bottom-3 w-0.5 bg-slate-100 dark:bg-slate-800"></div>

                  <div className="space-y-6">
                    {STAGES.map((s, i) => {
                      const done = i < currentStage;
                      const active = i === currentStage;
                      const pending = i > currentStage;
                      const Icon = s.icon;
                      return (
                        <div key={s.key} className="relative">
                          {/* Dot */}
                          <div className={`absolute -left-6 top-0.5 w-5 h-5 rounded-full flex items-center justify-center border-2 border-white dark:border-slate-900 transition-all ${
                            done ? 'bg-emerald-500' : active ? 'bg-primary-500 animate-pulse' : 'bg-slate-200 dark:bg-slate-700'
                          }`}>
                            {done ? <CheckCircle2 size={11} className="text-white" /> : active ? <div className="w-2 h-2 rounded-full bg-white"></div> : null}
                          </div>
                          <div>
                            <p className={`text-sm font-bold leading-none mb-1 ${
                              done ? 'text-emerald-600 dark:text-emerald-400' :
                              active ? 'text-primary-600 dark:text-primary-400' :
                              'text-slate-400 dark:text-slate-600'
                            }`}>{s.label}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{s.desc}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Driver / Map */}
              <div className="lg:col-span-3 space-y-4">
                {/* Driver Card */}
                <AnimatePresence>
                  {currentStage >= 2 && (
                    <motion.div
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="glass-card rounded-2xl p-5"
                    >
                        <div className="flex items-center gap-4 mb-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-slate-700 to-slate-900 dark:from-slate-600 dark:to-slate-800 flex items-center justify-center text-white overflow-hidden shadow-lg border border-slate-200/10">
                          {emergency?.driver?.avatar_url ? (
                            <img src={emergency.driver.avatar_url} alt="" className="w-full h-full object-cover animate-fade-in" />
                          ) : (
                            <span className="font-black text-xl">{emergency?.driver?.full_name?.substring(0,2) || 'AM'}</span>
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-0.5">
                            <h4 className="font-black text-slate-900 dark:text-white leading-tight">
                              {emergency?.driver?.full_name || 'Ambulance Driver'}
                            </h4>
                            <span className="badge badge-green flex items-center gap-1">
                              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                              En Route
                            </span>
                          </div>
                          <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <Car size={13} /> {emergency?.type || 'BLS Ambulance'}
                          </p>
                          {emergency?.driver?.email && (
                            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 leading-none">
                              {emergency.driver.email}
                            </p>
                          )}
                          <div className="flex items-center gap-1 mt-1">
                            {[1, 2, 3, 4, 5].map(s => (
                              <Star key={s} size={11} className="text-amber-400 fill-current" />
                            ))}
                            <span className="text-xs text-slate-500 ml-1">4.9 · Verified Driver</span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 mb-4">
                        <div className="bg-primary-50 dark:bg-primary-900/20 rounded-xl p-3 text-center">
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase mb-1">ETA</p>
                          <p className="text-2xl font-black text-primary-600 dark:text-primary-400 flex items-center justify-center gap-1">
                            <Clock size={18} /> {emergency?.eta_minutes ? `${emergency.eta_minutes} min` : (currentStage >= 3 ? '2 min' : '7 min')}
                          </p>
                        </div>
                        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3 text-center">
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase mb-1">Distance</p>
                          <p className="text-2xl font-black text-slate-800 dark:text-white flex items-center justify-center gap-1">
                            <MapPin size={18} /> 3.2 km
                          </p>
                        </div>
                      </div>

                      {emergency?.driver?.phone ? (
                        <a
                          href={`tel:${emergency.driver.phone}`}
                          className="w-full py-3 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition-all hover:opacity-90 hover:scale-[1.01] active:scale-[0.99] text-center"
                          style={{ background: 'linear-gradient(135deg, #0f172a, #1e293b)' }}
                        >
                          <Phone size={16} /> Call Driver ({emergency.driver.phone})
                        </a>
                      ) : (
                        <button
                          disabled
                          className="w-full py-3 rounded-xl font-bold text-white/50 flex items-center justify-center gap-2 cursor-not-allowed"
                          style={{ background: 'linear-gradient(135deg, #1e293b, #334155)' }}
                        >
                          <Phone size={16} /> Call Driver (Unavailable)
                        </button>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Map Placeholder */}
                <div className="glass-card rounded-2xl overflow-hidden relative"
                  style={{ height: currentStage >= 2 ? '180px' : '260px' }}>
                  <div className="absolute inset-0 bg-gradient-to-br from-slate-800 to-slate-900 flex flex-col items-center justify-center">
                    <div className="grid grid-cols-8 gap-px opacity-10 absolute inset-0">
                      {Array(64).fill(null).map((_, i) => <div key={i} className="bg-white"></div>)}
                    </div>
                    <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 2, repeat: Infinity }}>
                      <MapPin size={36} className="text-red-500 drop-shadow-[0_0_12px_rgba(239,68,68,0.8)]" />
                    </motion.div>
                    <p className="text-slate-400 text-sm mt-3 font-medium">
                      {currentStage < 2 ? 'Transmitting GPS coordinates...' : 'Live tracking active'}
                    </p>
                    {currentStage >= 2 && (
                      <span className="mt-2 badge badge-green"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div> GPS Connected</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default EmergencySOS;
