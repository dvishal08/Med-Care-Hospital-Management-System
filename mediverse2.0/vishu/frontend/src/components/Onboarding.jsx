import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, ShieldCheck, Cpu, ArrowRight, X } from 'lucide-react';

const STEPS = [
  {
    title: "AI Medicine Scanner",
    taTitle: "AI மருந்து ஸ்கேனர்",
    desc: "Scan any medicine strip, package, or clinical label with your camera. Our AI segments and reads chemical compositions instantly.",
    taDesc: "எந்தவொரு மருந்து அட்டை, பாட்டில் அல்லது சீட்டை உங்கள் கேமரா கொண்டு ஸ்கேன் செய்து அதன் வேதியியல் கூறுகளை நொடியில் கண்டறியுங்கள்.",
    icon: Camera,
    color: "from-sky-500 to-indigo-500",
    glow: "rgba(14, 165, 233, 0.4)"
  },
  {
    title: "Bilingual Guides",
    taTitle: "இருமொழி மருத்துவக் குறிப்புகள்",
    desc: "Get extensive dosage guides, warnings, side effects, and pregnancy safety indexes in English and Tamil (தமிழ்) side-by-side.",
    taDesc: "பக்கவிளைவுகள், அளவுகள், எச்சரிக்கைகள் மற்றும் கர்ப்பகால பாதுகாப்பு குறிப்புகள் அனைத்தையும் தமிழ் மற்றும் ஆங்கிலத்தில் அருகருகே உடனே பெறுங்கள்.",
    icon: ShieldCheck,
    color: "from-teal-500 to-emerald-500",
    glow: "rgba(13, 148, 136, 0.4)"
  },
  {
    title: "24/7 AI Health Advisor",
    taTitle: "24/7 AI மருத்துவ ஆலோசகர்",
    desc: "Have a real-time smart conversation about your medicines with the voice-enabled AI health companion at any time.",
    taDesc: "உங்கள் மருந்துகள் குறித்த சந்தேகங்களை குரல் ஒலியுடன் கூடிய எங்களது நவீன AI ஆலோசகரிடம் எப்போது வேண்டுமானாலும் கேட்டுத் தெளிவுபெறுங்கள்.",
    icon: Cpu,
    color: "from-fuchsia-500 to-pink-500",
    glow: "rgba(217, 70, 239, 0.4)"
  }
];

export default function Onboarding({ onComplete, isTamil }) {
  const [currentStep, setCurrentStep] = useState(0);

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      localStorage.setItem('mediverse-onboarding-complete', 'true');
      onComplete();
    }
  };

  const handleSkip = () => {
    localStorage.setItem('mediverse-onboarding-complete', 'true');
    onComplete();
  };

  const StepIcon = STEPS[currentStep].icon;

  return (
    <div className="fixed inset-0 z-[200] bg-slate-950 flex flex-col justify-between p-6 pb-12 select-none overflow-hidden safe-padding-top safe-padding-bottom">
      
      {/* Background Glow Blobs */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        <div 
          className="absolute -top-[10%] -left-[10%] w-[80vw] h-[80vw] rounded-full blur-[140px] opacity-40 transition-colors duration-700"
          style={{ backgroundColor: STEPS[currentStep].glow }}
        />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:3rem_3rem]" />
      </div>

      {/* Header */}
      <div className="relative z-10 flex justify-between items-center w-full">
        <span className="text-sm font-black tracking-widest text-slate-500">MEDIVERSE</span>
        <button 
          onClick={handleSkip} 
          className="px-4 py-1.5 rounded-full border border-slate-800 text-xs font-bold text-slate-400 hover:text-white transition-colors"
        >
          {isTamil ? "தவிர்" : "Skip"}
        </button>
      </div>

      {/* Slides with AnimatePresence */}
      <div className="relative z-10 flex-1 flex flex-col justify-center items-center px-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="flex flex-col items-center text-center space-y-8"
          >
            {/* Animated Glow Icon Outer ring */}
            <div className="relative flex items-center justify-center h-44 w-44">
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 15, ease: "linear" }}
                className={`absolute inset-0 rounded-[48px] bg-gradient-to-r ${STEPS[currentStep].color} opacity-20 blur-xl`}
              />
              <div className={`relative h-32 w-32 rounded-[36px] bg-gradient-to-r ${STEPS[currentStep].color} p-0.5 shadow-2xl`}>
                <div className="h-full w-full bg-slate-950 rounded-[34px] flex items-center justify-center text-white">
                  <StepIcon className="h-16 w-16" />
                </div>
              </div>
            </div>

            {/* Content text */}
            <div className="space-y-4 max-w-sm">
              <h1 className="text-3xl font-black tracking-tight text-white leading-tight">
                {isTamil ? STEPS[currentStep].taTitle : STEPS[currentStep].title}
              </h1>
              <p className="text-sm text-slate-400 leading-relaxed font-semibold">
                {isTamil ? STEPS[currentStep].taDesc : STEPS[currentStep].desc}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer Controls */}
      <div className="relative z-10 w-full max-w-sm mx-auto flex flex-col items-center space-y-6">
        
        {/* Step dots */}
        <div className="flex gap-2.5">
          {STEPS.map((_, i) => (
            <div 
              key={i} 
              className={`h-2 rounded-full transition-all duration-300 ${
                i === currentStep 
                  ? `w-8 bg-gradient-to-r ${STEPS[currentStep].color}` 
                  : 'w-2 bg-slate-800'
              }`}
            />
          ))}
        </div>

        {/* Action Button */}
        <button
          onClick={handleNext}
          className={`w-full py-4 rounded-2xl bg-gradient-to-r ${STEPS[currentStep].color} text-white font-bold text-base flex items-center justify-center gap-2 shadow-lg transition-transform hover:scale-105 active:scale-95`}
          style={{ boxShadow: `0 8px 30px ${STEPS[currentStep].glow}` }}
        >
          <span>{currentStep === STEPS.length - 1 ? (isTamil ? "தொடங்கு" : "Get Started") : (isTamil ? "அடுத்து" : "Next")}</span>
          <ArrowRight className="h-5 w-5" />
        </button>

      </div>
    </div>
  );
}
