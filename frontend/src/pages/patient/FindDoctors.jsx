import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../lib/axios';
import {
  Search, Brain, Star, Clock, MapPin, Video, CheckCircle2,
  ChevronRight, SlidersHorizontal, Zap, ArrowRight, Loader2, X
} from 'lucide-react';
import toast from 'react-hot-toast';
import SlotPicker from '../../components/SlotPicker';
import { ModuleHeader, ThemedSpotlightCard, ModuleReveal, Magnet, ShinyText } from '../../components/reactbits/MedcareModulePrimitives';

const SYMPTOM_MAP = [
  { keywords: ['chest', 'heart', 'cardiac', 'palpitation'], spec: 'Cardiologist', color: '#dc2626', icon: '❤️' },
  { keywords: ['head', 'migraine', 'dizzy', 'neuro', 'brain'], spec: 'Neurologist', color: '#7c3aed', icon: '🧠' },
  { keywords: ['skin', 'rash', 'acne', 'itch', 'derm'], spec: 'Dermatologist', color: '#d97706', icon: '🩺' },
  { keywords: ['bone', 'joint', 'back', 'spine', 'knee', 'fracture'], spec: 'Orthopedist', color: '#0891b2', icon: '🦴' },
  { keywords: ['fever', 'cold', 'cough', 'flu', 'general'], spec: 'General Physician', color: '#059669', icon: '🌡️' },
];



const SPECIALTIES = ['All', 'Cardiologist', 'Neurologist', 'Gynecologist', 'Pediatrician', 'Dermatologist', 'Orthopedist', 'General Physician'];

