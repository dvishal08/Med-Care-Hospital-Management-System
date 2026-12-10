import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Bookmark, Eye, AlertCircle, SearchX, SlidersHorizontal, 
  Activity, Heart, Zap, Pill, Shield, Baby, 
  Star, Moon, ShieldAlert, BrainCircuit, Sparkles 
} from 'lucide-react';
import api from '../utils/api';
import { useLanguage } from '../context/LanguageContext';
import CategoryCard from './CategoryCard';

const CATEGORIES = [
  { id: 'all', label: 'All Medicines', icon: Pill, tabletName: 'Global Index', usage: 'Complete clinical medical repository', count: 45, specialEffect: 'default' },
  { id: 'cold', label: 'Cold & Cough', icon: AlertCircle, tabletName: 'Dolo Cold', usage: 'Fever, cold, body pain relief', count: 12, specialEffect: 'blue-capsule' },
  { id: 'fever', label: 'Fever', icon: Activity, tabletName: 'Paracetamol 650', usage: 'Reduces fever and mild pain', count: 24, specialEffect: 'pulse' },
  { id: 'neurology', label: 'Neurology', icon: BrainCircuit, tabletName: 'Neurobion Forte', usage: 'Nerve health and vitamin support', count: 8, specialEffect: 'neural-glow' },
  { id: 'orthopedic', label: 'Orthopedic', icon: Activity, tabletName: 'JointFlex', usage: 'Bone and joint pain relief', count: 15, specialEffect: 'bone-rotation' },
  { id: 'children', label: 'Children', icon: Baby, tabletName: 'Kids Cough Syrup', usage: 'Child fever and cough support', count: 10, specialEffect: 'soft-float' },
  { id: 'emergency', label: 'Emergency', icon: ShieldAlert, tabletName: 'Emergency Med Kit', usage: 'Instant first aid medicines', count: 5, specialEffect: 'emergency-red-pulse' },
  { id: 'sleep', label: 'Sleep', icon: Moon, tabletName: 'Melatonin Plus', usage: 'Better sleep and relaxation', count: 6, specialEffect: 'moon-glow' },
  { id: 'pain', label: 'Pain Relief', icon: Zap, tabletName: 'Ibuprofen 400', usage: 'Relieves muscle aches, arthritis, dental pain', count: 18, specialEffect: 'default' },
  { id: 'antibiotic', label: 'Antibiotics', icon: Shield, tabletName: 'Amoxicillin 500', usage: 'Fights bacterial infections', count: 14, specialEffect: 'default' },
  { id: 'diabetes', label: 'Diabetes', icon: Activity, tabletName: 'Metformin 500', usage: 'Regulates blood glucose levels', count: 9, specialEffect: 'default' },
  { id: 'heart', label: 'Heart & BP', icon: Heart, tabletName: 'Atorvastatin 10', usage: 'Manages cholesterol and BP levels', count: 11, specialEffect: 'default' },
  { id: 'vitamin', label: 'Vitamins', icon: Star, tabletName: 'Multivitamin Gold', usage: 'Boosts immune health and vitality', count: 16, specialEffect: 'default' },
  { id: 'stomach', label: 'Stomach', icon: Activity, tabletName: 'Pantoprazole 40', usage: 'Relieves acid reflux and heartburn', count: 13, specialEffect: 'default' },
  { id: 'allergy', label: 'Allergy', icon: Eye, tabletName: 'Cetirizine 10', usage: 'Treats seasonal allergy symptoms', count: 12, specialEffect: 'default' },
];

