import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, Clock, ChevronRight, X, Sparkles, Star, Pill, 
  Heart, Eye, AlertCircle, SearchX 
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { API_BASE, BACKEND_ORIGIN } from '../utils/api';
import { ShinyText, ThemedSpotlightCard } from '../../components/reactbits/MedcareModulePrimitives';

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

const CATEGORIES = [
  { id: 'all', label: 'All Medicines', labelTa: 'அனைத்து மருந்துகள்' },
  { id: 'cold', label: 'Cold & Cough', labelTa: 'சளி & இருமல்' },
  { id: 'fever', label: 'Fever', labelTa: 'காய்ச்சல்' },
  { id: 'neurology', label: 'Neurology', labelTa: 'நரம்பியல்' },
  { id: 'orthopedic', label: 'Orthopedic', labelTa: 'எலும்பியல்' },
  { id: 'children', label: 'Children', labelTa: 'குழந்தைகள்' },
  { id: 'emergency', label: 'Emergency', labelTa: 'அவசரகாலம்' },
  { id: 'sleep', label: 'Sleep', labelTa: 'தூக்கம்' },
  { id: 'pain', label: 'Pain Relief', labelTa: 'வலி நிவாரணம்' },
  { id: 'antibiotic', label: 'Antibiotics', labelTa: 'ஆண்டிபயாடிக்குகள்' },
  { id: 'diabetes', label: 'Diabetes', labelTa: 'நீரிழிவு' },
  { id: 'heart', label: 'Heart & BP', labelTa: 'இதயம் & இரத்த அழுத்தம்' },
  { id: 'vitamin', label: 'Vitamins', labelTa: 'வைட்டமின்கள்' },
  { id: 'stomach', label: 'Stomach', labelTa: 'வயிறு' },
  { id: 'allergy', label: 'Allergy', labelTa: 'ஒவ்வாமை' }
];

