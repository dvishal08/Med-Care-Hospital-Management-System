import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../lib/axios';
import {
  Car, Calendar, Clock, MapPin, Compass, CheckCircle2,
  AlertTriangle, Phone, Star, Shield, ArrowRight, ClipboardList, Loader2, X
} from 'lucide-react';
import toast from 'react-hot-toast';
import { ModuleHeader, ThemedSpotlightCard, ModuleReveal } from '../../components/reactbits/MedcareModulePrimitives';

const AMBULANCE_TYPES = [
  {
    key: 'BLS Ambulance',
    name: 'Basic Life Support (BLS)',
    desc: 'Standard medical transport equipped with oxygen supply, stretcher, and basic monitoring.',
    badge: 'Standard Transfer',
    color: 'border-blue-500/30 bg-blue-50/50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400',
    equipment: ['Oxygen Supply Cylinders', 'Manual Stretcher', 'Basic Pulse Oximeter', 'First-Aid Kit', 'Blood Pressure Cuff'],
    crew: '1 Emergency Medical Technician (EMT) + 1 First-Responder Driver'
  },
  {
    key: 'ALS Ambulance',
    name: 'Advanced Life Support (ALS)',
    desc: 'Equipped with ECG monitor, defibrillator, ventilator, and advanced airway management gear.',
    badge: 'Critical Care',
    color: 'border-red-500/30 bg-red-50/50 dark:bg-red-950/20 text-red-600 dark:text-red-400',
    equipment: ['AED Defibrillator & ECG', 'Portable Ventilator', 'Intubation / Airway Kit', 'IV Infusion Fluids', 'Cardiac Telemetry Unit', 'Emergency Cardiac Meds'],
    crew: '1 Certified Paramedic + 1 Critical Care Nurse + 1 Advanced Life Support Driver'
  },
  {
    key: 'PTV Transport',
    name: 'Patient Transport Vehicle (PTV)',
    desc: 'Ideal for stable, non-emergency patients requiring wheelchair/stretcher transfers for checkups.',
    badge: 'Routine Care',
    color: 'border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400',
    equipment: ['Hydraulic Wheelchair Ramp', 'Secured Stretcher Base', 'Comfort HVAC Ventilation', 'Basic Medical First-Aid Kit'],
    crew: '1 Trained Medical Transport Escort + 1 Transport Escort Driver'
  }
];

