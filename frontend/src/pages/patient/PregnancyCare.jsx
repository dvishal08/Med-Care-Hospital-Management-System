import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Baby, Calendar, Activity, ClipboardList, ShieldAlert, 
  Clock, Heart, Plus, Trash2, HeartPulse, Sparkles, Send, 
  Download, Moon, User, Check, Eye, HelpCircle, Bell, 
  Coffee, RefreshCw, Star, Info, Volume2, ShieldCheck, MapPin,
  LayoutDashboard
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, LineChart, Line, Legend 
} from 'recharts';
import api from '../../lib/axios';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/authStore';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { BlurText, ShinyText, ThemedSpotlightCard, ModuleReveal } from '../../components/reactbits/MedcareModulePrimitives';

// Baby growth Fruit comparison mapping
const BABY_GROWTH_DATA = {
  4: { name: 'Poppy Seed', size: '0.1 cm', weight: '0.1 g', fruit: '🍒', desc: 'The blastocyst is officially implanted! Early neural structures are developing.', details: 'Your baby is the size of a poppy seed. Basic cell layers are forming.' },
  8: { name: 'Raspberry', size: '1.6 cm', weight: '1 g', fruit: '🍓', desc: 'Webbed fingers and toes are forming. The heart is beating at 150 BPM!', details: 'Your baby is the size of a raspberry. Tiny limbs are moving.' },
  12: { name: 'Lime', size: '5.4 cm', weight: '14 g', fruit: '🍋', desc: 'Reflexes are developing! The baby can open and close their hands.', details: 'Your baby is the size of a lime. Kidneys are starting to produce urine.' },
  16: { name: 'Avocado', size: '11.6 cm', weight: '100 g', fruit: '🥑', desc: 'Eyes can detect light. The circulatory system is fully operational.', details: 'Your baby is the size of an avocado. Hair is starting to grow.' },
  20: { name: 'Banana', size: '25.6 cm', weight: '300 g', fruit: '🍌', desc: 'Your baby can hear your voice and heartbeat! First movements are felt (quickening).', details: 'Your baby is the size of a banana. They are swallowing amniotic fluid.' },
  24: { name: 'Cantaloupe', size: '30 cm', weight: '600 g', fruit: '🍈', desc: 'Taste buds are developing. The baby is starting to form a sleep-wake cycle.', details: 'Your baby is the size of a cantaloupe. Lungs are producing surfactant.' },
  28: { name: 'Eggplant', size: '37.6 cm', weight: '1000 g', fruit: '🍆', desc: 'The baby can blink and open their eyes. Brain tissue is developing rapidly.', details: 'Your baby is the size of an eggplant. The immune system is developing.' },
  32: { name: 'Squash', size: '42.4 cm', weight: '1700 g', fruit: '🍍', desc: 'Bones are fully developed, though still soft. The baby is packing on healthy fat.', details: 'Your baby is the size of a squash. They are practicing breathing.' },
  36: { name: 'Honeydew Melon', size: '47.4 cm', weight: '2600 g', fruit: '🍈', desc: 'The baby is moving to a head-down delivery position. Immune system is mature.', details: 'Your baby is the size of a honeydew. Space is getting tight in the womb.' },
  40: { name: 'Pumpkin', size: '51.2 cm', weight: '3400 g', fruit: '🎃', desc: 'Full term! The baby is fully prepared for delivery. Ready to meet the world!', details: 'Your baby is the size of a pumpkin. Happy birthday is right around the corner!' }
};

// AI chatbot Q&A knowledge base
const CHATBOT_KB = [
  { keywords: ['morning sickness', 'nausea', 'vomit'], answer: "Morning sickness is very common, especially in Trimester 1. Tips: Eat small, frequent meals, drink ginger tea, avoid strong odors, and eat a dry cracker before getting out of bed. Consult your OB/GYN if you cannot keep fluids down." },
  { keywords: ['exercise', 'stretch', 'workout', 'yoga'], answer: "Light, low-impact exercise is great! Fetal-friendly activities include walking, prenatal yoga, swimming, and stationary cycling. Avoid lying flat on your back after 16 weeks or doing contact sports." },
  { keywords: ['cramp', 'pain', 'abdominal'], answer: "Mild cramping is common as the uterus expands. However, severe abdominal pain or cramping accompanied by bleeding is a warning sign. Please seek medical attention immediately." },
  { keywords: ['bleeding', 'blood', 'spotting'], answer: "⚠️ Alert: While light spotting can sometimes happen early on, any active bleeding during pregnancy should be clinically evaluated. Contact your doctor or visit Medcare Triage immediately." },
  { keywords: ['food', 'diet', 'eat', 'vitamins'], answer: "Focus on folate/folic acid, iron, calcium, and vitamin D. Foods to avoid: raw seafood (sushi), unpasteurized cheese, deli meats, high-mercury fish, and excessive caffeine (<200mg/day)." },
  { keywords: ['vaccin', 'flu', 'covid', 'tdap'], answer: "The Flu shot and Tdap (whooping cough) vaccines are highly recommended during pregnancy to protect both mother and baby. Fetal antibodies will be passed down." },
  { keywords: ['hi', 'hello', 'hey'], answer: "Hello! I am your Thani AI Maternity Assistant. How can I help you today? You can ask about weekly symptoms, diet, labor, or exercise!" }
];

