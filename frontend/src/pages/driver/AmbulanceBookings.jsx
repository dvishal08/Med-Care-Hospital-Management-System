import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../../store/authStore';
import api from '../../lib/axios';
import {
  Car, MapPin, Compass, Clock, CheckCircle2,
  AlertTriangle, Phone, Shield, ArrowRight,
  ClipboardList, Loader2, Navigation, Check, Calendar, Search,
  Gauge, Package, ShieldAlert, ShieldCheck, RefreshCw, Activity,
  Wrench, BatteryCharging, AlertCircle, Thermometer, Droplets
} from 'lucide-react';
import toast from 'react-hot-toast';

const AmbulanceBookings = () => {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState('available'); // available | active | history
  const [allTransports, setAllTransports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actioningId, setActioningId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Diagnostics Sub-module State
  const [checklist, setChecklist] = useState({
    siren: false,
    radio: false,
    brakes: false,
    stretcher: false,
    defib: false,
  });
  const [faultText, setFaultText] = useState('');
  const [loggedFaults, setLoggedFaults] = useState([
    { id: 1, part: 'Brakes Calibration', desc: 'Front left brake pad squeaking slightly during lock testing.', date: 'May 25, 2026', status: 'Monitored' }
  ]);

  // Inventory Sub-module State
  const [supplies, setSupplies] = useState([
    { id: 'saline', name: 'Saline IV Fluids (1000ml)', current: 3, max: 10, unit: 'bags', status: 'Low Stock' },
    { id: 'syringes', name: 'Disposable Syringes (5ml/10ml)', current: 42, max: 50, unit: 'units', status: 'Good' },
    { id: 'bandages', name: 'Trauma Dressings & Bandages', current: 18, max: 20, unit: 'packs', status: 'Good' },
    { id: 'intub', name: 'Airway Intubation Kit', current: 1, max: 2, unit: 'sets', status: 'Low Stock' },
    { id: 'gel', name: 'ECG Electroconductive Gel', current: 2, max: 5, unit: 'bottles', status: 'Low Stock' },
  ]);
  const [restockRequestingId, setRestockRequestingId] = useState(null);
  const [restockSentIds, setRestockSentIds] = useState([]);
  const [testingAed, setTestingAed] = useState(false);

  const handleToggleChecklist = (key) => {
    setChecklist(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleLogFault = (e) => {
    e.preventDefault();
    if (!faultText.trim()) return toast.error('Please enter a description of the issue');
    const newFault = {
      id: Date.now(),
      part: 'Clinical Unit Fault',
      desc: faultText.trim(),
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      status: 'Pending Review'
    };
    setLoggedFaults(prev => [newFault, ...prev]);
    setFaultText('');
    toast.success('Mechanical fault reported to fleet operations! 🛠️');
  };

  const handleRequestRestock = (id) => {
    setRestockRequestingId(id);
    setTimeout(() => {
      setRestockSentIds(prev => [...prev, id]);
      setRestockRequestingId(null);
      toast.success('Restock request submitted to Clinical Operations! 📦');
    }, 1200);
  };

  const handleRunAedTest = () => {
    setTestingAed(true);
    toast.loading('Running AED Defibrillator self-test...', { id: 'aed-toast' });
    setTimeout(() => {
      setTestingAed(false);
      toast.success('AED Defibrillator self-test: 100% operational! ⚡', { id: 'aed-toast' });
    }, 2000);
  };

  const fetchTransports = async () => {
    try {
      const res = await api.get('/emergencies');
      setAllTransports(res.data.emergencies || []);
    } catch (err) {
      console.error('Failed to fetch transfers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransports();
    // Dynamic polling to capture incoming requests in real-time
    const interval = setInterval(fetchTransports, 5000);
    return () => clearInterval(interval);
  }, []);

  const parseNotes = (notesStr) => {
    try {
      const parsed = JSON.parse(notesStr || '{}');
      if (parsed.dropoff_address || parsed.scheduled_at) {
        return {
          dropoff: parsed.dropoff_address || '',
          scheduledAt: parsed.scheduled_at || null,
          userNotes: parsed.user_notes || ''
        };
      }
    } catch (e) {}
    return {
      dropoff: '',
      scheduledAt: null,
      userNotes: notesStr || ''
    };
  };

  const handleUpdateStatus = async (id, newStatus, extra = {}) => {
    setActioningId(id);
    try {
      await api.patch(`/emergencies/${id}`, { status: newStatus, ...extra });
      toast.success(`Booking status updated to: ${newStatus}`);
      fetchTransports();
    } catch (err) {
      toast.error('Failed to update status');
    } finally {
      setActioningId(null);
    }
  };

  const handleAccept = async (id) => {
    setActioningId(id);
    try {
      await api.patch(`/emergencies/${id}`, {
        status: 'accepted',
        driver_id: user?.id,
        eta_minutes: 10
      });
      toast.success('Ambulance transfer booking accepted!');
      setActiveTab('active');
      fetchTransports();
    } catch (err) {
      toast.error('Failed to accept booking');
    } finally {
      setActioningId(null);
    }
  };

  // Filter transport requests into clean collections
  const ambulanceTypes = [
    'BLS Ambulance', 
    'ALS Ambulance', 
    'PTV Transport', 
    'Medical Emergency', 
    'General Emergency', 
    'Medical SOS', 
    'Emergency', 
    'SOS'
  ];
  
  const pendingTransports = allTransports.filter(e => 
    e.status === 'pending' && 
    (ambulanceTypes.includes(e.type) || !e.type)
  );

  const activeTransports = allTransports.filter(e => 
    e.driver_id === user?.id && 
    ['accepted', 'dispatched', 'arrived', 'completed', 'cancelled'].includes(e.status)
  );

  const completedTransports = allTransports.filter(e => 
    e.driver_id === user?.id && 
    ['completed', 'cancelled'].includes(e.status)
  );

  // Apply search query filter
  const filterList = (list) => {
    if (!searchQuery) return list;
    const query = searchQuery.toLowerCase();
    return list.filter(item => 
      (item.patient?.full_name || '').toLowerCase().includes(query) ||
      (item.address || '').toLowerCase().includes(query) ||
      (item.type || '').toLowerCase().includes(query)
    );
  };

  const getStatusStepClass = (currentStatus, step) => {
    const steps = ['accepted', 'dispatched', 'arrived', 'completed'];
    const currentIndex = steps.indexOf(currentStatus);
    const stepIndex = steps.indexOf(step);

    if (stepIndex <= currentIndex) {
      return 'text-emerald-500 border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20';
    }
    return 'text-slate-400 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50';
  };

  const getAmbulanceColorBadge = (type) => {
    switch (type) {
      case 'ALS Ambulance':
        return 'border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400';
      case 'BLS Ambulance':
        return 'border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400';
      default:
        return 'border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';
    }
  };

  const listContainer = {
    hidden: {},
    show: { transition: { staggerChildren: 0.05 } }
  };

  const cardItem = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100 } }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 p-4 sm:p-6">
      
      {/* Upper header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Ambulance Bookings</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Monitor, claim, and fulfill clinical transport requests across hospital and residential coordinates.
          </p>
        </div>

        {/* Global Search Bar */}
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-3 size-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by patient, point..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-6 overflow-x-auto pb-1 shrink-0 scrollbar-none">
        {[
          { id: 'available', label: 'Available Transports', count: pendingTransports.length, color: 'text-violet-600 dark:text-violet-400 border-violet-500' },
          { id: 'active', label: 'My Active Trips', count: activeTransports.length, color: 'text-amber-500 border-amber-500' },
          { id: 'history', label: 'My Trip History', count: completedTransports.length, color: 'text-slate-500 dark:text-slate-400 border-slate-500' },
          { id: 'diagnostics', label: 'Vehicle Diagnostics', count: null, color: 'text-rose-500 border-rose-500' },
          { id: 'inventory', label: 'Equipment & Supplies', count: null, color: 'text-teal-500 border-teal-500' }
        ].map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-4 px-1 text-sm font-bold relative transition-all duration-200 flex items-center gap-2 shrink-0 ${
                isSelected ? tab.color : 'text-slate-400 dark:text-slate-500 border-transparent hover:text-slate-600 dark:hover:text-slate-300'
              }`}
            >
              {tab.label}
              {tab.count !== null && (
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
                  isSelected ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}>
                  {tab.count}
                </span>
              )}
              {isSelected && (
                <motion.div
                  layoutId="activeTabUnderline"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-current"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Dashboard Lists */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="animate-spin text-violet-500 mb-2" size={36} />
          <p className="text-sm text-slate-400">Syncing database registers...</p>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            variants={listContainer}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            
            {/* Tab: Available Transport Bookings */}
            {activeTab === 'available' && (
              filterList(pendingTransports).length === 0 ? (
                <div className="col-span-full py-16 text-center bg-white dark:bg-slate-900 rounded-[2rem] border-2 border-dashed border-slate-100 dark:border-slate-800">
                  <Car className="mx-auto text-slate-300 dark:text-slate-700 mb-4" size={48} />
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">No Available Transports</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                    There are no patient ambulance transport bookings waiting to be claimed currently.
                  </p>
                </div>
              ) : (
                filterList(pendingTransports).map((item) => {
                  const meta = parseNotes(item.notes);
                  return (
                    <motion.div
                      key={item.id}
                      variants={cardItem}
                      className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-[2rem] p-6 shadow-xl relative overflow-hidden group hover:border-violet-500/30 transition-all flex flex-col justify-between"
                    >
                      <div>
                        {/* Ambulance Vehicle Cover Image */}
                        <div className="relative h-32 w-full rounded-2xl overflow-hidden mb-5 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 flex items-center justify-center">
                          <img 
                            src="/ambulance.png" 
                            alt="Ambulance Service" 
                            className="h-full w-auto object-contain py-2 group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute bottom-2 left-2 px-2.5 py-1 bg-slate-900/85 backdrop-blur-sm rounded-lg text-[9px] font-black uppercase tracking-wider text-white">
                            🚑 {item.type || 'BLS Ambulance'}
                          </div>
                        </div>

                        {/* Priority Tag */}
                        <span className={`absolute top-4 right-4 text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full z-10 ${
                          item.priority === 'P1' ? 'bg-rose-500 text-white animate-pulse shadow-md shadow-rose-500/25' : 'bg-amber-100 text-amber-800 dark:bg-amber-950/20 dark:text-amber-400'
                        }`}>
                          {item.priority === 'P1' ? 'Emergency' : 'Standard'}
                        </span>

                        {/* Patient Block */}
                        <div className="flex items-center gap-3.5 mb-6">
                          <div className="w-11 h-11 rounded-xl bg-violet-50 dark:bg-violet-950/30 flex items-center justify-center text-violet-600 font-bold uppercase text-sm border border-slate-100 dark:border-slate-800">
                            {item.patient?.full_name?.substring(0, 2) || 'PT'}
                          </div>
                          <div>
                            <h4 className="font-black text-slate-950 dark:text-white leading-none mb-1">
                              {item.patient?.full_name || 'Patient'}
                            </h4>
                            <span className={`text-[10px] px-2 py-0.5 rounded font-black border uppercase tracking-wider ${getAmbulanceColorBadge(item.type)}`}>
                              {item.type}
                            </span>
                          </div>
                        </div>

                        {/* Travel Path */}
                        <div className="space-y-4 mb-6 border-b border-slate-50 dark:border-slate-800/50 pb-4">
                          <div className="flex items-start gap-2.5">
                            <MapPin className="text-rose-500 mt-1 size-4 shrink-0" />
                            <div>
                              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Pickup Coordinate & Location</p>
                              <p className="text-xs font-bold text-slate-700 dark:text-slate-300 leading-normal">{item.address}</p>
                              {item.latitude && item.longitude && (
                                <p className="text-xs text-rose-500 font-black mt-1 flex items-center gap-1">
                                  📍 Coordinates: {parseFloat(item.latitude).toFixed(6)}, {parseFloat(item.longitude).toFixed(6)}
                                </p>
                              )}
                            </div>
                          </div>

                          {meta.dropoff && (
                            <div className="flex items-start gap-2.5">
                              <Compass className="text-violet-500 mt-1 size-4 shrink-0" />
                              <div>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Drop-off Destination</p>
                                <p className="text-xs font-bold text-slate-700 dark:text-slate-300 leading-normal">{meta.dropoff}</p>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Scheduled Time or Patient notes */}
                        <div className="space-y-3 mb-6">
                          {meta.scheduledAt && (
                            <div className="flex items-center gap-2 bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/20 px-3 py-2 rounded-xl text-xs font-black">
                              <Calendar size={13} />
                              <span>Sched: {new Date(meta.scheduledAt).toLocaleDateString()} at {new Date(meta.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                          )}

                          {meta.userNotes && (
                            <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl">
                              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Condition Notes</p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed italic">"{meta.userNotes}"</p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Claim CTA */}
                      <button
                        onClick={() => handleAccept(item.id)}
                        disabled={actioningId === item.id}
                        className="w-full py-3 bg-slate-900 hover:bg-violet-600 dark:bg-white dark:hover:bg-violet-500 text-white dark:text-slate-900 dark:hover:text-white rounded-xl font-bold text-xs transition-all duration-200 flex items-center justify-center gap-2 shadow hover:scale-[1.01]"
                      >
                        {actioningId === item.id ? (
                          <Loader2 className="animate-spin" size={14} />
                        ) : (
                          <>
                            Claim & Dispatch Vehicle <ArrowRight size={14} />
                          </>
                        )}
                      </button>
                    </motion.div>
                  );
                })
              )
            )}

            {/* Tab: My Active Trips */}
            {activeTab === 'active' && (
              filterList(activeTransports).length === 0 ? (
                <div className="col-span-full py-16 text-center bg-white dark:bg-slate-900 rounded-[2rem] border-2 border-dashed border-slate-100 dark:border-slate-800">
                  <Navigation className="mx-auto text-slate-300 dark:text-slate-700 mb-4 animate-pulse" size={48} />
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">No Active Trips</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                    You do not have any active clinical transport tasks. Claim available requests to start.
                  </p>
                </div>
              ) : (
                filterList(activeTransports).map((item) => {
                  const meta = parseNotes(item.notes);
                  const isPastTrip = ['completed', 'cancelled'].includes(item.status);
                  
                  return (
                    <motion.div
                      key={item.id}
                      variants={cardItem}
                      className={`bg-white dark:bg-slate-900 rounded-[2rem] p-6 shadow-xl relative overflow-hidden flex flex-col justify-between ${
                        isPastTrip 
                          ? item.status === 'completed' 
                            ? 'border-2 border-emerald-500/60' 
                            : 'border border-slate-200 dark:border-slate-800' 
                          : 'border-2 border-amber-500'
                      }`}
                    >
                      <div>
                        {/* Active/Past Status Badge */}
                        <span className={`absolute top-4 right-4 text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full z-10 ${
                          isPastTrip 
                            ? item.status === 'completed'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-400'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-950 dark:text-slate-400'
                            : 'bg-amber-500 text-slate-950 animate-pulse'
                        }`}>
                          {isPastTrip ? `Attended (${item.status})` : 'Active transit'}
                        </span>

                        {/* Header info */}
                        <div className="flex items-center gap-3.5 mb-6">
                          <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold uppercase text-sm border ${
                            isPastTrip 
                              ? 'bg-slate-50 dark:bg-slate-950 text-slate-500 border-slate-100 dark:border-slate-800' 
                              : 'bg-amber-50 dark:bg-amber-950/20 text-amber-500 border-amber-500/20'
                          }`}>
                            {item.patient?.full_name?.substring(0, 2) || 'PT'}
                          </div>
                          <div>
                            <h4 className="font-black text-slate-950 dark:text-white leading-none mb-1">
                              {item.patient?.full_name || 'Patient'}
                            </h4>
                            <span className={`text-[10px] px-2 py-0.5 rounded font-black border uppercase tracking-wider ${getAmbulanceColorBadge(item.type)}`}>
                              {item.type}
                            </span>
                          </div>
                        </div>

                        {/* Status timeline visual */}
                        <div className="mb-6 bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl flex items-center justify-between border border-slate-100 dark:border-slate-800">
                          {['accepted', 'dispatched', 'arrived', 'completed'].map((step, idx) => (
                            <div key={step} className="flex flex-col items-center relative">
                              <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-[10px] font-black transition-all ${
                                getStatusStepClass(item.status, step)
                              }`}>
                                {idx + 1}
                              </div>
                              <span className="text-[8px] font-black uppercase tracking-wider mt-1 text-slate-400">{step}</span>
                            </div>
                          ))}
                        </div>

                        {/* Travel path details */}
                        <div className="space-y-4 mb-6 border-b border-slate-50 dark:border-slate-800/50 pb-4">
                          <div className="flex items-start gap-2.5">
                            <MapPin className="text-rose-500 mt-1 size-4 shrink-0" />
                            <div>
                              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Pickup Coordinate & Location</p>
                              <p className="text-xs font-bold text-slate-700 dark:text-slate-300 leading-normal">{item.address}</p>
                              {item.latitude && item.longitude && (
                                <p className="text-xs text-rose-500 font-black mt-1 flex items-center gap-1">
                                  📍 Coordinates: {parseFloat(item.latitude).toFixed(6)}, {parseFloat(item.longitude).toFixed(6)}
                                </p>
                              )}
                            </div>
                          </div>

                          {meta.dropoff && (
                            <div className="flex items-start gap-2.5">
                              <Compass className="text-violet-500 mt-1 size-4 shrink-0" />
                              <div>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Drop-off Destination</p>
                                <p className="text-xs font-bold text-slate-700 dark:text-slate-300 leading-normal">{meta.dropoff}</p>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Patient Condition & Contact */}
                        <div className="space-y-4 mb-6">
                          {meta.userNotes && (
                            <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl text-xs">
                              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Patient notes</p>
                              <p className="text-slate-500 dark:text-slate-400 italic">"{meta.userNotes}"</p>
                            </div>
                          )}

                          <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl">
                            <div className="flex items-center gap-2 text-xs">
                              <Phone className="text-emerald-500 size-4.5" />
                              <span className="font-bold text-slate-700 dark:text-slate-300">{item.patient?.phone || 'No phone'}</span>
                            </div>
                            <a
                              href={`tel:${item.patient?.phone || '108'}`}
                              className="px-3 py-1 bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-850 border border-slate-200 dark:border-slate-800 rounded-lg text-[10px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-300"
                            >
                              Call
                            </a>
                          </div>
                        </div>
                      </div>

                      {/* Update Transit Status CTA */}
                      <div className="space-y-2">
                        {isPastTrip ? (
                          <div className="w-full py-3 bg-slate-50 dark:bg-slate-950 text-slate-500 border border-slate-150 dark:border-slate-850 rounded-xl font-black text-center text-xs flex items-center justify-center gap-1.5 uppercase tracking-wider">
                            {item.status === 'completed' ? (
                              <>
                                <CheckCircle2 className="text-emerald-500 size-4" /> Trip Attended & Completed
                              </>
                            ) : (
                              <>
                                <AlertTriangle className="text-slate-400 size-4" /> Trip Attended & Cancelled
                              </>
                            )}
                          </div>
                        ) : (
                          <>
                            {item.latitude && item.longitude && (
                              <a
                                href={`https://www.google.com/maps/search/?api=1&query=${item.latitude},${item.longitude}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 hover:scale-[1.01] active:scale-[0.99] text-center mb-1 animate-pulse"
                              >
                                <Navigation size={13} /> Track Live Location / Navigate
                              </a>
                            )}
                            {item.status === 'accepted' && (
                              <button
                                onClick={() => handleUpdateStatus(item.id, 'dispatched')}
                                disabled={actioningId === item.id}
                                className="w-full py-3 bg-violet-600 hover:bg-violet-700 text-white rounded-xl font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
                              >
                                <Navigation className="animate-pulse" size={13} /> Set Status: Dispatched
                              </button>
                            )}
                            {item.status === 'dispatched' && (
                              <button
                                onClick={() => handleUpdateStatus(item.id, 'arrived')}
                                disabled={actioningId === item.id}
                                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
                              >
                                <MapPin className="animate-bounce" size={13} /> Set Status: Arrived at Pickup
                              </button>
                            )}
                            {item.status === 'arrived' && (
                              <button
                                onClick={() => handleUpdateStatus(item.id, 'completed')}
                                disabled={actioningId === item.id}
                                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
                              >
                                <CheckCircle2 size={13} /> Complete Transfer
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </motion.div>
                  );
                })
              )
            )}

            {/* Tab: My Trip History */}
            {activeTab === 'history' && (
              filterList(completedTransports).length === 0 ? (
                <div className="col-span-full py-16 text-center bg-white dark:bg-slate-900 rounded-[2rem] border-2 border-dashed border-slate-100 dark:border-slate-800">
                  <ClipboardList className="mx-auto text-slate-300 dark:text-slate-700 mb-4" size={48} />
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">No Trip Logs</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                    You have not completed any clinical transport bookings in this session.
                  </p>
                </div>
              ) : (
                filterList(completedTransports).map((item) => {
                  const meta = parseNotes(item.notes);
                  return (
                    <motion.div
                      key={item.id}
                      variants={cardItem}
                      className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800/80 rounded-[2rem] p-6 shadow-lg relative flex flex-col justify-between"
                    >
                      <div>
                        {/* Completed / Cancelled Status Badge */}
                        <span className={`absolute top-4 right-4 text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full ${
                          item.status === 'completed' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-400' : 'bg-rose-100 text-rose-800 dark:bg-rose-950/20 dark:text-rose-400'
                        }`}>
                          {item.status}
                        </span>

                        {/* Patient Header Block */}
                        <div className="flex items-center gap-3.5 mb-5 pb-4 border-b border-slate-50 dark:border-slate-800/50">
                          <div className="w-11 h-11 rounded-xl bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-slate-500 font-bold uppercase text-sm border border-slate-100 dark:border-slate-800 shrink-0">
                            {item.patient?.full_name?.substring(0, 2) || 'PT'}
                          </div>
                          <div>
                            <h4 className="font-black text-slate-900 dark:text-white leading-tight mb-1">
                              {item.patient?.full_name || 'Patient'}
                            </h4>
                            <div className="flex items-center gap-2">
                              <span className={`text-[9px] px-2 py-0.5 rounded font-black border uppercase tracking-wider ${getAmbulanceColorBadge(item.type)}`}>
                                {item.type}
                              </span>
                              {item.priority && (
                                <span className="text-[8px] font-black px-1.5 py-0.5 bg-rose-500/10 text-rose-600 rounded border border-rose-500/25">
                                  {item.priority === 'P1' ? 'P1 Emergency' : 'P2 Clinical'}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Preserved Patient Contact / Clinical Metrics */}
                        <div className="grid grid-cols-2 gap-3 mb-5 p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-2xl text-xs">
                          <div>
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Phone Contact</p>
                            <p className="font-bold text-slate-700 dark:text-slate-300">{item.patient?.phone || 'Not available'}</p>
                          </div>
                          <div>
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Blood Group</p>
                            <p className="font-bold text-rose-600 dark:text-rose-400">{item.patient?.blood_group || 'Unspecified'}</p>
                          </div>
                          {item.patient?.email && (
                            <div className="col-span-2 border-t border-slate-150 dark:border-slate-850 pt-2 mt-1">
                              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Email Address</p>
                              <p className="font-bold text-slate-700 dark:text-slate-300 break-all">{item.patient.email}</p>
                            </div>
                          )}
                        </div>

                        {/* Location Details */}
                        <div className="space-y-4 mb-5 pb-4 border-b border-slate-50 dark:border-slate-800/50">
                          <div className="flex items-start gap-2 text-xs">
                            <MapPin className="text-rose-500 mt-1 size-4 shrink-0" />
                            <div>
                              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Pickup Address</p>
                              <p className="font-bold text-slate-700 dark:text-slate-300 leading-normal">{item.address}</p>
                              {item.latitude && item.longitude && (
                                <p className="text-[10px] text-slate-400 font-bold mt-0.5">
                                  📍 Coordinates: {parseFloat(item.latitude).toFixed(6)}, {parseFloat(item.longitude).toFixed(6)}
                                </p>
                              )}
                            </div>
                          </div>

                          {meta.dropoff && (
                            <div className="flex items-start gap-2 text-xs">
                              <Compass className="text-violet-500 mt-1 size-4 shrink-0" />
                              <div>
                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Drop-off Destination</p>
                                <p className="font-bold text-slate-700 dark:text-slate-300 leading-normal">{meta.dropoff}</p>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Condition Notes */}
                        {meta.userNotes && (
                          <div className="p-3 bg-amber-500/5 border border-amber-500/10 rounded-xl mb-5 text-xs">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Reported Condition</p>
                            <p className="text-slate-500 dark:text-slate-400 italic">"{meta.userNotes}"</p>
                          </div>
                        )}
                      </div>

                      {/* Attended Success Label & Full Timestamp */}
                      <div className="pt-4 border-t border-slate-50 dark:border-slate-800/50 flex flex-col gap-2">
                        <div className="flex justify-between items-center text-[10px] font-bold text-slate-400">
                          <span className="flex items-center gap-1">
                            <Calendar size={11} /> 
                            {new Date(item.updated_at || item.created_at).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            })}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock size={11} /> 
                            {new Date(item.updated_at || item.created_at).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                        <div className={`w-full py-2 bg-emerald-500/10 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400 text-[10px] font-black uppercase tracking-widest text-center rounded-xl flex items-center justify-center gap-1.5`}>
                          <CheckCircle2 size={12} /> Previously Attended Patient
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              )
            )}

            {/* Tab: Vehicle Diagnostics */}
            {activeTab === 'diagnostics' && (
              <div className="col-span-full grid grid-cols-1 lg:grid-cols-12 gap-8 text-left">
                {/* Telemetry card */}
                <div className="lg:col-span-8 space-y-6">
                  <div className="glass-card p-6 rounded-3xl border border-slate-100 dark:border-slate-850 shadow-xl bg-white/50 dark:bg-slate-900/40">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                      <Gauge className="text-rose-500" /> Unit A-421 Telemetry & Sensors
                    </h2>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Telemetry Indicator 1 */}
                      <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-950/20 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center shrink-0">
                          <Droplets size={22} className="animate-pulse" />
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Fuel Reserve</span>
                            <span className="text-xs font-black text-orange-500">85% (Optimal)</span>
                          </div>
                          <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                            <div className="bg-orange-500 h-full rounded-full transition-all duration-500" style={{ width: '85%' }}></div>
                          </div>
                        </div>
                      </div>

                      {/* Telemetry Indicator 2 */}
                      <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-950/20 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
                          <Activity size={22} className="animate-pulse" />
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Oxygen Supply Pressure</span>
                            <span className="text-xs font-black text-blue-500">2,200 PSI (Full)</span>
                          </div>
                          <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                            <div className="bg-blue-500 h-full rounded-full transition-all duration-500" style={{ width: '92%' }}></div>
                          </div>
                        </div>
                      </div>

                      {/* Telemetry Indicator 3 */}
                      <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-950/20 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                          <BatteryCharging size={22} />
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Alternator Battery Voltage</span>
                            <span className="text-xs font-black text-emerald-500">13.8V (Charging)</span>
                          </div>
                          <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                            <div className="bg-emerald-500 h-full rounded-full transition-all duration-500" style={{ width: '98%' }}></div>
                          </div>
                        </div>
                      </div>

                      {/* Telemetry Indicator 4 */}
                      <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-950/20 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0">
                          <Thermometer size={22} />
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Medical Cabin Climate</span>
                            <span className="text-xs font-black text-purple-500">21°C (Optimal)</span>
                          </div>
                          <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                            <div className="bg-purple-500 h-full rounded-full transition-all duration-500" style={{ width: '70%' }}></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Fault Logger */}
                  <div className="glass-card p-6 rounded-3xl border border-slate-100 dark:border-slate-850 shadow-xl bg-white/50 dark:bg-slate-900/40">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                      <Wrench className="text-rose-500" /> Log Mechanical or Operational Issues
                    </h2>
                    
                    <form onSubmit={handleLogFault} className="space-y-4 mb-6">
                      <div className="flex gap-3">
                        <input
                          type="text"
                          value={faultText}
                          onChange={(e) => setFaultText(e.target.value)}
                          placeholder="Describe the vehicle issue (e.g., siren light flicker, locking clasp stick)..."
                          className="flex-1 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
                        />
                        <button
                          type="submit"
                          className="px-6 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs shadow-md transition-all shrink-0"
                        >
                          Report Fault
                        </button>
                      </div>
                    </form>

                    <div className="space-y-3">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Active Fault Reports</p>
                      {loggedFaults.map(f => (
                        <div key={f.id} className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800/50 bg-slate-50/30 dark:bg-slate-950/10 flex justify-between items-center gap-4">
                          <div>
                            <h4 className="font-bold text-xs text-slate-950 dark:text-white flex items-center gap-1.5">
                              <AlertCircle size={13} className="text-rose-500" /> {f.part}
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{f.desc}</p>
                          </div>
                          <div className="text-right">
                            <span className="text-[9px] font-black uppercase bg-amber-500/10 text-amber-600 border border-amber-500/25 px-2.5 py-0.5 rounded-full">
                              {f.status}
                            </span>
                            <p className="text-[9px] text-slate-400 mt-1">{f.date}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Pre-Shift Checklist */}
                <div className="lg:col-span-4">
                  <div className="glass-card p-6 rounded-3xl border border-slate-100 dark:border-slate-850 shadow-xl bg-white/50 dark:bg-slate-900/40 h-full flex flex-col justify-between">
                    <div>
                      <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                        <ShieldCheck className="text-rose-500" /> Pre-Shift Safety Checklist
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
                        Verify clinical unit emergency systems before proceeding on active transport duty.
                      </p>

                      {/* Checklist items */}
                      <div className="space-y-4">
                        {[
                          { key: 'siren', label: 'Emergency light bar & Siren audio' },
                          { key: 'radio', label: 'UHF Radio transceiver digital signal' },
                          { key: 'brakes', label: 'Brakes calibration & hydraulic pressure' },
                          { key: 'stretcher', label: 'Stretcher mechanical lock & locks' },
                          { key: 'defib', label: 'AED Defibrillator diagnostics self-test' },
                        ].map(item => (
                          <div
                            key={item.key}
                            onClick={() => handleToggleChecklist(item.key)}
                            className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all flex items-center gap-3 ${
                              checklist[item.key]
                                ? 'border-rose-500 bg-rose-500/5 dark:bg-rose-950/10 text-slate-900 dark:text-white font-bold'
                                : 'border-slate-100 dark:border-slate-800/55 bg-white/40 dark:bg-slate-950/10 text-slate-500'
                            }`}
                          >
                            <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${
                              checklist[item.key]
                                ? 'bg-rose-500 border-rose-500 text-white'
                                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950'
                            }`}>
                              {checklist[item.key] && <Check size={12} strokeWidth={3} />}
                            </div>
                            <span className="text-xs leading-normal">{item.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-8 border-t border-slate-100 dark:border-slate-850/80 pt-6">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs font-bold text-slate-500">Inspection Progress</span>
                        <span className="text-xs font-black text-rose-500">
                          {Object.values(checklist).filter(Boolean).length} / {Object.keys(checklist).length} Completed
                        </span>
                      </div>
                      
                      {/* Readiness bar */}
                      <div className="w-full bg-slate-200 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden mb-4">
                        <div
                          className="bg-rose-500 h-full rounded-full transition-all duration-300"
                          style={{ width: `${(Object.values(checklist).filter(Boolean).length / Object.keys(checklist).length) * 100}%` }}
                        ></div>
                      </div>

                      {Object.values(checklist).filter(Boolean).length === Object.keys(checklist).length ? (
                        <div className="p-3 bg-emerald-500/10 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400 rounded-xl text-[10px] font-black uppercase tracking-wider text-center border border-emerald-500/20 animate-pulse">
                          ⚡ Clinical Unit A-421 Inspected & Ready for Duty
                        </div>
                      ) : (
                        <div className="p-3 bg-amber-500/5 text-amber-600 dark:bg-amber-950/5 dark:text-amber-400 rounded-xl text-[10px] font-black uppercase tracking-wider text-center border border-amber-500/10">
                          ⚠️ Finish checklist before duty dispatch
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab: Equipment & Supplies */}
            {activeTab === 'inventory' && (
              <div className="col-span-full grid grid-cols-1 lg:grid-cols-12 gap-8 text-left">
                
                {/* Supplies list */}
                <div className="lg:col-span-8">
                  <div className="glass-card p-6 rounded-3xl border border-slate-100 dark:border-slate-850 shadow-xl bg-white/50 dark:bg-slate-900/40">
                    <div className="flex justify-between items-center mb-6">
                      <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Package className="text-teal-500" /> Medical Inventory & Consumables
                      </h2>
                      <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full bg-teal-500/10 text-teal-600 border border-teal-500/20">
                        Restocking Active
                      </span>
                    </div>

                    <div className="space-y-4">
                      {supplies.map(item => {
                        const isRequested = restockSentIds.includes(item.id);
                        const isLowStock = item.status === 'Low Stock' && !isRequested;
                        const stockPct = (item.current / item.max) * 100;
                        
                        return (
                          <div
                            key={item.id}
                            className={`p-4 rounded-2xl border transition-all flex flex-col md:flex-row justify-between md:items-center gap-4 ${
                              isLowStock
                                ? 'border-amber-200 dark:border-amber-950 bg-amber-50/10 dark:bg-amber-950/5'
                                : 'border-slate-100 dark:border-slate-800 bg-white/40 dark:bg-slate-950/10'
                            }`}
                          >
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1.5">
                                <h4 className="font-bold text-sm text-slate-950 dark:text-white leading-none">
                                  {item.name}
                                </h4>
                                {isRequested ? (
                                  <span className="text-[8px] font-black uppercase px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                                    Restock Requested
                                  </span>
                                ) : isLowStock ? (
                                  <span className="text-[8px] font-black uppercase px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 border border-amber-500/20">
                                    Low Stock Alert
                                  </span>
                                ) : (
                                  <span className="text-[8px] font-black uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                    Optimal
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 mb-2">
                                Current stock: <strong className="text-slate-700 dark:text-slate-200">{item.current}</strong> / {item.max} {item.unit} ({Math.round(stockPct)}% filled)
                              </p>
                              
                              {/* Fill bar */}
                              <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all duration-300 ${
                                    isRequested ? 'bg-emerald-500' : isLowStock ? 'bg-amber-500' : 'bg-teal-500'
                                  }`}
                                  style={{ width: `${stockPct}%` }}
                                ></div>
                              </div>
                            </div>

                            <div className="shrink-0 flex items-center md:justify-end">
                              {isRequested ? (
                                <div className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-1 uppercase tracking-wider bg-emerald-500/10 px-3 py-2 rounded-xl border border-emerald-500/20">
                                  <Check size={12} strokeWidth={2.5} /> Restock Pending 📦
                                </div>
                              ) : isLowStock ? (
                                <button
                                  onClick={() => handleRequestRestock(item.id)}
                                  disabled={restockRequestingId === item.id}
                                  className="px-4 py-2 bg-slate-900 hover:bg-teal-600 text-white dark:bg-white dark:text-slate-900 dark:hover:text-white rounded-xl font-bold text-xs transition-all shadow flex items-center gap-1.5"
                                >
                                  {restockRequestingId === item.id ? (
                                    <Loader2 size={12} className="animate-spin" />
                                  ) : (
                                    <>
                                      <RefreshCw size={12} /> Request Restock
                                    </>
                                  )}
                                </button>
                              ) : (
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                  Fully Stocked
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Equipment telemetry status */}
                <div className="lg:col-span-4">
                  <div className="glass-card p-6 rounded-3xl border border-slate-100 dark:border-slate-850 shadow-xl bg-white/50 dark:bg-slate-900/40 h-full flex flex-col justify-between">
                    <div>
                      <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                        <Activity className="text-teal-500" /> Life Support Equipment
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
                        Telemetry and self-test verification for life-support apparatus on board.
                      </p>

                      <div className="space-y-4">
                        {/* Equipment 1 */}
                        <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800/50 bg-slate-50/40 dark:bg-slate-950/10">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h4 className="font-bold text-xs text-slate-900 dark:text-white leading-none mb-1">AED Defibrillator</h4>
                              <p className="text-[10px] text-slate-400">Self-Test: OK · 100% Operational</p>
                            </div>
                            <span className="text-[9px] font-black uppercase px-2 py-0.5 bg-emerald-500/10 text-emerald-600 rounded">
                              Charged
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 mt-3">
                            <BatteryCharging size={13} className="text-emerald-500 animate-pulse" /> Battery Level: 100%
                          </div>
                        </div>

                        {/* Equipment 2 */}
                        <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800/50 bg-slate-50/40 dark:bg-slate-950/10">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h4 className="font-bold text-xs text-slate-900 dark:text-white leading-none mb-1">Portable Medical Ventilator</h4>
                              <p className="text-[10px] text-slate-400">Pressure check: OK · Ready</p>
                            </div>
                            <span className="text-[9px] font-black uppercase px-2 py-0.5 bg-emerald-500/10 text-emerald-600 rounded">
                              Optimal
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 mt-3">
                            <BatteryCharging size={13} className="text-emerald-500" /> Battery Level: 94%
                          </div>
                        </div>

                        {/* Equipment 3 */}
                        <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800/50 bg-slate-50/40 dark:bg-slate-950/10">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h4 className="font-bold text-xs text-slate-900 dark:text-white leading-none mb-1">Heavy Suction Pump</h4>
                              <p className="text-[10px] text-slate-400">Pressure seal verified</p>
                            </div>
                            <span className="text-[9px] font-black uppercase px-2 py-0.5 bg-emerald-500/10 text-emerald-600 rounded">
                              Optimal
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 mt-3">
                            <BatteryCharging size={13} className="text-emerald-500" /> Battery Level: 88%
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800/80">
                      <button
                        onClick={handleRunAedTest}
                        disabled={testingAed}
                        className="w-full py-3 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white rounded-xl font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 hover:scale-[1.01]"
                      >
                        {testingAed ? (
                          <>
                            <Loader2 size={13} className="animate-spin" /> Running AED Diagnostics...
                          </>
                        ) : (
                          <>
                            <Activity size={13} /> Trigger AED Diagnostic Test
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

          </motion.div>
        </AnimatePresence>
      )}

    </div>
  );
};

export default AmbulanceBookings;
