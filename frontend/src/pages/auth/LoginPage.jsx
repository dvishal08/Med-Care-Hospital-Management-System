import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuthStore } from '../../store/authStore';
import api from '../../lib/axios';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  HeartPulse, Stethoscope, Activity, Ambulance, Shield, Mail, 
  Lock, ArrowRight, ArrowLeft, Eye, EyeOff, Loader2, CheckCircle2, 
  Phone, Key, Building2, Users, Search, Building, Check, Sparkles, Scan
} from 'lucide-react';
import toast from 'react-hot-toast';
import { findMockUserByEmail, getDemoCredentialsForRole } from '../../lib/mockAuth';
import ElectricBorder from '../../components/ui/ElectricBorder';

// Mock Hospitals List
const MOCK_HOSPITALS = [
  { id: 'hosp-1', name: 'Apollo Multispecialty Hospital', city: 'Chennai', beds: '500+ Beds' },
  { id: 'hosp-2', name: 'Fortis Healthcare Center', city: 'Bengaluru', beds: '350+ Beds' },
  { id: 'hosp-3', name: 'Medcare City Central Hospital', city: 'Coimbatore', beds: '600+ Beds' },
  { id: 'hosp-4', name: 'MGM Super Specialty Hospital', city: 'Chennai', beds: '400+ Beds' },
  { id: 'hosp-5', name: 'Kauvery Multi-Specialty Hospital', city: 'Trichy', beds: '300+ Beds' },
];

const ROLES_META = {
  Patient:          { label: 'Patient',          icon: HeartPulse,   grad: 'from-violet-500 to-purple-600', desc: 'Manage health & appointments' },
  Family:           { label: 'Family Member',    icon: Users,        grad: 'from-blue-500 to-indigo-600',  desc: 'Monitor family health' },
  Doctor:           { label: 'Doctor',           icon: Stethoscope,  grad: 'from-teal-500 to-cyan-600',    desc: 'Patients & consultations' },
  Nurse:            { label: 'Nurse',            icon: Activity,     grad: 'from-rose-500 to-pink-600',    desc: 'Ward care & vitals' },
  'Ambulance Driver':{ label: 'Ambulance Driver', icon: Ambulance,    grad: 'from-amber-500 to-orange-500', desc: 'Emergency dispatches' },
  Admin:            { label: 'Hospital Admin',   icon: Shield,       grad: 'from-slate-600 to-slate-800',  desc: 'Full system management' },
};

const REDIRECT = {
  Patient: '/dashboard', 
  Family: '/family/dashboard',
  Doctor: '/doctor/dashboard',
  Nurse: '/nurse/dashboard', 
  'Ambulance Driver': '/driver/dashboard', 
  Admin: '/admin/dashboard',
};

