import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircle, X, Send, Bot, User, Sparkles, AlertTriangle } from 'lucide-react';
import api from '../lib/axios';
import { Magnet, ShinyText } from './reactbits/MedcareModulePrimitives';

const QUICK_REPLIES = ['Chest pain', 'High fever', 'Injury care', 'Breathing trouble', 'Seizure'];

const RESPONSES = {
  'chest pain': {
    text: '🚨 URGENT: Chest pain can indicate a heart attack. SIT DOWN immediately. Call emergency services or press the SOS button. If available and not allergic, chew one aspirin (325mg). Loosen tight clothing and stay calm. Do NOT drive yourself.',
    urgent: true,
  },
  'high fever': {
    text: 'For high fever: Stay hydrated with water and electrolytes. Take paracetamol (650mg) to reduce temperature. Apply a cool, damp cloth to the forehead. Seek medical care if fever exceeds 103°F (39.4°C) or lasts more than 3 days.',
    urgent: false,
  },
  'injury': {
    text: '🩹 For injuries: 1) Apply firm pressure with a clean cloth to control bleeding. 2) Clean minor wounds gently with water. 3) Do NOT remove any embedded objects. 4) If the injury is severe or bleeding won\'t stop, go to an emergency room immediately.',
    urgent: false,
  },
  'breathing': {
    text: '🚨 Breathing difficulty is serious. Sit upright, lean slightly forward. Stay calm — anxiety worsens breathing. Call emergency services NOW. If the person turns blue around the lips, start rescue breathing if trained.',
    urgent: true,
  },
  'seizure': {
    text: '🚨 SEIZURE PROTOCOL: 1) Clear the area of hard/sharp objects. 2) Gently turn person onto their side. 3) Do NOT put anything in their mouth. 4) Time the seizure. 5) Call 911 if it lasts more than 5 minutes or no seizure history.',
    urgent: true,
  },
  'default': {
    text: 'I understand you may be in discomfort. Could you describe your symptoms in more detail? For any severe or life-threatening emergency, please use the SOS button or call emergency services immediately.',
    urgent: false,
  }
};

const findResponse = (text) => {
  const lower = text.toLowerCase();
  if (lower.includes('chest') || lower.includes('heart')) return RESPONSES['chest pain'];
  if (lower.includes('fever') || lower.includes('temperature')) return RESPONSES['high fever'];
  if (lower.includes('injur') || lower.includes('cut') || lower.includes('bleed') || lower.includes('wound')) return RESPONSES['injury'];
  if (lower.includes('breath') || lower.includes('inhale') || lower.includes('oxygen')) return RESPONSES['breathing'];
  if (lower.includes('seizure') || lower.includes('convuls')) return RESPONSES['seizure'];
  return RESPONSES['default'];
};

const ChatWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      text: "Hello! I'm your AI First Aid Assistant 🏥 How can I help you today? For a life-threatening emergency, please use the SOS button immediately.",
      urgent: false,
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [aiSource, setAiSource] = useState('assistant');
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const sendMessage = async (text = input) => {
    const cleanText = String(text || '').trim();
    if (!cleanText) return;
    const userMsg = { id: Date.now(), sender: 'user', text: cleanText };
    const nextHistory = [...messages, userMsg].slice(-8);
    setMessages(nextHistory);
    setInput('');
    setIsTyping(true);

    try {
      const res = await api.post('/ai/chat', {
        mode: 'first_aid',
        message: cleanText,
        history: nextHistory.map((m) => ({ sender: m.sender, text: m.text })),
      });
      if (res.data?.response) {
        setAiSource(res.data.source || 'fallback');
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            sender: 'bot',
            text: res.data.response,
            urgent: Boolean(res.data.urgent),
          },
        ]);
        return;
      }
      throw new Error('Empty response');
    } catch {
      const resp = findResponse(cleanText);
      setAiSource('fallback');
      setMessages((prev) => [...prev, { id: Date.now() + 1, sender: 'bot', ...resp }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="chat"
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 16 }}
            transition={{ duration: 0.2 }}
            className="w-80 sm:w-96 flex flex-col rounded-3xl overflow-hidden shadow-2xl"
            style={{
              height: '520px',
              maxHeight: 'calc(100vh - 100px)',
              background: 'rgba(255,255,255,0.95)',
              backdropFilter: 'blur(24px)',
              border: '1px solid rgba(59,130,246,0.15)',
              boxShadow: '0 24px 64px rgba(0,0,0,0.15)',
            }}
          >
            {/* Header */}
            <div className="flex items-center gap-3 px-4 py-3.5 shrink-0"
              style={{ background: 'linear-gradient(135deg, #1d4ed8, #0891b2)' }}>
              <div className="w-10 h-10 rounded-xl bg-white/20 border border-white/25 flex items-center justify-center text-white">
                <Bot size={20} />
              </div>
              <div className="flex-1">
                <p className="font-bold text-white text-sm leading-none flex items-center gap-1.5">
                  First Aid AI
                  {aiSource === 'gemini' && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full bg-white/20 text-cyan-100 font-semibold">
                      <Sparkles size={10} /> Gemini
                    </span>
                  )}
                </p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></div>
                  <span className="text-blue-200 text-[11px] font-medium">
                    {aiSource === 'gemini' ? 'Gemini AI connected' : 'Always available'}
                  </span>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors">
                <X size={15} />
              </button>
            </div>

            {/* Disclaimer */}
            <div className="flex items-start gap-2 px-4 py-2.5 bg-amber-50 border-b border-amber-100 shrink-0">
              <AlertTriangle size={13} className="text-amber-600 shrink-0 mt-0.5" />
              <p className="text-[11px] text-amber-700 leading-relaxed">
                AI guidance only. For emergencies, use <span className="font-bold">SOS button</span> or call <span className="font-bold">108</span>.
              </p>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50">
              {messages.map(msg => (
                <div key={msg.id} className={`flex gap-2.5 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}>
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                    msg.sender === 'user'
                      ? 'bg-primary-100 text-primary-600'
                      : msg.urgent
                        ? 'bg-red-100 text-red-600'
                        : 'bg-slate-200 text-slate-600'
                  }`}>
                    {msg.sender === 'user' ? <User size={14} /> : <Bot size={14} />}
                  </div>
                  <div className={`max-w-[78%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    msg.sender === 'user'
                      ? 'text-white rounded-tr-md'
                      : msg.urgent
                        ? 'bg-red-50 text-red-900 border border-red-200 rounded-tl-md font-medium'
                        : 'bg-white text-slate-800 border border-slate-100 rounded-tl-md shadow-sm'
                  }`}
                    style={msg.sender === 'user' ? { background: 'linear-gradient(135deg, #2563eb, #0891b2)' } : {}}>
                    {msg.text}
                  </div>
                </div>
              ))}

              {isTyping && (
                <div className="flex gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-slate-200 flex items-center justify-center shrink-0">
                    <Bot size={14} className="text-slate-600" />
                  </div>
                  <div className="px-4 py-3 bg-white border border-slate-100 rounded-2xl rounded-tl-md shadow-sm flex items-center gap-1">
                    {[0, 1, 2].map(i => (
                      <motion.div
                        key={i}
                        className="w-1.5 h-1.5 rounded-full bg-slate-400"
                        animate={{ y: [0, -4, 0] }}
                        transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                      />
                    ))}
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Quick Replies */}
            <div className="px-4 py-2 bg-white border-t border-slate-100 flex gap-2 overflow-x-auto hide-scrollbar shrink-0">
              {QUICK_REPLIES.map(r => (
                <button
                  key={r}
                  onClick={() => sendMessage(r)}
                  className="whitespace-nowrap text-[11px] font-semibold px-3 py-1.5 rounded-full bg-slate-100 hover:bg-primary-50 hover:text-primary-700 text-slate-600 border border-slate-200 hover:border-primary-200 transition-all shrink-0"
                >
                  {r}
                </button>
              ))}
            </div>

            {/* Input */}
            <div className="px-3 pb-3 pt-2 bg-white shrink-0 flex gap-2">
              <input
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && sendMessage()}
                placeholder="Describe your symptoms..."
                className="flex-1 bg-slate-100 border-none rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary-400 outline-none text-slate-800 placeholder-slate-400"
              />
              <button
                onClick={() => sendMessage()}
                disabled={!input.trim()}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ background: 'linear-gradient(135deg, #2563eb, #0891b2)' }}
              >
                <Send size={16} className="ml-0.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FAB Button */}
      <Magnet padding={44} magnetStrength={3}>
        <motion.button
          onClick={() => setIsOpen(v => !v)}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.95 }}
          aria-label="Toggle First Aid AI"
          className="w-14 h-14 rounded-2xl text-white flex items-center justify-center shadow-xl transition-all"
          style={{
            background: isOpen ? 'linear-gradient(135deg, #64748b, #475569)' : 'linear-gradient(135deg, #1d4ed8, #0891b2)',
            boxShadow: isOpen ? '0 8px 24px rgba(0,0,0,0.2)' : '0 8px 24px rgba(29,78,216,0.45)',
          }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={isOpen ? 'close' : 'open'}
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              {isOpen ? <X size={22} /> : <MessageCircle size={24} />}
            </motion.div>
          </AnimatePresence>
        </motion.button>
      </Magnet>

      {/* Tooltip */}
      {!isOpen && (
        <motion.div
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
          className="absolute right-16 bottom-3 bg-slate-900 text-white text-xs font-medium px-3 py-1.5 rounded-lg whitespace-nowrap pointer-events-none shadow-lg"
        >
          <ShinyText text="First Aid AI" speed={2.5} color="#cbd5e1" shineColor="#ffffff" />
          <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-full border-4 border-transparent border-l-slate-900"></div>
        </motion.div>
      )}
    </div>
  );
};

export default ChatWidget;