export default function PregnancyCare() {
  const { user, role } = useAuthStore();
  const { patient_id: routePatientId } = useParams();
  const navigate = useNavigate();

  const isFamilyView = role === 'Family';
  const targetPatientId = isFamilyView ? routePatientId : user?.id;

  // Tabs state
  const [activeTab, setActiveTab] = useState('dashboard');

  // Core Pregnancy Data
  const [registered, setRegistered] = useState(false);
  const [registration, setRegistration] = useState(null);
  const [logs, setLogs] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [roomBookings, setRoomBookings] = useState([]);
  const [doctorsList, setDoctorsList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Selector for Family Portal
  const [linkedPatients, setLinkedPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(routePatientId || '');

  // Form inputs
  const [regForm, setRegForm] = useState({
    blood_group: 'O+',
    previous_pregnancies: '0',
    allergies: '',
    medical_conditions: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    husband_name: '',
    husband_phone: '',
    insurance_provider: '',
    insurance_policy_no: '',
    last_period_date: '',
    assigned_doctor_id: ''
  });

  const [logForm, setLogForm] = useState({
    week_no: '12',
    weight: '',
    bp_systolic: '120',
    bp_diastolic: '80',
    sugar_level: '95',
    mood: '😊 Happy',
    notes: '',
    symptoms: []
  });

  const [reminderForm, setReminderForm] = useState({
    medicine_name: '',
    dosage: '',
    frequency: 'Once Daily',
    time: '08:00'
  });

  const [roomForm, setRoomForm] = useState({
    room_type: 'Deluxe Serenity Suite',
    booking_date: ''
  });

  // Interactive trackers
  const [waterCount, setWaterCount] = useState(0);
  const [selectedJourneyWeek, setSelectedJourneyWeek] = useState(null);
  const [kickCount, setKickCount] = useState(0);
  const [kickSessionActive, setKickSessionActive] = useState(false);
  const [kickHistory, setKickHistory] = useState([]);

  const handleRecordKick = () => {
    if (!kickSessionActive) {
      setKickSessionActive(true);
      setKickCount(1);
      toast.success('👶 Kick counter session started!', { icon: '🦶' });
      return;
    }
    setKickCount(prev => prev + 1);
    toast.success('🦶 Kick recorded!', { icon: '✨' });
  };

  const handleSaveKickSession = () => {
    if (kickCount === 0) return;
    const newSession = {
      id: crypto.randomUUID(),
      kicks: kickCount,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      date: new Date().toLocaleDateString()
    };
    setKickHistory(prev => [newSession, ...prev]);
    setKickCount(0);
    setKickSessionActive(false);
    toast.success('📈 Kick session saved to maternal logs!');
  };

  const [smartwatchSynced, setSmartwatchSynced] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [watchData, setWatchData] = useState({
    heartRate: 74,
    steps: 4210,
    sleep: 7.8,
    hydration: 1.2
  });

  // AI Chatbot
  const [chatMessages, setChatMessages] = useState([
    { text: "Hi! I am your AI Maternity Clinical Assistant. Ask me anything about your symptoms, trimester nutrition, or baby growth!", sender: 'ai' }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [botTyping, setBotTyping] = useState(false);

  // Contraction Timer
  const [contractionHistory, setContractionHistory] = useState([]);
  const [timerActive, setTimerActive] = useState(false);
  const [startTime, setStartTime] = useState(null);
  const [contractionAdvice, setContractionAdvice] = useState('');

  // Diagnostic Report Upload
  const [scans, setScans] = useState([
    { id: 1, name: 'First Trimester Viability Scan', date: '2026-03-10', type: 'Ultrasound', docSummary: 'Fetal heartbeat present, single intrauterine pregnancy. Normal gestational sac size.', status: 'Reviewed' },
    { id: 2, name: 'Double Marker Test', date: '2026-03-24', type: 'Blood Test', docSummary: 'Low risk for Trisomy 21, 18, and 13. Normal serum parameters.', status: 'Reviewed' }
  ]);
  const [analyzingReport, setAnalyzingReport] = useState(false);

  // Post-Delivery Trackers
  const [postDeliveryLogs, setPostDeliveryLogs] = useState([]);
  const [feedLogs, setFeedLogs] = useState([]);
  const [feedingTimer, setFeedingTimer] = useState({ active: false, type: 'Breast', seconds: 0 });
  const feedTimerRef = useRef(null);

  // Sync / Refresh data
  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Fetch Doctor list for registration
      try {
        const docRes = await api.get('/doctors');
        setDoctorsList(docRes.data.doctors || []);
      } catch (err) {
        console.warn('Fallback doctor list');
      }

      if (isFamilyView) {
        // Fetch linked patients
        try {
          const familyRes = await api.get('/family/members');
          const patients = familyRes.data.patients || [];
          setLinkedPatients(patients);
          if (patients.length > 0 && !selectedPatient) {
            setSelectedPatient(patients[0].id);
          }
        } catch (err) {
          console.warn('Fallback family links');
        }

        // If we have a patient selected, load their pregnancy data
        const currentPatient = selectedPatient || routePatientId;
        if (currentPatient) {
          const res = await api.get(`/pregnancy/family-data/${currentPatient}`);
          if (res.data.success) {
            setRegistered(res.data.registration ? true : false);
            setRegistration(res.data.registration);
            setLogs(res.data.logs || []);
            setReminders(res.data.reminders || []);
            setRoomBookings(res.data.roomBookings || []);
          }
        }
      } else {
        // Patient View
        const regRes = await api.get('/pregnancy/registration');
        if (regRes.data.success && regRes.data.registered) {
          setRegistered(true);
          setRegistration(regRes.data.registration);
          
          // Load sub-metrics
          const logsRes = await api.get('/pregnancy/logs');
          setLogs(logsRes.data.logs || []);

          const remindersRes = await api.get('/pregnancy/reminders');
          setReminders(remindersRes.data.reminders || []);

          const roomsRes = await api.get('/pregnancy/room-bookings');
          setRoomBookings(roomsRes.data.bookings || []);
        } else {
          setRegistered(false);
        }
      }
    } catch (err) {
      console.error('Error fetching pregnancy data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedPatient, routePatientId]);

  // Feed stopwatch
  useEffect(() => {
    if (feedingTimer.active) {
      feedTimerRef.current = setInterval(() => {
        setFeedingTimer(prev => ({ ...prev, seconds: prev.seconds + 1 }));
      }, 1000);
    } else {
      if (feedTimerRef.current) clearInterval(feedTimerRef.current);
    }
    return () => { if (feedTimerRef.current) clearInterval(feedTimerRef.current); };
  }, [feedingTimer.active]);

  // Onboarding registration handler
  const handleRegister = async (e) => {
    e.preventDefault();
    if (!regForm.last_period_date) {
      toast.error('Please enter your Last Menstrual Period (LMP) date');
      return;
    }
    try {
      // Calculate EDD: add 280 days (9 months & 7 days) to LMP
      const lmpDate = new Date(regForm.last_period_date);
      const eddDate = new Date(lmpDate.getTime() + 280 * 24 * 60 * 60 * 1000);
      const formattedEdd = eddDate.toISOString().split('T')[0];

      const postBody = {
        ...regForm,
        edd: formattedEdd
      };

      const res = await api.post('/pregnancy/register', postBody);
      if (res.data.success) {
        toast.success('Pregnancy & Maternity Care Registration Completed!', { icon: '🎉' });
        fetchData();
      }
    } catch (err) {
      toast.error('Failed to register: ' + err.message);
    }
  };

  // Add Health Log
  const handleAddLog = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/pregnancy/logs', logForm);
      if (res.data.success) {
        toast.success('Weekly clinical metrics logged successfully!');
        if (res.data.alertTriggered) {
          toast.error(`🚨 CLINICAL ALERT: ${res.data.alertReason}`, { duration: 6000 });
        }
        fetchData();
        // Reset logForm weight & notes
        setLogForm(prev => ({ ...prev, weight: '', notes: '', symptoms: [] }));
      }
    } catch (err) {
      toast.error('Failed to save log: ' + err.message);
    }
  };

  // Add Reminder
  const handleAddReminder = async (e) => {
    e.preventDefault();
    if (!reminderForm.medicine_name || !reminderForm.dosage) {
      toast.error('Please fill in medicine name and dosage');
      return;
    }
    try {
      const res = await api.post('/pregnancy/reminders', reminderForm);
      if (res.data.success) {
        toast.success('Medicine reminder scheduled!');
        setReminderForm({ medicine_name: '', dosage: '', frequency: 'Once Daily', time: '08:00' });
        fetchData();
      }
    } catch (err) {
      toast.error('Failed to create reminder: ' + err.message);
    }
  };

  // Delete Reminder
  const handleDeleteReminder = async (id) => {
    try {
      const res = await api.delete(`/pregnancy/reminders/${id}`);
      if (res.data.success) {
        toast.success('Reminder removed');
        fetchData();
      }
    } catch (err) {
      toast.error('Failed to delete reminder');
    }
  };

  // Add Suite Booking
  const handleAddBooking = async (e) => {
    e.preventDefault();
    if (!roomForm.booking_date) {
      toast.error('Please select preferred date');
      return;
    }
    try {
      const res = await api.post('/pregnancy/room-bookings', roomForm);
      if (res.data.success) {
        toast.success('Deluxe Maternity Suite Reservation Confirmed!', { icon: '🏨' });
        fetchData();
      }
    } catch (err) {
      toast.error('Room booking failed');
    }
  };

  // SOS Trigger
  const triggerMaternitySOS = () => {
    toast.error('🚨 URGENT: Ambulance dispatched & OB/GYN alerted! Emergency ICU team notified.', {
      duration: 8000,
      icon: '🚑'
    });
    
    // Insert into emergency notifications
    api.post('/pregnancy/logs', {
      week_no: currentWeeks.toString(),
      symptoms: ['SOS Emergency Alert Triggered'],
      bp_systolic: '150',
      bp_diastolic: '98',
      weight: logs[logs.length - 1]?.weight || 65,
      sugar_level: '145',
      mood: '😰 Panicked',
      notes: 'URGENT: Patient clicked Emergency SOS alarm!'
    }).catch(err => console.error(err));
  };

  // Smart Watch Wearable Sync Simulator
  const handleWatchSync = () => {
    setSyncing(true);
    setTimeout(() => {
      setSyncing(false);
      setSmartwatchSynced(true);
      const generatedWatch = {
        heartRate: Math.floor(Math.random() * (88 - 72) + 72),
        steps: Math.floor(Math.random() * (9000 - 5000) + 5000),
        sleep: parseFloat((Math.random() * (8.5 - 7.0) + 7.0).toFixed(1)),
        hydration: parseFloat((Math.random() * (2.4 - 1.5) + 1.5).toFixed(1))
      };
      setWatchData(generatedWatch);
      setWaterCount(Math.floor(generatedWatch.hydration / 0.25));
      
      // Auto fill logForm fields with watch parameters
      setLogForm(prev => ({
        ...prev,
        bp_systolic: '118',
        bp_diastolic: '78',
        sugar_level: '92'
      }));

      toast.success('Apple Watch synced successfully! Live vitals updated.', { icon: '⌚' });
    }, 1500);
  };

  // Contraction timer triggers
  const handleContractionTimer = () => {
    if (timerActive) {
      const stop = new Date();
      const durationSec = Math.floor((stop - startTime) / 1000);
      
      // Calculate interval since last contraction start
      let intervalMin = '';
      if (contractionHistory.length > 0) {
        const prevStart = new Date(contractionHistory[0].start);
        intervalMin = ((startTime - prevStart) / 60000).toFixed(1);
      }

      const newRecord = {
        id: crypto.randomUUID(),
        start: startTime.toLocaleTimeString(),
        stop: stop.toLocaleTimeString(),
        duration: durationSec,
        interval: intervalMin || 'N/A',
        timestamp: new Date()
      };

      const updatedHistory = [newRecord, ...contractionHistory];
      setContractionHistory(updatedHistory);
      setTimerActive(false);

      // Clinical Advice Calculation (5-1-1 Rule)
      if (durationSec >= 45 && intervalMin && parseFloat(intervalMin) <= 5) {
        setContractionAdvice("🚨 ACTIVE LABOR CRITICAL WARNING: Contractions are 5 mins apart and last over 45s. Grab your hospital bag and head to Triage immediately!");
        toast.error("Labor Escalation: Contact your doctor or head to Triage!", { duration: 6000 });
      } else {
        setContractionAdvice("ℹ️ Early/Braxton Hicks contractions. Relax, stay hydrated, and continue timing. If duration increases or bleeding occurs, call your OB/GYN.");
      }
    } else {
      setStartTime(new Date());
      setTimerActive(true);
    }
  };

  // Upload Scan report with mock AI summary
  const handleScanUpload = (e) => {
    e.preventDefault();
    setAnalyzingReport(true);
    
    setTimeout(() => {
      setAnalyzingReport(false);
      const newScan = {
        id: scans.length + 1,
        name: 'Glucose Tolerance Scan (GTT)',
        date: new Date().toISOString().split('T')[0],
        type: 'Blood Report',
        docSummary: '✨ AI SUMMARY CLINICAL INSIGHTS: Normal fasting glucose levels (88 mg/dL). 1-hour glucose normal (130 mg/dL). No indication of Gestational Diabetes. Placental vascular compliance fully satisfactory.',
        status: 'Awaiting Doctor Signature'
      };
      setScans([newScan, ...scans]);
      toast.success('Lab scan report analyzed by Medcare-AI!', { icon: '🧬' });
    }, 2000);
  };

  // AI Chatbot response generator
  const handleChatSubmit = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg = { text: chatInput, sender: 'user' };
    setChatMessages(prev => [...prev, userMsg]);
    setChatInput('');
    setBotTyping(true);

    setTimeout(() => {
      const normalizedInput = chatInput.toLowerCase();
      let matchedAns = "I'm not fully sure about that medical clinical aspect. It is always safest to check in with your doctor. Can you rephrase or ask about morning sickness, nutrition, or trimester warning signs?";
      
      for (const item of CHATBOT_KB) {
        if (item.keywords.some(k => normalizedInput.includes(k))) {
          matchedAns = item.answer;
          break;
        }
      }

      setChatMessages(prev => [...prev, { text: matchedAns, sender: 'ai' }]);
      setBotTyping(false);
    }, 1000);
  };

  // Post Delivery timers
  const toggleFeedTimer = () => {
    if (feedingTimer.active) {
      const minutes = Math.floor(feedingTimer.seconds / 60);
      const newFeed = {
        id: crypto.randomUUID(),
        type: feedingTimer.type,
        time: new Date().toLocaleTimeString(),
        duration: `${minutes}m ${feedingTimer.seconds % 60}s`,
        date: new Date().toISOString().split('T')[0]
      };
      setFeedLogs([newFeed, ...feedLogs]);
      setFeedingTimer({ active: false, type: 'Breast', seconds: 0 });
      toast.success('Feeding session saved!');
    } else {
      setFeedingTimer(prev => ({ ...prev, active: true }));
    }
  };

  // Calculate Pregnancy Progress parameters
  const getPregnancyWeekInfo = () => {
    if (!registration) return { currentWeeks: 0, currentTrimester: 1, daysRemaining: 280, progressPct: 0 };
    const lmp = new Date(registration.last_period_date);
    const edd = new Date(registration.edd);
    const today = new Date();
    
    const diffTime = today - lmp;
    const currentWeeks = Math.max(1, Math.min(40, Math.floor(diffTime / (7 * 24 * 60 * 60 * 1000))));
    const daysRemaining = Math.max(0, Math.floor((edd - today) / (24 * 60 * 60 * 1000)));
    const progressPct = Math.min(100, Math.floor((currentWeeks / 40) * 100));

    let currentTrimester = 1;
    if (currentWeeks > 12 && currentWeeks <= 26) currentTrimester = 2;
    if (currentWeeks > 26) currentTrimester = 3;

    return { currentWeeks, currentTrimester, daysRemaining, progressPct };
  };

  const { currentWeeks, currentTrimester, daysRemaining, progressPct } = getPregnancyWeekInfo();

  // Sync selected journey week with current gestational week on initial load
  useEffect(() => {
    if (currentWeeks && selectedJourneyWeek === null) {
      setSelectedJourneyWeek(currentWeeks);
    }
  }, [currentWeeks, selectedJourneyWeek]);

  // Find baby fruit comparison details dynamically based on selected journey week
  const getGrowthDetails = (targetWeek) => {
    const week = targetWeek || currentWeeks || 4;
    const matchedWeek = Object.keys(BABY_GROWTH_DATA)
      .map(Number)
      .sort((a,b) => b - a)
      .find(w => w <= week) || 4;
    return BABY_GROWTH_DATA[matchedWeek];
  };
  
  const babyInfo = getGrowthDetails(selectedJourneyWeek);

  // Printable digital pregnancy passport QR Code / PDF Generator
  const generatePassportPDF = () => {
    const doc = new jsPDF();

    // Styled PDF Passport
    doc.setFillColor(26, 15, 64);
    doc.rect(0, 0, 210, 50, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.text('MEDCARE HOSPITAL SERENITY PASSPORT', 15, 25);
    doc.setFontSize(10);
    doc.text('OFFICIAL MEDICAL MATERNITY DIGITAL RECORDS', 15, 38);

    doc.setTextColor(30, 30, 30);
    doc.setFontSize(14);
    doc.text('MOTHER IDENTITY & MATERNITY RECORD', 15, 65);
    
    // Details
    const tableData = [
      ['Mother Full Name', user?.user_metadata?.full_name || 'Demo Mother Profile'],
      ['Gestational Week', `Week ${currentWeeks} (${currentTrimester} Trimester)`],
      ['Estimated Delivery Date', registration?.edd || 'N/A'],
      ['Blood Group', registration?.blood_group || 'O+'],
      ['Allergies', registration?.allergies || 'None'],
      ['Emergency Medical Status', registration?.risk_level || 'Low Risk'],
      ['Emergency Contact Name', registration?.emergency_contact_name || 'N/A'],
      ['Emergency Contact Phone', registration?.emergency_contact_phone || 'N/A'],
      ['Insurance Plan No', registration?.insurance_policy_no || 'N/A']
    ];

    doc.autoTable({
      startY: 75,
      head: [['Metric', 'Details']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [124, 58, 237] }
    });

    // Medical Logs
    if (logs.length > 0) {
      doc.addPage();
      doc.setFillColor(13, 148, 136);
      doc.rect(0, 0, 210, 30, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(16);
      doc.text('CLINICAL TRACKER LOGS PROGRESSION', 15, 20);

      const logsData = logs.map(l => [
        `W${l.week_no}`,
        `${l.weight || '-'} kg`,
        `${l.bp_systolic || '-'}/${l.bp_diastolic || '-'}`,
        `${l.sugar_level || '-'} mg/dL`,
        `${l.baby_kick_count || 0} kicks`,
        l.mood || '-'
      ]);

      doc.autoTable({
        startY: 40,
        head: [['Week', 'Weight', 'Blood Pressure', 'Glucose', 'Baby Kicks', 'Mood']],
        body: logsData,
        theme: 'striped',
        headStyles: { fillColor: [13, 148, 136] }
      });
    }

    doc.save(`Medcare_Pregnancy_Passport_W${currentWeeks}.pdf`);
    toast.success('Digital Pregnancy Passport downloaded successfully!', { icon: '📄' });
  };

  // Recharts Chart configurations
  const getChartData = () => {
    if (logs.length === 0) {
      // Mock tracking points for demo aesthetics
      return [
        { week: 'W12', weight: 60, systolic: 118, diastolic: 76, sugar: 90 },
        { week: 'W16', weight: 61.5, systolic: 120, diastolic: 78, sugar: 94 },
        { week: 'W20', weight: 63, systolic: 122, diastolic: 80, sugar: 92 },
        { week: 'W24', weight: 65, systolic: 125, diastolic: 82, sugar: 95 }
      ];
    }
    return logs.map(l => ({
      week: `W${l.week_no}`,
      weight: parseFloat(l.weight) || null,
      systolic: l.bp_systolic || null,
      diastolic: l.bp_diastolic || null,
      sugar: parseFloat(l.sugar_level) || null
    }));
  };

  const chartData = getChartData();

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 rounded-full border-4 border-violet-500 border-t-transparent animate-spin mb-4"></div>
        <p className="text-slate-500 font-bold animate-pulse">Loading Serenity Maternity Portal...</p>
      </div>
    );
  }

  // ══════════════════════════════════════════════
  // FAMILY PORTAL: RENDER PATIENT SELECTOR IF NEEDED
  // ══════════════════════════════════════════════
  if (isFamilyView && linkedPatients.length > 0 && !selectedPatient) {
    return (
      <div className="max-w-4xl mx-auto p-4 py-8">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-3xl bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center mx-auto text-violet-600 mb-4 animate-bounce">
            <Baby size={32} />
          </div>
          <BlurText
            text="Maternity Monitoring Hub"
            trigger="load"
            animateBy="words"
            delay={45}
            stepDuration={0.22}
            className="text-3xl font-black text-slate-900 dark:text-white justify-center"
          />
          <p className="text-slate-500 dark:text-slate-400 mt-2">Select a linked family member to monitor pregnancy progress, trackers, and medical updates.</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {linkedPatients.map(p => (
            <motion.div key={p.id} whileHover={{ scale: 1.02 }} className="glass-card cursor-pointer" onClick={() => setSelectedPatient(p.id)}>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-violet-500 to-teal-500 text-white flex items-center justify-center font-bold text-lg shadow-lg">
                  {p.full_name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-black text-slate-800 dark:text-white truncate">{p.full_name}</h3>
                  <p className="text-xs text-slate-400">Patient Relationship: Linked Member</p>
                </div>
                <div className="px-3 py-1.5 rounded-xl bg-violet-50 dark:bg-violet-950 text-violet-600 text-xs font-bold flex items-center gap-1 border border-violet-100">
                  <Eye size={12} /> Monitor
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    );
  }

  // ══════════════════════════════════════════════
  // ONBOARDING REGISTRATION SCREEN (IF NOT REGISTERED)
  // ══════════════════════════════════════════════
  if (!registered) {
    return (
      <div className="max-w-3xl mx-auto p-4 py-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card">
          <div className="flex items-center gap-3 border-b border-slate-100 dark:border-violet-900/30 pb-4 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center text-violet-600 shrink-0">
              <Baby size={24} />
            </div>
            <div>
              <BlurText
                text="Maternity & Pregnancy Registration"
                trigger="load"
                animateBy="words"
                delay={45}
                stepDuration={0.22}
                className="text-2xl font-black text-slate-900 dark:text-white"
              />
              <p className="text-sm text-slate-500 dark:text-slate-400">Enter your clinical parameters to unlock clinical timeline trackers and pregnancy passport access.</p>
            </div>
          </div>

          {isFamilyView ? (
            <div className="text-center py-8">
              <ShieldAlert size={48} className="mx-auto text-amber-500 mb-4 animate-pulse" />
              <p className="text-slate-600 dark:text-slate-300 font-bold">This family member is not registered for Maternity Care tracking.</p>
              <p className="text-sm text-slate-400 mt-2">Only the Patient can complete registration. Contact them to set up their pregnancy tracking parameters.</p>
            </div>
          ) : (
            <form onSubmit={handleRegister} className="space-y-6">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="input-label">Last Menstrual Period (LMP) Date *</label>
                  <input 
                    type="date" 
                    className="input-field" 
                    value={regForm.last_period_date} 
                    onChange={e => setRegForm({ ...regForm, last_period_date: e.target.value })} 
                    required 
                  />
                  <p className="text-[11px] text-slate-400">Used to automatically calculate your Estimated Delivery Date (EDD).</p>
                </div>

                <div className="space-y-2">
                  <label className="input-label">Blood Group *</label>
                  <select 
                    className="input-field" 
                    value={regForm.blood_group} 
                    onChange={e => setRegForm({ ...regForm, blood_group: e.target.value })}
                  >
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="input-label">Previous Pregnancies count</label>
                  <input 
                    type="number" 
                    min="0" 
                    className="input-field" 
                    value={regForm.previous_pregnancies} 
                    onChange={e => setRegForm({ ...regForm, previous_pregnancies: e.target.value })} 
                  />
                </div>

                <div className="space-y-2">
                  <label className="input-label">Assign Obstetrician (OB/GYN) *</label>
                  <select 
                    className="input-field" 
                    value={regForm.assigned_doctor_id} 
                    onChange={e => setRegForm({ ...regForm, assigned_doctor_id: e.target.value })}
                    required
                  >
                    <option value="">-- Choose OB/GYN Specialist --</option>
                    {doctorsList.map(doc => (
                      <option key={doc.id} value={doc.id}>
                        Dr. {doc.profiles?.full_name} ({doc.specialty})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-4 border-t border-slate-100 dark:border-violet-900/30 pt-4 mt-4">
                <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-1.5"><ShieldAlert size={16} className="text-violet-600" /> Emergency & Contact Info</h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="input-label">Husband/Family Member Name</label>
                    <input 
                      type="text" 
                      className="input-field" 
                      placeholder="Full Name" 
                      value={regForm.husband_name} 
                      onChange={e => setRegForm({ ...regForm, husband_name: e.target.value })} 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="input-label">Husband/Family Phone</label>
                    <input 
                      type="text" 
                      className="input-field" 
                      placeholder="Phone Number" 
                      value={regForm.husband_phone} 
                      onChange={e => setRegForm({ ...regForm, husband_phone: e.target.value })} 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="input-label">Emergency Contact Name</label>
                    <input 
                      type="text" 
                      className="input-field" 
                      placeholder="Contact Name" 
                      value={regForm.emergency_contact_name} 
                      onChange={e => setRegForm({ ...regForm, emergency_contact_name: e.target.value })} 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="input-label">Emergency Contact Phone</label>
                    <input 
                      type="text" 
                      className="input-field" 
                      placeholder="Contact Phone" 
                      value={regForm.emergency_contact_phone} 
                      onChange={e => setRegForm({ ...regForm, emergency_contact_phone: e.target.value })} 
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4 border-t border-slate-100 dark:border-violet-900/30 pt-4 mt-4">
                <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-1.5"><ClipboardList size={16} className="text-violet-600" /> Health Conditions & Insurance</h3>
                <div className="space-y-3">
                  <div className="space-y-2">
                    <label className="input-label">Allergies (e.g. penicillin, dust)</label>
                    <input 
                      type="text" 
                      className="input-field" 
                      placeholder="Allergies details" 
                      value={regForm.allergies} 
                      onChange={e => setRegForm({ ...regForm, allergies: e.target.value })} 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="input-label">Existing Medical Conditions (e.g. Asthma, Thyroid, Hypertension)</label>
                    <input 
                      type="text" 
                      className="input-field" 
                      placeholder="Medical history" 
                      value={regForm.medical_conditions} 
                      onChange={e => setRegForm({ ...regForm, medical_conditions: e.target.value })} 
                    />
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="input-label">Insurance Provider</label>
                      <input 
                        type="text" 
                        className="input-field" 
                        placeholder="Insurance Provider" 
                        value={regForm.insurance_provider} 
                        onChange={e => setRegForm({ ...regForm, insurance_provider: e.target.value })} 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="input-label">Insurance Policy Number</label>
                      <input 
                        type="text" 
                        className="input-field" 
                        placeholder="Policy No" 
                        value={regForm.insurance_policy_no} 
                        onChange={e => setRegForm({ ...regForm, insurance_policy_no: e.target.value })} 
                      />
                    </div>
                  </div>
                </div>
              </div>

              <motion.button 
                whileHover={{ scale: 1.01 }} 
                whileTap={{ scale: 0.99 }} 
                type="submit" 
                className="btn-primary w-full py-3.5 font-bold uppercase tracking-wider shadow-lg flex items-center justify-center gap-2"
                style={{ background: 'linear-gradient(135deg, #7c3aed, #0d9488)' }}
              >
                <Baby size={18} /> Initialize Pregnancy Module & Timeline
              </motion.button>
            </form>
          )}
        </motion.div>
      </div>
    );
  }

  // ══════════════════════════════════════════════
  // MAIN PREGNANCY CARE DASHBOARD HUB
  // ══════════════════════════════════════════════
  return (
    <div className="max-w-7xl mx-auto p-4 space-y-6">
      
      {/* Title Header with gradient backblur */}
      <ModuleReveal delay={0.04}>
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-gradient-to-tr from-violet-600/90 to-teal-600/90 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-bold uppercase tracking-widest text-teal-100">
            <Sparkles size={11} /> <ShinyText text="Serenity Medical Suite" speed={3} color="#ccfbf1" shineColor="#ffffff" />
          </div>
          <BlurText
            text="Pregnancy & Maternity Hub"
            trigger="load"
            animateBy="words"
            delay={50}
            stepDuration={0.22}
            className="text-3xl sm:text-4xl font-black tracking-tight text-white"
          />
          <p className="text-teal-50 dark:text-teal-100 text-sm max-w-xl">
            {isFamilyView ? `You are currently monitoring ${registration?.husband_name ? 'your wife' : 'linked family member'}'s pregnancy journey.` : 'Track your baby\'s weekly metrics, synchronize wearables, schedule vitamins, and consult OB/GYN instantly.'}
          </p>
        </div>

        {/* Dynamic Selector for Family View */}
        {isFamilyView && linkedPatients.length > 1 && (
          <div className="relative z-10 shrink-0 bg-white/10 backdrop-blur-md border border-white/20 p-3 rounded-2xl">
            <label className="text-xs font-black uppercase text-teal-100 block mb-1">Switch Patient</label>
            <select 
              value={selectedPatient} 
              onChange={e => setSelectedPatient(e.target.value)}
              className="bg-slate-900/60 border border-slate-700/50 rounded-xl px-3 py-1.5 text-white font-bold text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
            >
              {linkedPatients.map(p => (
                <option key={p.id} value={p.id} className="bg-slate-900 text-white">{p.full_name}</option>
              ))}
            </select>
          </div>
        )}

        <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none transform translate-y-6 translate-x-6">
          <Baby size={280} />
        </div>
      </div>
      </ModuleReveal>

      {/* Tabs list (violet/teal capsule pills style) */}
      <div className="flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
        {[
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'tracker', label: 'Vitals & Wearables', icon: Activity },
          { id: 'diet', label: 'Diet & Reminders', icon: Coffee },
          { id: 'reports', label: 'Lab Reports & Scans', icon: ClipboardList },
          { id: 'delivery', label: 'Maternity Planning', icon: Calendar },
          { id: 'extras', label: 'AI Chatbot & Extra Tools', icon: Sparkles }
        ].map(t => (
          <button 
            key={t.id} 
            onClick={() => setActiveTab(t.id)} 
            className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-black uppercase tracking-wider shrink-0 transition-all border ${
              activeTab === t.id 
                ? 'bg-violet-600 text-white border-violet-600 shadow-md shadow-violet-500/10' 
                : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200/60 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <t.icon size={13} /> {t.label}
          </button>
        ))}
      </div>

      {/* Tab Panels */}
      <AnimatePresence mode="wait">
        <motion.div 
          key={activeTab} 
          initial={{ opacity: 0, y: 10 }} 
          animate={{ opacity: 1, y: 0 }} 
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.15 }}
          className="space-y-6"
        >
          
          {/* TAB 1: DASHBOARD OVERVIEW */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              
              {/* Interactive developmental timeline */}
              <div className="glass-card p-6 space-y-4">
                <div className="flex justify-between items-center flex-wrap gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div>
                    <h3 className="text-sm font-black text-slate-800 dark:text-white flex items-center gap-1.5">
                      <Sparkles size={15} className="text-violet-650 animate-pulse" /> Interactive Developmental Timeline
                    </h3>
                    <p className="text-[10px] text-slate-450 mt-0.5">Click any milestone week below to preview baby size, features, and clinical insights.</p>
                  </div>
                  <button 
                    onClick={() => setSelectedJourneyWeek(currentWeeks)}
                    className="px-3 py-1 bg-violet-50 dark:bg-violet-950/40 text-violet-650 dark:text-violet-400 text-[10px] font-black uppercase rounded-lg border border-violet-100 dark:border-violet-900/20"
                  >
                    Reset to Current (W{currentWeeks})
                  </button>
                </div>

                <div className="py-4">
                  {/* Timeline wrapper */}
                  <div className="relative flex justify-between items-center w-full px-2">
                    <div className="absolute top-1/2 left-0 right-0 h-1 bg-slate-100 dark:bg-slate-800/80 -translate-y-1/2 rounded-full z-0"></div>
                    <div 
                      className="absolute top-1/2 left-0 h-1 bg-gradient-to-r from-violet-500 to-teal-500 -translate-y-1/2 rounded-full z-0 transition-all duration-300"
                      style={{ width: `${Math.min(100, Math.max(0, ((selectedJourneyWeek - 4) / (40 - 4)) * 100))}%` }}
                    ></div>

                    {[4, 8, 12, 16, 20, 24, 28, 32, 36, 40].map((wk) => {
                      const isActive = selectedJourneyWeek === wk;
                      const isPast = currentWeeks >= wk;
                      return (
                        <button
                          key={wk}
                          onClick={() => setSelectedJourneyWeek(wk)}
                          className={`relative z-10 w-9 h-9 rounded-full flex items-center justify-center text-xs font-black transition-all ${
                            isActive
                              ? 'bg-violet-600 text-white shadow-lg ring-4 ring-violet-200 dark:ring-violet-900/50 scale-110'
                              : isPast
                              ? 'bg-teal-500 text-white hover:scale-105'
                              : 'bg-white dark:bg-slate-900 text-slate-400 border-2 border-slate-200 dark:border-slate-800 hover:border-violet-400 hover:text-slate-700'
                          }`}
                        >
                          W{wk}
                          {wk === currentWeeks && (
                            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-white dark:border-slate-900 animate-ping"></span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Main metrics section */}
              <div className="grid lg:grid-cols-3 gap-6">
                
                {/* Mother Progress circular card */}
                <div className="glass-card flex flex-col items-center justify-between p-6 lg:col-span-1">
                  <div className="w-full flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                    <h3 className="text-sm font-black text-slate-800 dark:text-white flex items-center gap-1.5"><Heart size={15} className="text-rose-500 animate-pulse" /> Pregnancy Journey</h3>
                    <span className="text-[10px] font-black text-violet-600 uppercase bg-violet-50 dark:bg-violet-950/40 px-2 py-0.5 rounded-full border border-violet-100 dark:border-violet-900/20">Active Stage</span>
                  </div>
                  
                  {/* Circular Progress SVG */}
                  <div className="relative w-44 h-44 flex items-center justify-center my-4">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle cx="88" cy="88" r="76" className="stroke-slate-100 dark:stroke-slate-800" strokeWidth="10" fill="transparent" />
                      <circle 
                        cx="88" 
                        cy="88" 
                        r="76" 
                        className="stroke-violet-600 transition-all duration-700" 
                        strokeWidth="10" 
                        fill="transparent" 
                        strokeDasharray={477} 
                        strokeDashoffset={477 - (477 * progressPct) / 100} 
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center">
                      <span className="text-4xl font-black text-slate-800 dark:text-white">W{currentWeeks}</span>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Trimester {currentTrimester}</span>
                      <span className="text-[11px] font-black text-teal-650 dark:text-teal-400 mt-0.5">{progressPct}% Complete</span>
                    </div>
                  </div>

                  <div className="w-full text-center space-y-3">
                    <div className="bg-slate-50 dark:bg-slate-900/40 p-3 rounded-2xl border border-slate-100 dark:border-slate-800">
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Estimated Delivery Date (EDD)</p>
                      <p className="text-sm font-black text-violet-600 dark:text-violet-405 mt-0.5">{registration?.edd ? new Date(registration.edd).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' }) : 'Not Scheduled'}</p>
                    </div>
                    <div className="w-full py-2 bg-gradient-to-r from-violet-500/10 to-teal-500/10 border border-violet-100 dark:border-violet-900/30 rounded-xl text-violet-600 dark:text-violet-400 text-xs font-black">
                      ⏳ {daysRemaining} days until birth
                    </div>
                  </div>
                </div>

                {/* Growth and development detail card */}
                <div className="glass-card lg:col-span-2 p-6 flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-4 flex-wrap border-b border-slate-100 dark:border-slate-850 pb-3">
                      <div className="space-y-0.5">
                        <span className="text-[10px] font-black uppercase tracking-widest text-teal-600 bg-teal-50 dark:bg-teal-950/40 px-2.5 py-1 rounded-md">🧬 Weekly Spotlight</span>
                        <h3 className="text-xl font-black text-slate-800 dark:text-white mt-1">
                          Baby Size: {babyInfo?.name} {babyInfo?.fruit}
                        </h3>
                      </div>
                      <span className="px-3 py-1 bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400 font-black rounded-lg text-xs uppercase tracking-wider">
                        Week {selectedJourneyWeek} Focus
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-slate-50 dark:bg-slate-900/50 p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800">
                        <span className="text-[9px] text-slate-400 font-black uppercase tracking-widest block mb-0.5">Est. Length</span>
                        <p className="text-base font-black text-slate-800 dark:text-white">{babyInfo?.size}</p>
                        <p className="text-[9px] text-slate-400">Head-to-heel baseline</p>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-900/50 p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800">
                        <span className="text-[9px] text-slate-400 font-black uppercase tracking-widest block mb-0.5">Est. Weight</span>
                        <p className="text-base font-black text-slate-800 dark:text-white">{babyInfo?.weight}</p>
                        <p className="text-[9px] text-slate-400">Growth indicator</p>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-900/50 p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800">
                        <span className="text-[9px] text-slate-400 font-black uppercase tracking-widest block mb-0.5">Trimester Phase</span>
                        <p className="text-base font-black text-teal-600 dark:text-teal-400">Phase {selectedJourneyWeek > 26 ? '3' : selectedJourneyWeek > 12 ? '2' : '1'}</p>
                        <p className="text-[9px] text-slate-400">Developmental trimester</p>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100/50 dark:border-violet-900/20">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 leading-relaxed italic">
                        "{babyInfo?.desc}"
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                        {babyInfo?.details}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 dark:border-slate-850 pt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <span className="text-slate-400">Currently selected week: <strong className="text-slate-800 dark:text-white">Week {selectedJourneyWeek}</strong></span>
                    {selectedJourneyWeek !== currentWeeks && (
                      <button 
                        onClick={() => setSelectedJourneyWeek(currentWeeks)} 
                        className="text-violet-600 hover:text-violet-700 font-bold underline"
                      >
                        Return to current tracking week
                      </button>
                    )}
                  </div>
                </div>

              </div>

              {/* Maternal Health Vitals & emergency overview */}
              <div className="glass-card p-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-500">Maternal Risk Assessment:</span>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-black uppercase ${
                      registration?.risk_level === 'High' 
                        ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600' 
                        : registration?.risk_level === 'Medium' 
                        ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-600' 
                        : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600'
                    }`}>
                      {registration?.risk_level || 'Low'} Risk
                    </span>
                  </div>
                  {!isFamilyView && (
                    <button 
                      onClick={triggerMaternitySOS}
                      className="btn-danger flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider shrink-0 bg-rose-600 hover:bg-rose-700 text-white"
                    >
                      <ShieldAlert size={14} /> Trigger Emergency SOS
                    </button>
                  )}
                </div>
              </div>

              {/* Dynamic Interactive Utility Widgets */}
              <div className="grid md:grid-cols-3 gap-6">
                
                {/* Hydration Tracker */}
                <div className="glass-card flex flex-col justify-between p-6">
                  <div className="space-y-1">
                    <span className="text-[9px] font-black text-teal-650 bg-teal-50 dark:bg-teal-950/40 px-2 py-0.5 rounded-full uppercase tracking-wider">Hydration Hub</span>
                    <h4 className="font-black text-slate-850 dark:text-white text-sm flex items-center gap-1">💧 Water Consumption</h4>
                    <p className="text-[10px] text-slate-400 leading-normal">Consume at least 2.5L daily for stable amniotic volume and metabolic health.</p>
                  </div>

                  <div className="my-5 space-y-3">
                    <div className="flex items-end justify-between">
                      <div>
                        <span className="text-2xl font-black text-slate-800 dark:text-white">{waterCount * 250}</span>
                        <span className="text-xs text-slate-400 font-semibold ml-1">/ 2500 ml</span>
                      </div>
                      <span className="text-[10px] font-bold text-teal-650 bg-teal-50 dark:bg-teal-950/40 px-2 py-0.5 rounded-lg">
                        {Math.min(100, Math.floor((waterCount * 250 / 2500) * 100))}% Target
                      </span>
                    </div>

                    <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
                      <div 
                        className="bg-gradient-to-r from-cyan-400 to-teal-500 transition-all duration-300 rounded-full"
                        style={{ width: `${Math.min(100, (waterCount * 250 / 2500) * 100)}%` }}
                      ></div>
                    </div>

                    <div className="flex justify-between gap-1 mt-2">
                      {Array.from({ length: 10 }).map((_, i) => (
                        <span 
                          key={i} 
                          className={`text-[13px] transition-all transform hover:scale-125 cursor-pointer ${
                            i < waterCount ? 'opacity-100 saturate-100 scale-110' : 'opacity-25 dark:opacity-10 grayscale'
                          }`}
                          onClick={() => {
                            setWaterCount(i + 1);
                            toast.success(`Hydration updated to ${(i + 1) * 250}ml!`, { icon: '💧' });
                          }}
                        >
                          💧
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button 
                      onClick={() => {
                        if (waterCount >= 10) {
                          toast.success('🎉 Goal reached! Superb hydration levels.', { icon: '🏆' });
                          return;
                        }
                        setWaterCount(prev => prev + 1);
                        toast.success('Added 250ml glass!', { icon: '💧' });
                      }}
                      className="flex-1 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl font-black text-[10px] uppercase tracking-wider transition-colors shadow"
                    >
                      + Add 250ml Glass
                    </button>
                    <button 
                      onClick={() => {
                        setWaterCount(0);
                        toast.success('Hydration log reset');
                      }}
                      className="px-2.5 border border-slate-200 dark:border-slate-800 text-slate-400 hover:text-slate-600 rounded-xl transition-colors text-xs font-bold"
                    >
                      Reset
                    </button>
                  </div>
                </div>

                {/* Baby Kick counter widget */}
                <div className="glass-card flex flex-col justify-between p-6">
                  <div className="space-y-1">
                    <span className="text-[9px] font-black text-rose-600 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-full uppercase tracking-wider">Fetal Movements</span>
                    <h4 className="font-black text-slate-850 dark:text-white text-sm flex items-center gap-1">🦶 Live Fetal Kick Tracker</h4>
                    <p className="text-[10px] text-slate-400 leading-normal">Fetal kick counting is critical in Trimesters 2 & 3 to ensure proper clinical fetal wellbeing.</p>
                  </div>

                  <div className="my-4 p-3 bg-slate-50 dark:bg-slate-900/40 rounded-2xl border border-slate-100 dark:border-slate-800 text-center">
                    {kickSessionActive ? (
                      <div className="space-y-1">
                        <span className="text-3xl font-black text-rose-650 animate-pulse">{kickCount}</span>
                        <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Kicks count in active timer</p>
                        <button 
                          onClick={handleSaveKickSession}
                          className="mt-2.5 px-3 py-1 bg-emerald-600 text-white font-bold rounded-lg text-[9px] uppercase tracking-wider hover:bg-emerald-700"
                        >
                          Save & Log Count
                        </button>
                      </div>
                    ) : (
                      <div className="py-2 space-y-0.5">
                        <p className="text-xs font-bold text-slate-655 dark:text-slate-400">No active tracking session</p>
                        <p className="text-[9px] text-slate-400">Tap below to count baby movements</p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <button 
                      onClick={handleRecordKick}
                      className={`w-full py-2 rounded-xl font-black text-[10px] uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 shadow ${
                        kickSessionActive 
                          ? 'bg-rose-600 text-white hover:bg-rose-700 animate-pulse' 
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700'
                      }`}
                    >
                      <Plus size={11} /> {kickSessionActive ? 'Log Kick 🦶' : 'Start Counting Session'}
                    </button>

                    {kickHistory.length > 0 ? (
                      <div className="border-t border-slate-100 dark:border-slate-800 pt-2 space-y-1">
                        <p className="text-[8px] text-slate-400 font-black uppercase tracking-wider">Recent log</p>
                        <div className="flex justify-between items-center text-[10px] text-slate-500">
                          <span>⏱️ {kickHistory[0].timestamp}</span>
                          <span className="font-black text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-md">🦶 {kickHistory[0].kicks} Kicks</span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-[9px] text-slate-400 text-center italic mt-1">No kick sessions logged</p>
                    )}
                  </div>
                </div>

                {/* Obstetric support care block */}
                <div className="glass-card flex flex-col justify-between p-6">
                  <div className="space-y-1">
                    <span className="text-[9px] font-black text-violet-650 bg-violet-50 dark:bg-violet-950/40 px-2 py-0.5 rounded-full uppercase tracking-wider">Maternity Unit</span>
                    <h4 className="font-black text-slate-850 dark:text-white text-sm flex items-center gap-1"><User size={14} className="text-violet-600" /> Medical Obstetrician</h4>
                    <p className="text-[10px] text-slate-400 leading-normal">Schedule followups or video consults with your medical pregnancy expert.</p>
                  </div>

                  <div className="my-4 flex items-center gap-3 bg-slate-50 dark:bg-slate-900/40 p-3 rounded-2xl border border-slate-100 dark:border-slate-800">
                    <div className="w-9 h-9 rounded-xl bg-violet-100 flex items-center justify-center font-bold text-violet-600 text-sm shrink-0">
                      OB
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-black text-slate-800 dark:text-white truncate">Dr. Sarah Jenkins</p>
                      <p className="text-[9px] text-slate-400 truncate">Obstetrician Specialist (Cardio-Maternity)</p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[9px]">
                      <span className="text-slate-400">Clinic Hours:</span>
                      <span className="font-bold text-slate-700 dark:text-slate-350">Mon-Fri (09:00 - 15:00)</span>
                    </div>
                    <div className="flex justify-between text-[9px] border-b border-slate-100 dark:border-slate-800 pb-1.5">
                      <span className="text-slate-400">Emergency Call:</span>
                      <span className="font-bold text-violet-605">+1 (800) 555-OBGYN</span>
                    </div>

                    {!isFamilyView ? (
                      <button 
                        onClick={() => navigate('/dashboard/appointments')} 
                        className="w-full py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1 shadow"
                      >
                        <Calendar size={11} /> Schedule Consultation
                      </button>
                    ) : (
                      <a 
                        href="tel:+18005556249"
                        className="w-full py-2 border border-violet-200 hover:bg-violet-50 text-violet-650 dark:text-violet-400 rounded-xl font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1 text-center"
                      >
                        📞 Emergency Dial Care
                      </a>
                    )}
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TAB 2: DAILY TRACKER & WEARABLE SYNC */}
          {activeTab === 'tracker' && (
            <div className="grid lg:grid-cols-3 gap-6">
              
              {/* Input Symptoms and vitals logger */}
              {!isFamilyView && (
                <div className="glass-card lg:col-span-1 space-y-6">
                  <div>
                    <h3 className="text-lg font-black text-slate-800 dark:text-white flex items-center gap-1.5"><Activity size={16} className="text-violet-600" /> Log Clinical Vitals</h3>
                    <p className="text-xs text-slate-400 mt-1">Upload weekly parameters to dynamically re-evaluate maternal status and health graphs.</p>
                  </div>

                  {/* Wearable smartwatch Sync Card */}
                  <div className="relative overflow-hidden p-4 rounded-2xl bg-gradient-to-tr from-violet-500/10 to-teal-500/10 border border-violet-200/50 dark:border-violet-900/30 flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-xs font-black text-slate-800 dark:text-white flex items-center gap-1"><Volume2 size={13} className="text-violet-600" /> Wearable Vitals Sync</p>
                      <p className="text-[10px] text-slate-400">Apple Watch, Fitbit, or Garmin health trackers.</p>
                    </div>
                    <button 
                      onClick={handleWatchSync} 
                      disabled={syncing}
                      className="btn-primary py-1.5 px-3 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shrink-0 bg-violet-600 text-white disabled:opacity-50"
                    >
                      {syncing ? <RefreshCw className="animate-spin" size={11} /> : <Volume2 size={11} />}
                      {syncing ? 'Syncing...' : 'Sync Now'}
                    </button>
                  </div>

                  <form onSubmit={handleAddLog} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="input-label">Week No</label>
                        <input 
                          type="number" 
                          className="input-field" 
                          value={logForm.week_no} 
                          onChange={e => setLogForm({ ...logForm, week_no: e.target.value })} 
                          min="1" max="42" 
                          required 
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="input-label">Weight (kg)</label>
                        <input 
                          type="number" 
                          step="0.1" 
                          className="input-field" 
                          placeholder="e.g. 62.4" 
                          value={logForm.weight} 
                          onChange={e => setLogForm({ ...logForm, weight: e.target.value })} 
                          required 
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="input-label">BP Systolic</label>
                        <input 
                          type="number" 
                          className="input-field" 
                          value={logForm.bp_systolic} 
                          onChange={e => setLogForm({ ...logForm, bp_systolic: e.target.value })} 
                          required 
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="input-label">BP Diastolic</label>
                        <input 
                          type="number" 
                          className="input-field" 
                          value={logForm.bp_diastolic} 
                          onChange={e => setLogForm({ ...logForm, bp_diastolic: e.target.value })} 
                          required 
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="input-label">Fasting Glucose (mg/dL)</label>
                        <input 
                          type="number" 
                          className="input-field" 
                          value={logForm.sugar_level} 
                          onChange={e => setLogForm({ ...logForm, sugar_level: e.target.value })} 
                          required 
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="input-label">Baby Kick Count</label>
                        <input 
                          type="number" 
                          className="input-field" 
                          placeholder="kicks per hour" 
                          value={logForm.baby_kick_count || ''} 
                          onChange={e => setLogForm({ ...logForm, baby_kick_count: e.target.value })} 
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="input-label">Select Mood</label>
                      <select 
                        className="input-field" 
                        value={logForm.mood} 
                        onChange={e => setLogForm({ ...logForm, mood: e.target.value })}
                      >
                        {['😊 Happy', '😴 Tired', '🥺 Emotional', '🤢 Nauseous', '😤 Irritable'].map(m => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>

                    {/* Symptoms selection list */}
                    <div className="space-y-2">
                      <label className="input-label">Select Active Symptoms</label>
                      <div className="grid grid-cols-2 gap-2">
                        {['Nausea', 'Severe Headache', 'Dizziness', 'Severe Swelling', 'Bleeding', 'Back Pain', 'Heartburn', 'Severe Pain'].map(symp => {
                          const isSelected = logForm.symptoms.includes(symp);
                          return (
                            <button
                              key={symp}
                              type="button"
                              onClick={() => {
                                if (isSelected) {
                                  setLogForm({ ...logForm, symptoms: logForm.symptoms.filter(s => s !== symp) });
                                } else {
                                  setLogForm({ ...logForm, symptoms: [...logForm.symptoms, symp] });
                                }
                              }}
                              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all text-left ${
                                isSelected 
                                  ? symp === 'Bleeding' || symp === 'Severe Pain' || symp === 'Severe Headache'
                                    ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 border-rose-500'
                                    : 'bg-violet-50 dark:bg-violet-950/40 text-violet-600 border-violet-500'
                                  : 'bg-white dark:bg-slate-900 border-slate-200/60 dark:border-slate-800 text-slate-500'
                              }`}
                            >
                              <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${isSelected ? 'border-transparent bg-violet-600 text-white' : 'border-slate-300'}`}>
                                {isSelected && <Check size={8} strokeWidth={3} />}
                              </div>
                              <span className="truncate">{symp}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="input-label">Clinical Diary / Notes</label>
                      <textarea 
                        rows="2" 
                        className="input-field" 
                        placeholder="Log baby kicks, food cravings, sleep hours..." 
                        value={logForm.notes} 
                        onChange={e => setLogForm({ ...logForm, notes: e.target.value })}
                      />
                    </div>

                    <button 
                      type="submit" 
                      className="w-full btn-primary py-2.5 font-bold uppercase tracking-wider bg-violet-600 text-white hover:bg-violet-700 shadow"
                    >
                      Log Clinical Parameters
                    </button>
                  </form>
                </div>
              )}

              {/* Vitals charts and Wearables details */}
              <div className={`glass-card space-y-6 ${isFamilyView ? 'lg:col-span-3' : 'lg:col-span-2'}`}>
                
                {/* Wearable live updates */}
                {smartwatchSynced && (
                  <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="p-4 rounded-3xl bg-slate-900 text-white border border-slate-800 shadow-xl space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></div>
                        <p className="text-xs font-black uppercase tracking-widest text-slate-300">Live Wearable Sync Active</p>
                      </div>
                      <span className="text-[10px] text-slate-500 font-bold">Updated just now</span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div className="space-y-1">
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Heart Rate</span>
                        <p className="text-xl font-black text-rose-500 flex items-center gap-1">♥️ {watchData.heartRate} <span className="text-[10px] text-slate-400">bpm</span></p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Daily Steps</span>
                        <p className="text-xl font-black text-teal-400">🏃 {watchData.steps} <span className="text-[10px] text-slate-400">steps</span></p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Fetal Sleep</span>
                        <p className="text-xl font-black text-violet-400">🌙 {watchData.sleep} <span className="text-[10px] text-slate-400">hrs</span></p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Hydration</span>
                        <p className="text-xl font-black text-blue-400">💧 {watchData.hydration} <span className="text-[10px] text-slate-400">L</span></p>
                      </div>
                    </div>
                  </motion.div>
                )}

                <div className="space-y-2">
                  <h3 className="text-lg font-black text-slate-800 dark:text-white flex items-center gap-1.5"><HeartPulse size={16} className="text-violet-600" /> Medical Vitals Analytics</h3>
                  <p className="text-xs text-slate-400">Fetal progress tracking plotted dynamically from clinic and smart wearable syncs.</p>
                </div>

                {/* Recharts Analytics Area Chart */}
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="weightGrad" cx="0" cy="0" r="1" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.0}/>
                        </linearGradient>
                        <linearGradient id="sugarGrad" cx="0" cy="0" r="1" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0d9488" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#0d9488" stopOpacity={0.0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-slate-100 dark:stroke-slate-800" />
                      <XAxis dataKey="week" className="text-[10px] font-bold text-slate-400" />
                      <YAxis className="text-[10px] font-bold text-slate-400" />
                      <Tooltip />
                      <Legend verticalAlign="top" height={36}/>
                      <Area type="monotone" name="Maternal Weight (kg)" dataKey="weight" stroke="#8b5cf6" strokeWidth={2.5} fillOpacity={1} fill="url(#weightGrad)" />
                      <Area type="monotone" name="Fasting Glucose (mg/dL)" dataKey="sugar" stroke="#0d9488" strokeWidth={2.5} fillOpacity={1} fill="url(#sugarGrad)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <div className="h-72 w-full pt-4 border-t border-slate-100 dark:border-violet-900/30">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-slate-100 dark:stroke-slate-800" />
                      <XAxis dataKey="week" className="text-[10px] font-bold text-slate-400" />
                      <YAxis className="text-[10px] font-bold text-slate-400" />
                      <Tooltip />
                      <Legend verticalAlign="top" height={36}/>
                      <Line type="monotone" name="BP Systolic (mmHg)" dataKey="systolic" stroke="#a855f7" strokeWidth={3} activeDot={{ r: 8 }} />
                      <Line type="monotone" name="BP Diastolic (mmHg)" dataKey="diastolic" stroke="#2dd4bf" strokeWidth={3} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: DIET & PILL REMINDER TRACKER */}
          {activeTab === 'diet' && (
            <div className="grid lg:grid-cols-3 gap-6">
              
              {/* Diet chart list */}
              <div className="glass-card lg:col-span-2 space-y-6">
                <div>
                  <h3 className="text-lg font-black text-slate-800 dark:text-white flex items-center gap-1.5"><Coffee size={16} className="text-violet-600" /> Nutritional Superfoods</h3>
                  <p className="text-xs text-slate-400 mt-1">Trimester specific nutritional recommendation based on maternal status.</p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-teal-50/50 dark:bg-teal-950/20 border border-teal-100 dark:border-teal-900/20 space-y-3">
                    <h4 className="font-bold text-teal-800 dark:text-teal-300 text-sm flex items-center gap-1">✔️ Fetal Support Superfoods</h4>
                    <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-2 list-disc pl-4">
                      <li>Spinach & Kale (rich in folic acid & iron)</li>
                      <li>Salmon (Omega-3 fatty acids for fetal brain)</li>
                      <li>Berries & Oranges (Vitamin C & antioxidant support)</li>
                      <li>Eggs & Greek Yogurt (proteins & fetal bones)</li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-2xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/20 space-y-3">
                    <h4 className="font-bold text-rose-800 dark:text-rose-300 text-sm flex items-center gap-1">❌ Prohibited Clinical Warnings</h4>
                    <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-2 list-disc pl-4">
                      <li>Raw seafood, oysters, sushi</li>
                      <li>Unpasteurized soft cheese, blue cheese</li>
                      <li>High mercury fish (swordfish, king mackerel)</li>
                      <li>Excessive caffeine (&gt;200 mg / day)</li>
                    </ul>
                  </div>
                </div>

                {/* Hydration intake logger card */}
                <div className="p-5 rounded-3xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/20 flex flex-col sm:flex-row items-center justify-between gap-6">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600">
                      💧
                    </div>
                    <div>
                      <h4 className="font-black text-slate-800 dark:text-white">Water Intake Tracker</h4>
                      <p className="text-xs text-slate-400">Aim for 2.5L daily hydration.</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-2xl font-black text-blue-600">{(waterCount * 0.25).toFixed(2)}L</p>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">{waterCount}/10 Cups</p>
                    </div>
                    {!isFamilyView && (
                      <button 
                        onClick={() => {
                          if (waterCount < 10) {
                            setWaterCount(c => c + 1);
                            toast.success('Water logged +250ml', { icon: '💧' });
                          }
                        }}
                        className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-lg shadow-lg shadow-blue-500/20"
                      >
                        +
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Medicine active reminders list */}
              <div className="glass-card space-y-6">
                <div>
                  <h3 className="text-lg font-black text-slate-800 dark:text-white flex items-center gap-1.5"><Clock size={16} className="text-violet-600" /> Prenatal Vitamins Scheduler</h3>
                  <p className="text-xs text-slate-400 mt-1">Active list of vitamins, calcium, and thyroid pills scheduled.</p>
                </div>

                {!isFamilyView && (
                  <form onSubmit={handleAddReminder} className="space-y-3 bg-slate-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/80">
                    <div className="space-y-2">
                      <input 
                        type="text" 
                        className="input-field" 
                        placeholder="Pill/Vitamin name (e.g. Folic Acid)" 
                        value={reminderForm.medicine_name} 
                        onChange={e => setReminderForm({ ...reminderForm, medicine_name: e.target.value })} 
                        required 
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input 
                        type="text" 
                        className="input-field" 
                        placeholder="Dosage (e.g. 5mg)" 
                        value={reminderForm.dosage} 
                        onChange={e => setReminderForm({ ...reminderForm, dosage: e.target.value })} 
                        required 
                      />
                      <select 
                        className="input-field" 
                        value={reminderForm.frequency} 
                        onChange={e => setReminderForm({ ...reminderForm, frequency: e.target.value })}
                      >
                        {['Once Daily', 'Twice Daily', 'Thrice Daily', 'Weekly'].map(f => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <input 
                        type="time" 
                        className="input-field flex-1" 
                        value={reminderForm.time} 
                        onChange={e => setReminderForm({ ...reminderForm, time: e.target.value })} 
                        required 
                      />
                      <button 
                        type="submit" 
                        className="btn-primary px-4 bg-violet-600 text-white font-bold shrink-0 flex items-center justify-center"
                      >
                        Add
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-3">
                  {reminders.length === 0 ? (
                    <div className="text-center py-6 text-slate-400 text-xs">
                      No active medicine reminders scheduled.
                    </div>
                  ) : (
                    reminders.map(r => (
                      <div key={r.id} className="flex items-center justify-between p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-violet-100 dark:bg-violet-900/30 text-violet-600 flex items-center justify-center font-bold text-sm shrink-0">
                            💊
                          </div>
                          <div>
                            <p className="text-xs font-black text-slate-800 dark:text-white">{r.medicine_name} ({r.dosage})</p>
                            <p className="text-[10px] text-slate-400">{r.frequency} • Scheduled at {r.time}</p>
                          </div>
                        </div>
                        {!isFamilyView && (
                          <button onClick={() => handleDeleteReminder(r.id)} className="text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950 p-2 rounded-xl">
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: MEDICAL FILES & LAB REPORTS */}
          {activeTab === 'reports' && (
            <div className="grid lg:grid-cols-3 gap-6">
              
              {/* Report Uploader Mock */}
              {!isFamilyView && (
                <div className="glass-card lg:col-span-1 space-y-6">
                  <div>
                    <h3 className="text-lg font-black text-slate-800 dark:text-white flex items-center gap-1.5"><ClipboardList size={16} className="text-violet-600" /> Upload Scan Reports</h3>
                    <p className="text-xs text-slate-400 mt-1">Upload blood and ultrasound scan reports for automated medical analysis.</p>
                  </div>

                  <form onSubmit={handleScanUpload} className="space-y-4">
                    <div className="border-2 border-dashed border-slate-200 dark:border-violet-900/30 rounded-2xl p-6 text-center hover:border-violet-500 cursor-pointer transition-colors">
                      <ClipboardList size={32} className="mx-auto text-slate-400 mb-2" />
                      <p className="text-xs font-bold text-slate-600 dark:text-slate-400">Drag & Drop report PDF or click to select</p>
                      <p className="text-[10px] text-slate-400 mt-1">Max upload size: 5MB</p>
                    </div>

                    <button 
                      type="submit" 
                      disabled={analyzingReport}
                      className="w-full btn-primary py-2.5 font-bold uppercase tracking-wider bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-50"
                    >
                      {analyzingReport ? 'AI Report Parser Analyzing...' : 'Upload and Process Report'}
                    </button>
                  </form>
                </div>
              )}

              {/* Scans files and Summaries */}
              <div className={`glass-card space-y-6 ${isFamilyView ? 'lg:col-span-3' : 'lg:col-span-2'}`}>
                <div>
                  <h3 className="text-lg font-black text-slate-800 dark:text-white flex items-center gap-1.5"><ClipboardList size={16} className="text-violet-600" /> Digital Lab & Ultrasound Records</h3>
                  <p className="text-xs text-slate-400 mt-1">Your registered medical reports with OB/GYN reviews and artificial intelligence summaries.</p>
                </div>

                <div className="space-y-4">
                  {scans.map(s => (
                    <div key={s.id} className="p-4 rounded-3xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200/50 dark:border-slate-800">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">📁</span>
                          <div>
                            <h4 className="text-sm font-black text-slate-800 dark:text-white">{s.name}</h4>
                            <p className="text-[10px] text-slate-400">Date: {s.date} • Type: {s.type}</p>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-emerald-600 border border-emerald-100 self-start sm:self-center">
                          {s.status}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-950 p-3 rounded-2xl border border-slate-100 dark:border-slate-900/50 italic leading-relaxed">
                        {s.docSummary}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: MATERNITY ROOM BOOKINGS & PLANNING */}
          {activeTab === 'delivery' && (
            <div className="grid lg:grid-cols-3 gap-6">
              
              {/* Hospital Suite booking */}
              {!isFamilyView && (
                <div className="glass-card lg:col-span-1 space-y-6">
                  <div>
                    <h3 className="text-lg font-black text-slate-800 dark:text-white flex items-center gap-1.5"><Calendar size={16} className="text-violet-600" /> Book Maternity Suite</h3>
                    <p className="text-xs text-slate-400 mt-1">Pre-reserve your premium delivery suite in advance.</p>
                  </div>

                  <form onSubmit={handleAddBooking} className="space-y-4">
                    <div className="space-y-2">
                      <label className="input-label">Select Suite Type</label>
                      <select 
                        className="input-field" 
                        value={roomForm.room_type} 
                        onChange={e => setRoomForm({ ...roomForm, room_type: e.target.value })}
                      >
                        {['Standard Suite', 'Deluxe Serenity Suite', 'VIP Maternity Suite'].map(room => (
                          <option key={room} value={room}>{room}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="input-label">Tentative Booking Date</label>
                      <input 
                        type="date" 
                        className="input-field" 
                        value={roomForm.booking_date} 
                        onChange={e => setRoomForm({ ...roomForm, booking_date: e.target.value })} 
                        required 
                      />
                    </div>

                    <button 
                      type="submit" 
                      className="w-full btn-primary py-2.5 font-bold uppercase tracking-wider bg-violet-600 text-white hover:bg-violet-700 shadow"
                    >
                      Pre-Reserve Delivery Suite
                    </button>
                  </form>
                </div>
              )}

              {/* Delivery checklists and Booked status */}
              <div className={`glass-card space-y-6 ${isFamilyView ? 'lg:col-span-3' : 'lg:col-span-2'}`}>
                
                {/* Booked room badge */}
                {roomBookings.length > 0 && (
                  <div className="p-4 rounded-3xl bg-teal-50 dark:bg-teal-950/20 border border-teal-100 dark:border-teal-900/20 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">🏨</span>
                      <div>
                        <h4 className="text-sm font-black text-slate-800 dark:text-white">Active Room Reservation</h4>
                        <p className="text-xs text-slate-400">{roomBookings[0].room_type} reserved for {new Date(roomBookings[0].booking_date).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-200">
                      Confirmed
                    </span>
                  </div>
                )}

                <div>
                  <h3 className="text-lg font-black text-slate-800 dark:text-white flex items-center gap-1.5"><Check size={16} className="text-violet-600" /> Delivery Preparation Checklist</h3>
                  <p className="text-xs text-slate-400 mt-1">Essential bags and clinical documents recommended prior to labor.</p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/80 space-y-3">
                    <h4 className="font-bold text-slate-800 dark:text-white text-sm">🎒 Hospital Bag Essentials</h4>
                    <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-2 list-none">
                      <li>⬜ Loose comfortable clothing, socks</li>
                      <li>⬜ Nursing bras & breast pads</li>
                      <li>⬜ Baby clothes, swaddle blankets</li>
                      <li>⬜ Toiletries (toothbrush, shampoo)</li>
                    </ul>
                  </div>

                  <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/80 space-y-3">
                    <h4 className="font-bold text-slate-800 dark:text-white text-sm">📁 Vital Documentation</h4>
                    <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-2 list-none">
                      <li>⬜ Maternity Medical QR Passport</li>
                      <li>⬜ Government Identification & Insurance card</li>
                      <li>⬜ Registered Birth Plan guidelines</li>
                      <li>⬜ Pre-admission registration forms</li>
                    </ul>
                  </div>
                </div>

                {/* POST DELIVERY SUB-SECTION */}
                <div className="border-t border-slate-100 dark:border-violet-900/30 pt-6 mt-6 space-y-4">
                  <div>
                    <h3 className="text-lg font-black text-slate-800 dark:text-white flex items-center gap-1.5"><Baby size={16} className="text-teal-600" /> Post-Delivery Mother & Baby Care</h3>
                    <p className="text-xs text-slate-400 mt-1">Pediatric immunization tracking and interactive baby feeding stopwatch.</p>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-6">
                    {/* Feeding Timer */}
                    <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-3xl border border-slate-100 dark:border-slate-800/80 space-y-4">
                      <h4 className="font-black text-slate-800 dark:text-white text-sm flex items-center gap-1">🍼 Newborn Feed Stopwatch</h4>
                      
                      <div className="flex gap-2 justify-center">
                        {['Breast', 'Formula', 'Pumped'].map(t => (
                          <button
                            key={t}
                            onClick={() => setFeedingTimer(prev => ({ ...prev, type: t }))}
                            className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                              feedingTimer.type === t ? 'bg-violet-600 text-white' : 'bg-white dark:bg-slate-800 text-slate-500'
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>

                      <div className="text-center py-2">
                        <span className="text-3xl font-black text-slate-800 dark:text-white">
                          {Math.floor(feedingTimer.seconds / 60).toString().padStart(2, '0')}:
                          {(feedingTimer.seconds % 60).toString().padStart(2, '0')}
                        </span>
                      </div>

                      <button
                        onClick={toggleFeedTimer}
                        className={`w-full py-2.5 rounded-xl font-bold uppercase tracking-wider text-xs flex items-center justify-center gap-1.5 ${
                          feedingTimer.active ? 'bg-rose-600 text-white' : 'bg-teal-600 text-white'
                        }`}
                      >
                        {feedingTimer.active ? 'Stop & Save Session' : 'Start Feed Timer'}
                      </button>

                      <div className="max-h-28 overflow-y-auto space-y-1.5 divide-y divide-slate-100 dark:divide-slate-800">
                        {feedLogs.length === 0 ? (
                          <p className="text-[10px] text-slate-400 text-center py-2">No feeds logged today.</p>
                        ) : (
                          feedLogs.map(f => (
                            <div key={f.id} className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400 pt-1.5">
                              <span>🍼 {f.type}</span>
                              <span>{f.time} ({f.duration})</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Pediatric vaccination checklist */}
                    <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-3xl border border-slate-100 dark:border-slate-800/80 space-y-3">
                      <h4 className="font-black text-slate-800 dark:text-white text-sm">💉 Pediatric Vaccination Directory</h4>
                      <div className="space-y-2 text-xs">
                        <div className="flex items-center gap-2">
                          <input type="checkbox" className="rounded text-violet-600" defaultChecked />
                          <div>
                            <p className="font-bold text-slate-800 dark:text-slate-300">BCG (Tuberculosis) - At Birth</p>
                            <p className="text-[10px] text-slate-400">Completed at clinic</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <input type="checkbox" className="rounded text-violet-600" defaultChecked />
                          <div>
                            <p className="font-bold text-slate-800 dark:text-slate-300">HepB (Hepatitis B) - At Birth</p>
                            <p className="text-[10px] text-slate-400">Completed at clinic</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <input type="checkbox" className="rounded text-violet-600 animate-pulse" />
                          <div>
                            <p className="font-bold text-slate-800 dark:text-slate-300">OPV & DTaP - Week 6</p>
                            <p className="text-[10px] text-violet-600">Pending booking scheduled</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: AI CLINICAL CHATBOT & EXTRA TOOLS */}
          {activeTab === 'extras' && (
            <div className="grid lg:grid-cols-3 gap-6">
              
              {/* AI Assistant Chatbot */}
              <div className="glass-card lg:col-span-2 flex flex-col h-[520px]">
                <div className="border-b border-slate-100 dark:border-violet-900/30 pb-3 flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center text-violet-600 animate-bounce">
                    <Sparkles size={16} />
                  </div>
                  <div>
                    <h3 className="font-black text-slate-800 dark:text-white text-sm">Thani AI Pregnancy Assistant</h3>
                    <p className="text-[10px] text-slate-400">Ask clinical queries, nutrition advices or symptoms warning signs.</p>
                  </div>
                </div>

                {/* Messages scroll box */}
                <div className="flex-1 overflow-y-auto py-4 space-y-3 pr-2 hide-scrollbar">
                  {chatMessages.map((msg, idx) => (
                    <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-xs leading-relaxed ${
                        msg.sender === 'user' 
                          ? 'bg-violet-600 text-white rounded-br-none shadow' 
                          : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 rounded-bl-none border border-slate-200/50 dark:border-slate-800'
                      }`}>
                        {msg.text}
                      </div>
                    </div>
                  ))}
                  {botTyping && (
                    <div className="flex justify-start">
                      <div className="bg-slate-100 dark:bg-slate-900 text-slate-400 px-4 py-2.5 rounded-2xl text-xs rounded-bl-none flex gap-1 items-center border border-slate-200/50">
                        <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></span>
                        <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                        <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                      </div>
                    </div>
                  )}
                </div>

                <form onSubmit={handleChatSubmit} className="flex gap-2 pt-3 border-t border-slate-100 dark:border-violet-900/30">
                  <input 
                    type="text" 
                    className="input-field flex-1" 
                    placeholder="Ask AI Clinical Assistant..." 
                    value={chatInput} 
                    onChange={e => setChatInput(e.target.value)} 
                  />
                  <button type="submit" className="px-4 btn-primary bg-violet-600 text-white shrink-0 flex items-center justify-center rounded-xl">
                    <Send size={14} />
                  </button>
                </form>
              </div>

              {/* Extra Tools: Passport and Contraction Timer */}
              <div className="space-y-6">
                
                {/* Pregnancy Passport printable card */}
                <div className="p-5 rounded-3xl bg-gradient-to-tr from-violet-600 to-indigo-800 text-white shadow-xl space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">🛡️</span>
                      <h4 className="font-black text-xs uppercase tracking-widest text-indigo-100">Medical Passport</h4>
                    </div>
                    <span className="text-xs font-bold bg-white/20 px-2 py-0.5 rounded-full">QR Certified</span>
                  </div>

                  <div className="space-y-1.5 text-center py-4 bg-white/5 backdrop-blur-md rounded-2xl border border-white/10">
                    <p className="text-xs text-indigo-200 uppercase font-black tracking-widest">MOTHER IDENTITY PASSPORT</p>
                    <p className="text-lg font-black">{user?.user_metadata?.full_name || 'Demo Mother'}</p>
                    <p className="text-xs text-indigo-100">Week {currentWeeks} • Blood Group {registration?.blood_group || 'O+'}</p>
                    
                    {/* Simulated QR Code box */}
                    <div className="w-24 h-24 bg-white mx-auto mt-4 p-2 rounded-xl flex items-center justify-center shadow-inner">
                      <div className="w-full h-full border-4 border-slate-900 flex flex-wrap gap-1 p-1">
                        {Array.from({ length: 16 }).map((_, i) => (
                          <div key={i} className={`w-3.5 h-3.5 ${Math.random() > 0.45 ? 'bg-slate-900' : 'bg-transparent'}`}></div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <button 
                    onClick={generatePassportPDF}
                    className="w-full py-2.5 rounded-xl font-black text-xs uppercase tracking-wider bg-white text-violet-900 flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-900/30"
                  >
                    <Download size={14} /> Print Pregnancy Passport (PDF)
                  </button>
                </div>

                {/* Contraction Timer box */}
                <div className="glass-card space-y-4">
                  <div>
                    <h4 className="font-black text-slate-800 dark:text-white text-sm flex items-center gap-1">⏱️ Smart Contraction Timer</h4>
                    <p className="text-[10px] text-slate-400">Timings contractions help monitor labor progression clinics.</p>
                  </div>

                  <button
                    onClick={handleContractionTimer}
                    className={`w-full py-3 rounded-xl font-bold uppercase tracking-wider text-xs flex items-center justify-center gap-2 ${
                      timerActive 
                        ? 'bg-rose-600 text-white animate-pulse' 
                        : 'bg-violet-600 text-white shadow'
                    }`}
                  >
                    {timerActive ? '🛑 Stop Timing Contraction' : '▶️ Start Contraction Timer'}
                  </button>

                  {contractionAdvice && (
                    <p className="text-xs font-bold leading-relaxed bg-slate-50 dark:bg-slate-900 p-3 rounded-2xl border border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                      {contractionAdvice}
                    </p>
                  )}

                  {contractionHistory.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Timing History</p>
                      <div className="space-y-1.5 max-h-36 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                        {contractionHistory.map(item => (
                          <div key={item.id} className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400 pt-1.5">
                            <span>⏱️ Duration: {item.duration}s</span>
                            <span>Interval: {item.interval}m ({item.start})</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

              </div>
            </div>
          )}

        </motion.div>
      </AnimatePresence>

    </div>
  );
}
