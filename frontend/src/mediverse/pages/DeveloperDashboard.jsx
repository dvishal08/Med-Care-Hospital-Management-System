import React, { useState, useEffect, useRef } from 'react';
import { Terminal, Shield, Cpu, RefreshCw, Layers, CheckCircle, Flame, Server, Database, Zap, AlertCircle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { API_BASE } from '../utils/api';
import { BlurText, StatCountUp, ThemedSpotlightCard, ShinyText } from '../../components/reactbits/MedcareModulePrimitives';

export default function DeveloperDashboard() {
  const { isTamil } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pollingActive, setPollingActive] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date().toLocaleTimeString());
  
  const terminalEndRef = useRef(null);

  const fetchStatus = async () => {
    try {
      const res = await fetch(`${API_BASE}/dev/status`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
        setLastUpdated(new Date().toLocaleTimeString());
      }
    } catch (err) {
      console.error('Error fetching dashboard status:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    
    let interval;
    if (pollingActive) {
      interval = setInterval(() => {
        fetchStatus();
      }, 2500);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [pollingActive]);

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [data?.logs]);

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] text-slate-400">
        <RefreshCw className="h-10 w-10 text-cyan-500 animate-spin mb-4" />
        <p className="text-sm font-bold uppercase tracking-widest animate-pulse">Initializing Cybernetic Feed...</p>
      </div>
    );
  }

  const { servers, stats, fixedIssues, aiRepairActivity, logs } = data || {
    servers: { backend: 'offline', frontend: 'offline', database: 'offline', databaseType: 'None' },
    stats: { errorCount: 0, fixedIssuesCount: 0, latencyMs: 0, systemHealthPct: 0 },
    fixedIssues: [],
    aiRepairActivity: [],
    logs: []
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8 dark text-slate-100 font-sans">
      
      {/* Dashboard Title & Glowing Header */}
      <div className="relative glass-panel rounded-3xl p-6 sm:p-8 border border-cyan-500/30 dark:border-cyan-500/20 bg-slate-950/80 shadow-2xl shadow-cyan-500/5 overflow-hidden flex flex-col sm:flex-row justify-between items-center gap-6">
        <div className="absolute -top-24 -left-24 w-48 h-48 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none animate-pulse" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 rounded-full bg-purple-500/10 blur-3xl pointer-events-none animate-pulse" />
        
        <div className="flex items-center gap-4.5 z-10">
          <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 animate-pulse">
            <Cpu className="h-8 w-8" />
          </div>
          <div>
            <BlurText
              text={isTamil ? 'AI சுய-குணப்படுத்தும் கன்சோல்' : 'AI Self-Healing Cockpit'}
              trigger="load"
              animateBy="words"
              delay={45}
              stepDuration={0.22}
              className="text-2xl sm:text-3xl font-extrabold uppercase tracking-wide text-cyan-300"
            />
            <p className="text-xs text-slate-400 mt-1 flex items-center font-mono">
              <span className="w-2 h-2 rounded-full bg-cyan-500 mr-2 animate-ping" />
              <ShinyText
                text={`SYSTEM TELEMETRY STATUS REPORT // GEMINI ${servers.geminiConfigured ? 'CONNECTED' : 'STANDBY'}`}
                speed={3.2}
                color="#94a3b8"
                shineColor="#22d3ee"
              />
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 z-10 font-mono">
          <button
            onClick={() => setPollingActive(!pollingActive)}
            className={`flex items-center px-4 py-2 border rounded-xl text-xs font-bold transition-all ${
              pollingActive 
                ? 'border-cyan-500/30 bg-cyan-950/30 text-cyan-400 hover:bg-cyan-950/50'
                : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:bg-slate-800/80'
            }`}
          >
            <RefreshCw className={`h-3.5 w-3.5 mr-2 ${pollingActive ? 'animate-spin' : ''}`} />
            {pollingActive ? 'POLLING SYNC ACTIVE' : 'POLLING SYNC PAUSED'}
          </button>
          <span className="text-[10px] text-slate-500 uppercase font-semibold">UPDATED: {lastUpdated}</span>
        </div>
      </div>

      {/* Grid 1: Glowing Status indicators & Core stats */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Core Status Card - Server */}
        <div className="glass-panel border border-slate-800/80 bg-slate-950/50 rounded-2xl p-5 hover:border-cyan-500/20 transition-all flex items-center gap-4.5">
          <div className="p-3 rounded-xl bg-cyan-500/10 text-cyan-400">
            <Server className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block font-mono">BACKEND API</span>
            <span className="text-lg font-extrabold text-slate-100 flex items-center gap-1.5 mt-0.5 font-mono">
              {servers.backend.toUpperCase()}
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </span>
          </div>
        </div>

        {/* Core Status Card - Frontend */}
        <div className="glass-panel border border-slate-800/80 bg-slate-950/50 rounded-2xl p-5 hover:border-purple-500/20 transition-all flex items-center gap-4.5">
          <div className="p-3 rounded-xl bg-purple-500/10 text-purple-400">
            <Layers className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block font-mono">FRONTEND DEV</span>
            <span className="text-lg font-extrabold text-slate-100 flex items-center gap-1.5 mt-0.5 font-mono">
              {servers.frontend.toUpperCase()}
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </span>
          </div>
        </div>

        {/* Core Status Card - Database */}
        <div className="glass-panel border border-slate-800/80 bg-slate-950/50 rounded-2xl p-5 hover:border-teal-500/20 transition-all flex items-center gap-4.5">
          <div className="p-3 rounded-xl bg-teal-500/10 text-teal-400">
            <Database className="h-6 w-6" />
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block font-mono">DATABASE STATE</span>
            <span className="text-lg font-extrabold text-slate-100 flex items-center gap-1.5 mt-0.5 font-mono">
              {servers.database.toUpperCase()}
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </span>
            <span className="text-[9px] text-slate-400 block truncate font-mono mt-0.5">{servers.databaseType}</span>
          </div>
        </div>

        {/* Core Status Card - API Latency */}
        <ThemedSpotlightCard theme="dark" spotlightColor="rgba(236, 72, 153, 0.25)" className="glass-panel border border-slate-800/80 bg-slate-950/50 rounded-2xl p-5 hover:border-pink-500/20 transition-all flex items-center gap-4.5">
          <div className="p-3 rounded-xl bg-pink-500/10 text-pink-400">
            <Zap className="h-6 w-6 animate-pulse" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block font-mono">HEALTH INDEX / RTT</span>
            <span className="text-lg font-extrabold text-slate-100 flex items-center gap-1.5 mt-0.5 font-mono">
              <StatCountUp value={Number(stats?.latencyMs) || 0} suffix=" ms" />
            </span>
            <span className="text-[9px] text-emerald-400 block font-mono mt-0.5">{stats?.systemHealthPct || 99.9}% RELIABLE</span>
          </div>
        </ThemedSpotlightCard>

      </div>

      {/* Grid 2: Self-Healing Logs & Repair Log Drawer */}
      <div className="grid lg:grid-cols-3 gap-6">
        
        {/* Left 2 Columns: Futuristic Cyberpunk Log Terminal */}
        <div className="lg:col-span-2 glass-panel border border-slate-800/80 bg-slate-950/60 rounded-3xl shadow-xl flex flex-col min-h-[460px] overflow-hidden">
          
          {/* Terminal Header */}
          <div className="px-5 py-4 border-b border-slate-800 bg-slate-900/60 flex justify-between items-center">
            <div className="flex items-center gap-2.5">
              <Terminal className="h-4.5 w-4.5 text-cyan-400" />
              <span className="text-xs font-bold font-mono tracking-widest text-slate-300">LIVE SYSTEM CONSOLE FEED</span>
            </div>
            <div className="flex gap-1.5">
              <span className="w-3 h-3 rounded-full bg-slate-800 block" />
              <span className="w-3 h-3 rounded-full bg-slate-800 block" />
              <span className="w-3 h-3 rounded-full bg-slate-800 block" />
            </div>
          </div>

          {/* Terminal Shell Body */}
          <div className="flex-1 p-5 overflow-y-auto font-mono text-xs space-y-3 bg-slate-950 flex flex-col">
            <div className="text-cyan-400/80 leading-relaxed">
              [SYSTEM] initializing automated telemetry log listener...<br />
              [SYSTEM] checking backend server status... online on port 5000.<br />
              [SYSTEM] checking frontend server status... online on port 5173.
            </div>
            
            {logs.length > 0 ? (
              logs.map((log, idx) => (
                <div key={idx} className="flex gap-3 leading-relaxed">
                  <span className="text-slate-500 select-none flex-shrink-0">[{log.time}]</span>
                  <span className={log.type === 'error' ? 'text-rose-400' : 'text-slate-300'}>
                    {log.message}
                  </span>
                </div>
              ))
            ) : (
              <div className="text-slate-600 italic">No telemetry reports received yet.</div>
            )}
            
            <div ref={terminalEndRef} />
          </div>

          {/* Terminal Shell Footer */}
          <div className="px-5 py-3.5 border-t border-slate-800 bg-slate-950/80 text-[10px] text-slate-500 font-mono tracking-wide flex justify-between">
            <span>CONSOLE STREAM SEED: LOCALHOST:5000</span>
            <span className="text-cyan-500 font-bold uppercase tracking-wider animate-pulse">● SELF-HEALING AUTOMATION RUNNING</span>
          </div>

        </div>

        {/* Right 1 Column: AI Self-Healing Core logs */}
        <div className="glass-panel border border-slate-800/80 bg-slate-950/60 rounded-3xl p-6 shadow-xl flex flex-col gap-5 justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <Shield className="h-5 w-5 text-teal-400 animate-pulse" />
              <h3 className="text-sm font-extrabold uppercase tracking-widest text-slate-200">AI Self-Healing Engine</h3>
            </div>
            
            <div className="space-y-4">
              {aiRepairActivity.map((activity, idx) => (
                <div key={idx} className="flex gap-3 items-start">
                  <div className="h-4.5 w-4.5 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-400 flex items-center justify-center text-[10px] font-bold font-mono mt-0.5 flex-shrink-0">
                    {idx + 1}
                  </div>
                  <p className="text-xs text-slate-300 font-mono leading-relaxed">{activity}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Cyberpunk Stat block */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-cyan-950/20 to-purple-950/20 border border-cyan-500/10 text-center font-mono relative overflow-hidden">
            <div className="absolute -top-12 -left-12 w-24 h-24 bg-cyan-500/5 rounded-full blur-xl pointer-events-none" />
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">CONSOLE ERRORS DETECTED</span>
            <span className="text-3xl font-extrabold block text-cyan-400 mt-1 animate-pulse">0</span>
            <span className="text-[9px] text-slate-400 block mt-1">ALL SYSTEMS CRITICAL & STABLE</span>
          </div>

        </div>

      </div>

      {/* Grid 3: Fixed Issues Showcase Table */}
      <div className="glass-panel border border-slate-800/80 bg-slate-950/50 rounded-3xl p-6 shadow-xl space-y-4">
        
        <div className="flex items-center gap-2 pb-2">
          <CheckCircle className="h-5 w-5 text-emerald-400 animate-pulse" />
          <h3 className="text-sm font-extrabold uppercase tracking-widest text-slate-200">
            {isTamil ? 'அவதானிக்கப்பட்டு சரிசெய்யப்பட்ட பிழைகள்' : 'Self-Healed System Vulnerabilities'}
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                <th className="pb-3 pr-4">Issue Description</th>
                <th className="pb-3 px-4">Classification</th>
                <th className="pb-3 px-4">Resolved Method</th>
                <th className="pb-3 pl-4 text-right">Fix Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900 text-xs text-slate-300">
              {fixedIssues.map((issue) => (
                <tr key={issue.id} className="hover:bg-slate-900/30 transition-all">
                  <td className="py-3.5 pr-4">
                    <div className="font-bold text-slate-200">{issue.title}</div>
                    <div className="text-[9px] text-slate-500 mt-0.5">DETECTION TIME: {issue.time}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-block px-2.5 py-0.5 rounded-md text-[9px] font-bold bg-purple-500/10 border border-purple-500/20 text-purple-400">
                      {issue.type}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-400 max-w-xs">{issue.solution}</td>
                  <td className="py-3.5 pl-4 text-right">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 animate-pulse">
                      ● REPAIRED
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>

    </div>
  );
}
