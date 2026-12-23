import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, X, Send, Bot, User, CornerDownRight, Volume2, HelpCircle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { API_BASE } from '../utils/api';

export default function ChatbotWindow({ medicineContext, isMobile }) {
  const { isTamil, language, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  
  const chatEndRef = useRef(null);
  const synthRef = useRef(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      synthRef.current = window.speechSynthesis;
    }
  }, []);

  // Reset chat or greet when context medicine changes
  useEffect(() => {
    const greeting = isTamil
      ? `வணக்கம்! நான் உங்கள் MediVerse மருத்துவ உதவியாளர். ${
          medicineContext
            ? `நீங்கள் ${medicineContext.nameTa} பற்றிய விவரங்களைப் பார்க்கிறீர்கள். அதைப் பற்றி ஏதேனும் கேட்க விரும்புகிறீர்களா?`
            : 'ஏதேனும் ஒரு மருந்து ஸ்கேன் செய்து அதன் பக்கவிளைவுகள், அளவுகள் பற்றி அறிய என்னிடம் கேளுங்கள்.'
        }`
      : `Hello! I am your MediVerse assistant. ${
          medicineContext
            ? `You are viewing details for ${medicineContext.name}. How can I help you with this medicine?`
            : 'Scan a medicine and ask me questions about side effects, safety, or ingestion guidelines.'
        }`;

    setMessages([
      {
        id: 'greet',
        sender: 'bot',
        text: greeting,
        timestamp: new Date()
      }
    ]);
  }, [medicineContext, language]);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const speakMessage = (text) => {
    if (!synthRef.current) return;
    synthRef.current.cancel();

    const cleanText = text.replace(/[*#]|⚠️/gu, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = isTamil ? 'ta-IN' : 'en-US';

    const voices = synthRef.current.getVoices();
    let selectedVoice = null;

    if (isTamil) {
      selectedVoice = voices.find(v => v.lang.startsWith('ta') || v.name.toLowerCase().includes('tamil'));
    } else {
      selectedVoice = voices.find(v => v.lang.startsWith('en') || v.name.toLowerCase().includes('english'));
    }

    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }

    synthRef.current.speak(utterance);
  };

  const handleSendMessage = async (textToSend) => {
    const queryText = textToSend || inputValue;
    if (!queryText.trim()) return;

    // Add user message
    const userMsg = {
      id: Date.now().toString(),
      sender: 'user',
      text: queryText,
      timestamp: new Date()
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsTyping(true);

    try {
      const response = await fetch(`${API_BASE}/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: queryText,
          medicineId: medicineContext ? (medicineContext._id || medicineContext.id) : null,
          medicineContext: medicineContext || null,
          history: messages.slice(-6).map((m) => ({ sender: m.sender, text: m.text })),
          language: language
        })
      });

      if (!response.ok) throw new Error('Network error');

      const data = await response.json();
      
      const botMsg = {
        id: (Date.now() + 1).toString(),
        sender: 'bot',
        text: data.response || data.reply || 'Unable to generate response right now.',
        timestamp: new Date()
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (error) {
      console.error(error);
      const errMsg = {
        id: (Date.now() + 1).toString(),
        sender: 'bot',
        text: isTamil
          ? 'மன்னிக்கவும், சேவையகத்துடன் இணைக்க முடியவில்லை. இணைய இணைப்பை சரிபார்க்கவும்.'
          : 'Sorry, I am having trouble connecting to the server. Please verify your connection.',
        timestamp: new Date()
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  const quickQuestions = medicineContext
    ? [
        {
          labelEn: 'Can I take this after food?',
          labelTa: 'இதை உணவுக்குப் பின் உட்கொள்ளலாமா?',
          valueEn: `Can I take ${medicineContext.name} after food?`,
          valueTa: `நான் ${medicineContext.nameTa} மருந்தை உணவிற்கு பின் சாப்பிடலாமா?`
        },
        {
          labelEn: 'Is this safe for children?',
          labelTa: 'இது குழந்தைகளுக்குப் பாதுகாப்பானதா?',
          valueEn: `Is ${medicineContext.name} safe for children?`,
          valueTa: `இந்த ${medicineContext.nameTa} குழந்தைகளுக்குப் பாதுகாப்பானதா?`
        },
        {
          labelEn: 'What are the side effects?',
          labelTa: 'இதன் பக்கவிளைவுகள் என்ன?',
          valueEn: `What are the side effects of ${medicineContext.name}?`,
          valueTa: `${medicineContext.nameTa} மாத்திரையின் பக்க விளைவுகள் என்ன?`
        }
      ]
    : [
        {
          labelEn: 'What does Paracetamol do?',
          labelTa: 'பாராசிடமால் என்ன செய்யும்?',
          valueEn: 'What is Paracetamol used for?',
          valueTa: 'பாராசிடமால் எதற்காகப் பயன்படுத்தப்படுகிறது?'
        },
        {
          labelEn: 'Is Cetirizine sleeping tablet?',
          labelTa: 'செடிரிசின் தூக்க மாத்திரையா?',
          valueEn: 'Does Cetirizine cause drowsiness?',
          valueTa: 'செடிரிசின் மாத்திரை தூக்கத்தை ஏற்படுத்துமா?'
        }
      ];

  return (
    <div className={`fixed z-50 flex flex-col items-end ${
      isMobile 
        ? 'bottom-24 right-6' 
        : 'bottom-6 right-6'
    }`}>
      {/* Expanded chat screen */}
      {isOpen && (
        <div className={`glass-panel border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-2xl flex flex-col mb-4 overflow-hidden ${
          isMobile 
            ? 'fixed inset-4 bottom-24 z-50 h-[calc(100vh-140px)] w-[calc(100vw-32px)] m-0 animate-none' 
            : 'w-80 sm:w-96 h-[480px] animate-float'
        }`}>
          {/* Header */}
          <div className="p-4 border-b border-slate-200/50 dark:border-slate-800/50 medical-gradient text-white flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="p-1.5 rounded-lg bg-white/20">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm leading-tight">{t('chatTitle')}</h4>
                <p className="text-[10px] text-teal-100 flex items-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400 mr-1 animate-ping" />
                  Bilingual AI Advisor
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                setIsOpen(false);
                if (synthRef.current) synthRef.current.cancel();
              }}
              className="p-1 rounded-full hover:bg-white/20 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50 dark:bg-slate-950/30">
            {messages.map((msg) => {
              const isBot = msg.sender === 'bot';
              return (
                <div key={msg.id} className={`flex ${isBot ? 'justify-start' : 'justify-end'} items-start gap-2`}>
                  {isBot && (
                    <div className="h-7 w-7 rounded-full bg-medical-100 dark:bg-medical-950/40 text-medical-600 flex items-center justify-center flex-shrink-0">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}
                  <div className="relative group max-w-[80%]">
                    <div
                      className={`p-3 rounded-2xl text-xs leading-relaxed shadow-sm ${
                        isBot
                          ? 'bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-tl-none'
                          : 'bg-medical-500 text-white rounded-tr-none'
                      }`}
                    >
                      {/* Preserving text linebreaks */}
                      <p className="whitespace-pre-line">{msg.text}</p>
                    </div>

                    {/* Text-to-speech option for chatbot answers */}
                    {isBot && (
                      <button
                        onClick={() => speakMessage(msg.text)}
                        className="absolute right-2 top-2 p-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 rounded-md opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Read message aloud"
                      >
                        <Volume2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {isTyping && (
              <div className="flex justify-start items-center gap-2">
                <div className="h-7 w-7 rounded-full bg-medical-100 dark:bg-medical-950/40 text-medical-600 flex items-center justify-center flex-shrink-0">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="p-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl rounded-tl-none flex space-x-1 items-center">
                  <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick suggestions templates */}
          <div className="px-4 py-2 bg-white/50 dark:bg-slate-900/50 border-t border-slate-200/50 dark:border-slate-800/50">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider flex items-center mb-1">
              <HelpCircle className="h-3 w-3 mr-1" />
              {isTamil ? 'விரைவு வினாக்கள்' : 'Quick Queries'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {quickQuestions.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(language === 'ta' ? q.valueTa : q.valueEn)}
                  className="flex items-center text-[10px] font-semibold bg-slate-100 hover:bg-medical-50 dark:bg-slate-800 dark:hover:bg-slate-950/40 border border-slate-200/30 dark:border-slate-800/30 text-slate-600 dark:text-slate-300 rounded-lg px-2.5 py-1 hover:text-medical-600 transition-colors"
                >
                  <CornerDownRight className="h-2.5 w-2.5 mr-1" />
                  {language === 'ta' ? q.labelTa : q.labelEn}
                </button>
              ))}
            </div>
          </div>

          {/* Input form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-3 border-t border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-slate-900 flex gap-2"
          >
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={t('chatPlaceholder')}
              className="flex-1 px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl text-xs bg-slate-50 dark:bg-slate-950 focus:outline-none focus:border-medical-500 focus:ring-1 focus:ring-medical-500 dark:text-slate-100"
            />
            <button
              type="submit"
              className="p-2.5 rounded-xl bg-medical-500 hover:bg-medical-600 text-white shadow-md shadow-medical-500/20 active:scale-95 transition-all"
            >
              <Send className="h-4.5 w-4.5" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Trigger button - Glowing holographic robotic avatar */}
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          if (synthRef.current) synthRef.current.cancel();
        }}
        className="flex items-center justify-center h-14 w-14 rounded-full bg-slate-950 text-white border-2 border-medical-500 shadow-xl animate-ai-glow hover:scale-105 active:scale-95 transition-all relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-medical-500/10 to-teal-500/10 pointer-events-none" />
        {isOpen ? (
          <X className="h-6 w-6 text-medical-400" />
        ) : (
          <Bot className="h-6 w-6 text-medical-400 animate-pulse" />
        )}
      </button>
    </div>
  );
}
