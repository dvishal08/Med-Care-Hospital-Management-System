import { useEffect, useMemo } from 'react';
import { Outlet } from 'react-router-dom';
import { Activity, Heart, ShieldCheck, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import Hyperspeed from '../components/Hyperspeed';

const FEATURES = [
  { icon: ShieldCheck, label: 'HIPAA Compliant', desc: 'Enterprise-grade data security' },
  { icon: Zap,        label: 'Real-time Updates', desc: 'Instant notifications & alerts' },
  { icon: Heart,      label: 'AI-Powered Care', desc: 'Smart symptom analysis' },
];

const AuthLayout = () => {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('dark'); // Keep landing/login page in dark theme
    return () => {
      root.classList.remove('dark'); // Restore white & blue theme on all other pages
    };
  }, []);

  const hyperspeedOptions = useMemo(() => ({
    distortion: 'turbulentDistortion',
    length: 400,
    roadWidth: 10,
    islandWidth: 2,
    lanesPerRoad: 4,
    fov: 90,
    fovSpeedUp: 150,
    speedUp: 2,
    carLightsFade: 0.4,
    totalSideLightSticks: 24,
    lightPairsPerRoadWay: 40,
    shoulderLinesWidthPercentage: 0.05,
    brokenLinesWidthPercentage: 0.1,
    brokenLinesLengthPercentage: 0.5,
    lightStickWidth: [0.12, 0.5],
    lightStickHeight: [1.3, 1.7],
    movingAwaySpeed: [60, 80],
    movingCloserSpeed: [-120, -160],
    carLightsLength: [400 * 0.03, 400 * 0.2],
    carLightsRadius: [0.05, 0.14],
    carWidthPercentage: [0.3, 0.5],
    carShiftX: [-0.8, 0.8],
    carFloorSeparation: [0, 5],
    colors: {
      roadColor: 0x030712,
      islandColor: 0x050b14,
      background: 0x020617,
      shoulderLines: 0x38BDF8,
      brokenLines: 0x818CF8,
      leftCars: [0xD856BF, 0x6750A2, 0xC247AC],
      rightCars: [0x03B3C3, 0x0E5EA5, 0x38BDF8],
      sticks: 0x06B6D4,
    }
  }), []);

  return (
    <div className="min-h-screen w-full flex relative overflow-x-hidden overflow-y-auto bg-[#020617] text-slate-100 antialiased selection:bg-cyan-500 selection:text-white">
      
      {/* ── LAYER 1 & 2: FULL-VIEWPORT 3D ANIMATED HYPERSPEED BACKGROUND ── */}
      <div className="fixed inset-0 z-0 w-full h-full pointer-events-none opacity-85">
        <Hyperspeed effectOptions={hyperspeedOptions} />
      </div>

      {/* ── LAYER 3: SHARP AMBIENT LIGHT RIBBONS & RADIAL NODES ── */}
      <div className="fixed inset-0 z-[1] pointer-events-none overflow-hidden">
        {/* Top left medical cyan aura */}
        <div className="absolute -top-32 -left-32 w-[550px] h-[550px] rounded-full bg-gradient-to-br from-cyan-500/20 via-indigo-600/15 to-transparent blur-3xl" />
        {/* Center purple flowing light ribbon */}
        <div className="absolute top-1/3 left-1/4 w-[700px] h-[350px] rounded-full bg-gradient-to-r from-purple-600/10 via-teal-500/15 to-transparent blur-3xl transform -rotate-12 animate-pulse" style={{ animationDuration: '8s' }} />
        {/* Subtle sharp grid lines overlay */}
        <div className="absolute inset-0 z-0 opacity-[0.03] pointer-events-none"
          style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,1) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,1) 1px,transparent 1px)', backgroundSize: '64px 64px' }} />
      </div>

      {/* ── MAIN CONTENT CONTAINER (Split View across full-screen animation) ── */}
      <div className="relative z-10 min-h-screen w-full flex flex-col lg:flex-row">
        
        {/* ── LEFT HERO PANEL (Crystal Glass Infused) ── */}
        <div className="hidden lg:flex lg:w-[46%] flex-col justify-between p-12 relative overflow-hidden border-r border-white/10 bg-slate-950/30 backdrop-blur-[4px]">
          
          {/* Brand Header */}
          <div className="relative z-10 flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-xl shadow-cyan-500/20 bg-slate-900/60 backdrop-blur-xl border border-white/20">
              <Activity size={26} className="text-cyan-400" strokeWidth={2.5} />
            </div>
            <div>
              <span className="text-white font-black text-2xl tracking-tight">Medcare</span>
              <span className="text-cyan-400 font-black text-2xl tracking-tight"> Hospital</span>
            </div>
          </div>

          {/* Centre Hero Text & Cards */}
          <div className="relative z-10 flex-1 flex flex-col justify-center py-12">
            <motion.div initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
              <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-cyan-300 border border-cyan-500/30 bg-cyan-950/50 backdrop-blur-xl px-4 py-1.5 rounded-full mb-6 shadow-lg shadow-cyan-950/60">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
                Next-Gen Healthcare Infrastructure
              </span>

              <h1 className="text-4xl xl:text-5xl font-black text-white leading-[1.15] mb-5 tracking-tight">
                Healthcare that<br />
                <span style={{ background: 'linear-gradient(135deg, #38bdf8, #818cf8, #34d399)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                  moves at hyperspeed
                </span>
              </h1>

              <p className="text-slate-300 text-sm xl:text-base leading-relaxed mb-10 max-w-md font-medium">
                Unified AI-driven platform for patients, doctors, nurses, drivers and admins. High-reliability clinical flows with real-time response.
              </p>

              {/* Stats Cards */}
              <div className="grid grid-cols-3 gap-3.5 mb-10">
                {[['12K+', 'Patients'], ['500+', 'Specialists'], ['99.9%', 'Uptime']].map(([v, l]) => (
                  <div key={l} className="text-center py-4 rounded-2xl glass-card-crystal cursor-default transition-all duration-300">
                    <p className="text-xl font-black text-white mb-0.5">{v}</p>
                    <p className="text-[11px] text-cyan-300 font-semibold">{l}</p>
                  </div>
                ))}
              </div>

              {/* Feature Pills */}
              <div className="space-y-3">
                {FEATURES.map(f => {
                  const Icon = f.icon;
                  return (
                    <div key={f.label} className="flex items-center gap-3.5 px-4.5 py-3.5 rounded-2xl glass-card-crystal transition-all duration-300">
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border border-cyan-400/30"
                        style={{ background: 'linear-gradient(135deg, rgba(56,189,248,0.25), rgba(129,140,248,0.2))' }}>
                        <Icon size={18} className="text-cyan-300" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white leading-none">{f.label}</p>
                        <p className="text-[11px] text-slate-300 mt-1">{f.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </div>

          {/* Quote Block */}
          <div className="relative z-10 glass-panel-crystal rounded-2xl p-4.5 shadow-2xl">
            <p className="text-slate-200 text-sm italic mb-3">"The most intuitive hospital management system we've ever used. Truly transformative."</p>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-lg"
                style={{ background: 'linear-gradient(135deg, #38bdf8, #818cf8)' }}>SJ</div>
              <div>
                <p className="text-white text-xs font-bold">Dr. Sarah Jenkins</p>
                <p className="text-cyan-300 text-[11px]">Chief of Cardiology, Medcare Hospital</p>
              </div>
            </div>
          </div>
        </div>

        {/* ── RIGHT LOGIN SECTION (Transparent Crystal Glass & Right-Side Energy Pulse) ── */}
        <div className="flex-1 flex flex-col justify-between p-6 sm:p-12 relative overflow-x-hidden overflow-y-auto">
          
          {/* ── RIGHT-SIDE SUBTLE ANIMATED MEDICAL PULSE / ENERGY LINES ── */}
          <div className="absolute top-1/2 right-4 -translate-y-1/2 w-[500px] h-[500px] pointer-events-none opacity-40 z-0">
            {/* Glowing cyan pulse ring */}
            <div className="absolute inset-0 rounded-full border border-cyan-500/20 animate-ping" style={{ animationDuration: '4s' }} />
            <div className="absolute inset-8 rounded-full border border-purple-500/20 animate-pulse" style={{ animationDuration: '3s' }} />
            <div className="absolute inset-20 rounded-full bg-gradient-to-tr from-cyan-500/10 via-indigo-500/15 to-purple-600/10 blur-2xl animate-pulse" />
          </div>

          {/* Empty header for vertical centering balance */}
          <div className="hidden lg:block h-10 relative z-10" />

          <div className="flex-1 flex flex-col justify-center items-center relative z-10 w-full">
            {/* Mobile logo */}
            <div className="lg:hidden flex items-center gap-3 mb-8">
              <div className="w-11 h-11 rounded-2xl flex items-center justify-center shadow-lg shadow-cyan-500/20 bg-slate-900/80 backdrop-blur-xl border border-white/20">
                <Activity size={24} className="text-cyan-400" strokeWidth={2.5} />
              </div>
              <span className="font-black text-2xl text-white">Medcare Hospital</span>
            </div>

            {/* Large Crystal Glass Container for the Login / Role Selection Form */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="w-full max-w-lg glass-panel-crystal p-6 sm:p-9 rounded-3xl relative overflow-hidden shadow-2xl"
            >
              {/* Top Glass Reflection Line */}
              <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent" />
              
              <Outlet />
            </motion.div>
          </div>

          <p className="mt-8 text-xs text-slate-400 text-center relative z-10">
            © {new Date().getFullYear()} Medcare Hospital · All rights reserved · HIPAA Compliant
          </p>
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
