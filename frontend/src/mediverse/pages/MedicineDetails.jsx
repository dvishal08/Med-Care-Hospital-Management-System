import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { BACKEND_ORIGIN } from '../utils/api';
import VoiceReader from '../components/VoiceReader';
import BodyVisualizer from '../components/BodyVisualizer';
import { 
  AlertOctagon, Info, Heart, Calendar, Landmark, Coins, 
  ShieldAlert, Sparkles, HelpCircle, Utensils, Award, ShieldClose, AlertCircle 
} from 'lucide-react';
import { BlurText, ModuleReveal } from '../../components/reactbits/MedcareModulePrimitives';

export default function MedicineDetails({ medicine }) {
  const { isTamil, t } = useLanguage();

  if (!medicine) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-slate-400">
        <p className="text-sm font-semibold">
          {isTamil
            ? 'தயவுசெய்து ஒரு மருந்தை ஸ்கேன் செய்யவும் அல்லது தேடவும்.'
            : 'No medicine selected. Scan a medicine label or use Search to view details.'}
        </p>
      </div>
    );
  }

  const details = isTamil ? medicine.detailsTa : medicine.detailsEn;
  const isDangerous = medicine.isDangerous;
  const isMelatonin = medicine.name === 'Melatonin Plus';

  // Compile texts for read-aloud
  const readAloudTextEn = `${medicine.name} is generic ${medicine.genericName}. Usage: ${details.usage || ''}. Dosage: ${details.dosage || ''}. Side effects include ${details.sideEffects || ''}. Food relation: ${details.foodRelation || ''}. Mechanism of action: ${details.howItWorks || ''}. Warning: ${details.warnings || ''}`;
  const readAloudTextTa = `${medicine.nameTa || medicine.name} மாத்திரை. பொதுவான பெயர் ${medicine.genericNameTa || medicine.genericName}. பயன்கள்: ${details.usage || ''}. அளவு முறை: ${details.dosage || ''}. பக்க விளைவுகள்: ${details.sideEffects || ''}. உணவு தொடர்பு: ${details.foodRelation || ''}. வேலை செய்யும் முறை: ${details.howItWorks || ''}. எச்சரிக்கை: ${details.warnings || ''}`;

  // Image load helper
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
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      {/* Emergency Warning Banner */}
      {isDangerous && (
        <div className="flex items-center gap-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 rounded-3xl p-5 animate-glow-red text-rose-800 dark:text-rose-300">
          <div className="h-12 w-12 rounded-2xl bg-rose-100 dark:bg-rose-900/40 flex items-center justify-center flex-shrink-0">
            <ShieldAlert className="h-6 w-6 text-rose-600 dark:text-rose-400" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm sm:text-base uppercase tracking-wider">{t('dangerAlert')}</h3>
            <p className="text-xs sm:text-sm mt-0.5 opacity-90">{t('dangerSub')}</p>
          </div>
        </div>
      )}

      {/* Main Applesque Futuristic Health Dashboard Panel */}
      <div className={`relative rounded-[32px] border p-6 sm:p-8 shadow-xl flex flex-col md:flex-row gap-8 overflow-hidden transition-all duration-500
        ${isMelatonin 
          ? 'bg-slate-950/90 dark:bg-[#070b14]/95 border-purple-500/40 shadow-[0_0_35px_rgba(139,92,246,0.35)] text-white' 
          : 'glass-panel border-slate-200/50 dark:border-slate-800/50 text-slate-800'
        }`}>
        
        {/* Floating gradient orb in backdrop */}
        <div className={`absolute -top-12 -left-12 w-36 h-36 rounded-full blur-3xl pointer-events-none opacity-40
          ${isMelatonin ? 'bg-purple-600' : 'bg-medical-500'}`} />

        {/* Backdrop neon particles for spotlight */}
        {isMelatonin && (
          <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
            <div className="absolute top-1/4 left-1/4 w-2 h-2 rounded-full bg-purple-500/20 animate-pulse" />
            <div className="absolute bottom-1/4 right-1/4 w-1.5 h-1.5 rounded-full bg-indigo-500/30 animate-pulse" />
          </div>
        )}

        {/* Column 1: Medicine Picture & Quick Meta Statistics */}
        <div className="w-full md:w-1/3 flex flex-col items-center text-center z-10 relative">
          <div className={`w-44 h-44 rounded-3xl border shadow-inner flex items-center justify-center mb-4 overflow-hidden p-4
            ${isMelatonin 
              ? 'bg-purple-950/20 border-purple-500/30 shadow-[0_0_20px_rgba(139,92,246,0.2)]' 
              : 'bg-slate-100/50 dark:bg-slate-900/50 border-slate-200/50 dark:border-slate-800/50'
            }`}>
            {medicine.image ? (
              <img 
                src={medicine.image.startsWith('http') ? medicine.image : `${BACKEND_ORIGIN}${medicine.image}`} 
                alt={medicine.name} 
                className="w-full h-full object-contain hover:scale-105 transition-transform duration-500" 
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = getFallbackImage(medicine.type || medicine.form);
                }}
              />
            ) : (
              <div className="text-slate-400 dark:text-slate-600 flex flex-col items-center">
                <Info className="h-10 w-10 mb-1 animate-bounce" />
                <span className="text-[10px] uppercase tracking-wider font-bold">No Image</span>
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-1.5 justify-center">
            {isMelatonin && <Sparkles className="w-5 h-5 text-purple-400 shrink-0" />}
            <BlurText
              text={String((isTamil ? medicine.nameTa : medicine.name) || '')}
              trigger="load"
              animateBy="words"
              delay={45}
              stepDuration={0.22}
              className={`text-2xl font-black leading-tight justify-center ${isMelatonin ? 'text-white' : 'text-slate-900 dark:text-slate-100'}`}
            />
          </div>
          
          <p className={`text-xs font-bold mt-1.5 ${isMelatonin ? 'text-purple-300' : 'text-medical-600 dark:text-medical-400'}`}>
            {isTamil ? medicine.genericNameTa : medicine.genericName}
          </p>

          <div className={`w-full border-t my-4 ${isMelatonin ? 'border-purple-500/10' : 'border-slate-100 dark:border-slate-800/40'}`} />

          {/* Quick Properties Meta Grid */}
          <div className="w-full grid grid-cols-2 gap-3 text-left">
            <div className={`p-3 rounded-2xl border ${isMelatonin ? 'bg-purple-950/20 border-purple-500/20' : 'bg-slate-50 dark:bg-slate-900/40 border-slate-100 dark:border-slate-800/30'}`}>
              <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">{t('price')}</span>
              <span className={`text-sm font-extrabold mt-0.5 flex items-center ${isMelatonin ? 'text-purple-300' : 'text-slate-700 dark:text-slate-200'}`}>
                <Coins className="h-4 w-4 mr-1 text-amber-500" />
                {t('currencySymbol')} {medicine.price}
              </span>
            </div>
            
            <div className={`p-3 rounded-2xl border ${isMelatonin ? 'bg-purple-950/20 border-purple-500/20' : 'bg-slate-50 dark:bg-slate-900/40 border-slate-100 dark:border-slate-800/30'}`}>
              <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">{isTamil ? 'வகை' : 'Form / Type'}</span>
              <span className={`text-xs font-extrabold mt-1 line-clamp-1 flex items-center ${isMelatonin ? 'text-purple-300' : 'text-slate-700 dark:text-slate-200'}`}>
                <Award className="h-3.5 w-3.5 mr-1 text-indigo-400" />
                {isTamil ? 'மாத்திரை' : medicine.type || medicine.form || 'Tablet'}
              </span>
            </div>

            <div className={`p-3 rounded-2xl border ${isMelatonin ? 'bg-purple-950/20 border-purple-500/20' : 'bg-slate-50 dark:bg-slate-900/40 border-slate-100 dark:border-slate-800/30'}`}>
              <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">{t('manufacturer')}</span>
              <span className={`text-xs font-extrabold mt-1 line-clamp-1 flex items-center ${isMelatonin ? 'text-purple-200/80' : 'text-slate-700 dark:text-slate-200'}`}>
                <Landmark className="h-3.5 w-3.5 mr-1 text-slate-500" />
                {isTamil ? medicine.manufacturerTa : medicine.manufacturer}
              </span>
            </div>

            <div className={`p-3 rounded-2xl border ${isMelatonin ? 'bg-purple-950/20 border-purple-500/20' : 'bg-slate-50 dark:bg-slate-900/40 border-slate-100 dark:border-slate-800/30'}`}>
              <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">{isTamil ? 'மருத்துவக் குறியீடு' : 'Clinical Score'}</span>
              <span className={`text-xs font-extrabold mt-1 line-clamp-1 flex items-center ${isMelatonin ? 'text-purple-300' : 'text-slate-700 dark:text-slate-200'}`}>
                <Award className="h-3.5 w-3.5 mr-1 text-emerald-400" />
                {medicine.clinicalIndexScore || '8/10'}
              </span>
            </div>
          </div>

          <div className="mt-5 w-full">
            <VoiceReader textEn={readAloudTextEn} textTa={readAloudTextTa} />
          </div>
        </div>

        {/* Column 2: Detailed Medical Science Information */}
        <div className="flex-1 space-y-6 z-10">
          <div className="grid sm:grid-cols-2 gap-6">
            
            {/* Symptoms It Helps With */}
            {medicine.symptomsEn && (
              <div className="space-y-1.5 sm:col-span-2 p-4 rounded-2xl border bg-slate-500/5 border-slate-200/20 dark:border-slate-800/20">
                <h4 className={`text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5
                  ${isMelatonin ? 'text-purple-300' : 'text-medical-600 dark:text-medical-400'}`}>
                  <Sparkles className="h-4 w-4" />
                  {isTamil ? 'உதவும் அறிகுறிகள் / பயன்கள்:' : 'Symptoms & Key Indications:'}
                </h4>
                <p className={`text-sm font-semibold leading-relaxed ${isMelatonin ? 'text-purple-200/90' : 'text-slate-700 dark:text-slate-200'}`}>
                  {isTamil ? medicine.symptomsTa : medicine.symptomsEn}
                </p>
              </div>
            )}

            {/* Usage */}
            <div className="space-y-1.5">
              <h4 className={`text-xs font-extrabold uppercase tracking-wider flex items-center
                ${isMelatonin ? 'text-purple-300' : 'text-medical-600 dark:text-medical-400'}`}>
                <Info className="h-4 w-4 mr-2" />
                {t('usage')}
              </h4>
              <p className={`text-sm leading-relaxed font-medium ${isMelatonin ? 'text-purple-200/80' : 'text-slate-600 dark:text-slate-300'}`}>
                {details.usage}
              </p>
            </div>

            {/* Dosage */}
            <div className="space-y-1.5">
              <h4 className={`text-xs font-extrabold uppercase tracking-wider flex items-center
                ${isMelatonin ? 'text-purple-300' : 'text-medical-600 dark:text-medical-400'}`}>
                <Calendar className="h-4 w-4 mr-2" />
                {t('dosage')}
              </h4>
              <p className={`text-sm leading-relaxed font-medium ${isMelatonin ? 'text-purple-200/80' : 'text-slate-600 dark:text-slate-300'}`}>
                {details.dosage}
              </p>
            </div>

            {/* Side Effects */}
            <div className="space-y-1.5">
              <h4 className={`text-xs font-extrabold uppercase tracking-wider flex items-center
                ${isMelatonin ? 'text-purple-300' : 'text-medical-600 dark:text-medical-400'}`}>
                <AlertOctagon className="h-4 w-4 mr-2" />
                {t('sideEffects')}
              </h4>
              <p className={`text-sm leading-relaxed font-medium ${isMelatonin ? 'text-purple-200/80' : 'text-slate-600 dark:text-slate-300'}`}>
                {details.sideEffects}
              </p>
            </div>

            {/* When to Avoid */}
            <div className="space-y-1.5">
              <h4 className={`text-xs font-extrabold uppercase tracking-wider flex items-center
                ${isMelatonin ? 'text-purple-300' : 'text-medical-600 dark:text-medical-400'}`}>
                <ShieldClose className="h-4 w-4 mr-2 text-rose-500" />
                {isTamil ? 'தவிர்க்க வேண்டிய சூழல்கள்:' : 'When to Avoid:'}
              </h4>
              <p className={`text-sm leading-relaxed font-medium ${isMelatonin ? 'text-purple-200/80' : 'text-slate-600 dark:text-slate-300'}`}>
                {isTamil ? medicine.whenToAvoidTa : medicine.whenToAvoidEn}
              </p>
            </div>

            {/* Warnings */}
            <div className="space-y-1.5">
              <h4 className={`text-xs font-extrabold uppercase tracking-wider flex items-center
                ${isMelatonin ? 'text-purple-300' : 'text-medical-600 dark:text-medical-400'}`}>
                <ShieldAlert className="h-4 w-4 mr-2" />
                {t('warnings')}
              </h4>
              <p className={`text-sm leading-relaxed font-medium ${isMelatonin ? 'text-purple-200/80' : 'text-slate-600 dark:text-slate-300'}`}>
                {details.warnings}
              </p>
            </div>

            {/* Age Limits */}
            <div className="space-y-1.5">
              <h4 className={`text-xs font-extrabold uppercase tracking-wider flex items-center
                ${isMelatonin ? 'text-purple-300' : 'text-medical-600 dark:text-medical-400'}`}>
                <HelpCircle className="h-4 w-4 mr-2" />
                {t('ageLimit')}
              </h4>
              <p className={`text-sm leading-relaxed font-medium ${isMelatonin ? 'text-purple-200/80' : 'text-slate-600 dark:text-slate-300'}`}>
                {details.ageLimit}
              </p>
            </div>

            {/* Pregnancy Safety */}
            <div className="space-y-1.5">
              <h4 className={`text-xs font-extrabold uppercase tracking-wider flex items-center
                ${isMelatonin ? 'text-purple-300' : 'text-medical-600 dark:text-medical-400'}`}>
                <Heart className="h-4 w-4 mr-2" />
                {t('pregnancySafety')}
              </h4>
              <p className={`text-sm leading-relaxed font-medium ${isMelatonin ? 'text-purple-200/80' : 'text-slate-600 dark:text-slate-300'}`}>
                {details.pregnancySafety}
              </p>
            </div>

            {/* Storage */}
            <div className="space-y-1.5">
              <h4 className={`text-xs font-extrabold uppercase tracking-wider flex items-center
                ${isMelatonin ? 'text-purple-300' : 'text-medical-600 dark:text-medical-400'}`}>
                <Info className="h-4 w-4 mr-2" />
                {t('storageInstructions')}
              </h4>
              <p className={`text-sm leading-relaxed font-medium ${isMelatonin ? 'text-purple-200/80' : 'text-slate-600 dark:text-slate-300'}`}>
                {details.storageInstructions}
              </p>
            </div>

            {/* Expiry Awareness */}
            <div className="space-y-1.5">
              <h4 className={`text-xs font-extrabold uppercase tracking-wider flex items-center
                ${isMelatonin ? 'text-purple-300' : 'text-medical-600 dark:text-medical-400'}`}>
                <ShieldAlert className="h-4 w-4 mr-2" />
                {t('expiryAwareness')}
              </h4>
              <p className={`text-sm leading-relaxed font-medium ${isMelatonin ? 'text-purple-200/80' : 'text-slate-600 dark:text-slate-300'}`}>
                {details.expiryAwareness}
              </p>
            </div>

            {/* Food Relation */}
            <div className="space-y-1.5">
              <h4 className={`text-xs font-extrabold uppercase tracking-wider flex items-center
                ${isMelatonin ? 'text-purple-300' : 'text-medical-600 dark:text-medical-400'}`}>
                <Utensils className="h-4 w-4 mr-2" />
                {t('foodRelation')}
              </h4>
              <p className={`text-sm leading-relaxed font-medium ${isMelatonin ? 'text-purple-200/80' : 'text-slate-600 dark:text-slate-300'}`}>
                {details.foodRelation}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* AI Explanation & Body Visualizer Card */}
      <div className={`rounded-[32px] border p-6 sm:p-8 shadow-xl transition-all duration-500
        ${isMelatonin 
          ? 'bg-slate-950/90 dark:bg-[#070b14]/95 border-purple-500/30 text-white' 
          : 'glass-panel border-slate-200/50 dark:border-slate-800/50 text-slate-800'
        }`}>
        <div className="text-center mb-6">
          <h3 className="text-xl font-extrabold flex items-center justify-center">
            <Sparkles className="h-5 w-5 text-medical-500 mr-2.5 animate-pulse" />
            {t('bodyHowItWorks')}
          </h3>
          <div className="h-1 w-12 bg-medical-500 rounded-full mx-auto mt-2" />
        </div>

        {details.howItWorks && (
          <div className={`max-w-3xl mx-auto mb-8 p-5 rounded-2xl text-center border
            ${isMelatonin 
              ? 'bg-purple-950/10 border-purple-500/20' 
              : 'bg-medical-5/50 dark:bg-medical-950/10 border-medical-100 dark:border-medical-900/30'
            }`}>
            <h4 className={`text-xs font-extrabold uppercase tracking-wider mb-2 flex items-center justify-center gap-1.5
              ${isMelatonin ? 'text-purple-300' : 'text-medical-700 dark:text-medical-400'}`}>
              <Sparkles className="h-3.5 w-3.5" />
              {t('howItWorksText')}
            </h4>
            <p className={`text-sm leading-relaxed font-medium ${isMelatonin ? 'text-purple-200/90' : 'text-slate-700 dark:text-slate-300'}`}>
              {details.howItWorks}
            </p>
          </div>
        )}

        <BodyVisualizer activeSystem={details.bodyImpact} />
      </div>

      {/* Mandatory Bilingual Legal Medical Disclaimer */}
      <div className="p-5 sm:p-6 rounded-3xl bg-slate-500/5 dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-800/60 shadow-lg text-center backdrop-blur-xl">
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
