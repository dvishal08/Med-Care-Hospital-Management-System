import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldAlert, Search, Loader2, MapPin, Navigation, 
  Clock, Ambulance, Phone, BarChart3, Radio, BatteryCharging, Gauge
} from 'lucide-react';
import api from '../../lib/axios';
import { supabase } from '../../lib/supabase';
import toast from 'react-hot-toast';
import { BlurText, ShinyText } from '../../components/reactbits/MedcareModulePrimitives';

const AdminEmergencies = () => {
  const [emergencies, setEmergencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('dispatch'); // dispatch | fleet | analytics

  const fetchEmergencies = async () => {
    try {
      const res = await api.get('/emergencies');
      setEmergencies(res.data.emergencies || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load emergencies');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmergencies();

    // Subscribe to database changes to keep the emergency list perfectly live
    const channel = supabase
      .channel('admin-emergencies-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'emergencies' }, () => {
        console.log('Emergency sync: emergencies table updated!');
        fetchEmergencies();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending': return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
      case 'accepted': return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'dispatched': return 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20';
      case 'arrived': return 'bg-cyan-500/10 text-cyan-500 border-cyan-500/20';
      case 'completed': return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
      case 'cancelled': return 'bg-red-500/10 text-red-500 border-red-500/20';
      default: return 'bg-slate-500/10 text-slate-500 border-slate-500/20';
    }
  };

  const filteredEmergencies = emergencies.filter(e => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      (e.patient?.full_name || '').toLowerCase().includes(query) ||
      (e.driver?.full_name || '').toLowerCase().includes(query) ||
      (e.type || '').toLowerCase().includes(query) ||
      (e.address || '').toLowerCase().includes(query)
    );
  });

  // Mock data for Fleet Telemetry Sub-module
  const fleetData = [
    { id: 'AMB-01', status: 'In Transit', driver: 'Rahul S.', battery: 85, speed: '42 km/h', location: 'Downtown Sector 4' },
    { id: 'AMB-02', status: 'Available', driver: 'Vikram M.', battery: 98, speed: '0 km/h', location: 'Medcare Central Hub' },
    { id: 'AMB-03', status: 'Maintenance', driver: 'Unassigned', battery: 45, speed: '0 km/h', location: 'Service Garage B' },
    { id: 'AMB-04', status: 'On Scene', driver: 'Priya K.', battery: 72, speed: '0 km/h', location: 'West End Suburb' },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row gap-6 justify-between items-start md:items-end">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-3 bg-red-500/10 rounded-2xl">
              <ShieldAlert className="w-6 h-6 text-red-500" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest mb-0.5">
                <ShinyText text="Real-Time Emergency Operations" speed={3} color="#f87171" shineColor="#ffffff" />
              </p>
              <BlurText
                text="Emergency Command Center"
                trigger="load"
                animateBy="words"
                delay={45}
                stepDuration={0.22}
                className="text-3xl font-bold text-slate-900 dark:text-white"
              />
            </div>
          </div>
          <p className="text-slate-500 dark:text-slate-400">Monitor all hospital emergencies, fleet telemetry, and response analytics in real-time.</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 border-b border-slate-200 dark:border-slate-800">
        {[
          { id: 'dispatch', label: 'Live Dispatch', icon: Navigation },
          { id: 'fleet', label: 'Fleet Telemetry', icon: Radio },
          { id: 'analytics', label: 'Incident Analytics', icon: BarChart3 }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-all whitespace-nowrap ${
              activeTab === tab.id 
                ? 'bg-red-500 text-white shadow-lg shadow-red-500/25' 
                : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* TAB 1: Live Dispatch */}
        {activeTab === 'dispatch' && (
          <motion.div
            key="dispatch"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search emergencies by patient, driver, type..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-red-500/50 outline-none transition-all dark:text-white"
                />
              </div>
              <div className="flex gap-2">
                <div className="px-4 py-3 bg-red-500/10 text-red-500 rounded-xl font-medium border border-red-500/20 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                  {emergencies.filter(e => e.status === 'pending').length} Pending
                </div>
              </div>
            </div>

            {loading ? (
              <div className="flex flex-col items-center justify-center py-24 text-slate-500">
                <Loader2 className="w-10 h-10 animate-spin mb-4 text-red-500" />
                <p>Scanning global emergency network...</p>
              </div>
            ) : filteredEmergencies.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="w-24 h-24 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-6">
                  <ShieldAlert className="w-10 h-10 text-slate-400" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No emergencies found</h3>
                <p className="text-slate-500">The dispatch system is clear.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {filteredEmergencies.map((em, index) => (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.05 }}
                    key={em.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm hover:shadow-xl transition-all relative overflow-hidden"
                  >
                    <div className={`absolute top-0 left-0 w-full h-1 ${em.status === 'pending' ? 'bg-red-500' : 'bg-indigo-500'}`} />
                    <div className="flex justify-between items-start mb-6">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <span className={`px-3 py-1 rounded-full text-xs font-bold border uppercase tracking-wider ${getStatusBadge(em.status)}`}>
                            {em.status}
                          </span>
                          <span className="text-sm font-medium text-slate-500 flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            {new Date(em.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                          {em.type || 'General Emergency'}
                        </h3>
                      </div>
                      {em.priority && (
                        <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-500/10 flex items-center justify-center border border-red-100 dark:border-red-500/20">
                          <span className="font-bold text-red-600 dark:text-red-400">{em.priority}</span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-4 mb-6">
                      <div className="flex items-start gap-3 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
                        <MapPin className="w-5 h-5 text-indigo-500 mt-0.5 shrink-0" />
                        <div>
                          <p className="text-sm font-medium text-slate-900 dark:text-white">
                            {em.address || 'Location coordinates only'}
                          </p>
                          {em.latitude && em.longitude && (
                            <p className="text-xs text-slate-500 mt-1 font-mono">
                              {em.latitude}, {em.longitude}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 border border-slate-100 dark:border-slate-800 rounded-2xl">
                          <p className="text-xs text-slate-500 uppercase font-bold mb-2">Patient</p>
                          {em.patient ? (
                            <div>
                              <p className="font-semibold text-slate-900 dark:text-white truncate">{em.patient.full_name}</p>
                              <p className="text-sm text-slate-500 flex items-center gap-1 mt-1">
                                <Phone className="w-3 h-3" /> {em.patient.phone || 'N/A'}
                              </p>
                            </div>
                          ) : <p className="text-sm text-slate-400 italic">Unknown</p>}
                        </div>

                        <div className="p-4 border border-slate-100 dark:border-slate-800 rounded-2xl">
                          <p className="text-xs text-slate-500 uppercase font-bold mb-2">Driver</p>
                          {em.driver ? (
                            <div>
                              <p className="font-semibold text-slate-900 dark:text-white truncate">{em.driver.full_name}</p>
                              <p className="text-sm text-slate-500 flex items-center gap-1 mt-1">
                                <Phone className="w-3 h-3" /> {em.driver.phone || 'N/A'}
                              </p>
                            </div>
                          ) : (
                            <p className="text-sm text-orange-500 italic font-medium flex items-center gap-1">
                              <Loader2 className="w-3 h-3 animate-spin" /> Unassigned
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* TAB 2: Fleet Telemetry */}
        {activeTab === 'fleet' && (
          <motion.div
            key="fleet"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            {fleetData.map((fleet, i) => (
              <div key={fleet.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                      <Ambulance className="w-6 h-6 text-slate-700 dark:text-slate-300" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-slate-900 dark:text-white">{fleet.id}</h3>
                      <p className="text-sm text-slate-500">Driver: {fleet.driver}</p>
                    </div>
                  </div>
                  <span className={`px-4 py-1.5 rounded-full text-sm font-bold border ${
                    fleet.status === 'In Transit' ? 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20' :
                    fleet.status === 'Available' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
                    fleet.status === 'On Scene' ? 'bg-orange-500/10 text-orange-500 border-orange-500/20' :
                    'bg-red-500/10 text-red-500 border-red-500/20'
                  }`}>
                    {fleet.status}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl flex flex-col items-center justify-center text-center">
                    <BatteryCharging className="w-6 h-6 text-emerald-500 mb-2" />
                    <p className="text-2xl font-black text-slate-900 dark:text-white">{fleet.battery}%</p>
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">EV Battery</p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl flex flex-col items-center justify-center text-center">
                    <Gauge className="w-6 h-6 text-blue-500 mb-2" />
                    <p className="text-2xl font-black text-slate-900 dark:text-white">{fleet.speed}</p>
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Speed</p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl flex flex-col items-center justify-center text-center">
                    <MapPin className="w-6 h-6 text-red-500 mb-2" />
                    <p className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">{fleet.location}</p>
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-1">Zone</p>
                  </div>
                </div>
              </div>
            ))}
          </motion.div>
        )}

        {/* TAB 3: Incident Analytics */}
        {activeTab === 'analytics' && (
          <motion.div
            key="analytics"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-6"
          >
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col justify-center items-center text-center">
              <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mb-4">
                <Clock className="w-8 h-8 text-red-500" />
              </div>
              <h4 className="text-4xl font-black text-slate-900 dark:text-white">6m 12s</h4>
              <p className="text-slate-500 mt-2 font-medium">Avg. Response Time</p>
              <div className="mt-4 text-sm text-emerald-500 font-bold bg-emerald-500/10 px-3 py-1 rounded-full">
                ↓ 1.2m from last month
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col justify-center items-center text-center">
              <div className="w-16 h-16 rounded-full bg-indigo-500/10 flex items-center justify-center mb-4">
                <ShieldAlert className="w-8 h-8 text-indigo-500" />
              </div>
              <h4 className="text-4xl font-black text-slate-900 dark:text-white">142</h4>
              <p className="text-slate-500 mt-2 font-medium">Total Incidents (30 Days)</p>
              <div className="mt-4 text-sm text-red-500 font-bold bg-red-500/10 px-3 py-1 rounded-full">
                ↑ 12 from last month
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
              <h4 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Incident Density</h4>
              <div className="space-y-4">
                {[
                  { zone: 'Downtown Sector', count: 45, width: '100%' },
                  { zone: 'North Industrial', count: 32, width: '70%' },
                  { zone: 'West End Suburb', count: 28, width: '60%' },
                  { zone: 'East Residential', count: 18, width: '40%' },
                ].map(stat => (
                  <div key={stat.zone}>
                    <div className="flex justify-between text-sm font-medium mb-1">
                      <span className="text-slate-700 dark:text-slate-300">{stat.zone}</span>
                      <span className="text-slate-900 dark:text-white">{stat.count}</span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2">
                      <div className="bg-red-500 h-2 rounded-full" style={{ width: stat.width }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminEmergencies;
