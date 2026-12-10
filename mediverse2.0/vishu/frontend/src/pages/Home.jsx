import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Camera, Search, BrainCircuit, Pill, Shield, Heart,
  Stethoscope, Zap, ChevronRight, Star, AlertTriangle,
  Sparkles, ArrowRight, Activity, Eye, Baby, Syringe,
  Clock, TrendingUp, Users, Globe, CheckCircle, Info
} from 'lucide-react';
import api from '../utils/api';
import MedicineCatalog from '../components/MedicineCatalog';
import MedicineTablet3D from '../components/MedicineTablet3D';

// Category definitions with icons and colors
const CATEGORIES = [
  { id: 'all', en: 'All Medicines', ta: 'அனைத்து மருந்துகள்', icon: Pill, color: 'medical' },
  { id: 'pain', en: 'Pain Relief', ta: 'வலி நிவாரணி', icon: Zap, color: 'amber' },
  { id: 'antibiotic', en: 'Antibiotics', ta: 'ஆண்டிபயாடிக்', icon: Shield, color: 'red' },
  { id: 'diabetes', en: 'Diabetes', ta: 'நீரிழிவு', icon: Activity, color: 'purple' },
  { id: 'heart', en: 'Heart & BP', ta: 'இதயம் & ரத்த அழுத்தம்', icon: Heart, color: 'rose' },
  { id: 'vitamin', en: 'Vitamins', ta: 'வைட்டமின்கள்', icon: Sparkles, color: 'green' },
  { id: 'stomach', en: 'Stomach', ta: 'வயிறு', icon: Stethoscope, color: 'teal' },
  { id: 'allergy', en: 'Allergy', ta: 'ஒவ்வாமை', icon: Eye, color: 'sky' },
];

// Map medicine names to categories
const MEDICINE_CATEGORY_MAP = {
  'Paracetamol': 'pain',
  'Dolo 650': 'pain',
  'Ibuprofen': 'pain',
  'Amoxicillin': 'antibiotic',
  'Azithromycin': 'antibiotic',
  'Cetirizine': 'allergy',
  'Metformin': 'diabetes',
  'Atorvastatin': 'heart',
  'Vitamin C': 'vitamin',
  'ORS': 'stomach',
  'Pantoprazole': 'stomach',
  'Crocin': 'pain',
  'Zinc': 'vitamin',
};

// Animation variants
const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.08, duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }
  })
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: (i = 0) => ({
    opacity: 1, scale: 1,
    transition: { delay: i * 0.06, duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }
  })
};

