import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import api from '../lib/axios';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { Send, Search, Stethoscope, MessageCircle, Clock, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { ModuleReveal, BlurText, Magnet } from '../components/reactbits/MedcareModulePrimitives';

const GRADIENTS = [
  'from-violet-500 to-purple-600',
  'from-teal-500 to-cyan-600',
  'from-rose-500 to-pink-600',
  'from-amber-500 to-orange-500',
  'from-blue-500 to-indigo-600',
  'from-emerald-500 to-green-600',
];
const getGrad = (id) => GRADIENTS[(id?.charCodeAt(0) || 0) % GRADIENTS.length];
const initials = (name) => name ? name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '??';

const buildPartnerMap = (msgs, userId) => {
  const partnerMap = {};
  (msgs || []).forEach(m => {
    if (m.receiver_id === userId && m.sender?.id) partnerMap[m.sender_id] = m.sender;
    if (m.sender_id === userId && m.receiver?.id) partnerMap[m.receiver_id] = m.receiver;
  });
  return partnerMap;
};

const mergeContacts = (primaryList, extraList, currentUserId) => {
  const map = new Map();
  [...(primaryList || []), ...(extraList || [])].forEach(c => {
    if (!c?.id || c.id === currentUserId) return;
    if (!map.has(c.id)) {
      map.set(c.id, c);
    }
  });
  return Array.from(map.values());
};

const Messages = () => {
  const { user, role } = useAuthStore();
  const [contacts, setContacts] = useState([]);
  const [activeContact, setActiveContact] = useState(null);
  const [messages, setMessages] = useState([]);
  const [allMessages, setAllMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [search, setSearch] = useState('');
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);
  const activeContactRef = useRef(null);
  const channelRef = useRef(null);

  // Keep ref in sync for use inside realtime callbacks
  useEffect(() => {
    activeContactRef.current = activeContact;
  }, [activeContact]);

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ─── Fetch all messages via Express API (bypasses RLS) ───
  const fetchAllMessages = useCallback(async () => {
    if (!user?.id) return [];
    try {
      const res = await api.get('/messages');
      return res.data.messages || [];
    } catch (err) {
      console.error('fetchAllMessages error:', err);
      return [];
    }
  }, [user?.id]);

  // ─── Load contacts ───
  const loadContacts = useCallback(async () => {
    setLoadingContacts(true);
    try {
      const params = new URLSearchParams(window.location.search);
      const userIdParam = params.get('userId');

      if (role === 'Patient') {
        let doctors = [];
        let familyMembers = [];
        try {
          const resDocs = await api.get('/doctors');
          doctors = resDocs.data.doctors || [];
        } catch(e) { console.error('Failed to load doctors'); }
        
        try {
          const resFam = await api.get('/patient/family-members');
          familyMembers = (resFam.data.members || [])
            .map(link => {
              const fam = Array.isArray(link.family) ? link.family[0] : link.family;
              return fam?.id ? { ...fam, specialty: 'Family Member' } : null;
            })
            .filter(Boolean);
        } catch(e) { console.error('Failed to load family members'); }

        // Pre-fetch all messages so getLastMsg works and conversation loads instantly
        const msgs = await fetchAllMessages();
        setAllMessages(msgs);

        const partnerContacts = Object.values(buildPartnerMap(msgs, user?.id))
          .map(p => ({ id: p.id, profiles: p }));
        const contactList = mergeContacts([...doctors, ...familyMembers], partnerContacts, user?.id);
        setContacts(contactList);
        
        if (userIdParam) {
          const contact = contactList.find(c => c.id === userIdParam);
          if (contact) setActiveContact(contact);
        } else if (contactList.length > 0 && !activeContactRef.current) {
          setActiveContact(contactList[0]);
        }
      } else if (role === 'Family') {
        let contactList = [];
        try {
          const res = await api.get('/family/members');
          contactList = (res.data.members || [])
            .filter(link => link.status === 'active')
            .map(link => {
              // Normalize: Supabase may return joined profile as array or object
              const patient = Array.isArray(link.patient) ? link.patient[0] : link.patient;
              return patient?.id ? { ...patient, specialty: 'Patient' } : null;
            })
            .filter(Boolean);
        } catch(e) { console.error('Failed to load linked patients'); }
        
        const msgs = await fetchAllMessages();
        setAllMessages(msgs);
        setContacts(contactList);
        
        if (userIdParam) {
          const contact = contactList.find(c => c.id === userIdParam);
          if (contact) setActiveContact(contact);
        } else if (contactList.length > 0 && !activeContactRef.current) {
          setActiveContact(contactList[0]);
        }
      } else {
        // Doctor: load existing conversation partners AND all registered patients
        const [patientsRes, msgs] = await Promise.all([
          api.get('/patients').catch(e => {
            console.error('Failed to load patients:', e);
            return { data: { patients: [] } };
          }),
          fetchAllMessages()
        ]);
        setAllMessages(msgs);

        const partnerContacts = Object.values(buildPartnerMap(msgs, user?.id))
          .map(p => ({ id: p.id, profiles: p, specialty: 'Patient' }));
        const patientContacts = (patientsRes.data?.patients || []).map(p => ({
          ...p,
          id: p.id || p.profiles?.id,
          profiles: p.profiles || p,
          specialty: p.specialty || 'Patient'
        }));

        const contactList = mergeContacts(partnerContacts, patientContacts, user?.id);
        setContacts(contactList);
        
        if (userIdParam) {
          const contact = contactList.find(c => c.id === userIdParam);
          if (contact) setActiveContact(contact);
        } else if (contactList.length > 0 && !activeContactRef.current) {
          setActiveContact(contactList[0]);
        }
      }
    } catch (err) {
      console.error('loadContacts error:', err);
      toast.error('Could not load contacts');
    } finally {
      setLoadingContacts(false);
    }
  }, [role, user?.id, fetchAllMessages]);

  // ─── Refresh conversation for active contact ───
  const refreshConversation = useCallback(async (targetContact = null) => {
    const contact = targetContact || activeContactRef.current;
    if (!contact || !user?.id) return;

    const msgs = await fetchAllMessages();
    setAllMessages(msgs);

    const otherId = contact.id;
    const conv = msgs.filter(m =>
      (m.sender_id === user.id && m.receiver_id === otherId) ||
      (m.sender_id === otherId && m.receiver_id === user.id)
    );
    setMessages(conv);

    // Preserve existing contacts and merge any newly discovered conversation partners
    const partnerContacts = Object.values(buildPartnerMap(msgs, user.id))
      .map(p => ({ id: p.id, profiles: p, ...(role === 'Doctor' ? { specialty: 'Patient' } : {}) }));
    if (partnerContacts.length > 0) {
      setContacts(prev => mergeContacts(prev, partnerContacts, user.id));
    }
  }, [user?.id, role, fetchAllMessages]);

  // ─── Initial load ───
  useEffect(() => {
    loadContacts();
  }, [loadContacts]);

  // ─── Load messages when active contact changes + fallback polling ───
  useEffect(() => {
    if (!activeContact) return;
    refreshConversation(activeContact);
    const poll = setInterval(() => {
      refreshConversation(activeContact);
    }, 5000);
    return () => clearInterval(poll);
  }, [activeContact, refreshConversation]);

  // ─── Supabase Broadcast Realtime (best-effort; polling still syncs if disabled) ───
  useEffect(() => {
    if (!user?.id || !isSupabaseConfigured) return;

    if (channelRef.current) supabase.removeChannel(channelRef.current);

    const channel = supabase
      .channel('hospital-chat', { config: { broadcast: { self: false } } })
      .on('broadcast', { event: 'new-message' }, (payload) => {
        const msg = payload.payload;
        console.log('📩 Broadcast received:', msg);

        // Only process if relevant to this user
        if (msg.receiver_id !== user.id && msg.sender_id !== user.id) return;

        // Show notification if this message is for us
        if (msg.receiver_id === user.id) {
          toast.success('💬 New message!', { duration: 2000 });
          
          // Auto-add sender to contacts if Doctor
          if (role === 'Doctor') {
            loadContacts();
          }
        }

        // Refresh conversation
        refreshConversation();
      })
      .subscribe((status) => {
        console.log('Broadcast channel status:', status);
      });

    channelRef.current = channel;
    return () => {
      channelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [user?.id, role]);

  // ─── Send message ───
  const handleSend = async (e) => {
    e.preventDefault();
    const content = newMessage.trim();
    const receiverId = activeContact?.id;
    if (!content || !receiverId || sending) return;

    setNewMessage('');
    setSending(true);

    // Optimistic message
    const optimistic = {
      id: `temp-${Date.now()}`,
      sender_id: user.id,
      receiver_id: receiverId,
      content,
      created_at: new Date().toISOString()
    };
    setMessages(prev => [...prev, optimistic]);

    try {
      const res = await api.post('/messages', { receiver_id: receiverId, content });
      const saved = res.data?.message || optimistic;
      const confirmedMsg = {
        ...optimistic,
        ...saved,
        id: saved.id || optimistic.id,
        created_at: saved.created_at || optimistic.created_at,
      };

      setMessages(prev => prev.map(m => m.id === optimistic.id ? confirmedMsg : m));
      setAllMessages(prev => [...prev.filter(m => m.id !== confirmedMsg.id), confirmedMsg]);

      // Best-effort realtime broadcast (never fail message delivery if broadcast is unavailable)
      if (isSupabaseConfigured && typeof channelRef.current?.send === 'function') {
        try {
          await channelRef.current.send({
            type: 'broadcast',
            event: 'new-message',
            payload: {
              id: confirmedMsg.id,
              sender_id: user.id,
              receiver_id: receiverId,
              content,
              created_at: confirmedMsg.created_at
            }
          });
        } catch (broadcastErr) {
          console.warn('Realtime broadcast warning:', broadcastErr);
        }
      }
    } catch (err) {
      console.error('Send error:', err);
      const errMsg = err.response?.data?.error || 'Failed to send message';
      toast.error(errMsg);
      setNewMessage(prev => prev || content);
      setMessages(prev => prev.filter(m => m.id !== optimistic.id));
    } finally {
      setSending(false);
    }
  };

  // ─── Helpers ───
  const getContactName = (c) => c.full_name || c.profiles?.full_name || (Array.isArray(c.profiles) ? c.profiles[0]?.full_name : null) || c.specialty || 'Unknown';

  const getLastMsg = (c) => {
    // Messages from backend are ASC by created_at — last element is newest
    const msgs = allMessages.filter(m =>
      (m.sender_id === user?.id && m.receiver_id === c.id) ||
      (m.sender_id === c.id && m.receiver_id === user?.id)
    );
    return msgs.length > 0 ? msgs[msgs.length - 1] : null;
  };

  const filtered = contacts.filter(c =>
    getContactName(c).toLowerCase().includes(search.toLowerCase()) ||
    (c.specialty || '').toLowerCase().includes(search.toLowerCase())
  );

  try { return (
    <ModuleReveal delay={0.04}>
    <div className="flex h-[calc(100vh-120px)] gap-0 rounded-2xl overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-700/50">

      {/* ─── LEFT PANEL ─── */}
      <div className="w-80 flex flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-700/50 shrink-0">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 mb-3">
            {role === 'Patient' ? <Stethoscope size={18} className="text-violet-500" /> : <Users size={18} className="text-violet-500" />}
            <BlurText
              text={`${role === 'Patient' ? 'Contacts' : role === 'Family' ? 'Linked Patients' : 'Patients'} (${user?.id?.slice(0, 8) || ''})`}
              trigger="load"
              animateBy="words"
              delay={40}
              stepDuration={0.2}
              className="text-lg font-black text-slate-900 dark:text-white"
            />
          </div>
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder={role === 'Patient' ? 'Search contacts...' : role === 'Family' ? 'Search linked patients...' : 'Search patients...'}
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl text-sm text-slate-700 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500 transition-all"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loadingContacts ? (
            <div className="p-4 space-y-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="flex gap-3 items-center">
                  <div className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-700 animate-pulse shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse w-3/4" />
                    <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded animate-pulse w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center">
              <Stethoscope size={40} className="text-slate-300 mb-3" />
              <p className="text-slate-500 text-sm font-medium">
                {role === 'Patient' ? 'No contacts available' : role === 'Family' ? 'No linked patients yet' : 'No patients yet'}
              </p>
            </div>
          ) : (
            filtered.map((contact, i) => {
              const isActive = activeContact?.id === contact.id;
              const name = getContactName(contact);
              const lastMsg = getLastMsg(contact);

              return (
                <motion.div
                  key={contact.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  onClick={() => { setActiveContact(contact); setMessages([]); }}
                  className={`flex gap-3 items-center px-4 py-3.5 cursor-pointer transition-all border-l-4 ${
                    isActive
                      ? 'bg-violet-50 dark:bg-violet-900/20 border-violet-500'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40 border-transparent'
                  }`}
                >
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0 bg-gradient-to-br ${getGrad(contact.id)}`}>
                    {initials(name)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center">
                      <p className="font-bold text-slate-900 dark:text-white text-sm truncate">{name}</p>
                      {lastMsg && (
                        <span className="text-[10px] text-slate-400 shrink-0 ml-1">
                          {new Date(lastMsg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>
                    {role === 'Patient' && contact.specialty && (
                      <p className="text-xs text-violet-500 font-semibold">{contact.specialty}</p>
                    )}
                    <p className="text-xs text-slate-400 truncate">
                      {lastMsg
                        ? (lastMsg.sender_id === user?.id ? 'You: ' : '') + lastMsg.content
                        : role === 'Patient'
                          ? (contact.fee ? `₹${contact.fee}/visit • ` : '') + 'Tap to chat'
                          : 'Tap to chat'}
                    </p>
                  </div>
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                </motion.div>
              );
            })
          )}
        </div>
      </div>

      {/* ─── RIGHT PANEL ─── */}
      <div className="flex-1 flex flex-col bg-slate-50 dark:bg-[#0d1117] min-w-0">
        {activeContact ? (
          <>
            <div className="bg-white dark:bg-slate-900 px-5 py-4 border-b border-slate-200 dark:border-slate-700/50 flex items-center gap-4 shrink-0">
              <div className={`w-11 h-11 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0 bg-gradient-to-br ${getGrad(activeContact.id)}`}>
                {initials(getContactName(activeContact))}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-slate-900 dark:text-white">{getContactName(activeContact)}</h3>
                {role === 'Patient' && (
                  <p className="text-xs text-violet-500 font-semibold">
                    {activeContact.specialty}
                    {activeContact.experience_years ? ` • ${activeContact.experience_years} yrs exp` : ''}
                    {activeContact.fee ? ` • ₹${activeContact.fee}/visit` : ''}
                  </p>
                )}
              </div>
              <span className="flex items-center gap-1.5 text-xs text-emerald-500 font-semibold shrink-0">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Online
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <MessageCircle size={48} className="text-slate-300 mb-3" />
                  <p className="font-semibold text-slate-500">No messages yet</p>
                  <p className="text-xs text-slate-400 mt-1">Say hello to {getContactName(activeContact)}!</p>
                </div>
              ) : (
                messages.map(m => {
                  const isMine = m.sender_id === user?.id;
                  return (
                    <div key={m.id} className={`flex items-end gap-2 ${isMine ? 'justify-end' : 'justify-start'}`}>
                      {!isMine && (
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 bg-gradient-to-br ${getGrad(activeContact.id)}`}>
                          {initials(getContactName(activeContact))}
                        </div>
                      )}
                      <div className={`max-w-[65%] px-4 py-2.5 rounded-2xl shadow-sm ${
                        isMine
                          ? 'bg-gradient-to-br from-violet-500 to-purple-600 text-white rounded-br-none'
                          : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-bl-none border border-slate-100 dark:border-slate-700'
                      }`}>
                        <p className="text-sm leading-relaxed break-words">{m.content}</p>
                        <p className={`text-[10px] mt-1 flex items-center justify-end gap-1 ${isMine ? 'text-violet-200' : 'text-slate-400'}`}>
                          <Clock size={9} />
                          {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            <form
              onSubmit={handleSend}
              className="bg-white dark:bg-slate-900 px-5 py-4 border-t border-slate-200 dark:border-slate-700/50 flex gap-3 items-center shrink-0"
            >
              <input
                type="text"
                placeholder={`Message ${getContactName(activeContact)}...`}
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                className="flex-1 px-4 py-3 bg-slate-100 dark:bg-slate-800 rounded-xl text-sm text-slate-700 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500 transition-all"
                autoFocus
              />
              <button
                type="submit"
                disabled={!newMessage.trim() || sending}
                className="w-11 h-11 flex items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-md hover:shadow-lg hover:scale-105 active:scale-95 disabled:opacity-40 disabled:scale-100 disabled:cursor-not-allowed transition-all"
              >
                <Send size={16} />
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-violet-100 to-purple-100 dark:from-violet-900/30 dark:to-purple-900/30 flex items-center justify-center mb-5 shadow-inner">
              <MessageCircle size={40} className="text-violet-500" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
              Your Messages
            </h3>
            <p className="text-slate-500 text-sm max-w-xs leading-relaxed">
              {role === 'Patient'
                ? 'Select a contact from the list to start a secure chat.'
                : 'Select a patient from the list to view and reply to their messages.'}
            </p>
          </div>
        )}
      </div>
    </div>
    </ModuleReveal>
  );
  } catch (err) {
    return (
      <div className="p-5 text-red-500 bg-red-50 rounded-xl m-5 border border-red-200">
        <h3 className="font-bold mb-2">Rendering Error</h3>
        <p className="text-sm">{err.message}</p>
        <pre className="text-xs mt-2 opacity-70">{err.stack}</pre>
      </div>
    );
  }
};

export default Messages;
