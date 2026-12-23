import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../lib/axios';
import { useAuthStore } from '../store/authStore';
import { User, Mail, Phone, Calendar, MapPin, Droplet, Edit2, Save, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { ModuleHeader, ThemedSpotlightCard, ModuleReveal, Magnet } from '../components/reactbits/MedcareModulePrimitives';

const Profile = () => {
  const { user, updateProfile } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [profile, setProfile] = useState({
    full_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    gender: '',
    address: '',
    blood_group: ''
  });
  const [editedProfile, setEditedProfile] = useState({});

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get('/profile');
        setProfile(res.data.profile);
        setEditedProfile(res.data.profile);
      } catch (err) {
        console.error('Failed to fetch profile:', err);
        toast.error('Failed to load profile');
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleSave = async () => {
    try {
      const res = await api.patch('/profile', editedProfile);
      setProfile(res.data.profile);
      updateProfile(res.data.profile);
      setIsEditing(false);
      toast.success('Profile updated successfully!');
    } catch (err) {
      console.error('Failed to update profile:', err);
      toast.error('Failed to update profile');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-[60vh]">Loading profile...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <ModuleHeader
        badge="Personal Account"
        title="My Profile"
        subtitle="View and update your personal details."
      />

      <ModuleReveal delay={0.05}>
      <ThemedSpotlightCard spotlightColor="rgba(124, 58, 237, 0.14)" className="rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row items-center gap-6 mb-8 pb-6 border-b border-slate-100 dark:border-slate-800">
          <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white text-3xl font-black shadow-lg">
            {profile.full_name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="flex-1 text-center sm:text-left">
            <h2 className="text-xl font-black text-slate-900 dark:text-white mb-1">{profile.full_name}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">{user?.role}</p>
            <span className="badge badge-purple">{profile.blood_group || 'Blood Group N/A'}</span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => {
                if (isEditing) {
                  handleSave();
                } else {
                  setIsEditing(true);
                }
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-bold transition-colors"
            >
              {isEditing ? <Save size={16} /> : <Edit2 size={16} />}
              {isEditing ? 'Save Changes' : 'Edit Profile'}
            </button>
            {isEditing && (
              <button
                onClick={() => {
                  setIsEditing(false);
                  setEditedProfile(profile);
                }}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-bold transition-colors"
              >
                <X size={16} /> Cancel
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Full Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase flex items-center gap-1.5">
              <User size={12} /> Full Name
            </label>
            {isEditing ? (
              <input
                type="text"
                value={editedProfile.full_name || ''}
                onChange={(e) => setEditedProfile({ ...editedProfile, full_name: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-violet-500 outline-none"
              />
            ) : (
              <p className="text-sm text-slate-700 dark:text-slate-200 font-medium">{profile.full_name || 'Not provided'}</p>
            )}
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase flex items-center gap-1.5">
              <Mail size={12} /> Email
            </label>
            {isEditing ? (
              <input
                type="email"
                value={editedProfile.email || ''}
                onChange={(e) => setEditedProfile({ ...editedProfile, email: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-violet-500 outline-none"
              />
            ) : (
              <p className="text-sm text-slate-700 dark:text-slate-200 font-medium">{profile.email || 'Not provided'}</p>
            )}
          </div>

          {/* Phone */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase flex items-center gap-1.5">
              <Phone size={12} /> Phone
            </label>
            {isEditing ? (
              <input
                type="tel"
                value={editedProfile.phone || ''}
                onChange={(e) => setEditedProfile({ ...editedProfile, phone: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-violet-500 outline-none"
              />
            ) : (
              <p className="text-sm text-slate-700 dark:text-slate-200 font-medium">{profile.phone || 'Not provided'}</p>
            )}
          </div>

          {/* Date of Birth */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase flex items-center gap-1.5">
              <Calendar size={12} /> Date of Birth
            </label>
            {isEditing ? (
              <input
                type="date"
                value={editedProfile.date_of_birth || ''}
                onChange={(e) => setEditedProfile({ ...editedProfile, date_of_birth: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-violet-500 outline-none"
              />
            ) : (
              <p className="text-sm text-slate-700 dark:text-slate-200 font-medium">{profile.date_of_birth || 'Not provided'}</p>
            )}
          </div>

          {/* Blood Group */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase flex items-center gap-1.5">
              <Droplet size={12} /> Blood Group
            </label>
            {isEditing ? (
              <select
                value={editedProfile.blood_group || ''}
                onChange={(e) => setEditedProfile({ ...editedProfile, blood_group: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-violet-500 outline-none"
              >
                <option value="">Select Blood Group</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
            ) : (
              <p className="text-sm text-slate-700 dark:text-slate-200 font-medium">{profile.blood_group || 'Not provided'}</p>
            )}
          </div>

          {/* Address */}
          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase flex items-center gap-1.5">
              <MapPin size={12} /> Address
            </label>
            {isEditing ? (
              <textarea
                value={editedProfile.address || ''}
                onChange={(e) => setEditedProfile({ ...editedProfile, address: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-violet-500 outline-none h-20"
              />
            ) : (
              <p className="text-sm text-slate-700 dark:text-slate-200 font-medium">{profile.address || 'Not provided'}</p>
            )}
          </div>
        </div>
      </ThemedSpotlightCard>
      </ModuleReveal>
    </div>
  );
};

export default Profile;