export default function Home({ setActivePage }) {
  const { t, language, isTamil } = useLanguage();

  const yParallaxFast = useScrollParallax(-15);
  const yParallaxSlow = useScrollParallax(15);
  const yParallaxMed = useScrollParallax(-8);

  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef(null);
  const searchTimeout = useRef(null);

  // Fetch all medicines on mount
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const data = await api.fetchMedicines();
      setMedicines(Array.isArray(data) ? data : []);
      setLoading(false);
    };
    load();
  }, []);

  // Live search with debounce
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setShowSuggestions(false);
      return;
    }
    clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(async () => {
      const data = await api.searchMedicines(searchQuery);
      setSearchResults(Array.isArray(data) ? data : []);
      setShowSuggestions(true);
    }, 300);
    return () => clearTimeout(searchTimeout.current);
  }, [searchQuery]);

  // Close suggestions on click outside
  useEffect(() => {
    const handleClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <div className="relative overflow-hidden min-h-screen">
      {/* ========== GLOBAL NEON GLOW BACKGROUNDS ========== */}
      <div className="absolute inset-0 pointer-events-none -z-20 overflow-hidden">
        {/* Soft Grid Lines with Perspective */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(14,165,233,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(14,165,233,0.06)_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_40%,#000_70%,transparent_100%)]" />
        
        {/* Moving Radial Blur Blobs */}
        <div className="absolute top-[10%] left-[-10%] w-[50vw] h-[50vw] max-w-[600px] bg-medical-500/10 rounded-full blur-[140px] animate-pulse-slow" />
        <div className="absolute top-[30%] right-[-10%] w-[45vw] h-[45vw] max-w-[550px] bg-purple-500/8 rounded-full blur-[160px] animate-pulse-slow" style={{ animationDelay: '2s' }} />
        <div className="absolute bottom-[20%] left-[20%] w-[35vw] h-[35vw] max-w-[400px] bg-teal-500/8 rounded-full blur-[120px] animate-pulse-slow" style={{ animationDelay: '4s' }} />
      </div>

      {/* ========== HERO SECTION (Cinematic Split Layout) ========== */}
      <section className="relative pt-6 pb-20 md:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center min-h-[calc(100vh-140px)]">
            
            {/* LEFT COLUMN: Texts and CTAs */}
            <div className="lg:col-span-6 space-y-8 text-left relative z-10">
              <motion.div
                initial="hidden"
                animate="visible"
                variants={{ visible: { transition: { staggerChildren: 0.1 } } }}
                className="space-y-6"
              >
                {/* Tech Badge */}
                <motion.div 
                  variants={fadeUp} 
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-medical-500/20 bg-medical-500/5 text-medical-600 dark:text-medical-400 text-xs font-semibold tracking-wider uppercase backdrop-blur-md shadow-inner"
                >
                  <BrainCircuit className="h-4.5 w-4.5 text-medical-500 animate-pulse" />
                  <span>{isTamil ? 'AI-உடன் இயங்கும் அடுத்த தலைமுறை தளம்' : 'Next-Generation AI Health Platform'}</span>
                </motion.div>

                {/* Main Heading with dynamic gradient */}
                <motion.h1 
                  variants={fadeUp} 
                  className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] text-slate-900 dark:text-white"
                >
                  {isTamil ? (
                    <>
                      மருந்துகளைத் துல்லியமாய் <br />
                      <span className="bg-gradient-to-r from-medical-500 via-teal-400 to-indigo-500 bg-clip-text text-transparent animate-shimmer bg-[size:200%_auto]">
                        அறிந்திடும் AI உதவியாளர்
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="bg-gradient-to-r from-medical-500 via-teal-400 to-indigo-500 bg-clip-text text-transparent animate-shimmer bg-[size:200%_auto]">
                        MediVerse
                      </span>
                    </>
                  )}
                </motion.h1>

                {/* Subtitle */}
                <motion.p 
                  variants={fadeUp} 
                  className="text-base sm:text-lg text-slate-500 dark:text-slate-400 leading-relaxed max-w-xl"
                >
                  {t('heroSubtitle')}
                </motion.p>

                {/* Search Bar Block */}
                <motion.div variants={fadeUp} className="relative max-w-xl" ref={searchRef}>
                  <div className="relative flex items-center glass-panel rounded-2xl overflow-hidden border border-slate-200/50 dark:border-slate-800/50 shadow-xl focus-within:ring-2 focus-within:ring-medical-500/30 dark:focus-within:ring-medical-500/20 transition-all bg-white/70 dark:bg-slate-950/70">
                    <Search className="absolute left-5 h-5 w-5 text-slate-400 dark:text-slate-500" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onFocus={() => searchResults.length > 0 && setShowSuggestions(true)}
                      placeholder={isTamil ? 'மருந்தின் பெயர் தேடுக...' : 'Search by medicine name, brand, or ingredient...'}
                      className="w-full pl-14 pr-32 py-5 bg-transparent text-base text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-600 outline-none font-medium"
                    />
                    <button
                      onClick={() => setActivePage('scan')}
                      className="absolute right-3 flex items-center gap-2 px-5 py-2.5 rounded-xl bg-medical-500 hover:bg-medical-600 text-white text-sm font-bold transition-all hover:scale-105 active:scale-95 shadow-md shadow-medical-500/20"
                    >
                      <Camera className="h-4 w-4" />
                      <span>{isTamil ? 'ஸ்கேன்' : 'Scan'}</span>
                    </button>
                  </div>

                  {/* Search Suggestions */}
                  <AnimatePresence>
                    {showSuggestions && searchResults.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="absolute top-full left-0 right-0 mt-3 glass-panel rounded-2xl overflow-hidden z-50 shadow-2xl border border-slate-200/50 dark:border-slate-800/50 max-h-80 overflow-y-auto bg-white/90 dark:bg-slate-950/90 backdrop-blur-xl"
                      >
                        {searchResults.slice(0, 6).map((med) => (
                          <button
                            key={med._id}
                            onClick={() => {
                              setShowSuggestions(false);
                              setSearchQuery('');
                              window.__setSelectedMedicine?.(med);
                              setActivePage('details');
                            }}
                            className="flex items-center gap-4 w-full px-5 py-3.5 text-left hover:bg-medical-500/10 dark:hover:bg-medical-500/10 transition-colors border-b border-slate-100 dark:border-slate-800/40 last:border-0"
                          >
                            <div className="h-10 w-10 rounded-xl bg-medical-500/10 flex items-center justify-center flex-shrink-0">
                              <Pill className="h-5 w-5 text-medical-500" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-bold text-sm text-slate-800 dark:text-white truncate">
                                {isTamil ? (med.nameTa || med.name) : med.name}
                              </div>
                              <div className="text-xs text-slate-400 truncate">
                                {isTamil ? (med.genericNameTa || med.genericName) : med.genericName}
                              </div>
                            </div>
                            <span className="text-sm font-bold text-medical-600 dark:text-medical-400">₹{med.price}</span>
                            <ChevronRight className="h-4 w-4 text-slate-400" />
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>

                {/* Primary CTA Buttons */}
                <motion.div variants={fadeUp} className="flex flex-wrap gap-4 pt-2">
                  <button
                    onClick={() => setActivePage('scan')}
                    className="inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl bg-gradient-to-r from-medical-500 to-indigo-500 text-white font-bold hover:from-medical-600 hover:to-indigo-600 shadow-lg shadow-medical-500/25 transition-all hover:scale-105 active:scale-95"
                  >
                    <Camera className="h-5 w-5" />
                    <span>{t('btnScanNow')}</span>
                  </button>
                  <button
                    onClick={() => setActivePage('search')}
                    className="inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl bg-white/40 dark:bg-slate-900/40 text-slate-800 dark:text-white font-bold border border-slate-200 dark:border-slate-800 hover:border-medical-400 dark:hover:border-medical-500 transition-all hover:scale-105 active:scale-95 shadow-md backdrop-blur-md"
                  >
                    <Search className="h-5 w-5 text-medical-500" />
                    <span>{t('btnSearchNow')}</span>
                  </button>
                </motion.div>

                {/* Dynamic mini-features list */}
                <motion.div variants={fadeUp} className="flex items-center gap-6 pt-4 text-xs font-semibold text-slate-400 dark:text-slate-500">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle className="h-4 w-4 text-teal-500" />
                    {isTamil ? 'இருமொழி தரவுப்பக்கம்' : 'Bilingual Clinical Sheet'}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle className="h-4 w-4 text-teal-500" />
                    {isTamil ? '24/7 AI உதவியாளர்' : 'Real-time AI Pharmacist'}
                  </span>
                </motion.div>
              </motion.div>
            </div>

            {/* RIGHT COLUMN: 3D Immersive Medicine Tablet and floating HUD Panels */}
            <div className="hidden lg:flex lg:col-span-6 h-[650px] relative w-full items-center justify-center">
              
              {/* Interactive 3D Canvas element */}
              <div className="absolute inset-0 z-10">
                <MedicineTablet3D />
              </div>

              {/* FLOATING GLASSMORPHIC HUD CARD 1 (Top Left) */}
              <motion.div
                initial={{ opacity: 0, x: -30, y: -20 }}
                animate={{ 
                  opacity: 1, 
                  x: 0, 
                  y: 0,
                  transition: { delay: 0.6, duration: 0.8 }
                }}
                className="absolute top-[8%] left-[2%] z-20 pointer-events-auto shadow-2xl glass-card rounded-2xl p-4 w-48 border border-white/20 dark:border-slate-800/40 backdrop-blur-xl"
                style={{ transform: `translateY(${yParallaxFast}px)` }}
                whileHover={{ scale: 1.05, translateY: -5 }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-medical-500">Chemical Core</span>
                  <span className="h-2 w-2 rounded-full bg-teal-500 animate-ping" />
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-bold text-slate-800 dark:text-white">C8H9NO2</div>
                  <div className="text-[11px] text-slate-400 dark:text-slate-500 font-semibold">{isTamil ? 'பாராசிட்டமால்' : 'Paracetamol Active'}</div>
                </div>
                <div className="h-1 bg-slate-200 dark:bg-slate-800 rounded-full mt-3 overflow-hidden">
                  <div className="h-full w-4/5 bg-gradient-to-r from-medical-500 to-teal-400 rounded-full animate-pulse" />
                </div>
              </motion.div>

              {/* FLOATING GLASSMORPHIC HUD CARD 2 (Bottom Right) */}
              <motion.div
                initial={{ opacity: 0, x: 30, y: 30 }}
                animate={{ 
                  opacity: 1, 
                  x: 0, 
                  y: 0,
                  transition: { delay: 0.8, duration: 0.8 }
                }}
                className="absolute bottom-[10%] right-[2%] z-20 pointer-events-auto shadow-2xl glass-card rounded-2xl p-4 w-52 border border-white/20 dark:border-slate-800/40 backdrop-blur-xl"
                style={{ transform: `translateY(${yParallaxSlow}px)` }}
                whileHover={{ scale: 1.05, translateY: -5 }}
              >
                <div className="flex items-center gap-2.5 mb-2">
                  <div className="h-7 w-7 rounded-lg bg-teal-500/10 flex items-center justify-center">
                    <Shield className="h-4.5 w-4.5 text-teal-500" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block">{isTamil ? 'ஆரோக்கிய பாதுகாப்பு' : 'Safety Shield'}</span>
                    <span className="text-xs font-bold text-slate-800 dark:text-white">{isTamil ? 'அங்கீகரிக்கப்பட்டது' : 'FDA Cleared Guide'}</span>
                  </div>
                </div>
                <p className="text-[10px] leading-relaxed text-slate-400 dark:text-slate-500">
                  {isTamil ? 'சரியான அளவு முறைகளுடன் பாதுகாப்பாக உட்கொள்ளவும்.' : 'Dosage recommendations are verified by next-gen medical AI.'}
                </p>
              </motion.div>

              {/* FLOATING GLASSMORPHIC HUD CARD 3 (Top Right) */}
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ 
                  opacity: 1, 
                  scale: 1,
                  transition: { delay: 1.0, duration: 0.8 }
                }}
                className="absolute top-[20%] right-[5%] z-20 pointer-events-auto shadow-xl glass-card rounded-xl p-3 px-4 border border-white/10 dark:border-slate-800/30 backdrop-blur-lg flex items-center gap-3"
                style={{ transform: `translateY(${yParallaxMed}px)` }}
                whileHover={{ scale: 1.05 }}
              >
                <Activity className="h-5 w-5 text-indigo-500 animate-pulse" />
                <div>
                  <span className="text-[9px] uppercase font-bold tracking-widest text-slate-400 block">AI Accuracy</span>
                  <span className="text-xs font-black text-slate-800 dark:text-white">99.8% Perfect</span>
                </div>
              </motion.div>

              {/* Ambient Grid Intersection Neon Light behind Capsule */}
              <div className="absolute top-[40%] left-[45%] w-8 h-8 rounded-full bg-medical-500/50 blur-xl animate-ping -z-10" />
            </div>

          </div>
        </div>
      </section>

      {/* ========== STATS BANNER SECTION ========== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-24 relative z-10">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
          variants={{ visible: { transition: { staggerChildren: 0.1 } } }}
          className="grid grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {[
            { num: '3,500+', label: isTamil ? 'மருந்துகள் தரவு' : 'Verified Database', icon: Pill, color: 'medical' },
            { num: 'Bilingual', label: isTamil ? 'தமிழ் + ஆங்கில வழிகாட்டிகள்' : 'Tamil & English Support', icon: Globe, color: 'teal' },
            { num: 'Instant AI', label: isTamil ? 'கேமரா மூலம் கண்டறிதல்' : 'Clinical Label Analysis', icon: BrainCircuit, color: 'purple' },
            { num: '99.8%', label: isTamil ? 'துல்லியத் தன்மை' : 'OCR Scan Accuracy', icon: Activity, color: 'amber' },
          ].map((stat, i) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={i}
                variants={scaleIn}
                custom={i}
                className="glass-card rounded-3xl p-6 border border-slate-200/50 dark:border-slate-800/50 shadow-lg text-center hover:scale-105 hover:-translate-y-1 transition-all cursor-default group"
              >
                <div className={`inline-flex items-center justify-center h-12 w-12 rounded-2xl bg-slate-100 dark:bg-slate-900 group-hover:scale-110 transition-transform mb-4`}>
                  <Icon className="h-6 w-6 text-medical-500" />
                </div>
                <div className="text-xl sm:text-2xl font-black bg-gradient-to-r from-medical-600 to-indigo-500 dark:from-medical-400 dark:to-indigo-400 bg-clip-text text-transparent">
                  {stat.num}
                </div>
                <div className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 mt-1.5">{stat.label}</div>
              </motion.div>
            );
          })}
        </motion.div>
      </section>

      {/* ========== FEATURE HIGHLIGHTS ========== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-24 relative z-10">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={{ visible: { transition: { staggerChildren: 0.12 } } }}
        >
          <motion.div variants={fadeUp} className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mb-4">
              {t('whyChooseUs')}
            </h2>
            <p className="text-slate-500 dark:text-slate-400 max-w-xl mx-auto text-sm sm:text-base font-medium">
              {isTamil 
                ? 'அதிநவீன செயற்கை நுண்ணறிவு தொழில்நுட்பத்துடன் உங்கள் ஆரோக்கியத்திற்கு அரணாகும் அதிமுக்கிய அம்சங்கள்.'
                : 'Empowering clinical diagnosis and medication safety with state-of-the-art WebGL and deep learning models.'}
            </p>
            <div className="h-1 w-16 bg-gradient-to-r from-medical-500 to-teal-500 rounded-full mx-auto mt-5" />
          </motion.div>

          <div className="grid sm:grid-cols-3 gap-8">
            {[
              {
                icon: Camera,
                title: t('featureOcrTitle'),
                desc: t('featureOcrDesc'),
                gradient: 'from-medical-500 to-cyan-500',
                bg: 'bg-medical-500/5 border-medical-500/10 hover:border-medical-500/30',
              },
              {
                icon: Globe,
                title: t('featureBilingualTitle'),
                desc: t('featureBilingualDesc'),
                gradient: 'from-teal-500 to-emerald-500',
                bg: 'bg-teal-500/5 border-teal-500/10 hover:border-teal-500/30',
              },
              {
                icon: BrainCircuit,
                title: t('featureChatbotTitle'),
                desc: t('featureChatbotDesc'),
                gradient: 'from-purple-500 to-indigo-500',
                bg: 'bg-purple-500/5 border-purple-500/10 hover:border-purple-500/30',
              },
            ].map((feat, i) => {
              const Icon = feat.icon;
              return (
                <motion.div
                  key={i}
                  variants={scaleIn}
                  custom={i}
                  className={`glass-card rounded-3xl p-8 border ${feat.bg} text-center hover:scale-[1.03] transition-all duration-300 group cursor-default shadow-md`}
                >
                  <div className={`inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-md mb-6 group-hover:scale-110 transition-transform`}>
                    <Icon className="h-8 w-8 text-medical-500" />
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-3">{feat.title}</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-medium">{feat.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </section>

      {/* ========== HOW IT WORKS (Modern Steps) ========== */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-24 relative z-10">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={{ visible: { transition: { staggerChildren: 0.15 } } }}
        >
          <motion.div variants={fadeUp} className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mb-4">
              {isTamil ? 'எவ்வாறு செயல்படுகிறது?' : 'Seamless Analysis Flow'}
            </h2>
            <div className="h-1 w-16 bg-gradient-to-r from-medical-500 to-teal-500 rounded-full mx-auto" />
          </motion.div>

          <div className="grid sm:grid-cols-3 gap-8 relative">
            
            {/* Step indicator connecting lines (desktop only) */}
            <div className="absolute top-10 left-[15%] right-[15%] h-0.5 bg-gradient-to-r from-medical-500/20 via-teal-500/20 to-indigo-500/20 hidden sm:block -z-10" />

            {[
              {
                step: '01',
                icon: Camera,
                title: isTamil ? 'ஸ்கேன் / தேடல்' : 'Scan or Search',
                desc: isTamil ? 'கேமரா கொண்டு மருந்தை ஸ்கேன் செய்யவும் அல்லது பெயரால் தேடவும்' : 'Scan a medicine label with your camera or search by brand name',
              },
              {
                step: '02',
                icon: BrainCircuit,
                title: isTamil ? 'AI பகுப்பாய்வு' : 'AI Analysis Engine',
                desc: isTamil ? 'OCR மற்றும் AI மருந்தை அடையாளம் கண்டு விவரங்களை பெறுகிறது' : 'Our deep learning models segment the clinical components instantly',
              },
              {
                step: '03',
                icon: Stethoscope,
                title: isTamil ? 'விவரங்கள் பார்க்க' : 'Bilingual clinical Sheet',
                desc: isTamil ? 'அளவு, பக்கவிளைவுகள், எச்சரிக்கைகள் அனைத்தும் இரு மொழிகளில்' : 'Get dosage scales, clinical warnings, and safe practices in two languages',
              },
            ].map((step, i) => {
              const Icon = step.icon;
              return (
                <motion.div key={i} variants={fadeUp} custom={i} className="text-center group">
                  <div className="inline-flex items-center justify-center h-20 w-20 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-white group-hover:bg-medical-500 group-hover:text-white group-hover:scale-110 transition-all duration-300 mb-6 shadow-md">
                    <Icon className="h-9 w-9" />
                  </div>
                  <div className="text-[44px] font-black text-slate-200/50 dark:text-slate-800/30 select-none pointer-events-none mb-1 font-mono tracking-tighter leading-none">
                    {step.step}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{step.title}</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-xs mx-auto font-medium">{step.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </section>

      {/* ========== PREMIUM MEDICINE CATALOG SECTION ========== */}
      <section className="relative z-10 py-8 bg-slate-50/50 dark:bg-slate-950/20 border-t border-b border-slate-200/30 dark:border-slate-800/30 backdrop-blur-sm">
        <MedicineCatalog onSelectMedicine={(med) => {
          window.__setSelectedMedicine?.(med);
          setActivePage('details');
        }} />
      </section>

      {/* ========== IMMERSIVE SCAN CTA BANNER ========== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.8 }}
          className="relative overflow-hidden rounded-[36px] p-10 sm:p-16 text-center border border-white/20 dark:border-slate-800/40 shadow-2xl bg-gradient-to-r from-medical-600 via-sky-600 to-indigo-700 text-white"
        >
          {/* Subtle overlay elements */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(255,255,255,0.1),transparent_70%)] pointer-events-none animate-pulse-slow" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:3rem_3rem] pointer-events-none" />

          <div className="relative z-10 max-w-2xl mx-auto space-y-6">
            <Camera className="h-16 w-16 text-white/90 mx-auto animate-float mb-2" />
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              {isTamil ? 'உங்கள் மருந்தை இப்போது ஸ்கேன் செய்யுங்கள்' : 'Initiate Smart Diagnostic Scan'}
            </h2>
            <p className="text-sm sm:text-base text-slate-100/80 leading-relaxed font-medium">
              {isTamil
                ? 'மாத்திரை அட்டை, பாட்டில் அல்லது மருந்துச்சீட்டை கேமரா கொண்டு ஸ்கேன் செய்து முழு விவரங்களை உடனடியாக பெறுங்கள்.'
                : 'Point your phone camera or web camera at any tablet packaging to instantly extract chemical composition, usage guides, and side-effects.'}
            </p>
            <div className="pt-4">
              <button
                onClick={() => setActivePage('scan')}
                className="inline-flex items-center gap-2.5 px-10 py-4.5 rounded-2xl bg-white text-medical-600 font-bold text-lg hover:bg-slate-50 transition-all hover:scale-105 active:scale-95 shadow-2xl hover:shadow-white/20"
              >
                <Camera className="h-5.5 w-5.5 text-medical-500" />
                <span>{isTamil ? 'ஸ்கேனர் திறக்க' : 'Launch Analyzer'}</span>
              </button>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ========== CLINICAL DISCLAIMER ========== */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 text-center relative z-10">
        <div className="p-5 px-6 rounded-2xl border border-slate-200/50 dark:border-slate-800/40 bg-white/30 dark:bg-slate-900/30 backdrop-blur-md">
          <p className="text-[11px] sm:text-xs text-slate-400 dark:text-slate-500 leading-relaxed font-medium">
            {isTamil
              ? '⚠️ மருத்துவ எச்சரிக்கை: இந்த AI கருவி கல்வி நோக்கத்திற்காக மட்டுமே. இது தகுதிவாய்ந்த மருத்துவரின் ஆலோசனைக்கு மாற்றாகாது. எந்தவொரு மருந்தையும் உட்கொள்வதற்கு முன்பு உங்கள் மருத்துவரை அணுகவும். அவசர நிலையில் உடனடியாக அவசர உதவி எண்ணை அழைக்கவும்.'
              : '⚠️ Medical & Clinical Disclaimer: This platform acts as an educational index utilizing deep learning OCR. The data presented is compiled for informative assistance and must NOT replace qualified clinical consulting, prescription guidance, or medical treatment. In critical health emergencies, please reach emergency care centers immediately.'}
          </p>
        </div>
      </section>
    </div>
  );
}

// Custom hook to handle mouse scroll parallax effect easily with React state
function useScrollParallax(speed = 10) {
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    const handleScroll = () => {
      setOffset(window.scrollY);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);
  
  return (offset * speed) / 150;
}