export default function SearchPage({ onSelectMedicine, setActivePage }) {
  const { t, isTamil } = useLanguage();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [recentSearches, setRecentSearches] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [expandedCard, setExpandedCard] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);

  // Load recent searches
  useEffect(() => {
    const saved = localStorage.getItem('recentSearches');
    if (saved) {
      setRecentSearches(JSON.parse(saved));
    }
  }, []);

  // Fetch suggestions when query changes
  useEffect(() => {
    const fetchSuggestions = async () => {
      if (query.trim().length < 2) {
        setSuggestions([]);
        return;
      }

      try {
        const res = await fetch(`${API_BASE}/medicines?q=${encodeURIComponent(query)}`);
        if (res.ok) {
          const data = await res.json();
          setSuggestions(data.slice(0, 5));
        }
      } catch (err) {
        console.error('Error fetching suggestions:', err);
      }
    };

    const timer = setTimeout(fetchSuggestions, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const handleSearchSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;

    setIsSearching(true);
    setHasSearched(true);
    try {
      const res = await fetch(`${API_BASE}/medicines?q=${encodeURIComponent(query)}`);
      if (res.ok) {
        const data = await res.json();
        setResults(data);
        
        // Add to recent searches
        const updatedRecent = [
          query,
          ...recentSearches.filter((item) => item !== query)
        ].slice(0, 5);
        
        setRecentSearches(updatedRecent);
        localStorage.setItem('recentSearches', JSON.stringify(updatedRecent));
        setSuggestions([]); // Close suggestion dropdown on submit
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectMed = (medicine) => {
    onSelectMedicine(medicine);
    setActivePage('details');
  };

  const removeRecentSearch = (itemToRemove, e) => {
    e.stopPropagation();
    const updated = recentSearches.filter((item) => item !== itemToRemove);
    setRecentSearches(updated);
    localStorage.setItem('recentSearches', JSON.stringify(updated));
  };

  // Fallback image helper
  const getFallbackImage = (formType) => {
    const form = (formType || '').toLowerCase();
    if (form.includes('syrup')) return `${BACKEND_ORIGIN}/uploads/syrup.png`;
    if (form.includes('capsule')) return `${BACKEND_ORIGIN}/uploads/antibiotic.png`;
    if (form.includes('powder')) return `${BACKEND_ORIGIN}/uploads/powder.png`;
    if (form.includes('injection')) return `${BACKEND_ORIGIN}/uploads/injection.png`;
    if (form.includes('drop')) return `${BACKEND_ORIGIN}/uploads/drops.png`;
    if (form.includes('cream')) return `${BACKEND_ORIGIN}/uploads/cream.png`;
    if (form.includes('device')) return `${BACKEND_ORIGIN}/uploads/device.png`;
    return `${BACKEND_ORIGIN}/uploads/tablet.png`;
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-12">
      {/* Search Input Bar */}
      <form onSubmit={handleSearchSubmit} className="relative z-30 max-w-2xl mx-auto">
        <div className="relative">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="w-full pl-12 pr-24 py-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-medical-500 text-slate-800 dark:text-slate-100 shadow-md text-sm sm:text-base font-semibold"
          />
          <Search className="absolute left-4 top-4.5 h-5 w-5 text-slate-400" />
          <button
            type="submit"
            className="absolute right-3 top-2.5 px-4 py-2 bg-medical-500 hover:bg-medical-600 text-white text-xs sm:text-sm font-bold rounded-xl shadow-md transition-colors"
          >
            {t('navSearch')}
          </button>
        </div>

        {/* Suggestions Dropdown */}
        {suggestions.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden z-50">
            <span className="block px-4 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50 dark:bg-slate-950/40">
              {t('autoSuggestions')}
            </span>
            {suggestions.map((med) => (
              <button
                key={med._id}
                type="button"
                onClick={() => handleSelectMed(med)}
                className="w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/40 text-xs sm:text-sm text-slate-700 dark:text-slate-200"
              >
                <div>
                  <span className="font-bold">{isTamil ? med.nameTa : med.name}</span>
                  <span className="text-slate-400 text-xs ml-2">({isTamil ? med.genericNameTa : med.genericName})</span>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </button>
            ))}
          </div>
        )}
      </form>

      {/* Main Results or Recent searches */}
      <div className="relative z-10">
        {results.length > 0 ? (
          <div className="space-y-6">
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-medical-500 mr-1 animate-pulse" />
              <ShinyText
                text={`${isTamil ? 'தேடல் முடிவுகள்' : 'Search Results'} (${results.length})`}
                speed={3.2}
                color="#38bdf8"
                shineColor="#ffffff"
              />
            </h3>
            
            {/* RICH RESONSIVE CARDS GRID */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <AnimatePresence mode="popLayout">
                {results.map((med, index) => {
                  const name = isTamil ? med.nameTa : med.name;
                  const isBookmarked = recentSearches.includes(med.name);
                  const isMelatonin = med.name === 'Melatonin Plus';
                  const isExpanded = expandedCard === med.id;
                  const categoryObj = CATEGORIES.find(c => c.id === (MEDICINE_CATEGORY_MAP[med.name] || 'all'));
                  const categoryLabel = isTamil ? categoryObj?.labelTa : categoryObj?.label;

                  return (
                    <motion.div
                      layout
                      initial={{ opacity: 0, scale: 0.95, y: 20 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: -20 }}
                      transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.4) }}
                      key={med.id}
                      onClick={() => handleSelectMed(med)}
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

                      {/* Decortive color sweep for normal card */}
                      {!isMelatonin && (
                        <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-medical-500/5 to-transparent pointer-events-none rounded-bl-full" />
                      )}

                      {/* Image/Avatar Section */}
                      <div className={`relative h-44 w-full p-6 flex flex-col items-center justify-center z-10
                        ${isMelatonin ? 'bg-purple-950/20 dark:bg-purple-950/40 border-b border-purple-500/10' : 'bg-slate-50 dark:bg-slate-900/50'}`}>
                        {med.image ? (
                          <img 
                            src={med.image.startsWith('http') ? med.image : `${BACKEND_ORIGIN}${med.image}`} 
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
                        
                        {/* Availability Stock corner badge */}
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
                            📁 {categoryLabel || 'General'}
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
                            onClick={(e) => e.stopPropagation()}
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
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectMed(med);
                              }}
                              className={`flex items-center justify-center px-3.5 py-2 rounded-xl text-[10px] font-bold shadow-sm hover:shadow-md hover:scale-102 active:scale-95 transition-all w-full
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
            </div>
          </div>
        ) : query.trim() !== '' && !isSearching && suggestions.length === 0 && hasSearched ? (
          /* NO MATCHING ITEM FOUND FALLBACK STATE */
          <div className="flex flex-col items-center justify-center py-20 text-center glass-panel rounded-3xl border border-slate-200/30 dark:border-slate-800/30 max-w-xl mx-auto">
            <div className="w-20 h-20 rounded-2xl bg-rose-500/10 flex items-center justify-center mb-6">
              <SearchX className="w-10 h-10 text-rose-500" />
            </div>
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white mb-2">
              {isTamil ? 'பொருந்தும் மருந்து எதுவும் கிடைக்கவில்லை' : 'No matching item found'}
            </h3>
            <p className="text-slate-500 dark:text-slate-400 max-w-sm text-xs font-semibold leading-relaxed">
              {isTamil 
                ? 'தயவுசெய்து வேறு வார்த்தைகளில் அல்லது அறிகுறிகளைக் கொண்டு தேடவும்.'
                : 'We could not find any medicine matching your symptoms, categories, or keywords. Try checking spelling or search a symptom like "headache".'}
            </p>
          </div>
        ) : (
          /* Recent Searches */
          recentSearches.length > 0 && (
            <div className="space-y-3 max-w-2xl mx-auto">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center">
                <Clock className="h-4 w-4 mr-2" />
                {t('recentSearches')}
              </h4>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setQuery(item);
                      // Trigger search immediately
                      setTimeout(() => handleSearchSubmit(), 50);
                    }}
                    className="inline-flex items-center bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 rounded-xl px-3 py-1.5 transition-colors font-semibold"
                  >
                    {item}
                    <X
                      className="h-3 w-3 ml-2 hover:text-rose-500 text-slate-400"
                      onClick={(e) => removeRecentSearch(item, e)}
                    />
                  </button>
                ))}
              </div>
            </div>
          )
        )}
      </div>

      {/* Mandatory Bilingual Legal Medical Disclaimer */}
      <div className="p-5 sm:p-6 rounded-3xl bg-slate-500/5 dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-800/60 shadow-lg text-center max-w-4xl mx-auto backdrop-blur-xl">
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