const BookAmbulance = () => {
  const [selectedType, setSelectedType] = useState('BLS Ambulance');
  const [pickup, setPickup] = useState('');
  const [dropoff, setDropoff] = useState('');
  const [scheduledType, setScheduledType] = useState('immediate'); // immediate | scheduled
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState('P2'); // P1 | P2 | P3
  
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const res = await api.get('/ambulance/bookings');
      setBookings(res.data.bookings || []);
    } catch (err) {
      toast.error('Failed to load your ambulance bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleBook = async (e) => {
    e.preventDefault();
    if (!pickup) return toast.error('Please enter a pickup address');
    if (!dropoff) return toast.error('Please enter a dropoff address');
    
    if (scheduledType === 'scheduled' && (!scheduledDate || !scheduledTime)) {
      return toast.error('Please select both scheduled date and time');
    }

    setSubmitting(true);
    try {
      const payload = {
        type: selectedType,
        pickup_address: pickup,
        dropoff_address: dropoff,
        priority: scheduledType === 'immediate' ? 'P1' : priority,
        notes,
        scheduled_at: scheduledType === 'scheduled' ? `${scheduledDate}T${scheduledTime}` : null
      };

      await api.post('/ambulance/bookings', payload);
      toast.success('Ambulance Booking Registered Successfully! 🚑');
      
      // Reset form
      setPickup('');
      setDropoff('');
      setNotes('');
      setScheduledDate('');
      setScheduledTime('');
      setScheduledType('immediate');
      
      // Reload bookings
      fetchBookings();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to register booking');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelBooking = async (id) => {
    try {
      await api.patch(`/emergencies/${id}`, { status: 'cancelled' });
      toast.success('Ambulance booking cancelled');
      fetchBookings();
    } catch (err) {
      toast.error('Failed to cancel booking');
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <ModuleHeader
        badge="Emergency & Clinical Transport"
        title="Book Ambulance"
        subtitle="Book immediate emergency response or schedule non-emergency clinical transport with specialized care units."
        titleClassName="text-3xl font-black text-slate-900 dark:text-white mb-2 tracking-tight"
      />

      <ModuleReveal delay={0.05}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Booking Form Side */}
        <div className="lg:col-span-7 space-y-6">
          <ThemedSpotlightCard spotlightColor="rgba(59, 130, 246, 0.14)" className="p-6 rounded-3xl shadow-xl">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
              <Car className="text-violet-500" /> New Ambulance Request
            </h2>

            <form onSubmit={handleBook} className="space-y-6">
              
              {/* Type Selection */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                  Select Ambulance Type
                </label>
                <div className="space-y-3">
                  {AMBULANCE_TYPES.map((t) => {
                    const active = selectedType === t.key;
                    return (
                      <div
                        key={t.key}
                        onClick={() => setSelectedType(t.key)}
                        className={`p-4 rounded-2xl border-2 cursor-pointer transition-all duration-200 ${
                          active
                            ? 'border-violet-500 bg-violet-50/30 dark:bg-violet-950/20 shadow-md'
                            : 'border-slate-100 hover:border-slate-200 dark:border-slate-800 dark:hover:border-slate-700 bg-white/50 dark:bg-slate-900/50'
                        }`}
                      >
                        <div className="flex justify-between items-start gap-4">
                          <div className="flex-1 text-left">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-bold text-slate-950 dark:text-white text-sm">
                                {t.name}
                              </h4>
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${t.color}`}>
                                {t.badge}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                              {t.desc}
                            </p>
                            
                            {active && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                transition={{ duration: 0.2 }}
                                className="mt-3 pt-3 border-t border-violet-100 dark:border-violet-900/30 space-y-2.5 text-left text-xs"
                              >
                                <div>
                                  <span className="text-[9px] font-black text-violet-500 uppercase tracking-widest block mb-0.5">Onboard Clinical Crew</span>
                                  <p className="text-slate-600 dark:text-slate-350 font-medium">{t.crew}</p>
                                </div>
                                <div>
                                  <span className="text-[9px] font-black text-violet-500 uppercase tracking-widest block mb-1">Medical Equipment & Consumables</span>
                                  <div className="flex flex-wrap gap-1.5">
                                    {t.equipment.map((eq, i) => (
                                      <span key={i} className="px-2 py-0.5 rounded bg-violet-500/10 text-violet-600 dark:bg-violet-950/40 dark:text-violet-400 font-semibold text-[10px]">
                                        ✓ {eq}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Addresses */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Pickup Address
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3.5 size-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      placeholder="Enter pickup point"
                      value={pickup}
                      onChange={(e) => setPickup(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Drop-off Address
                  </label>
                  <div className="relative">
                    <Compass className="absolute left-3 top-3.5 size-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      placeholder="Enter drop-off destination"
                      value={dropoff}
                      onChange={(e) => setDropoff(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                  </div>
                </div>
              </div>

              {/* Schedule Type */}
              <div className="grid grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-900/50 p-1.5 rounded-xl border border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setScheduledType('immediate')}
                  className={`py-2 px-4 rounded-lg text-xs font-bold transition-all ${
                    scheduledType === 'immediate'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow font-black'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Dispatch Immediately
                </button>
                <button
                  type="button"
                  onClick={() => setScheduledType('scheduled')}
                  className={`py-2 px-4 rounded-lg text-xs font-bold transition-all ${
                    scheduledType === 'scheduled'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow font-black'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Schedule for Later
                </button>
              </div>

              {/* Scheduled Date/Time or Priority Selection */}
              <AnimatePresence mode="wait">
                {scheduledType === 'scheduled' ? (
                  <motion.div
                    key="scheduled-fields"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="grid grid-cols-1 md:grid-cols-3 gap-4"
                  >
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1.5">Date</label>
                      <input
                        type="date"
                        required
                        value={scheduledDate}
                        onChange={(e) => setScheduledDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1.5">Time</label>
                      <input
                        type="time"
                        required
                        value={scheduledTime}
                        onChange={(e) => setScheduledTime(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1.5">Priority</label>
                      <select
                        value={priority}
                        onChange={(e) => setPriority(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                      >
                        <option value="P2">Standard Booking</option>
                        <option value="P3">Routine Transfer</option>
                      </select>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="immediate-fields"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="p-3 bg-red-50 dark:bg-red-950/20 border border-red-200/50 dark:border-red-900/30 rounded-2xl flex gap-3 text-red-600 dark:text-red-400"
                  >
                    <AlertTriangle className="shrink-0 size-5 mt-0.5 animate-pulse" />
                    <div>
                      <h4 className="font-bold text-xs">Immediate Priority Dispatch Enabled</h4>
                      <p className="text-[10px] leading-relaxed opacity-90 mt-0.5">
                        Your request will be dispatched to the nearest driver right away. Paramedics will contact you immediately upon request approval.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Patient Notes */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Special Notes / Patient Condition (Optional)
                </label>
                <textarea
                  placeholder="E.g., Patient is in a wheelchair, needs portable oxygen support, etc."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none"
                />
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl font-bold text-white shadow-lg transition-all duration-200 hover:opacity-95 disabled:opacity-50 flex items-center justify-center gap-2"
                style={{ background: 'linear-gradient(135deg, #6d28d9, #4c1d95)' }}
              >
                {submitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Registering Booking...
                  </>
                ) : (
                  <>
                    Confirm & Book Ambulance <ArrowRight size={16} />
                  </>
                )}
              </button>

            </form>
          </ThemedSpotlightCard>
        </div>

        {/* History / Status Track Side */}
        <div className="lg:col-span-5 space-y-6">
          <ThemedSpotlightCard spotlightColor="rgba(16, 185, 129, 0.14)" className="p-6 rounded-3xl shadow-xl flex flex-col h-full min-h-[500px]">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
              <ClipboardList className="text-violet-500" /> Active & Past Bookings
            </h2>

            {loading ? (
              <div className="flex-1 flex flex-col items-center justify-center py-12">
                <Loader2 size={32} className="text-violet-500 animate-spin mb-2" />
                <p className="text-sm text-slate-400">Loading bookings history...</p>
              </div>
            ) : bookings.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-12 px-4 bg-slate-50 dark:bg-slate-900/30 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
                <Car size={36} className="text-slate-300 dark:text-slate-700 mb-3" />
                <h3 className="font-bold text-slate-900 dark:text-white text-sm mb-1">No Bookings Yet</h3>
                <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
                  You have not registered any ambulance bookings. Fill out the booking form to request clinical transport.
                </p>
              </div>
            ) : (
              <div className="space-y-4 max-h-[600px] overflow-y-auto pr-1">
                {bookings.map((b) => {
                  let pickupInfo = b.address || '';
                  let dropoffInfo = '';
                  let userNotes = '';
                  let schedTime = null;
                  
                  try {
                    const parsed = JSON.parse(b.notes || '{}');
                    dropoffInfo = parsed.dropoff_address || '';
                    userNotes = parsed.user_notes || '';
                    schedTime = parsed.scheduled_at || null;
                  } catch (e) {
                    userNotes = b.notes || '';
                  }

                  const active = ['pending', 'accepted', 'dispatched', 'arrived'].includes(b.status);
                  
                  return (
                    <div
                      key={b.id}
                      className={`p-4 rounded-2xl border ${
                        active
                          ? 'border-violet-200 dark:border-violet-900/50 bg-violet-50/20 dark:bg-violet-950/10'
                          : b.status === 'completed'
                          ? 'border-emerald-200 dark:border-emerald-950 bg-emerald-50/10 dark:bg-emerald-950/5'
                          : 'border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2 mb-3">
                        <div>
                          <h4 className="font-bold text-sm text-slate-950 dark:text-white">
                            {b.type}
                          </h4>
                          <p className="text-[10px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                            <Clock size={11} /> {new Date(b.created_at).toLocaleDateString()} at {new Date(b.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                          b.status === 'pending' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' :
                          b.status === 'accepted' || b.status === 'dispatched' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                          b.status === 'arrived' ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400' :
                          b.status === 'completed' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' :
                          'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}>
                          {b.status}
                        </span>
                      </div>

                      {/* Path Details */}
                      <div className="space-y-1.5 mb-3 text-xs">
                        <div className="flex items-start gap-2">
                          <span className="text-[10px] font-semibold text-slate-400 uppercase w-12 pt-0.5">Pick:</span>
                          <span className="text-slate-700 dark:text-slate-300 font-medium">{pickupInfo}</span>
                        </div>
                        {dropoffInfo && (
                          <div className="flex items-start gap-2">
                            <span className="text-[10px] font-semibold text-slate-400 uppercase w-12 pt-0.5">Drop:</span>
                            <span className="text-slate-700 dark:text-slate-300 font-medium">{dropoffInfo}</span>
                          </div>
                        )}
                        {schedTime && (
                          <div className="flex items-start gap-2 text-violet-600 dark:text-violet-400 font-bold">
                            <span className="text-[10px] font-semibold text-slate-400 uppercase w-12 pt-0.5">Sched:</span>
                            <span>{new Date(schedTime).toLocaleDateString()} at {new Date(schedTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        )}
                        {userNotes && (
                          <div className="flex items-start gap-2 p-2 bg-white/40 dark:bg-slate-900/40 rounded-lg text-slate-500 dark:text-slate-400">
                            <span className="text-[10px] font-semibold uppercase shrink-0 font-bold">Notes:</span>
                            <span className="text-[11px] leading-relaxed italic">{userNotes}</span>
                          </div>
                        )}
                      </div>

                      {/* Driver Card / Cancel Trigger */}
                      {b.driver ? (
                        <div className="p-3 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl flex items-center justify-between gap-4 mt-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center text-white font-black text-xs shadow-sm animate-pulse">
                              {b.driver.full_name?.substring(0,2) || 'DR'}
                            </div>
                            <div>
                              <h5 className="text-xs font-bold text-slate-900 dark:text-white leading-none mb-0.5">{b.driver.full_name}</h5>
                              <p className="text-[10px] text-slate-500 flex items-center gap-1"><Shield size={10} className="text-emerald-500 animate-pulse" /> Verified Paramedic</p>
                            </div>
                          </div>
                          <a
                            href={`tel:${b.driver.phone || '108'}`}
                            className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-all"
                          >
                            <Phone size={12} />
                          </a>
                        </div>
                      ) : active ? (
                        <div className="flex justify-between items-center gap-4 border-t border-slate-100 dark:border-slate-800/50 pt-2.5 mt-2.5">
                          <span className="text-[10px] text-slate-400 italic">Waiting for driver assignment...</span>
                          <button
                            onClick={() => handleCancelBooking(b.id)}
                            className="flex items-center gap-1 text-[10px] font-black text-rose-500 hover:text-rose-600 uppercase tracking-wider"
                          >
                            <X size={12} /> Cancel Booking
                          </button>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </ThemedSpotlightCard>
        </div>

      </div>
      </ModuleReveal>
    </div>
  );
};

export default BookAmbulance;
