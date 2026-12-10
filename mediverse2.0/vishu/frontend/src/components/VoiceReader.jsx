import React, { useState, useEffect } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function VoiceReader({ textEn, textTa }) {
  const { language, t } = useLanguage();
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [synth, setSynth] = useState(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      setSynth(window.speechSynthesis);
    }
    return () => {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speak = () => {
    if (!synth) return;

    if (isSpeaking) {
      synth.cancel();
      setIsSpeaking(false);
      return;
    }

    const textToSpeak = language === 'ta' ? textTa : textEn;
    if (!textToSpeak) return;

    // Split text into shorter chunks (browsers often cut off speech if utterance is too long)
    const cleanText = textToSpeak.replace(/[*#]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    // Set appropriate language tag
    if (language === 'ta') {
      utterance.lang = 'ta-IN';
    } else {
      utterance.lang = 'en-US';
    }

    // Attempt to locate a matching native language voice
    const voices = synth.getVoices();
    let selectedVoice = null;
    
    if (language === 'ta') {
      selectedVoice = voices.find(v => v.lang.startsWith('ta') || v.name.toLowerCase().includes('tamil'));
    } else {
      selectedVoice = voices.find(v => v.lang.startsWith('en') || v.name.toLowerCase().includes('english'));
    }

    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }

    utterance.onend = () => {
      setIsSpeaking(false);
    };

    utterance.onerror = () => {
      setIsSpeaking(false);
    };

    setIsSpeaking(true);
    synth.speak(utterance);
  };

  return (
    <button
      onClick={speak}
      className={`inline-flex items-center px-4 py-2.5 rounded-xl text-sm font-semibold shadow-md transition-all duration-300 hover:scale-105 active:scale-95 ${
        isSpeaking
          ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/20'
          : 'bg-medical-500 hover:bg-medical-600 text-white shadow-medical-500/20'
      }`}
    >
      {isSpeaking ? (
        <>
          <VolumeX className="h-4 w-4 mr-2 animate-bounce" />
          {t('readAloudStop')}
        </>
      ) : (
        <>
          <Volume2 className="h-4 w-4 mr-2" />
          {t('readAloud')}
        </>
      )}
    </button>
  );
}