const MEDICINE_CATEGORY_MAP = {
  'Paracetamol': 'fever',
  'Dolo 650': 'fever',
  'Ibuprofen': 'pain',
  'Amoxicillin': 'antibiotic',
  'Azithromycin': 'antibiotic',
  'Cetirizine': 'allergy',
  'Metformin': 'diabetes',
  'Atorvastatin': 'heart',
  'Vitamin C': 'vitamin',
  'ORS': 'stomach',
  'Pantoprazole': 'stomach',
  'Crocin': 'fever',
  'Zinc': 'vitamin',
  'Dolo Cold': 'cold',
  'Neurobion Forte': 'neurology',
  'JointFlex': 'orthopedic',
  'Kids Cough Syrup': 'children',
  'Emergency Med Kit': 'emergency',
  'Melatonin Plus': 'sleep'
};

const SORT_OPTIONS = [
  { id: 'relevance', label: 'Relevance' },
  { id: 'rating', label: 'Rating (High to Low)' },
  { id: 'price_asc', label: 'Price (Low to High)' },
  { id: 'price_desc', label: 'Price (High to Low)' },
  { id: 'newest', label: 'Newest' },
];

export default function MedicineCatalog({ onSelectMedicine }) {
  const { t, isTamil } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeCategory, setActiveCategory] = useState(searchParams.get('category') || 'all');
  const [activeSort, setActiveSort] = useState(searchParams.get('sort') || 'relevance');
  const [bookmarked, setBookmarked] = useState(new Set());
  const [expandedCard, setExpandedCard] = useState(null);

  // Update URL when state changes
  useEffect(() => {
    setSearchParams({ category: activeCategory, sort: activeSort });
  }, [activeCategory, activeSort, setSearchParams]);

  // Fetch medicines using TanStack Query
  const { data: allMedicines = [], isLoading, isError } = useQuery({
    queryKey: ['medicines'],
    queryFn: () => api.fetchMedicines(),
  });

  // Filter and sort locally
  const filteredMedicines = allMedicines.filter((med) => {
    if (activeCategory === 'all') return true;
    const cat = MEDICINE_CATEGORY_MAP[med.name] || 'all';
    return cat === activeCategory;
  });

  const sortedMedicines = [...filteredMedicines].sort((a, b) => {
    if (activeSort === 'price_asc') return (a.price || 0) - (b.price || 0);
    if (activeSort === 'price_desc') return (b.price || 0) - (a.price || 0);
    return 0; // Default relevance
  });

  const toggleBookmark = (e, id) => {
    e.stopPropagation();
    const newBookmarked = new Set(bookmarked);
    if (newBookmarked.has(id)) newBookmarked.delete(id);
    else newBookmarked.add(id);
    setBookmarked(newBookmarked);
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      {/* HEADER & PORTAL LAYOUT */}
      <div className="mb-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-medical-500/20 bg-medical-500/5 text-medical-600 dark:text-medical-400 text-[10px] font-black tracking-widest uppercase mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              {isTamil ? 'மருந்து பகுப்புகள்' : 'Smart Category System'}
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {isTamil ? 'மருந்துக் களஞ்சியம்' : 'Bilingual Medicine Catalog'}
            </h2>
          </div>
          <p className="text-sm font-semibold text-slate-400 dark:text-slate-500">
            {isTamil ? 'கிளிக் செய்து வடிகட்டவும்' : 'Horizontal drag categories to filter'}
          </p>
        </div>
        
        {/* HORIZONTAL CAROUSEL OF PREMIUM CATEGORY CARDS */}
        <div className="relative w-full overflow-hidden py-2">
          {/* Subtle fading edge indicators */}
          <div className="absolute top-0 bottom-0 left-0 w-8 bg-gradient-to-r from-slate-50 dark:from-slate-950 to-transparent pointer-events-none z-10" />
          <div className="absolute top-0 bottom-0 right-0 w-8 bg-gradient-to-l from-slate-50 dark:from-slate-950 to-transparent pointer-events-none z-10" />
          
          <div className="flex overflow-x-auto pb-6 gap-5 no-scrollbar snap-x scroll-smooth select-none cursor-grab active:cursor-grabbing px-2">
            {CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat.id;
              
              // Calculate medicine counts in local system
              const dynamicCount = cat.id === 'all' 
                ? allMedicines.length 
                : allMedicines.filter(m => MEDICINE_CATEGORY_MAP[m.name] === cat.id).length;
              
              const displayCount = dynamicCount > 0 ? dynamicCount : cat.count;

              return (
                <div key={cat.id} className="snap-center flex-shrink-0">
                  <CategoryCard
                    category={{
                      ...cat,
                      count: displayCount
                    }}
                    isActive={isActive}
                    onClick={() => setActiveCategory(cat.id)}
                    isTamil={isTamil}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* FILTER AND STATISTICS CONTROL BAR */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-10 p-5 rounded-3xl bg-white/40 dark:bg-[#0d1322]/80 border border-slate-200/50 dark:border-white/5 shadow-md backdrop-blur-xl">
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
          {isTamil ? (
            <>நாங்கள் கண்டறிந்தவை: <span className="text-medical-500 font-black">{sortedMedicines.length}</span> மருந்துகள்</>
          ) : (
            <>Displaying <span className="text-medical-500 dark:text-medical-400 font-black">{sortedMedicines.length}</span> diagnostic listings</>
          )}
        </p>
        <div className="flex items-center gap-3">
          <div className="relative group">
            <button className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 text-sm font-bold text-slate-700 dark:text-slate-300 hover:border-medical-400 dark:hover:border-medical-500 transition-colors">
              Sort: {SORT_OPTIONS.find(o => o.id === activeSort)?.label}
            </button>
            <div className="absolute right-0 top-full mt-2 w-48 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
              {SORT_OPTIONS.map(opt => (
                <button
                  key={opt.id}
                  onClick={() => setActiveSort(opt.id)}
                  className={`w-full text-left px-4 py-2.5 text-xs font-bold transition-colors ${activeSort === opt.id ? 'bg-medical-500/20 text-medical-500 dark:text-medical-400' : 'text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/80'}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <button className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-black hover:shadow-lg hover:shadow-slate-500/10 transition-all active:scale-95">
            <SlidersHorizontal className="w-4 h-4" />
            Filter
          </button>
        </div>
      </div>

      {/* MEDICINE CATALOG CARDS GRID */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-[380px] rounded-3xl bg-slate-100 dark:bg-[#0b0f19]/80 border border-slate-200/20 dark:border-slate-800/30 animate-pulse" />
          ))}
        </div>
      ) : sortedMedicines.length === 0 ? (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="relative overflow-hidden flex flex-col items-center justify-center py-24 px-6 text-center bg-white/40 dark:bg-[#070b14]/75 backdrop-blur-xl rounded-[32px] border border-slate-200/30 dark:border-slate-800/40 shadow-[0_0_40px_rgba(14,165,233,0.06)] group transition-all duration-500 max-w-2xl mx-auto w-full"
        >
          {/* Subtle neon glowing ambient backdrops */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full bg-medical-500/10 blur-[80px] pointer-events-none z-0" />
          
          {/* Floating animated neon particles inside Empty State */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
            <motion.div 
              animate={{ 
                y: [0, -12, 0],
                x: [0, 8, 0],
                opacity: [0.25, 0.6, 0.25]
              }}
              transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
              className="absolute top-10 left-16 w-2.5 h-2.5 rounded-full bg-medical-400 shadow-[0_0_10px_rgba(14,165,233,0.8)]" 
            />
            <motion.div 
              animate={{ 
                y: [0, 15, 0],
                x: [0, -10, 0],
                opacity: [0.15, 0.45, 0.15]
              }}
              transition={{ repeat: Infinity, duration: 5, ease: "easeInOut", delay: 1 }}
              className="absolute bottom-12 right-20 w-2 h-2 rounded-full bg-teal-400 shadow-[0_0_8px_rgba(20,184,166,0.8)]" 
            />
            <motion.div 
              animate={{ 
                scale: [1, 1.4, 1],
                opacity: [0.1, 0.3, 0.1]
              }}
              transition={{ repeat: Infinity, duration: 3.2, ease: "easeInOut", delay: 0.5 }}
              className="absolute top-1/2 right-12 w-1.5 h-1.5 rounded-full bg-sky-400 shadow-[0_0_6px_rgba(56,189,248,0.8)]" 
            />
          </div>

          {/* Icon Wrapper with glowing rings */}
          <div className="relative mb-6 z-10">
            <div className="absolute inset-0 rounded-3xl bg-medical-500/20 blur-xl group-hover:scale-125 transition-transform duration-500 pointer-events-none" />
            <motion.div 
              whileHover={{ rotate: [0, -5, 5, 0], scale: 1.05 }}
              transition={{ duration: 0.5 }}
              className="relative w-20 h-20 rounded-3xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200/50 dark:border-slate-800 flex items-center justify-center group-hover:border-medical-500/40 transition-colors duration-500"
            >
              <SearchX className="w-10 h-10 text-slate-400 dark:text-medical-400 drop-shadow-[0_0_15px_rgba(14,165,233,0.4)] animate-pulse" />
            </motion.div>
          </div>

          {/* Heading with modern typography */}
          <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mb-3 z-10 tracking-tight leading-tight">
            {isTamil ? 'இந்த பிரிவில் மருந்துகள் எதுவும் இன்னும் சேர்க்கப்படவில்லை' : 'No medicines available in this category yet.'}
          </h3>

          {/* Description */}
          <p className="text-slate-500 dark:text-slate-400 max-w-sm text-xs sm:text-sm font-semibold leading-relaxed z-10">
            {isTamil 
              ? 'தயவுசெய்து நிர்வாக மேலாளர் கன்சோலில் இருந்து புதிய மருந்துகளை சேர்க்கவும்.'
              : 'Please add medicines from the admin dashboard.'}
          </p>
        </motion.div>
      ) : (
        <motion.div 
          layout
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          <AnimatePresence mode="popLayout">
            {sortedMedicines.map((med, index) => {
              const name = isTamil ? med.nameTa : med.name;
              const isBookmarked = bookmarked.has(med.id);
              const isMelatonin = med.name === 'Melatonin Plus';
              const isExpanded = expandedCard === med.id;
              
              // Fallback image helper
              const getFallbackImage = (formType) => {
                const form = (formType || '').toLowerCase();
                if (form.includes('syrup')) return 'http://localhost:5000/uploads/syrup.png';
                if (form.includes('capsule')) return 'http://localhost:5000/uploads/antibiotic.png';
                if (form.includes('powder')) return 'http://localhost:5000/uploads/powder.png';
                if (form.includes('injection')) return 'http://localhost:5000/uploads/injection.png';
                if (form.includes('drop')) return 'http://localhost:5000/uploads/drops.png';
                if (form.includes('cream')) return 'http://localhost:5000/uploads/cream.png';
                if (form.includes('device')) return 'http://localhost:5000/uploads/device.png';
                return 'http://localhost:5000/uploads/tablet.png';
              };

              return (
                <motion.div
                  layout
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -20 }}
                  transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.4) }}
                  key={med.id}
                  onClick={() => onSelectMedicine && onSelectMedicine(med)}
                  style={{ perspective: 1000 }}
                  className={`group relative h-full flex flex-col rounded-[28px] transition-all duration-500 cursor-pointer overflow-hidden border
                    ${isMelatonin 
                      ? 'bg-slate-950/90 dark:bg-[#070b14]/95 border-purple-500/40 hover:border-purple-400 shadow-[0_0_25px_rgba(139,92,246,0.25)] hover:shadow-[0_0_40px_rgba(139,92,246,0.4)] text-white' 
                      : 'bg-white dark:bg-[#0b0f19]/80 border-slate-200/50 dark:border-slate-850/40 hover:border-medical-500/30 shadow-md hover:shadow-xl hover:shadow-medical-500/10 text-slate-800'
                    }`}
                  whileHover={{ rotateX: 2, rotateY: -2, y: -6 }}
                >
                  {/* Floating neon particles inside Melatonin Plus Card */}
                  {isMelatonin && (
                    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
                      <div className="absolute top-10 left-10 w-2 h-2 rounded-full bg-purple-500/30 animate-pulse" style={{ animationDelay: '0s', animationDuration: '3s' }} />
                      <div className="absolute bottom-20 right-10 w-1.5 h-1.5 rounded-full bg-indigo-500/40 animate-pulse" style={{ animationDelay: '1s', animationDuration: '4s' }} />
                      <div className="absolute top-1/2 left-1/3 w-1 h-1 rounded-full bg-purple-400/50 animate-pulse" style={{ animationDelay: '2s', animationDuration: '2.5s' }} />
                    </div>
                  )}

                  {/* Floating particles background decorative cover */}
                  {!isMelatonin && (
                    <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-medical-500/5 to-transparent pointer-events-none rounded-bl-full" />
                  )}

                  {/* Image/Avatar Section */}
                  <div className={`relative h-44 w-full p-6 flex flex-col items-center justify-center z-10
                    ${isMelatonin ? 'bg-purple-950/20 dark:bg-purple-950/40 border-b border-purple-500/10' : 'bg-slate-50 dark:bg-slate-900/50'}`}>
                    {med.image ? (
                      <img 
                        src={med.image.startsWith('http') ? med.image : `http://localhost:5000${med.image}`} 
                        alt={name} 
                        className="h-full object-contain group-hover:scale-105 transition-transform duration-500" 
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = getFallbackImage(med.type || med.form);
                        }}
                      />
                    ) : (
                      <Pill className={`w-16 h-16 transition-all duration-500 drop-shadow-xl group-hover:scale-110 
                        ${isMelatonin ? 'text-purple-400 group-hover:text-purple-300' : 'text-slate-300 dark:text-slate-700 group-hover:text-medical-400'}`} />
                    )}
                    
                    {/* Corner Badges */}
                    <div className="absolute top-4 left-4 flex flex-col gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black tracking-wider uppercase flex items-center gap-1 backdrop-blur-md border
                        ${isMelatonin 
                          ? 'bg-purple-500/20 border-purple-500/40 text-purple-300 shadow-[0_0_10px_rgba(139,92,246,0.3)]' 
                          : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                        }`}>
                        <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${isMelatonin ? 'bg-purple-400' : 'bg-emerald-500'}`} />
                        {isTamil ? 'இருப்பில் உள்ளது' : 'IN STOCK'}
                      </span>
                    </div>
                    
                    <div className={`absolute top-4 right-4 flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black backdrop-blur-md shadow-sm border
                      ${isMelatonin ? 'bg-slate-950/80 border-purple-500/30 text-purple-300' : 'bg-white/80 dark:bg-slate-950/80 border-slate-200/50 dark:border-slate-800 text-slate-800 dark:text-slate-200'}`}>
                      <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                      4.8
                    </div>
                  </div>

                  {/* Body Content Section */}
                  <div className="p-5 flex flex-col flex-grow space-y-3.5 z-10">
                    <div>
                      <h3 className={`text-lg font-black leading-tight line-clamp-1 mb-0.5 transition-colors
                        ${isMelatonin ? 'text-white group-hover:text-purple-300' : 'text-slate-900 dark:text-white group-hover:text-medical-400'}`}>{name}</h3>
                      <p className={`text-[10px] font-bold ${isMelatonin ? 'text-purple-300/80' : 'text-slate-400 dark:text-slate-500'}`}>
                        {isTamil ? 'வேதிப்பொருள்:' : 'Generic:'} {isTamil ? med.genericNameTa : med.genericName}
                      </p>
                    </div>

                    {/* Metadata tags */}
                    <div className="flex flex-wrap gap-1.5">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[9px] font-black border
                        ${isMelatonin 
                          ? 'bg-purple-500/10 border-purple-500/20 text-purple-300' 
                          : 'bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200/20 dark:border-slate-800'
                        }`}>
                        💊 {isTamil ? 'மாத்திரை' : med.type || med.form || 'Tablet'}
                      </span>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[9px] font-black border
                        ${isMelatonin 
                          ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300' 
                          : 'bg-medical-500/10 text-medical-600 dark:text-medical-400 border-medical-500/20'
                        }`}>
                        📁 {CATEGORIES.find(c => c.id === (MEDICINE_CATEGORY_MAP[med.name] || 'all'))?.label || 'General'}
                      </span>
                      {med.isDangerous ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-rose-500/10 text-rose-500 text-[9px] font-black border border-rose-500/20 animate-pulse">
                          Rx ONLY
                        </span>
                      ) : (
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[9px] font-black border
                          ${isMelatonin ? 'bg-purple-500/15 border-purple-500/20 text-purple-300' : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'}`}>
                          OTC
                        </span>
                      )}
                    </div>

                    {/* Short Description */}
                    {med.shortDescriptionEn && (
                      <p className={`text-[10px] leading-relaxed italic ${isMelatonin ? 'text-purple-200/70' : 'text-slate-500 dark:text-slate-400'}`}>
                        "{isTamil ? med.shortDescriptionTa : med.shortDescriptionEn}"
                      </p>
                    )}

                    {/* Detailed Specifications Panel */}
                    <div className={`space-y-1.5 text-[10px] font-mono leading-relaxed border-l pl-2.5
                      ${isMelatonin 
                        ? 'text-purple-200/80 border-purple-500/30' 
                        : 'text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-800'
                      }`}>
                      <p className="line-clamp-2">
                        <strong className={isMelatonin ? 'text-purple-300' : 'text-slate-700 dark:text-slate-300'}>{isTamil ? 'பயன்கள்:' : 'Uses:'}</strong> {isTamil ? (med.usageTa || med.detailsTa?.usage) : (med.usage || med.detailsEn?.usage)}
                      </p>
                      <p className="line-clamp-1">
                        <strong className={isMelatonin ? 'text-purple-300' : 'text-slate-700 dark:text-slate-300'}>{isTamil ? 'அளவு:' : 'Dosage:'}</strong> {isTamil ? med.detailsTa?.dosage : med.detailsEn?.dosage}
                      </p>
                      <p className="line-clamp-1">
                        <strong className={isMelatonin ? 'text-purple-300' : 'text-slate-700 dark:text-slate-300'}>{isTamil ? 'பக்க விளைவுகள்:' : 'Side Effects:'}</strong> {isTamil ? med.detailsTa?.sideEffects : med.detailsEn?.sideEffects}
                      </p>
                    </div>

                    {/* Warning Note Banner */}
                    <div className={`p-2 rounded-xl text-[9px] font-mono line-clamp-1 border
                      ${isMelatonin 
                        ? 'bg-purple-950/40 border-purple-500/20 text-purple-300' 
                        : 'bg-amber-500/5 border-amber-500/20 text-amber-600 dark:text-amber-500'
                      }`}>
                      <strong>{isTamil ? 'எச்சரிக்கை:' : 'Warning:'}</strong> {isTamil ? med.detailsTa?.warnings : med.detailsEn?.warnings}
                    </div>

                    {/* Futuristic Expandable Spotlight panel for Melatonin Plus details */}
                    {isMelatonin && isExpanded && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="p-3.5 rounded-2xl bg-purple-950/30 border border-purple-500/20 text-[9px] font-mono space-y-2.5 text-purple-200/95 shadow-inner"
                      >
                        <p>🎯 <strong>{isTamil ? 'உதவும் அறிகுறிகள்:' : 'Helps With:'}</strong> {isTamil ? med.symptomsTa : med.symptomsEn}</p>
                        <p>🚫 <strong>{isTamil ? 'தவிர்க்க வேண்டியவை:' : 'When to Avoid:'}</strong> {isTamil ? med.whenToAvoidTa : med.whenToAvoidEn}</p>
                        <div className="flex justify-between border-t border-purple-500/10 pt-2 text-[8px] uppercase tracking-wider text-purple-300">
                          <span>📦 {isTamil ? 'வயது வரம்பு: பெரியவர்கள்' : 'Age group: Adults'}</span>
                          <span>⭐ {isTamil ? 'மருத்துவக் குறியீடு: 6/10' : 'Clinical Index: 6/10'}</span>
                        </div>
                      </motion.div>
                    )}

                    {/* Expand Full Details Action for Spotlight */}
                    {isMelatonin && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setExpandedCard(isExpanded ? null : med.id);
                        }}
                        className="w-full flex items-center justify-center py-1.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-[9px] font-black text-purple-300 hover:bg-purple-500/25 hover:border-purple-400 transition-all"
                      >
                        {isExpanded ? (isTamil ? 'விவரங்களைச் சுருக்குக ▴' : 'Collapse Details ▴') : (isTamil ? 'முழு விவரங்கள் விரி ▾' : 'View Full Details ▾')}
                      </button>
                    )}

                    {/* Footer Details */}
                    <div className={`mt-auto pt-3 border-t flex items-center justify-between
                      ${isMelatonin ? 'border-purple-500/10' : 'border-slate-100/5 dark:border-slate-800/40'}`}>
                      <span className={`text-base font-black font-mono ${isMelatonin ? 'text-purple-300' : 'text-medical-600 dark:text-medical-400'}`}>
                        ₹{med.price?.toFixed(2)}
                      </span>
                      
                      <div className="flex items-center gap-1">
                        <button 
                          onClick={(e) => toggleBookmark(e, med.id)}
                          className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900/60 transition-colors group/btn"
                        >
                          <Heart className={`w-4 h-4 transition-all ${isBookmarked ? 'text-rose-500 fill-rose-500 scale-110' : 'text-slate-400 group-hover/btn:text-rose-500'}`} />
                        </button>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectMedicine && onSelectMedicine(med);
                          }}
                          className={`flex items-center justify-center px-2.5 py-1.5 rounded-lg text-[10px] font-bold shadow-sm hover:shadow-md hover:scale-102 active:scale-95 transition-all
                            ${isMelatonin 
                              ? 'bg-purple-600 text-white hover:bg-purple-500 shadow-[0_0_15px_rgba(139,92,246,0.4)]' 
                              : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                            }`}>
                          <Eye className="w-3.5 h-3.5 mr-1" />
                          {isTamil ? 'விவரங்கள்' : 'View Details'}
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Mandatory Bilingual Legal Medical Disclaimer */}
      <div className="mt-20 p-5 sm:p-6 rounded-3xl bg-slate-500/5 dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-800/60 shadow-lg text-center backdrop-blur-xl">
        <div className="inline-flex items-center justify-center w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500 mb-3">
          <AlertCircle className="w-5 h-5" />
        </div>
        <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl mx-auto">
          ⚠️ <strong>{isTamil ? 'மருத்துவ மறுப்புரை:' : 'Bilingual Legal Disclaimer:'}</strong><br />
          <span className="block mt-1 font-medium italic text-slate-500 dark:text-slate-400">
            {isTamil 
              ? '“மருந்து தகவல்கள் கல்வி நோக்கங்களுக்காக மட்டுமே. எந்தவொரு மருந்தையும் பயன்படுத்துவதற்கு முன்பு ஒரு மருத்துவர் அல்லது மருந்தாளரை அணுகவும்.”'
              : '“Medicine information is for educational purposes only. Please consult a doctor or pharmacist before using any medicine.”'}
          </span>
        </p>
      </div>
    </div>
  );
}
