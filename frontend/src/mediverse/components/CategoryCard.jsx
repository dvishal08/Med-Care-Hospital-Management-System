import React from 'react';
import { motion } from 'framer-motion';

// Color map for glows
const GLOW_COLORS = {
  blue: 'rgba(14, 165, 233, 0.4)',
  teal: 'rgba(20, 184, 166, 0.4)',
  purple: 'rgba(139, 92, 246, 0.4)',
  rose: 'rgba(244, 63, 94, 0.4)',
  amber: 'rgba(245, 158, 11, 0.4)',
  emerald: 'rgba(16, 185, 129, 0.4)',
  red: 'rgba(239, 68, 68, 0.5)',
};

export default function CategoryCard({ category, isActive, onClick, isTamil }) {
  const { id, label, icon: Icon, tabletName, usage, count, specialEffect } = category;

  // Custom glows & borders based on special effect or ID
  const getCardTheme = () => {
    switch (specialEffect) {
      case 'blue-capsule':
        return { glow: GLOW_COLORS.blue, border: 'border-sky-500/30', text: 'text-sky-400', badge: 'bg-sky-500/10 text-sky-400 border-sky-500/20' };
      case 'pulse':
        return { glow: GLOW_COLORS.teal, border: 'border-teal-500/30', text: 'text-teal-400', badge: 'bg-teal-500/10 text-teal-400 border-teal-500/20' };
      case 'neural-glow':
        return { glow: GLOW_COLORS.purple, border: 'border-purple-500/30', text: 'text-purple-400', badge: 'bg-purple-500/10 text-purple-400 border-purple-500/20' };
      case 'bone-rotation':
        return { glow: GLOW_COLORS.amber, border: 'border-amber-500/30', text: 'text-amber-400', badge: 'bg-amber-500/10 text-amber-400 border-amber-500/20' };
      case 'soft-float':
        return { glow: GLOW_COLORS.emerald, border: 'border-emerald-500/30', text: 'text-emerald-400', badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' };
      case 'emergency-red-pulse':
        return { glow: GLOW_COLORS.red, border: 'border-red-500/40 animate-pulse', text: 'text-red-400', badge: 'bg-red-500/15 text-red-400 border-red-500/30 animate-pulse' };
      case 'moon-glow':
        return { glow: GLOW_COLORS.purple, border: 'border-indigo-500/30', text: 'text-indigo-400', badge: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' };
      default:
        return { glow: GLOW_COLORS.blue, border: 'border-slate-800/40', text: 'text-medical-400', badge: 'bg-slate-800/50 text-slate-400 border-slate-700/30' };
    }
  };

  const theme = getCardTheme();

  // Dynamic animation properties based on effect
  const getIconAnimation = () => {
    if (specialEffect === 'soft-float') {
      return {
        animate: { y: [0, -6, 0] },
        transition: { repeat: Infinity, duration: 2.5, ease: "easeInOut" }
      };
    }
    if (specialEffect === 'pulse' || specialEffect === 'emergency-red-pulse') {
      return {
        animate: { scale: [1, 1.15, 1] },
        transition: { repeat: Infinity, duration: 1.8, ease: "easeInOut" }
      };
    }
    return {};
  };

  const iconAnim = getIconAnimation();

  return (
    <motion.button
      onClick={onClick}
      whileHover={{ y: -8, scale: 1.02 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      className={`relative flex-shrink-0 w-64 h-[185px] rounded-2xl text-left overflow-hidden transition-all duration-300 snap-center p-5 flex flex-col justify-between cursor-pointer group
        ${isActive 
          ? `bg-[#0d1527] border-2 border-medical-500/60 shadow-[0_0_30px_rgba(14,165,233,0.25)]`
          : `bg-[#0b0f19]/80 dark:bg-[#070b14]/90 border ${theme.border} hover:border-medical-500/40 shadow-xl`
        }`}
    >
      {/* Dynamic Background Glow Layer on Hover/Active */}
      <div 
        className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none -z-10`}
        style={{
          background: `radial-gradient(circle at 80% 20%, ${theme.glow}, transparent 50%)`
        }}
      />
      {isActive && (
        <div 
          className="absolute inset-0 pointer-events-none -z-10"
          style={{
            background: `radial-gradient(circle at 80% 20%, rgba(14, 165, 233, 0.15), transparent 60%)`
          }}
        />
      )}

      {/* TOP HEADER: Label and Count */}
      <div className="flex items-start justify-between gap-3 w-full">
        <div className="space-y-0.5">
          <div className="text-xs uppercase font-extrabold tracking-widest text-slate-400 dark:text-slate-500">
            {label}
          </div>
          <div className="text-sm font-black text-slate-900 dark:text-white group-hover:text-medical-400 transition-colors">
            {tabletName}
          </div>
        </div>
        
        {/* Count Badge */}
        <div className={`px-2 py-0.5 rounded-full text-[10px] font-black border backdrop-blur-md ${theme.badge}`}>
          {count}
        </div>
      </div>

      {/* MIDDLE: Description (Smooth reveal / always visible but soft on dark UI) */}
      <div className="my-2.5">
        <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 line-clamp-2 font-medium">
          {usage}
        </p>
      </div>

      {/* BOTTOM: Glowing pill status and Rotating Icon */}
      <div className="flex items-center justify-between w-full pt-1 border-t border-slate-100/5 dark:border-slate-800/40 mt-auto">
        <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-600 flex items-center gap-1.5">
          <span className={`w-1.5 h-1.5 rounded-full bg-medical-500 group-hover:scale-125 transition-transform ${specialEffect === 'emergency-red-pulse' ? 'bg-red-500 animate-ping' : ''}`} />
          {isTamil ? 'AI சரிபார்க்கப்பட்டது' : 'Clinical Index'}
        </span>

        {/* Reusable premium category tablet icon */}
        <motion.div 
          {...iconAnim}
          whileHover={{ rotate: 18 }}
          className={`h-8 w-8 rounded-lg bg-slate-100 dark:bg-slate-900/60 border border-slate-200/20 dark:border-slate-800/30 flex items-center justify-center group-hover:border-medical-500/40 shadow-sm`}
        >
          <Icon className={`h-4.5 w-4.5 ${theme.text} group-hover:scale-110 transition-transform`} />
        </motion.div>
      </div>
    </motion.button>
  );
}
