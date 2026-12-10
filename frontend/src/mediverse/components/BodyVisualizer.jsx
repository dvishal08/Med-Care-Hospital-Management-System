import React from 'react';
import { useLanguage } from '../context/LanguageContext';

export default function BodyVisualizer({ activeSystem }) {
  const { isTamil } = useLanguage();

  const systems = {
    brain: {
      nameEn: 'Nervous System & Brain',
      nameTa: 'நரம்பு மண்டலம் & மூளை',
      color: 'stroke-cyan-500 fill-cyan-500/20',
      glowColor: 'shadow-cyan-500/50',
      descriptionEn: 'Paracetamol & painkillers act on the central nervous system to block pain signals and lower fever regulators in the brain.',
      descriptionTa: 'பாராசிடமால் & வலி நிவாரணிகள் மூளையில் வலி சமிக்ஞைகளைத் தடுக்கவும், காய்ச்சல் ஒழுங்குபடுத்திகளை குறைக்கவும் மைய நரம்பு மண்டலத்தில் செயல்படுகின்றன.'
    },
    respiratory: {
      nameEn: 'Respiratory & Immune System',
      nameTa: 'சுவாச & நோய் எதிர்ப்பு மண்டலம்',
      color: 'stroke-emerald-500 fill-emerald-500/20',
      glowColor: 'shadow-emerald-500/50',
      descriptionEn: 'Cetirizine blocks histamine receptors in tissues, reducing allergic response, inflammation, running nose, and sneezing.',
      descriptionTa: 'செடிரிசின் திசுக்களில் ஹிஸ்டமைன் ஏற்பிகளைத் தடுக்கிறது, இதன் மூலம் ஒவ்வாமை எதிர்வினை, சளி மற்றும் தும்மலைக் குறைக்கிறது.'
    },
    digestive: {
      nameEn: 'Digestive & Metabolic System',
      nameTa: 'செரிமான & வளர்சிதை மாற்ற மண்டலம்',
      color: 'stroke-amber-500 fill-amber-500/20',
      glowColor: 'shadow-amber-500/50',
      descriptionEn: 'ORS is absorbed through the small intestine, utilizing sodium-glucose co-transport to rapidly replenish fluids and electrolytes.',
      descriptionTa: 'ORS சிறு குடல் மூலம் உறிஞ்சப்பட்டு, சோடியம்-குளுக்கோஸ் இணை போக்குவரத்தைப் பயன்படுத்தி திரவங்கள் மற்றும் எலக்ட்ரோலைட்டுகளை விரைவாக நிரப்புகிறது.'
    },
    circulatory: {
      nameEn: 'Circulatory & Infection Control',
      nameTa: 'இரத்த ஓட்ட & தொற்று கட்டுப்பாட்டு மண்டலம்',
      color: 'stroke-rose-500 fill-rose-500/20',
      glowColor: 'shadow-rose-500/50',
      descriptionEn: 'Amoxicillin distributes via blood circulation to target bacterial cell walls, inhibiting replication and halting systemic infection.',
      descriptionTa: 'அமோக்சிசிலின் இரத்த ஓட்டம் வழியாக பரவி பாக்டீரியா செல் சுவர்களைத் தாக்கி, அவற்றின் பெருக்கத்தைத் தடுத்து தொற்றுநோயைக் குணப்படுத்துகிறது.'
    }
  };

  const sys = systems[activeSystem] || null;

  return (
    <div className="flex flex-col lg:flex-row items-center justify-center gap-8 py-6">
      {/* SVG Human Figure */}
      <div className="relative w-64 h-96 flex-shrink-0 bg-slate-100/50 dark:bg-slate-900/50 border border-slate-200/40 dark:border-slate-800/40 rounded-3xl p-4 shadow-inner flex items-center justify-center">
        <svg viewBox="0 0 100 200" className="w-full h-full">
          {/* Head & Body outline */}
          <path
            d="M 50,20 C 53,20 55,22 55,25 C 55,28 53,30 50,30 C 47,30 45,28 45,25 C 45,22 47,20 50,20 Z 
               M 50,30 L 50,35 
               M 40,45 C 43,38 46,35 50,35 C 54,35 57,38 60,45 L 63,85 C 64,88 62,90 59,88 L 57,85 L 57,110 L 62,175 C 62,180 58,180 57,175 L 52,115 L 50,115 L 48,115 L 43,175 C 42,180 38,180 38,175 L 43,110 L 43,85 L 41,88 C 38,90 36,88 37,85 Z"
            className="stroke-slate-300 dark:stroke-slate-700 fill-none"
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* Brain / Nervous system */}
          <g className={`transition-all duration-500 ${activeSystem === 'brain' ? 'opacity-100 animate-pulse-slow' : 'opacity-40'}`}>
            <circle cx="50" cy="25" r="4.5" className={activeSystem === 'brain' ? 'fill-cyan-500 stroke-cyan-400 stroke-[0.5]' : 'fill-slate-400 dark:fill-slate-800'} />
            <path d="M 50,25 L 50,35 M 50,32 L 47,37 M 50,32 L 53,37" className="stroke-cyan-500" strokeWidth="0.5" />
          </g>

          {/* Respiratory / Lungs */}
          <g className={`transition-all duration-500 ${activeSystem === 'respiratory' ? 'opacity-100 animate-pulse-slow' : 'opacity-40'}`}>
            {/* Lungs */}
            <path
              d="M 46,45 C 46,40 49,42 49,46 C 49,49 46,50 46,45 Z M 54,45 C 54,40 51,42 51,46 C 51,49 54,50 54,45 Z"
              className={activeSystem === 'respiratory' ? 'fill-emerald-500 stroke-emerald-400 stroke-[0.5]' : 'fill-slate-400 dark:fill-slate-800'}
            />
            {/* Trachea */}
            <line x1="50" y1="35" x2="50" y2="43" className="stroke-emerald-500" strokeWidth="0.5" />
          </g>

          {/* Circulatory / Heart */}
          <g className={`transition-all duration-500 ${activeSystem === 'circulatory' ? 'opacity-100 animate-pulse-slow' : 'opacity-40'}`}>
            <circle cx="49" cy="48" r="2.5" className={activeSystem === 'circulatory' ? 'fill-rose-500 stroke-rose-400 stroke-[0.5]' : 'fill-slate-400 dark:fill-slate-800'} />
            {/* Arteries */}
            <path d="M 49,48 C 45,55 42,65 41,85 M 49,48 C 53,55 56,65 59,85" className="stroke-rose-500 fill-none" strokeWidth="0.5" />
          </g>

          {/* Digestive / Stomach */}
          <g className={`transition-all duration-500 ${activeSystem === 'digestive' ? 'opacity-100 animate-pulse-slow' : 'opacity-40'}`}>
            {/* Stomach */}
            <path
              d="M 47,56 C 45,56 46,62 49,63 C 53,64 54,58 50,57 C 49,57 48,56 47,56 Z"
              className={activeSystem === 'digestive' ? 'fill-amber-500 stroke-amber-400 stroke-[0.5]' : 'fill-slate-400 dark:fill-slate-800'}
            />
            {/* Intestines */}
            <path
              d="M 47,65 Q 50,63 53,65 T 53,70 T 47,70 T 47,75 T 53,75"
              className="stroke-amber-500 fill-none"
              strokeWidth="0.5"
            />
          </g>
        </svg>

        {/* Glow indicator on body canvas */}
        {sys && (
          <div className="absolute top-3 right-3 flex items-center space-x-1.5 bg-slate-900/80 text-white rounded-full px-2 py-0.5 text-[10px]">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-ping" />
            <span className="uppercase tracking-wider font-semibold">{activeSystem}</span>
          </div>
        )}
      </div>

      {/* Explanatory Cards */}
      <div className="flex-1 w-full max-w-lg">
        {sys ? (
          <div className="glass-card rounded-3xl p-6 border border-slate-200/50 dark:border-slate-800/50 hover:shadow-2xl">
            <h4 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-2 flex items-center">
              <span className="w-3 h-3 rounded-full mr-2.5 bg-current" style={{ color: activeSystem === 'brain' ? '#06b6d4' : activeSystem === 'respiratory' ? '#10b981' : activeSystem === 'digestive' ? '#f59e0b' : '#f43f5e' }} />
              {isTamil ? sys.nameTa : sys.nameEn}
            </h4>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {isTamil ? sys.descriptionTa : sys.descriptionEn}
            </p>
            <div className="mt-4 flex items-center space-x-2 text-xs text-medical-600 dark:text-medical-400 font-semibold">
              <span>⚡ Active Physiological Impact</span>
            </div>
          </div>
        ) : (
          <div className="glass-card rounded-3xl p-6 border border-dashed border-slate-200 dark:border-slate-800 text-center text-slate-400 dark:text-slate-500">
            <p className="text-sm">
              {isTamil
                ? 'மருந்தை ஸ்கேன் செய்யவும் அல்லது தேர்ந்தெடுக்கவும். உடலின் எந்த உறுப்பில் செயல்படுகிறது என்பது இங்கு காண்பிக்கப்படும்.'
                : 'Select or scan a medicine to visualize how it acts inside the human organ systems.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
