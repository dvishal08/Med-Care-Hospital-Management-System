import React, { useState, useEffect } from 'react';
import api from '../../lib/axios';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldAlert, MapPin, Clock, Phone, User, 
  CheckCircle2, Navigation, AlertCircle 
} from 'lucide-react';
import toast from 'react-hot-toast';
import { ModuleHeader } from '../../components/reactbits/MedcareModulePrimitives';

const DriverRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchRequests = async () => {
    try {
      const res = await api.get('/driver/active-requests');
      const declined = JSON.parse(localStorage.getItem('declined_emergencies') || '[]');
      const filtered = (res.data.emergencies || []).filter(e => !declined.includes(e.id));
      setRequests(filtered);
    } catch (err) {
      console.error('Failed to fetch requests', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
    const interval = setInterval(fetchRequests, 10000); // Poll every 10s
    return () => clearInterval(interval);
  }, []);

  const handleAccept = async (id) => {
    try {
      await api.patch(`/emergencies/${id}`, { 
        status: 'accepted', 
        driver_id: 'me', // handled by backend auth
        eta_minutes: 10 
      });
      toast.success('Emergency accepted!');
      fetchRequests();
    } catch (err) {
      toast.error('Failed to accept request');
    }
  };

  const handleDecline = (id) => {
    const declined = JSON.parse(localStorage.getItem('declined_emergencies') || '[]');
    localStorage.setItem('declined_emergencies', JSON.stringify([...new Set([...declined, id])]));
    setRequests(prev => prev.filter(r => r.id !== id));
    toast.error('Request declined');
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <ModuleHeader
        badge="Emergency Dispatch Feed"
        title="Emergency Requests"
        subtitle="Real-time SOS alerts from patients"
        titleClassName="text-3xl font-black text-slate-900 dark:text-white"
        className="mb-8"
        rightContent={
          <div className="flex items-center gap-2 px-4 py-2 bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 rounded-2xl font-bold text-sm animate-pulse">
            <AlertCircle size={18} />
            Live Monitoring Active
          </div>
        }
      />

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-12 h-12 border-4 border-rose-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800">
          <div className="w-20 h-20 bg-slate-50 dark:bg-slate-800 rounded-3xl flex items-center justify-center text-slate-400 mx-auto mb-6">
            <CheckCircle2 size={40} />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No Active Emergencies</h3>
          <p className="text-slate-500 dark:text-slate-400">All quiet for now. Stay alert!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {requests.map((req) => (
              <motion.div
                key={req.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-6 shadow-xl shadow-slate-200/50 dark:shadow-none border border-slate-100 dark:border-slate-800 relative overflow-hidden group"
              >
                {/* Status Badge */}
                <div className="absolute top-4 right-4 px-3 py-1 bg-rose-500 text-white text-[10px] font-black uppercase tracking-widest rounded-full">
                  Pending
                </div>

                <div className="flex items-center gap-4 mb-6">
                  <div className="w-14 h-14 rounded-2xl bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center text-violet-600 overflow-hidden">
                    {req.patient?.avatar_url ? (
                      <img src={req.patient.avatar_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <User size={28} />
                    )}
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900 dark:text-white leading-tight">{req.patient?.full_name}</h3>
                    <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">{req.type || 'Medical SOS'}</p>
                  </div>
                </div>

                <div className="space-y-4 mb-8">
                  <div className="flex items-start gap-3">
                    <div className="mt-1 p-2 rounded-xl bg-rose-50 dark:bg-rose-900/20 text-rose-500">
                      <MapPin size={16} />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Pickup Location</p>
                      <p className="text-sm text-slate-700 dark:text-slate-300 font-bold leading-relaxed">
                        {req.address || 'Location data unavailable'}
                      </p>
                      {req.latitude && req.longitude && (
                        <p className="text-xs text-rose-500 font-bold mt-1.5 flex items-center gap-1">
                          📍 Coordinates: {parseFloat(req.latitude).toFixed(6)}, {parseFloat(req.longitude).toFixed(6)}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
                    <div className="flex items-center gap-2">
                      <Clock size={16} className="text-blue-500" />
                      <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                        {new Date(req.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone size={16} className="text-emerald-500" />
                      <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                        {req.patient?.phone || 'No phone'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => handleAccept(req.id)}
                    className="flex-[2] py-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-black rounded-2xl hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 group-hover:bg-emerald-500 group-hover:text-white"
                  >
                    <Navigation size={18} />
                    Accept
                  </button>
                  <button
                    onClick={() => handleDecline(req.id)}
                    className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 text-slate-500 font-bold rounded-2xl hover:bg-rose-500 hover:text-white transition-all flex items-center justify-center"
                  >
                    Decline
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};

export default DriverRequests;