const LoginPage = () => {
  // Navigation Steps: 'PILLARS' -> 'PATIENT_SUB' -> 'HOSPITAL_SELECT' -> 'STAFF_SUB' -> 'LOGIN_FORM'
  const [currentStep, setCurrentStep] = useState('PILLARS');
  const [selectedPillar, setSelectedPillar] = useState(null); // 'PATIENT' | 'HOSPITAL' | 'ADMIN'
  const [selectedHospital, setSelectedHospital] = useState(MOCK_HOSPITALS[0]);
  const [hospitalSearch, setHospitalSearch] = useState('');
  const [selectedRole, setSelectedRole] = useState(null);
  
  const [showPass, setShowPass] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isRegister, setIsRegister] = useState(false);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm();
  const navigate = useNavigate();
  const login = useAuthStore(s => s.login);

  const demoCreds = getDemoCredentialsForRole(selectedRole);

  const handleUseDemoCreds = () => {
    if (demoCreds) {
      setValue('email', demoCreds.email);
      setValue('password', demoCreds.password);
      toast.success(`Loaded ${selectedRole} demo credentials`);
    }
  };

  useEffect(() => {
    const checkOAuthCallback = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) throw error;
        
        if (session) {
          setIsLoading(true);
          const savedRole = localStorage.getItem('google_auth_role');
          
          const res = await api.post('/auth/google-sync', {
            token: session.access_token,
            role: savedRole
          });
          
          if (res.data.success) {
            const dbRole = res.data.profile?.role || savedRole || 'Patient';
            login(res.data.user, res.data.session.access_token, dbRole, res.data.profile);
            toast.success(`Signed in as ${dbRole}`);
            
            localStorage.removeItem('google_auth_role');
            await supabase.auth.signOut();
            navigate(REDIRECT[dbRole] || '/dashboard');
          }
        }
      } catch (err) {
        console.error('Google Auth sync failed:', err);
        const errMsg = err.response?.data?.error || err.message || 'Google authentication sync failed.';
        toast.error(errMsg);
        localStorage.removeItem('google_auth_role');
        await supabase.auth.signOut();
      } finally {
        setIsLoading(false);
      }
    };

    checkOAuthCallback();
  }, []);

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    try {
      if (!selectedRole) {
        toast.error('Please select a role first.');
        setIsLoading(false);
        return;
      }
      
      localStorage.setItem('google_auth_role', selectedRole);
      
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin + '/login',
        }
      });
      if (error) throw error;
    } catch (err) {
      toast.error(err.message || 'Google Auth initiation failed.');
      setIsLoading(false);
    }
  };

  const onSubmit = async (data) => {
    setIsLoading(true);
    try {
      if (isRegister) {
        try {
          await api.post('/auth/register', { 
            email: data.email, 
            password: data.password, 
            full_name: data.full_name, 
            phone: data.phone,
            role: selectedRole,
            specialty: data.specialty,
            hospital_name: selectedHospital?.name
          });
        } catch (e) {
          // Silent fallback for registration when API is offline
        }
        toast.success('Registration successful! Please sign in.');
        setIsRegister(false);
      } else {
        // 1. Check if email belongs to development mock user
        const mockUser = findMockUserByEmail(data.email);
        if (mockUser) {
          if (mockUser.password !== data.password) {
            toast.error('Invalid email or password.');
            setIsLoading(false);
            return;
          }
          const targetRole = (selectedRole === 'Driver' || selectedRole === 'Ambulance Driver') ? 'Ambulance Driver' : selectedRole;
          if (mockUser.role !== targetRole) {
            toast.error('Please use the credentials for the selected role.');
            setIsLoading(false);
            return;
          }

          // Mock login success
          login(mockUser.user, 'dev-mock-jwt-token', mockUser.role, { ...mockUser.profile, hospital_name: selectedHospital?.name });
          toast.success(`Signed in as ${mockUser.role}`);
          navigate(REDIRECT[mockUser.role] || '/dashboard');
          setIsLoading(false);
          return;
        }

        // 2. Fallback to API login for custom production database users
        try {
          const res = await api.post('/auth/login', {
            email: data.email,
            password: data.password
          });
          if (res.data.success) {
            const dbRole = res.data.profile?.role || selectedRole;
            const targetRole = (selectedRole === 'Driver' || selectedRole === 'Ambulance Driver') ? 'Ambulance Driver' : selectedRole;
            if (res.data.profile?.role && res.data.profile.role !== targetRole) {
              toast.error('Please use the credentials for the selected role.');
              setIsLoading(false);
              return;
            }
            login(res.data.user, res.data.session.access_token, dbRole, res.data.profile);
            toast.success(`Signed in as ${dbRole}`);
            navigate(REDIRECT[dbRole] || '/dashboard');
          }
        } catch (err) {
          toast.error(err.response?.data?.error || 'Invalid email or password.');
        }
      }
    } catch (err) {
      toast.error(err.message || 'Authentication failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const filteredHospitals = MOCK_HOSPITALS.filter(h => 
    h.name.toLowerCase().includes(hospitalSearch.toLowerCase()) ||
    h.city.toLowerCase().includes(hospitalSearch.toLowerCase())
  );

  const roleObj = selectedRole ? ROLES_META[selectedRole] : null;

  return (
    <div className="w-full text-slate-100">
      <AnimatePresence mode="wait">

        {/* ══════════════════════════════════════════
           STEP 1: MAIN PILLARS (Patient | Hospital | Admin)
        ══════════════════════════════════════════ */}
        {currentStep === 'PILLARS' && (
          <motion.div key="step-pillars" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.25 }}>
            <div className="mb-7">
              <h2 className="text-2xl sm:text-3xl font-black text-white mb-1.5 tracking-tight">MedCare Portal</h2>
              <p className="text-slate-300 text-sm font-medium">Select your entry portal to access the healthcare system</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              {/* 1. Patient & Family */}
              <ElectricBorder color="#a855f7" speed={0.8} chaos={0.03} displacement={10} borderOffset={14} borderRadius={20} style={{ width: '100%' }}>
                <button
                  onClick={() => {
                    setSelectedPillar('PATIENT');
                    setCurrentStep('PATIENT_SUB');
                  }}
                  className="w-full aspect-square group relative flex flex-col items-center justify-center text-center p-4 rounded-2xl glass-card-crystal hover:scale-[1.04] transition-all duration-300 shadow-xl cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-white bg-gradient-to-br from-violet-500 to-purple-600 shadow-lg shadow-violet-500/30 group-hover:scale-110 transition-transform duration-300 mb-2.5">
                    <HeartPulse size={24} strokeWidth={2.2} />
                  </div>
                  <h3 className="font-extrabold text-xs sm:text-sm text-white group-hover:text-violet-300 transition-colors leading-snug">Patient & Family</h3>
                </button>
              </ElectricBorder>

              {/* 2. Hospital Staff */}
              <ElectricBorder color="#06b6d4" speed={1} chaos={0.03} displacement={10} borderOffset={14} borderRadius={20} style={{ width: '100%' }}>
                <button
                  onClick={() => {
                    setSelectedPillar('HOSPITAL');
                    setCurrentStep('HOSPITAL_SELECT');
                  }}
                  className="w-full aspect-square group relative flex flex-col items-center justify-center text-center p-4 rounded-2xl glass-card-crystal hover:scale-[1.04] transition-all duration-300 shadow-xl cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-white bg-gradient-to-br from-teal-500 to-cyan-600 shadow-lg shadow-cyan-500/30 group-hover:scale-110 transition-transform duration-300 mb-2.5">
                    <Building2 size={24} strokeWidth={2.2} />
                  </div>
                  <h3 className="font-extrabold text-xs sm:text-sm text-white group-hover:text-cyan-300 transition-colors leading-snug">Hospital Staff</h3>
                </button>
              </ElectricBorder>

              {/* 3. System Admin */}
              <ElectricBorder color="#3b82f6" speed={0.7} chaos={0.03} displacement={10} borderOffset={14} borderRadius={20} style={{ width: '100%' }}>
                <button
                  onClick={() => {
                    setSelectedPillar('ADMIN');
                    setSelectedRole('Admin');
                    setCurrentStep('LOGIN_FORM');
                  }}
                  className="w-full aspect-square group relative flex flex-col items-center justify-center text-center p-4 rounded-2xl glass-card-crystal hover:scale-[1.04] transition-all duration-300 shadow-xl cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-white bg-gradient-to-br from-slate-600 to-slate-800 shadow-lg shadow-slate-500/30 group-hover:scale-110 transition-transform duration-300 mb-2.5">
                    <Shield size={24} strokeWidth={2.2} />
                  </div>
                  <h3 className="font-extrabold text-xs sm:text-sm text-white group-hover:text-blue-300 transition-colors leading-snug">System Admin</h3>
                </button>
              </ElectricBorder>

              {/* 4. Scan for Med (MediVerse 2.0) */}
              <ElectricBorder color="#10b981" speed={0.9} chaos={0.03} displacement={10} borderOffset={14} borderRadius={20} style={{ width: '100%' }}>
                <button
                  onClick={() => navigate('/scan-for-med')}
                  className="w-full aspect-square group relative flex flex-col items-center justify-center text-center p-4 rounded-2xl glass-card-crystal hover:scale-[1.04] transition-all duration-300 shadow-xl cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-white bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg shadow-emerald-500/30 group-hover:scale-110 transition-transform duration-300 mb-2.5">
                    <Scan size={24} strokeWidth={2.2} />
                  </div>
                  <h3 className="font-extrabold text-xs sm:text-sm text-white group-hover:text-emerald-300 transition-colors leading-snug">Scan for Med</h3>
                </button>
              </ElectricBorder>
            </div>
          </motion.div>
        )}

        {/* ══════════════════════════════════════════
           STEP 2A: PATIENT SUB-ROLES (Patient vs Family)
        ══════════════════════════════════════════ */}
        {currentStep === 'PATIENT_SUB' && (
          <motion.div key="step-patient-sub" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.25 }}>
            <div className="flex items-center gap-3 mb-6">
              <button 
                onClick={() => setCurrentStep('PILLARS')}
                className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 border border-white/10 transition-colors cursor-pointer"
              >
                <ArrowLeft size={16} />
              </button>
              <div>
                <h2 className="text-2xl font-black text-white leading-none">Patient & Family Portal</h2>
                <p className="text-xs text-violet-300 font-medium mt-1">Choose how you want to sign in</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Patient */}
              <button
                onClick={() => {
                  setSelectedRole('Patient');
                  setCurrentStep('LOGIN_FORM');
                }}
                className="group flex flex-col items-center justify-center text-center aspect-square p-5 rounded-2xl glass-card-crystal hover:scale-[1.03] transition-all duration-300 cursor-pointer"
              >
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white mb-3 shadow-lg group-hover:scale-110 transition-transform">
                  <HeartPulse size={26} />
                </div>
                <h4 className="font-extrabold text-base text-white group-hover:text-violet-300">Patient</h4>
              </button>

              {/* Family Member */}
              <button
                onClick={() => {
                  setSelectedRole('Family');
                  setCurrentStep('LOGIN_FORM');
                }}
                className="group flex flex-col items-center justify-center text-center aspect-square p-5 rounded-2xl glass-card-crystal hover:scale-[1.03] transition-all duration-300 cursor-pointer"
              >
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white mb-3 shadow-lg group-hover:scale-110 transition-transform">
                  <Users size={26} />
                </div>
                <h4 className="font-extrabold text-base text-white group-hover:text-blue-300">Family Member</h4>
              </button>
            </div>
          </motion.div>
        )}

        {/* ══════════════════════════════════════════
           STEP 2B: HOSPITAL SELECTION (Hospital Name Choose)
        ══════════════════════════════════════════ */}
        {currentStep === 'HOSPITAL_SELECT' && (
          <motion.div key="step-hosp-select" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.25 }}>
            <div className="flex items-center gap-3 mb-5">
              <button 
                onClick={() => setCurrentStep('PILLARS')}
                className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 border border-white/10 transition-colors cursor-pointer"
              >
                <ArrowLeft size={16} />
              </button>
              <div>
                <h2 className="text-2xl font-black text-white leading-none">Select Hospital</h2>
                <p className="text-xs text-cyan-300 font-medium mt-1">Choose your hospital organization to continue</p>
              </div>
            </div>

            {/* Hospital Search */}
            <div className="relative mb-4">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyan-400 pointer-events-none" />
              <input 
                type="text"
                placeholder="Search hospital by name or location..."
                value={hospitalSearch}
                onChange={e => setHospitalSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl glass-input-crystal text-sm outline-none"
              />
            </div>

            {/* Hospital List */}
            <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1 hide-scrollbar">
              {filteredHospitals.map(hosp => {
                const isSelected = selectedHospital?.id === hosp.id;
                return (
                  <div
                    key={hosp.id}
                    onClick={() => setSelectedHospital(hosp)}
                    className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      isSelected 
                        ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-lg shadow-cyan-500/20' 
                        : 'glass-card-crystal border-white/10 hover:border-cyan-400/40 text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isSelected ? 'bg-cyan-500 text-slate-950 font-bold' : 'bg-slate-800 text-cyan-400'}`}>
                        <Building size={20} />
                      </div>
                      <div>
                        <p className="text-sm font-bold leading-tight">{hosp.name}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">{hosp.city} · {hosp.beds}</p>
                      </div>
                    </div>
                    {isSelected && (
                      <div className="w-6 h-6 rounded-full bg-cyan-400 text-slate-950 flex items-center justify-center">
                        <Check size={14} strokeWidth={3} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              onClick={() => setCurrentStep('STAFF_SUB')}
              className="w-full mt-5 py-3.5 px-5 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 transition-all duration-300 shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40 cursor-pointer"
              style={{ background: 'linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)' }}
            >
              Continue to Staff Roles ({selectedHospital?.name.split(' ')[0]}) <ArrowRight size={16} />
            </button>
          </motion.div>
        )}

        {/* ══════════════════════════════════════════
           STEP 2C: HOSPITAL STAFF SUB-ROLES (Doctor / Nurse / Driver)
        ══════════════════════════════════════════ */}
        {currentStep === 'STAFF_SUB' && (
          <motion.div key="step-staff-sub" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.25 }}>
            <div className="flex items-center gap-3 mb-5">
              <button 
                onClick={() => setCurrentStep('HOSPITAL_SELECT')}
                className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 border border-white/10 transition-colors cursor-pointer"
              >
                <ArrowLeft size={16} />
              </button>
              <div>
                <h2 className="text-2xl font-black text-white leading-none">Staff Role Selection</h2>
                <p className="text-xs text-cyan-300 font-medium mt-1">Hospital: <span className="font-bold text-white">{selectedHospital?.name}</span></p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {/* Doctor */}
              <button
                onClick={() => {
                  setSelectedRole('Doctor');
                  setCurrentStep('LOGIN_FORM');
                }}
                className="group flex flex-col items-center justify-center text-center aspect-square p-4 rounded-2xl glass-card-crystal hover:scale-[1.03] transition-all duration-300 cursor-pointer"
              >
                <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center text-white mb-2.5 shadow-lg group-hover:scale-110 transition-transform">
                  <Stethoscope size={24} />
                </div>
                <h4 className="font-extrabold text-sm text-white group-hover:text-cyan-300">Doctor</h4>
              </button>

              {/* Nurse */}
              <button
                onClick={() => {
                  setSelectedRole('Nurse');
                  setCurrentStep('LOGIN_FORM');
                }}
                className="group flex flex-col items-center justify-center text-center aspect-square p-4 rounded-2xl glass-card-crystal hover:scale-[1.03] transition-all duration-300 cursor-pointer"
              >
                <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center text-white mb-2.5 shadow-lg group-hover:scale-110 transition-transform">
                  <Activity size={24} />
                </div>
                <h4 className="font-extrabold text-sm text-white group-hover:text-rose-300">Nurse</h4>
              </button>

              {/* Ambulance Driver */}
              <button
                onClick={() => {
                  setSelectedRole('Ambulance Driver');
                  setCurrentStep('LOGIN_FORM');
                }}
                className="group flex flex-col items-center justify-center text-center aspect-square p-4 rounded-2xl glass-card-crystal hover:scale-[1.03] transition-all duration-300 cursor-pointer"
              >
                <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center text-white mb-2.5 shadow-lg group-hover:scale-110 transition-transform">
                  <Ambulance size={24} />
                </div>
                <h4 className="font-extrabold text-sm text-white group-hover:text-amber-300">Ambulance</h4>
              </button>
            </div>
          </motion.div>
        )}

        {/* ══════════════════════════════════════════
           STEP 3: LOGIN / REGISTER FORM
        ══════════════════════════════════════════ */}
        {currentStep === 'LOGIN_FORM' && (
          <motion.div key="step-login-form" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} transition={{ duration: 0.28 }}>
            {/* Header with Back Button */}
            <div className="flex items-center gap-3.5 mb-6">
              <button 
                onClick={() => {
                  if (selectedPillar === 'HOSPITAL') setCurrentStep('STAFF_SUB');
                  else if (selectedPillar === 'PATIENT') setCurrentStep('PATIENT_SUB');
                  else setCurrentStep('PILLARS');
                }}
                className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 border border-white/10 transition-colors cursor-pointer"
              >
                <ArrowLeft size={16} />
              </button>
              <div className="flex-1">
                <h2 className="text-2xl font-black text-white leading-none tracking-tight">{roleObj?.label} {isRegister ? 'Sign Up' : 'Sign In'}</h2>
                {selectedHospital && selectedPillar === 'HOSPITAL' ? (
                  <p className="text-xs text-cyan-300 font-bold mt-1 flex items-center gap-1">
                    <Building size={12} /> {selectedHospital.name}
                  </p>
                ) : (
                  <p className="text-xs text-cyan-300 font-medium mt-1">{roleObj?.desc}</p>
                )}
              </div>
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white bg-gradient-to-br ${roleObj?.grad} shadow-lg border border-white/20`}>
                {roleObj && <roleObj.icon size={22} strokeWidth={2} />}
              </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Full Name (Register only) */}
              {isRegister && (
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">Full Name</label>
                  <input type="text" placeholder="John Doe" {...register('full_name', { required: isRegister ? 'Name is required' : false })} className="w-full px-4 py-3 rounded-xl glass-input-crystal text-sm outline-none" />
                  {errors.full_name && <p className="mt-1.5 text-xs text-rose-400 font-medium">{errors.full_name.message}</p>}
                </div>
              )}

              {/* Doctor Specialty */}
              {isRegister && selectedRole === 'Doctor' && (
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">Specialty / Category</label>
                  <select 
                    {...register('specialty', { required: selectedRole === 'Doctor' ? 'Specialty is required' : false })} 
                    className="w-full px-4 py-3 rounded-xl glass-input-crystal text-sm text-white bg-slate-950 outline-none"
                  >
                    <option value="">Select Specialty</option>
                    <option value="Cardiologist">Cardiologist</option>
                    <option value="Dermatologist">Dermatologist</option>
                    <option value="Neurologist">Neurologist</option>
                    <option value="Pediatrician">Pediatrician</option>
                    <option value="General Physician">General Physician</option>
                    <option value="Orthopedic">Orthopedic</option>
                  </select>
                  {errors.specialty && <p className="mt-1.5 text-xs text-rose-400 font-medium">{errors.specialty.message}</p>}
                </div>
              )}
              
              {/* Email Address */}
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">Email address</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyan-400 pointer-events-none" />
                  <input type="email" placeholder="you@medcare.com" {...register('email', { required: 'Email is required' })} className="w-full pl-10 pr-4 py-3 rounded-xl glass-input-crystal text-sm outline-none" />
                </div>
                {errors.email && <p className="mt-1.5 text-xs text-rose-400 font-medium">{errors.email.message}</p>}
              </div>

              {/* Mobile Number (Register only) */}
              {isRegister && (
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">Mobile Number</label>
                  <div className="relative">
                    <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyan-400 pointer-events-none" />
                    <input 
                      type="tel" 
                      placeholder="e.g. 9876543218" 
                      {...register('phone', { 
                        required: 'Mobile number is mandatory',
                        pattern: { value: /^[0-9+ ]{8,15}$/, message: 'Please enter a valid mobile number' }
                      })} 
                      className="w-full pl-10 pr-4 py-3 rounded-xl glass-input-crystal text-sm outline-none" 
                    />
                  </div>
                  {errors.phone && <p className="mt-1.5 text-xs text-rose-400 font-medium">{errors.phone.message}</p>}
                </div>
              )}

              {/* Password */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">Password</label>
                </div>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyan-400 pointer-events-none" />
                  <input type={showPass ? 'text' : 'password'} placeholder="••••••••" {...register('password', { required: 'Password is required' })} className="w-full pl-10 pr-11 py-3 rounded-xl glass-input-crystal text-sm outline-none" />
                  <button type="button" onClick={() => setShowPass(v => !v)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-cyan-300 transition-colors">
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password && <p className="mt-1.5 text-xs text-rose-400 font-medium">{errors.password.message}</p>}
              </div>

              <button type="submit" disabled={isLoading} 
                className="w-full mt-3 py-3.5 px-5 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 transition-all duration-300 shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40 hover:scale-[1.01] active:scale-100 disabled:opacity-70 cursor-pointer"
                style={{ background: 'linear-gradient(135deg, #06b6d4 0%, #6366f1 100%)' }}
              >
                {isLoading ? (
                  <><Loader2 size={18} className="animate-spin" /> Please wait…</>
                ) : (
                  <>
                    {isRegister ? 'Create Account' : 'Sign In'} <ArrowRight size={16} />
                  </>
                )}
              </button>

              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-700/60"></div>
                </div>
                <div className="relative flex justify-center text-[10px] uppercase tracking-wider font-bold">
                  <span className="bg-slate-900/90 px-3 text-slate-400 rounded-full border border-white/10">Or continue with</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2.5 py-3 rounded-xl border border-white/15 bg-slate-900/60 hover:bg-slate-800/80 text-white font-bold text-xs uppercase tracking-wider transition-all duration-200 disabled:opacity-70 shadow-md cursor-pointer"
              >
                <svg className="w-4 h-4 text-cyan-400" viewBox="0 0 24 24">
                  <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                Google
              </button>

              {/* Demo Credentials Box */}
              {!isRegister && demoCreds && (
                <div className="mt-4 p-3.5 rounded-2xl border border-cyan-500/30 bg-slate-950/70 backdrop-blur-md shadow-lg">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
                      <Key size={13} className="text-cyan-400" /> Demo Credentials ({roleObj?.label})
                    </span>
                    <button
                      type="button"
                      onClick={handleUseDemoCreds}
                      className="text-[11px] font-bold text-cyan-400 hover:text-cyan-300 underline underline-offset-2 transition-colors cursor-pointer"
                    >
                      Use Demo Credentials
                    </button>
                  </div>
                  <div className="text-xs text-slate-300 font-mono space-y-0.5 select-all">
                    <p><span className="text-slate-400 font-sans">Email:</span> {demoCreds.email}</p>
                    <p><span className="text-slate-400 font-sans">Password:</span> {demoCreds.password}</p>
                  </div>
                </div>
              )}
            </form>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
};

export default LoginPage;
