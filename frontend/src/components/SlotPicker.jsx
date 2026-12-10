import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock, ChevronLeft, ChevronRight, CheckCircle2 } from 'lucide-react';
import api from '../lib/axios';

// Clinic hours: 09:00 – 18:00, every 30 min
const generateSlots = () => {
  const slots = [];
  for (let h = 9; h < 18; h++) {
    slots.push(`${String(h).padStart(2, '0')}:00`);
    slots.push(`${String(h).padStart(2, '0')}:30`);
  }
  return slots; // 18 slots
};
const ALL_SLOTS = generateSlots();

const toISO = (dateStr, timeStr) => {
  // Build a UTC ISO from local date + slot time
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh, mm, 0)).toISOString();
};

const fmt12 = (t) => {
  const [h, m] = t.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
};

const addDays = (date, n) => {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
};

const fmtDate = (d) =>
  d.toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' });

const toDateStr = (d) => d.toISOString().split('T')[0];

/**
 * SlotPicker
 * Props:
 *  - doctorId: string
 *  - value: ISO string (currently selected datetime)
 *  - onChange: (isoString) => void
 *  - excludeAptId: string | null  (for reschedule — skip this appointment when checking booked)
 */
const SlotPicker = ({ doctorId, value, onChange, excludeAptId }) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Derive currently selected date from value
  const initDate = value ? new Date(value) : addDays(today, 1);
  initDate.setHours(0, 0, 0, 0);

  const [selectedDate, setSelectedDate] = useState(initDate);
  const [selectedSlot, setSelectedSlot] = useState(
    value
      ? `${String(new Date(value).getHours()).padStart(2, '0')}:${String(new Date(value).getMinutes()).padStart(2, '0')}`
      : null
  );
  const [bookedSlots, setBookedSlots] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // Week view: 7 days starting from today
  const weekStart = today;
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const fetchBooked = useCallback(async (date) => {
    if (!doctorId) return;
    setIsLoading(true);
    try {
      const dateStr = toDateStr(date);
      const res = await api.get(`/appointments/slots/${doctorId}?date=${dateStr}`);
      setBookedSlots(res.data.bookedSlots || []);
    } catch {
      setBookedSlots([]);
    } finally {
      setIsLoading(false);
    }
  }, [doctorId]);

  useEffect(() => {
    fetchBooked(selectedDate);
  }, [selectedDate, fetchBooked]);

  const handleDayClick = (day) => {
    setSelectedDate(day);
    setSelectedSlot(null);
    onChange(null);
  };

  const handleSlotClick = (slot) => {
    if (bookedSlots.includes(slot)) return;
    setSelectedSlot(slot);
    onChange(toISO(toDateStr(selectedDate), slot));
  };

  const isToday = (d) => toDateStr(d) === toDateStr(today);
  const isPast = (d) => d < today;

  return (
    <div className="space-y-4">
      {/* Day strip */}
      <div>
        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
          <Calendar size={12} /> Select Date
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {days.map((day) => {
            const dateStr = toDateStr(day);
            const selected = toDateStr(selectedDate) === dateStr;
            const past = isPast(day);
            return (
              <button
                key={dateStr}
                type="button"
                disabled={past}
                onClick={() => handleDayClick(day)}
                className={`flex flex-col items-center shrink-0 w-14 py-3 rounded-2xl border-2 transition-all duration-200 ${
                  past
                    ? 'opacity-30 cursor-not-allowed border-transparent bg-slate-50 dark:bg-slate-800'
                    : selected
                    ? 'border-violet-500 bg-violet-500 text-white shadow-lg shadow-violet-500/30'
                    : 'border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-violet-300 dark:hover:border-violet-700'
                }`}
              >
                <span className={`text-[10px] font-bold uppercase ${selected ? 'text-violet-100' : 'text-slate-400'}`}>
                  {isToday(day) ? 'Today' : day.toLocaleDateString('en', { weekday: 'short' })}
                </span>
                <span className={`text-xl font-black leading-tight ${selected ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                  {day.getDate()}
                </span>
                <span className={`text-[9px] ${selected ? 'text-violet-200' : 'text-slate-400'}`}>
                  {day.toLocaleDateString('en', { month: 'short' })}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Slot grid */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Clock size={12} /> Available Slots — {fmtDate(selectedDate)}
          </p>
          {isLoading && (
            <div className="w-4 h-4 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
          )}
        </div>

        <div className="grid grid-cols-3 gap-2">
          {ALL_SLOTS.map((slot) => {
            const isBooked = bookedSlots.includes(slot);
            const isSelected = selectedSlot === slot;
            return (
              <motion.button
                key={slot}
                type="button"
                whileTap={!isBooked ? { scale: 0.95 } : {}}
                disabled={isBooked}
                onClick={() => handleSlotClick(slot)}
                className={`relative py-2.5 px-1 rounded-xl text-xs font-bold text-center transition-all duration-150 ${
                  isBooked
                    ? 'bg-slate-100 dark:bg-slate-800/50 text-slate-300 dark:text-slate-600 cursor-not-allowed line-through'
                    : isSelected
                    ? 'bg-violet-500 text-white shadow-md shadow-violet-500/30 ring-2 ring-violet-400 ring-offset-1'
                    : 'bg-emerald-50 dark:bg-emerald-900/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/20'
                }`}
              >
                {fmt12(slot)}
                {isBooked && (
                  <span className="absolute -top-1.5 -right-1.5 text-[8px] bg-red-400 text-white px-1 py-0.5 rounded-md font-black">
                    Full
                  </span>
                )}
                {isSelected && (
                  <CheckCircle2 size={10} className="absolute top-1 right-1 text-violet-200" />
                )}
              </motion.button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 mt-3 text-[10px] font-semibold text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-emerald-100 border border-emerald-300" /> Available
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-violet-500" /> Selected
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-slate-200" /> Booked
          </span>
        </div>
      </div>

      {/* Selected summary */}
      {selectedSlot && (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 p-3 rounded-xl bg-violet-50 dark:bg-violet-900/10 border border-violet-200 dark:border-violet-800/30 text-sm font-bold text-violet-700 dark:text-violet-300"
        >
          <CheckCircle2 size={16} className="text-violet-500 shrink-0" />
          Booked for {fmtDate(selectedDate)} at {fmt12(selectedSlot)}
        </motion.div>
      )}
    </div>
  );
};

export default SlotPicker;
