import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../../lib/axios';
import toast from 'react-hot-toast';
import { HeartPulse, User, Calendar, AlertCircle, CheckCircle2, ShieldPlus } from 'lucide-react';
import { BlurText, ShinyText } from '../../components/reactbits/MedcareModulePrimitives';

const AdminAssignNurses = () => {
  const [patients, setPatients] = useState([]);
  const [nurses, setNurses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);

  const [form, setForm] = useState({
    patient_id: '',
    nurse_id: '',
    task: '',
    ward: 'General Ward',
    priority: 'normal',
    scheduled_at: ''
  });

  const fetchData = async () => {
    try {
      const [patientsRes, nursesRes] = await Promise.all([
        api.get('/admin/users'), // Reusing the same endpoint to get users
        api.get('/nurse/list')
      ]);
      // Filter out only patients
      const patientList = (patientsRes.data.users || []).filter(u => u.role === 'Patient');
      setPatients(patientList);
      setNurses(nursesRes.data.nurses || []);
    } catch (err) {
      toast.error('Failed to load data for assignment');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.patient_id || !form.nurse_id || !form.task) {
      return toast.error('Please fill in all required fields');
    }
    
    setAssigning(true);
    try {
      await api.post('/doctor/assign-nurse', form);
      toast.success('Nurse assigned to patient successfully!');
      setForm({ ...form, task: '', patient_id: '', nurse_id: '' });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to assign nurse');
    } finally {
      setAssigning(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center">
        <HeartPulse size={40} className="animate-pulse text-violet-500 mx-auto mb-4" />
        <p className="text-slate-500">Loading directory...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-violet-500/30">
          <ShieldPlus size={24} />
        </div>
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest mb-0.5">
            <ShinyText text="Ward Staffing Control" speed={3.5} color="#94a3b8" shineColor="#8b5cf6" />
          </p>
          <BlurText
            text="Assign Nurse"
            trigger="load"
            animateBy="words"
            delay={45}
            stepDuration={0.22}
            className="text-2xl font-black text-slate-900 dark:text-white"
          />
          <p className="text-sm text-slate-500">Directly assign nurses to patients across the hospital</p>
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-3xl p-8 border-t-4 border-t-violet-500 shadow-xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Patient Selection */}
            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1.5">
                <User size={16} className="text-violet-500" /> Select Patient *
              </label>
              <select required value={form.patient_id} onChange={e => setForm({...form, patient_id: e.target.value})}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-violet-500">
                <option value="">-- Choose a Patient --</option>
                {patients.map(p => (
                  <option key={p.id} value={p.id}>{p.full_name} ({p.email})</option>
                ))}
              </select>
            </div>

            {/* Nurse Selection */}
            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1.5">
                <HeartPulse size={16} className="text-emerald-500" /> Select Nurse *
              </label>
              <select required value={form.nurse_id} onChange={e => setForm({...form, nurse_id: e.target.value})}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-emerald-500">
                <option value="">-- Choose a Nurse --</option>
                {nurses.map(n => (
                  <option key={n.id} value={n.id}>{n.full_name} {n.gender ? `(${n.gender})` : ''}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Task Description *</label>
            <input required type="text" value={form.task} onChange={e => setForm({...form, task: e.target.value})}
              placeholder="e.g. Daily IV drip, Vitals monitoring, Post-surgery care..."
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-violet-500" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Ward</label>
              <input type="text" value={form.ward} onChange={e => setForm({...form, ward: e.target.value})}
                placeholder="e.g. General Ward"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-violet-500" />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1.5">
                <AlertCircle size={16} className="text-amber-500" /> Priority
              </label>
              <select value={form.priority} onChange={e => setForm({...form, priority: e.target.value})}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-amber-500">
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1.5">
                <Calendar size={16} className="text-blue-500" /> Scheduled At
              </label>
              <input type="datetime-local" value={form.scheduled_at} onChange={e => setForm({...form, scheduled_at: e.target.value})}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <button type="submit" disabled={assigning}
              className="w-full py-4 rounded-xl font-black text-white shadow-xl shadow-violet-500/20 transition-all hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2 text-lg"
              style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}>
              {assigning ? 'Assigning...' : <><CheckCircle2 size={20} /> Assign Nurse to Patient</>}
            </button>
          </div>

        </form>
      </motion.div>
    </div>
  );
};

export default AdminAssignNurses;