const DoctorCard = ({ doc, delay, onBook }) => {
  const [selectedSlot, setSelectedSlot] = useState(null);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.35 }}
    >
      <ThemedSpotlightCard spotlightColor="rgba(14, 165, 233, 0.16)" className="rounded-2xl overflow-hidden card-lift">
      <div className="p-5">
        <div className="flex gap-4">
          {/* Avatar */}
          <div className="relative shrink-0">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-white font-black text-lg shadow-lg bg-primary-500"
            >
              {doc.profiles?.full_name?.substring(0,2) || 'DR'}
            </div>
            {doc.available && (
              <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900 flex items-center justify-center">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-0.5">
              <h3 className="font-bold text-slate-900 dark:text-white leading-tight flex items-center gap-1.5">
                {doc.profiles?.[0]?.full_name || doc.profiles?.full_name || 'Dr. Unknown'}
                <CheckCircle2 size={14} className="text-primary-500 shrink-0" />
              </h3>
              <div className="flex items-center gap-1 bg-amber-50 dark:bg-amber-900/20 px-2 py-0.5 rounded-lg shrink-0">
                <Star size={11} className="text-amber-500 fill-current" />
                <span className="text-xs font-bold text-amber-700 dark:text-amber-400">{doc.rating || '4.8'}</span>
                <span className="text-[10px] text-amber-500">(10)</span>
              </div>
            </div>
            <p className="text-sm font-semibold mb-1 text-primary-500">{doc.specialty}</p>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mb-3">
              <span className="flex items-center gap-1"><Clock size={11} /> {doc.experience_years || 5} yrs exp</span>
              <span className="flex items-center gap-1"><MapPin size={11} /> Main Hospital</span>
              <span className="font-bold text-slate-700 dark:text-slate-300">${doc.fee || 100}/visit</span>
            </div>
            {/* Tags */}
            <div className="flex flex-wrap gap-1.5">
              {['Consultation', doc.specialty].map(tag => (
                <span key={tag} className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">{tag}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Availability */}
        {doc.available ? (
          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Available Today</p>
            <div className="flex flex-wrap gap-2">
              <span className="badge badge-blue">Ready for booking</span>
            </div>
          </div>
        ) : (
          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <span className="badge badge-red">Not Available Today</span>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 mt-4">
          <button 
            onClick={() => onBook(doc, 'Online')}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-primary-50 dark:hover:bg-primary-900/20 hover:text-primary-600 dark:hover:text-primary-400 transition-colors">
            <Video size={13} /> Consult Online
          </button>
          <button
            disabled={!doc.available}
            onClick={() => onBook(doc, 'In-Person')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              doc.available
                ? 'btn-primary py-2'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
            }`}
          >
            {doc.available ? <><ArrowRight size={13} /> Book Visit</> : 'Unavailable'}
          </button>
        </div>
      </div>
      </ThemedSpotlightCard>
    </motion.div>
  );
};

const FindDoctors = () => {
  const [symptoms, setSymptoms] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [suggestion, setSuggestion] = useState(null);
  const [search, setSearch] = useState('');
  const [activeSpec, setActiveSpec] = useState('All');
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [doctors, setDoctors] = useState([]);
  const [showBookModal, setShowBookModal] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [bookData, setBookData] = useState({
    doctor_id: '',
    scheduled_at: '',
    reason: '',
    type: 'In-Person'
  });

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/appointments', bookData);
      toast.success('Appointment booked successfully!');
      setShowBookModal(false);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to book appointment');
    }
  };

  useEffect(() => {
    api.get('/doctors')
      .then(res => setDoctors(res.data.doctors || []))
      .catch(err => {
        console.error('Failed to load doctors:', err);
        setDoctors([]);
      });
    
    const params = new URLSearchParams(window.location.search);
    const searchParam = params.get('search');
    if (searchParam) {
      setSearch(searchParam);
    }
  }, []);

  const handleAnalyze = () => {
    if (!symptoms.trim()) { toast.error('Describe your symptoms first'); return; }
    setIsAnalyzing(true);
    setSuggestion(null);
    setTimeout(() => {
      const lower = symptoms.toLowerCase();
      const match = SYMPTOM_MAP.find(m => m.keywords.some(k => lower.includes(k))) || SYMPTOM_MAP[4];
      setSuggestion(match);
      setActiveSpec(match.spec);
      setIsAnalyzing(false);
      toast.success(`Specialist recommended: ${match.spec}`);
    }, 2000);
  };

  const clearSuggestion = () => { setSuggestion(null); setSymptoms(''); setActiveSpec('All'); };

  const filtered = doctors.filter(d => {
    const docName = (Array.isArray(d.profiles) ? d.profiles[0]?.full_name : d.profiles?.full_name) || '';
    const matchSpec = activeSpec === 'All' || d.specialty?.toLowerCase() === activeSpec.toLowerCase();
    const matchSearch = !search || docName.toLowerCase().includes(search.toLowerCase()) || d.specialty?.toLowerCase().includes(search.toLowerCase());
    return matchSpec && matchSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <ModuleHeader
        badge="Specialist Directory"
        title="Find a Doctor"
        subtitle="Search specialists or use AI to analyze your symptoms."
      />

      {/* AI Symptom Checker */}
      <ModuleReveal delay={0.05}>
      <ThemedSpotlightCard spotlightColor="rgba(99, 102, 241, 0.15)" className="rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center text-white shadow">
              <Brain size={18} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">AI Symptom Checker</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Describe symptoms → get specialist recommendation</p>
            </div>
          </div>
          <span className="badge badge-purple"><Zap size={10} /> Powered by AI</span>
        </div>

        <div className="p-5">
          {/* Result Banner */}
          <AnimatePresence>
            {suggestion && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-4"
              >
                <div className="flex items-center justify-between p-4 rounded-xl border" style={{ background: `${suggestion.color}12`, borderColor: `${suggestion.color}30` }}>
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{suggestion.icon}</span>
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Recommended Specialist</p>
                      <p className="font-bold text-slate-900 dark:text-white" style={{ color: suggestion.color }}>{suggestion.spec}</p>
                    </div>
                  </div>
                  <button onClick={clearSuggestion} className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 transition-colors">
                    <X size={14} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex flex-col sm:flex-row gap-3">
            <textarea
              value={symptoms}
              onChange={e => setSymptoms(e.target.value)}
              placeholder="e.g., 'I have severe chest pain radiating to my left arm, and I feel short of breath...'"
              className="input-field flex-1 resize-none h-24 leading-relaxed"
            />
            <button
              onClick={handleAnalyze}
              disabled={isAnalyzing}
              className="btn-primary sm:w-36 sm:self-end py-3 justify-center disabled:opacity-70"
            >
              {isAnalyzing
                ? <><Loader2 size={16} className="animate-spin" /> Analyzing</>
                : <><Brain size={16} /> Analyze</>}
            </button>
          </div>

          {/* Symptom chips */}
          <div className="flex flex-wrap gap-2 mt-3">
            <p className="text-xs text-slate-400 dark:text-slate-500 self-center mr-1">Try:</p>
            {['Chest pain', 'Headache & dizziness', 'Back pain', 'Skin rash'].map(chip => (
              <button
                key={chip}
                onClick={() => setSymptoms(chip)}
                className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
      </ThemedSpotlightCard>
      </ModuleReveal>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search doctor or specialty..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="input-field pl-10"
          />
        </div>

        <div className="relative">
          <button 
            onClick={() => setShowFilterDropdown(!showFilterDropdown)}
            className="btn-secondary shrink-0 py-2"
          >
            <SlidersHorizontal size={15} /> Filter
          </button>
          
          {showFilterDropdown && (
            <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-100 dark:border-slate-800 z-50 overflow-hidden">
              {SPECIALTIES.map(s => (
                <button
                  key={s}
                  onClick={() => {
                    setActiveSpec(s);
                    setShowFilterDropdown(false);
                  }}
                  className={`w-full text-left px-4 py-2.5 text-xs font-semibold transition-colors ${
                    activeSpec === s
                      ? 'bg-violet-50 dark:bg-violet-900/20 text-violet-600 dark:text-violet-400'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Results count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
          Showing <span className="text-slate-900 dark:text-white font-bold">{filtered.length}</span> doctors
          {activeSpec !== 'All' && <> in <span className="text-primary-600 dark:text-primary-400 font-bold">{activeSpec}</span></>}
        </p>
        {suggestion && (
          <span className="badge badge-purple"><CheckCircle2 size={10} /> Filtered by AI</span>
        )}
      </div>

      {/* Doctor Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map((doc, i) => (
      <DoctorCard key={doc.id} doc={doc} delay={i * 0.06} onBook={(doc, type) => {
        setSelectedDoctor(doc);
        setBookData({ doctor_id: doc.id, scheduled_at: '', reason: '', type: type || 'In-Person' });
        setShowBookModal(true);
      }} />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16 glass-card rounded-2xl">
          <Search size={40} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <h3 className="text-base font-bold text-slate-600 dark:text-slate-400 mb-1">No doctors found</h3>
          <p className="text-sm text-slate-400 dark:text-slate-500">Try a different search term or specialty.</p>
        </div>
      )}

      {/* Book Appointment Modal */}
      <AnimatePresence>
        {showBookModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="glass-card rounded-2xl w-full max-w-lg p-6 relative max-h-[92vh] overflow-y-auto">
              <button onClick={() => { setShowBookModal(false); setSelectedDoctor(null); }} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"><X size={20} /></button>
              
              {/* Doctor header */}
              {selectedDoctor && (
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-12 h-12 rounded-2xl bg-primary-500 flex items-center justify-center text-white font-black text-lg shadow">
                    {selectedDoctor.profiles?.full_name?.substring(0,2) || 'DR'}
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-slate-900 dark:text-white">
                      Dr. {selectedDoctor.profiles?.full_name || 'Doctor'}
                    </h2>
                    <p className="text-xs font-semibold text-primary-500">{selectedDoctor.specialty} · ${selectedDoctor.fee || 100}/visit</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleBookSubmit} className="space-y-5">
                {/* Slot Picker */}
                <SlotPicker
                  doctorId={bookData.doctor_id}
                  value={bookData.scheduled_at}
                  onChange={(iso) => setBookData({ ...bookData, scheduled_at: iso || '' })}
                />

                {/* Reason */}
                <div>
                  <label className="block text-sm font-semibold mb-1 dark:text-slate-300">Reason for Visit</label>
                  <input required value={bookData.reason} onChange={e => setBookData({...bookData, reason: e.target.value})} className="input-field w-full text-sm" placeholder="e.g. Regular checkup, Fever..." />
                </div>

                {/* Consultation Type */}
                <div>
                  <label className="block text-sm font-semibold mb-2 dark:text-slate-300">Consultation Type</label>
                  <div className="flex gap-3">
                    {['In-Person', 'Online'].map(t => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setBookData({...bookData, type: t})}
                        className={`flex-1 py-2.5 rounded-xl text-sm font-bold border-2 transition-all ${
                          bookData.type === t
                            ? 'border-violet-500 bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300'
                            : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-violet-300'
                        }`}
                      >
                        {t === 'Online' ? '🎥 ' : '🏥 '}{t}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!bookData.scheduled_at}
                  className="btn-primary w-full py-3 text-sm font-bold mt-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Confirm Booking
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FindDoctors;
