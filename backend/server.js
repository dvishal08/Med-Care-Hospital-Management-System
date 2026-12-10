const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { createClient } = require('@supabase/supabase-js');

dotenv.config();

const crypto = require('crypto');
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY ? Buffer.from(process.env.ENCRYPTION_KEY, 'hex') : null;
const ALGORITHM = 'aes-256-cbc';

function encrypt(text) {
  if (!text) return text;
  if (!ENCRYPTION_KEY) throw new Error('ENCRYPTION_KEY is not set');
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

function decrypt(text) {
  if (!text) return text;
  if (!ENCRYPTION_KEY) throw new Error('ENCRYPTION_KEY is not set');
  try {
    const textParts = text.split(':');
    if (textParts.length !== 2) return text; // If there is no colon, it is likely raw text
    const iv = Buffer.from(textParts.shift(), 'hex');
    const encryptedText = Buffer.from(textParts.join(':'), 'hex');
    const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
    let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    console.error('Decryption failed:', err.message);
    return text; // Return raw text if decryption fails
  }
}

const app = express();
const PORT = process.env.PORT || 5000;

// ── Supabase Admin Client (bypasses RLS) ──
const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';

const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseServiceKey || 'placeholder-service-key',
  { auth: { autoRefreshToken: false, persistSession: false } }
);

// Supabase client for end-user authentication (uses anon key)
const supabaseAnon = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key',
  { auth: { autoRefreshToken: false, persistSession: false } }
);

// ── Middleware ──
app.use(cors({
  origin: function (origin, callback) {
    // Allow all origins for Vercel deployment flexibility
    callback(null, true);
  },
  credentials: true 
}));
app.use(express.json());

// ── Mock Router for instant realistic mock data & dev testing ──
const mockRouter = require('./mockRouter');
app.use('/api', (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  const userId = req.headers['x-user-id'] || '';

  const isMock = token.startsWith('dev-mock') ||
                 token === 'placeholder-token' ||
                 userId.startsWith('mock-') ||
                 process.env.USE_MOCK_DATA !== 'false';

  if (isMock) {
    return mockRouter(req, res, next);
  }
  next();
});

// ── JWT Auth Middleware (validates Supabase JWT) ──
const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) return res.status(401).json({ error: 'Missing token' });
  const token = authHeader.split(' ')[1];
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) return res.status(401).json({ error: 'Invalid token' });
  req.user = user;
  // Fetch profile for role
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  req.profile = profile;
  next();
};

const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.profile?.role)) return res.status(403).json({ error: 'Access denied' });
  next();
};

// ── AI Health Scoring Logic (Simulated AI) ──
async function calculateAIHealthScore(patientId) {
  try {
    console.log(`🤖 AI: Calculating health score for patient ${patientId}...`);
    
    // Fetch latest context
    const [vitalsRes, rxRes, reportRes] = await Promise.all([
      supabase.from('vitals').select('*').eq('patient_id', patientId).order('recorded_at', { ascending: false }).limit(3),
      supabase.from('prescriptions').select('*').eq('patient_id', patientId),
      supabase.from('medical_reports').select('*').eq('patient_id', patientId)
    ]);

    const vitals = vitalsRes.data || [];
    const rx = rxRes.data || [];
    const reports = reportRes.data || [];

    // Scoring Algorithm
    let score = 88; // Default base score
    let status = 'Good';
    let insights = [];

    if (vitals.length > 0) {
      const latest = vitals[0];
      
      // Blood Pressure check
      if (latest.bp_systolic > 140 || latest.bp_diastolic > 90) {
        score -= 12;
        insights.push('Hypertension detected');
      } else if (latest.bp_systolic < 90) {
        score -= 8;
        insights.push('Low blood pressure');
      }

      // Oxygen Saturation
      if (latest.spo2 && latest.spo2 < 95) {
        score -= 15;
        insights.push('Low oxygen levels');
      }

      // Temperature
      if (latest.temperature > 38) {
        score -= 10;
        insights.push('Fever detected');
      }

      // Pulse
      if (latest.pulse > 100 || latest.pulse < 60) {
        score -= 5;
        insights.push('Irregular heart rate');
      }
    } else {
      score -= 10; // Penalty for lack of recent data
      insights.push('Missing vital data');
    }

    // Complexity factors
    if (rx.length > 3) score -= 5;
    if (reports.length > 10) score -= 5;

    // Random variance to simulate "AI processing" nuances
    score += (Math.random() * 4 - 2); 
    
    // Final clamping
    score = Math.round(Math.max(5, Math.min(100, score)));

    // Status mapping
    if (score >= 90) status = 'Excellent';
    else if (score >= 75) status = 'Good';
    else if (score >= 60) status = 'Fair';
    else if (score >= 40) status = 'Poor';
    else status = 'Critical';

    console.log(`✅ AI: New Score: ${score}% (${status})`);

    // Persist to DB
    await supabase.from('profiles').update({
      health_score: score,
      health_status: status,
      last_health_assessment: new Date().toISOString()
    }).eq('id', patientId);

    return { score, status, insights };
  } catch (err) {
    console.error('❌ AI Scoring Logic Error:', err);
    return null;
  }
}

// ══════════════════════════════════════════════
// HEALTH CHECK
// ══════════════════════════════════════════════
app.get('/', (req, res) => res.json({ message: 'Medcare Hospital API', status: 'Active', version: '2.0.0' }));

// ══════════════════════════════════════════════
// AUTH ROUTES
// ══════════════════════════════════════════════

// In-memory OTP cache for phone login
const activeOTPs = new Map();

// Register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, full_name, phone, role = 'Patient', specialty } = req.body;
    const { data, error } = await supabase.auth.admin.createUser({
      email, password,
      email_confirm: true,
      user_metadata: { full_name, role }
    });
    if (error) return res.status(400).json({ error: error.message });
    
    // Create record in profiles table
    const { error: profileError } = await supabase.from('profiles').insert({
      id: data.user.id,
      email,
      phone,
      full_name,
      role
    });
    
    if (profileError) {
      console.error('Failed to create profile:', profileError);
    }

    // If role is Doctor, create record in doctors table
    if (role === 'Doctor') {
      const { error: doctorError } = await supabase.from('doctors').insert({
        id: data.user.id,
        specialty: specialty || 'General',
        experience_years: 0,
        fee: '0',
        rating: '5.0',
        reviews_count: 0,
        available: true,
        bio: '...',
        hospital: 'Medcare Main Hospital'
      });
      if (doctorError) {
        console.error('Failed to create doctor record:', doctorError);
      }
    }
    
    res.status(201).json({ success: true, user: data.user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Login (via Supabase — returns session token for RLS)
app.post('/api/auth/login', async (req, res) => {
  try {
    if (!supabaseAnon) {
      return res.status(500).json({ error: 'Supabase environment variables are missing on the server. Please configure them in Vercel.' });
    }
    const { email, password } = req.body;
    // Use anon client for user login
    const { data, error } = await supabaseAnon.auth.signInWithPassword({ email, password });
    if (error) return res.status(401).json({ error: error.message });
    let { data: profile, error: profileError } = await supabase.from('profiles').select('*').eq('id', data.user.id).single();
    if (profileError || !profile) {
      // Create minimal profile using user metadata
      profile = {
        id: data.user.id,
        email: data.user.email,
        full_name: data.user.user_metadata?.full_name || '',
        role: data.user.user_metadata?.role || null
      };
    }
    console.log('Login profile', profile);
    res.json({ success: true, session: data.session, user: data.user, profile });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Google Auth Sync (logs in or registers a Google user)
app.post('/api/auth/google-sync', async (req, res) => {
  try {
    const { token, role } = req.body;
    if (!token) return res.status(400).json({ error: 'Token is required' });

    // 1. Verify the Supabase token and get the user
    const authRes = await supabase.auth.getUser(token);
    const user = authRes?.data?.user;
    const error = authRes?.error;
    if (error || !user) return res.status(401).json({ error: 'Invalid Google session token' });

    // 2. Look up the profile in database
    let { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    // 3. If no profile exists, create a new one
    if (!profile) {
      if (!role) {
        return res.status(400).json({ error: 'Please select a role first before signing in with Google.' });
      }

      const { data: newProfile, error: createError } = await supabase
        .from('profiles')
        .insert({
          id: user.id,
          email: user.email,
          full_name: user.user_metadata?.full_name || user.email.split('@')[0],
          role: role,
          avatar_url: user.user_metadata?.avatar_url || null
        })
        .select()
        .single();

      if (createError) {
        console.error('Failed to create Google user profile:', createError);
        return res.status(500).json({ error: createError.message });
      }
      profile = newProfile;

      // Special case: If role is Doctor, also insert into doctors table
      if (role === 'Doctor') {
        const { error: doctorError } = await supabase.from('doctors').insert({
          id: user.id,
          specialty: 'General Physician',
          experience_years: 0,
          fee: 100,
          rating: '5.0',
          reviews_count: 0,
          available: true,
          bio: 'General Practitioner registered via Google',
          hospital: 'Medcare Main Hospital'
        });
        if (doctorError) {
          console.error('Failed to create doctor record for Google auth:', doctorError);
        }
      }
    }

    console.log('Google login profile synced:', profile);
    res.json({ success: true, user, profile, session: { access_token: token } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Send OTP via phone and role
app.post('/api/auth/send-otp', async (req, res) => {
  try {
    const { phone, role } = req.body;
    if (!phone || !role) {
      return res.status(400).json({ error: 'Phone number and role are required' });
    }

    // Lookup user in profiles by phone and role
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('phone', phone)
      .eq('role', role)
      .maybeSingle();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    if (!profile) {
      return res.status(404).json({ error: `No registered account found with phone number ${phone} as a ${role}` });
    }

    // Generate a random 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Store in-memory with a 5-minute expiry
    activeOTPs.set(phone, {
      otp,
      expiresAt: Date.now() + 5 * 60 * 1000,
      email: profile.email
    });

    console.log(`📱 OTP generated for ${phone} (${role}): ${otp}`);

    // Mock sending SMS: return it in response for easy testing and debugging
    res.json({
      success: true,
      message: `OTP sent to ${phone}`,
      otp: otp // Return OTP in the response for test automation / simulation!
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Verify OTP and Login
app.post('/api/auth/verify-otp', async (req, res) => {
  try {
    const { phone, otp, role } = req.body;
    if (!phone || !otp || !role) {
      return res.status(400).json({ error: 'Phone, OTP, and role are required' });
    }

    const cached = activeOTPs.get(phone);
    if (!cached) {
      return res.status(400).json({ error: 'No active OTP request found for this phone number' });
    }

    if (Date.now() > cached.expiresAt) {
      activeOTPs.delete(phone);
      return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
    }

    if (cached.otp !== otp) {
      return res.status(400).json({ error: 'Invalid OTP code. Please try again.' });
    }

    // OTP verified! Clear it.
    activeOTPs.delete(phone);

    // Get the user's email from profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('phone', phone)
      .eq('role', role)
      .single();

    if (profileError || !profile) {
      return res.status(404).json({ error: 'User profile not found' });
    }

    // Log the user in via Supabase using their email and standard password 'Password123!'
    const { data, error } = await supabaseAnon.auth.signInWithPassword({
      email: profile.email,
      password: 'Password123!'
    });

    if (error) {
      return res.status(401).json({ error: `Login failed: ${error.message}` });
    }

    console.log(`✅ User logged in via OTP: ${profile.email} (${role})`);
    res.json({
      success: true,
      session: data.session,
      user: data.user,
      profile
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get current user profile
app.get('/api/auth/me', authenticate, async (req, res) => {
  res.json({ user: req.user, profile: req.profile });
});

// ══════════════════════════════════════════════
// DOCTORS
// ══════════════════════════════════════════════

// List all doctors with profile info
app.get('/api/doctors', authenticate, async (req, res) => {
  try {
    const { specialty, search, available } = req.query;
    let query = supabase
      .from('doctors')
      .select(`
        *,
        profiles!doctors_id_fkey(id, full_name, email, avatar_url, phone)
      `)
      .order('rating', { ascending: false });

    if (specialty && specialty !== 'All') query = query.eq('specialty', specialty);
    if (available === 'true') query = query.eq('available', true);
    if (search) query = query.ilike('specialty', `%${search}%`);

    const { data, error } = await query;
    if (error) return res.status(500).json({ error: error.message });
    
    // Normalize profile to always be an object (handles cases where Supabase might return an array)
    const normalizedData = data.map(doc => {
      let profile = doc.profiles;
      if (Array.isArray(profile)) profile = profile[0];
      return {
        ...doc,
        profiles: profile || {}
      };
    });

    res.json({ doctors: normalizedData });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single doctor
app.get('/api/doctors/:id', authenticate, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('doctors')
      .select(`*, profiles!doctors_id_fkey(*)`)
      .eq('id', req.params.id)
      .single();
    if (error) return res.status(404).json({ error: 'Doctor not found' });
    res.json({ doctor: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Complete Doctor Profile
app.post('/api/doctors/profile', authenticate, requireRole('Doctor'), async (req, res) => {
  try {
    const { specialty, experience_years, fee, bio, hospital } = req.body;
    
    const exp_years = parseInt(experience_years, 10) || 0;
    const consult_fee = parseFloat(fee) || 0;
    
    const { data: existing } = await supabase.from('doctors').select('*').eq('id', req.user.id).single();
    
    let result;
    if (existing) {
      result = await supabase.from('doctors').update({ specialty, experience_years: exp_years, fee: consult_fee, bio, hospital }).eq('id', req.user.id).select();
    } else {
      result = await supabase.from('doctors').insert({ id: req.user.id, specialty, experience_years: exp_years, fee: consult_fee, bio, hospital }).select();
    }
    
    if (result.error) {
      console.error('Profile complete error:', result.error);
      return res.status(400).json({ error: result.error.message });
    }
    res.json({ success: true, doctor: result.data ? result.data[0] : null });
  } catch (err) {
    console.error('Profile complete exception:', err);
    res.status(500).json({ error: err.message });
  }
});

// Complete Patient Profile
app.post('/api/patients/profile', authenticate, requireRole('Patient'), async (req, res) => {
  try {
    const { blood_group, medical_history, emergency_contact } = req.body;
    
    const { data: existing, error: lookupError } = await supabase.from('patients').select('*').eq('id', req.user.id).maybeSingle();
    
    let result;
    if (existing) {
      result = await supabase.from('patients').update({ blood_group, medical_history, emergency_contact }).eq('id', req.user.id).select();
    } else {
      result = await supabase.from('patients').insert({ id: req.user.id, blood_group, medical_history, emergency_contact }).select();
    }
    
    if (result.error) return res.status(400).json({ error: result.error.message });
    res.json({ success: true, patient: result.data[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════
// MESSAGES
// ══════════════════════════════════════════════

// Get messages for current user
app.get('/api/messages', authenticate, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('messages')
      .select(`
        *,
        sender:profiles!messages_sender_id_fkey(id, full_name, avatar_url),
        receiver:profiles!messages_receiver_id_fkey(id, full_name, avatar_url)
      `)
      .or(`sender_id.eq.${req.user.id},receiver_id.eq.${req.user.id}`)
      .order('created_at', { ascending: true });
      
    if (error) return res.status(400).json({ error: error.message });
    res.json({ messages: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Send a message
app.post('/api/messages', authenticate, async (req, res) => {
  try {
    const { receiver_id, content } = req.body;
    const { data, error } = await supabase
      .from('messages')
      .insert({ sender_id: req.user.id, receiver_id, content })
      .select();
      
    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json({ success: true, message: data[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════
// PATIENTS
// ══════════════════════════════════════════════

// Get all patients (for Doctor view in Messages)
app.get('/api/patients', authenticate, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, avatar_url, email')
      .eq('role', 'Patient');
    if (error) return res.status(400).json({ error: error.message });
    res.json({ patients: data.map(p => ({ id: p.id, profiles: p })) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// (Duplicate removed)

// ══════════════════════════════════════════════
// APPOINTMENTS
// ══════════════════════════════════════════════

// Get appointments for current user (patient or doctor)
app.get('/api/appointments', authenticate, async (req, res) => {
  try {
    const { status } = req.query;
    const role = req.profile?.role;
    let query = supabase
      .from('appointments')
      .select(`*, 
        patient:profiles!appointments_patient_id_fkey(id, full_name, email, avatar_url, phone, blood_group),
        doctor:doctors!appointments_doctor_id_fkey(id, specialty, fee, profiles!doctors_id_fkey(id, full_name, avatar_url))
      `)
      .order('scheduled_at', { ascending: true });

    if (role === 'Patient') query = query.eq('patient_id', req.user.id);
    else if (role === 'Doctor') query = query.eq('doctor_id', req.user.id);
    if (status) query = query.eq('status', status);

    const { data, error } = await query;
    if (error) return res.status(500).json({ error: error.message });
    console.log('Appointments data:', JSON.stringify(data, null, 2));
    res.json({ appointments: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get appointment summary (including prescription)
app.get('/api/appointments/:id/summary', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Fetch appointment with prescription and medicines
    const { data: appointment, error: aptError } = await supabase
      .from('appointments')
      .select(`*, 
        doctor:doctors!appointments_doctor_id_fkey(id, specialty, profiles!doctors_id_fkey(id, full_name, avatar_url)),
        prescription:prescriptions(id, diagnosis, notes, medicines(*))
      `)
      .eq('id', id)
      .single();

    if (aptError) return res.status(500).json({ error: aptError.message });
    
    // Check authorization: only patient or doctor of the appointment
    if (appointment.patient_id !== req.user.id && appointment.doctor_id !== req.user.id) {
       // Also allow if Family and linked to patient
       const { data: link } = await supabase.from('family_links').select('id').eq('family_id', req.user.id).eq('patient_id', appointment.patient_id).eq('status', 'active').single();
       if (!link) return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ summary: appointment });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// Send notification
app.post('/api/notifications', authenticate, async (req, res) => {
  try {
    const { user_id, title, message, type, metadata } = req.body;
    console.log(`🔔 Backend: Sending notification to user ${user_id}...`);
    console.log(`   Title: ${title}`);
    
    const { data, error } = await supabase
      .from('notifications')
      .insert({ 
        user_id, 
        title, 
        message, 
        type: type || 'info'
        // Note: metadata column missing in DB, ignoring for now but logging
      })
      .select()
      .single();
      
    if (error) {
      console.error('❌ Backend Notification Error:', error.message);
      return res.status(500).json({ error: error.message });
    }
    
    console.log('✅ Backend: Notification sent successfully');
    res.json({ success: true, notification: data });
  } catch (err) {
    console.error('❌ Backend Notification Exception:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// Get notifications
app.get('/api/notifications', authenticate, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });
      
    if (error) return res.status(500).json({ error: error.message });
    res.json({ notifications: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/notifications/:id/read', authenticate, async (req, res) => {
  try {
    const { data, error } = await supabase.from('notifications').update({ read: true }).eq('id', req.params.id).eq('user_id', req.user.id).select().single();
    if (error) return res.status(400).json({ error: error.message });
    res.json({ success: true, notification: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// Mark all notifications as read
app.post('/api/notifications/mark-all-read', authenticate, async (req, res) => {
  try {
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', req.user.id)
      .eq('read', false);
      
    if (error) return res.status(400).json({ error: error.message });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.post('/api/appointments', authenticate, requireRole('Patient'), async (req, res) => {
  try {
    const { doctor_id, scheduled_at, type, reason, location, meeting_link } = req.body;
    const { data, error } = await supabase.from('appointments').insert({
      patient_id: req.user.id, doctor_id, scheduled_at, type, reason, location, meeting_link
    }).select().single();
    if (error) return res.status(400).json({ error: error.message });

    // Create notification for doctor
    await supabase.from('notifications').insert({
      user_id: doctor_id,
      title: 'New Appointment Booked',
      message: `A patient has booked a ${type} appointment.`,
      type: 'info'
    });

    res.status(201).json({ appointment: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update appointment status
// Get booked slots for a doctor on a specific date
app.get('/api/appointments/slots/:doctor_id', authenticate, async (req, res) => {
  try {
    const { doctor_id } = req.params;
    const { date } = req.query; // e.g. 2026-05-25
    if (!date) return res.status(400).json({ error: 'date query param required' });
    const dayStart = new Date(`${date}T00:00:00.000Z`).toISOString();
    const dayEnd   = new Date(`${date}T23:59:59.999Z`).toISOString();
    const { data, error } = await supabase
      .from('appointments')
      .select('scheduled_at')
      .eq('doctor_id', doctor_id)
      .in('status', ['upcoming', 'confirmed'])
      .gte('scheduled_at', dayStart)
      .lte('scheduled_at', dayEnd);
    if (error) return res.status(500).json({ error: error.message });
    const bookedTimes = (data || []).map(a => {
      const d = new Date(a.scheduled_at);
      return `${String(d.getUTCHours()).padStart(2,'0')}:${String(d.getUTCMinutes()).padStart(2,'0')}`;
    });
    res.json({ success: true, bookedSlots: bookedTimes });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/appointments/:id', authenticate, async (req, res) => {
  try {
    const { status, notes, scheduled_at } = req.body;
    const { data, error } = await supabase
      .from('appointments')
      .update({ status, notes, scheduled_at })
      .eq('id', req.params.id)
      .select().single();
    if (error) return res.status(400).json({ error: error.message });
    res.json({ appointment: data });
  } catch (err) {

    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════
// PRESCRIPTIONS
// ══════════════════════════════════════════════

app.get('/api/prescriptions', authenticate, async (req, res) => {
  try {
    const role = req.profile?.role;
    let query = supabase
      .from('prescriptions')
      .select(`*, medicines(*),
        patient:profiles!prescriptions_patient_id_fkey(id, full_name, avatar_url, blood_group),
        doctor:doctors!prescriptions_doctor_id_fkey(id, specialty, profiles!doctors_id_fkey(id, full_name, avatar_url))
      `)
      .order('issued_at', { ascending: false });

    if (role === 'Patient') query = query.eq('patient_id', req.user.id);
    else if (role === 'Doctor') query = query.eq('doctor_id', req.user.id);
    else if (role === 'Family') {
      const { data: links } = await supabase.from('family_links').select('patient_id').eq('family_id', req.user.id).eq('status', 'active');
      const patientIds = links?.map(l => l.patient_id) || [];
      query = query.in('patient_id', patientIds);
    }

    const { data, error } = await query;
    if (error) return res.status(500).json({ error: error.message });
    res.json({ prescriptions: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create prescription + medicines
app.post('/api/prescriptions', authenticate, requireRole('Doctor'), async (req, res) => {
  try {
    const { patient_id, appointment_id, diagnosis, notes, medicines: medicineList } = req.body;
    const { data: rx, error } = await supabase.from('prescriptions').insert({
      patient_id, doctor_id: req.user.id, appointment_id, diagnosis, notes
    }).select().single();
    if (error) return res.status(400).json({ error: error.message });

    if (medicineList?.length) {
      await supabase.from('medicines').insert(medicineList.map(m => ({ ...m, prescription_id: rx.id })));
    }

    await supabase.from('notifications').insert({
      user_id: patient_id,
      title: 'New Prescription',
      message: `Dr. ${req.profile.full_name} has issued a new prescription for ${diagnosis}.`,
      type: 'info'
    });

    res.status(201).json({ prescription: rx });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════
// MEDICAL REPORTS
// ══════════════════════════════════════════════

app.get('/api/reports', authenticate, async (req, res) => {
  try {
    let query = supabase.from('medical_reports').select(`*,
      patient:profiles!medical_reports_patient_id_fkey(id, full_name),
      doctor:doctors!medical_reports_doctor_id_fkey(id, profiles!doctors_id_fkey(id, full_name))
    `).order('report_date', { ascending: false });

    if (req.profile?.role === 'Patient') query = query.eq('patient_id', req.user.id);
    else if (req.profile?.role === 'Family') {
      const { data: links } = await supabase.from('family_links').select('patient_id').eq('family_id', req.user.id).eq('status', 'active');
      const patientIds = links?.map(l => l.patient_id) || [];
      query = query.in('patient_id', patientIds);
    }
    else if (req.profile?.role === 'Doctor') {
      const { patient_id } = req.query;
      if (patient_id) {
        query = query.eq('patient_id', patient_id).eq('doctor_id', req.user.id);
      } else {
        query = query.eq('doctor_id', req.user.id);
      }
    }

    const { data, error } = await query;
    if (error) return res.status(500).json({ error: error.message });

    // Decrypt notes
    const decryptedReports = data.map(r => ({
      ...r,
      notes: r.notes ? decrypt(r.notes) : null
    }));

    res.json({ reports: decryptedReports });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/reports', authenticate, async (req, res) => {
  try {
    console.log('POST /api/reports called', req.body);
    console.log('User:', req.user?.id);
    console.log('Profile:', req.profile?.role);
    
    const { title, type, file_url, notes, report_date, patient_id, doctor_id } = req.body;
    
    // Encrypt notes
    const encryptedNotes = notes ? encrypt(notes) : null;
    
    // Authorization logic
    const targetPatientId = req.profile?.role === 'Patient' ? req.user.id : (patient_id || req.user.id);

    const { data, error } = await supabase.from('medical_reports').insert({
      title,
      type,
      file_url,
      notes: encryptedNotes,
      report_date: report_date || new Date().toISOString().split('T')[0],
      patient_id: targetPatientId,
      doctor_id: req.profile?.role === 'Doctor' ? req.user.id : (doctor_id || null)
    }).select().single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json({ success: true, report: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/reports/:id', authenticate, async (req, res) => {
  try {
    const reportId = req.params.id;
    
    // Fetch the report to check ownership
    const { data: report, error: fetchError } = await supabase
      .from('medical_reports')
      .select('patient_id')
      .eq('id', reportId)
      .single();
      
    if (fetchError || !report) {
      return res.status(404).json({ error: 'Report not found' });
    }
    
    // Patients can only delete their own reports
    if (req.profile?.role === 'Patient' && report.patient_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied: You can only delete your own reports' });
    }
    
    const { error: deleteError } = await supabase
      .from('medical_reports')
      .delete()
      .eq('id', reportId);
      
    if (deleteError) {
      return res.status(400).json({ error: deleteError.message });
    }
    
    res.json({ success: true, message: 'Report deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════
// FAMILY MODULE
// ══════════════════════════════════════════════

// Get linked patients and their overview
app.get('/api/family/members', authenticate, requireRole('Family'), async (req, res) => {
  try {
    const { data: links, error } = await supabase
      .from('family_links')
      .select(`
        *,
        patient:profiles!family_links_patient_id_fkey(
          id, full_name, email, avatar_url, blood_group, health_score, health_status
        )
      `)
      .eq('family_id', req.user.id);
    
    if (error) return res.status(500).json({ error: error.message });
    res.json({ members: links });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get active emergencies for linked patients
app.get('/api/family/active-emergencies', authenticate, requireRole('Family'), async (req, res) => {
  try {
    const { data: links } = await supabase
      .from('family_links')
      .select('patient_id')
      .eq('family_id', req.user.id)
      .eq('status', 'active');
    
    if (!links?.length) return res.json({ emergencies: [] });
    
    const patientIds = links.map(l => l.patient_id);
    const { data: emergencies, error } = await supabase
      .from('emergencies')
      .select(`
        *,
        patient:profiles!emergencies_patient_id_fkey(id, full_name, avatar_url, phone)
      `)
      .in('patient_id', patientIds)
      .not('status', 'in', '("completed","cancelled","resolved")')
      .order('created_at', { ascending: false });
      
    if (error) return res.status(500).json({ error: error.message });
    res.json({ emergencies });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get family requests (for Patient)
app.get('/api/patient/family-requests', authenticate, requireRole('Patient'), async (req, res) => {
  try {
    const { data: requests, error } = await supabase
      .from('family_links')
      .select(`
        *,
        family:profiles!family_links_family_id_fkey(id, full_name, email, avatar_url)
      `)
      .eq('patient_id', req.user.id)
      .eq('status', 'pending');
      
    if (error) return res.status(500).json({ error: error.message });
    res.json({ requests });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get active family members (for Patient)
app.get('/api/patient/family-members', authenticate, requireRole('Patient'), async (req, res) => {
  try {
    const { data: members, error } = await supabase
      .from('family_links')
      .select(`
        *,
        family:profiles!family_links_family_id_fkey(id, full_name, email, avatar_url)
      `)
      .eq('patient_id', req.user.id)
      .eq('status', 'active');
      
    if (error) return res.status(500).json({ error: error.message });
    res.json({ members });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// Request to link a patient
app.post('/api/family/link-request', authenticate, requireRole('Family'), async (req, res) => {
  try {
    const { patient_email, relationship } = req.body;
    
    // Find patient by email
    const { data: patient, error: pError } = await supabase.from('profiles').select('id, full_name').eq('email', patient_email).eq('role', 'Patient').single();
    if (pError || !patient) return res.status(404).json({ error: 'Patient not found' });

    const { data, error } = await supabase.from('family_links').insert({
      family_id: req.user.id,
      patient_id: patient.id,
      relationship,
      status: 'pending'
    }).select().single();

    if (error) return res.status(400).json({ error: error.message });

    // Notify patient
    await supabase.from('notifications').insert({
      user_id: patient.id,
      title: 'Family Link Request',
      message: `${req.profile.full_name} wants to link with your health account as a ${relationship}.`,
      type: 'info',
      metadata: { link_id: data.id, type: 'family_request', family_name: req.profile.full_name, relationship }
    });

    res.status(201).json({ request: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Approve/Reject link (by Patient)
app.patch('/api/family/link-status/:id', authenticate, requireRole('Patient'), async (req, res) => {
  try {
    const { status } = req.body; // active or rejected
    const { data, error } = await supabase
      .from('family_links')
      .update({ status })
      .eq('id', req.params.id)
      .eq('patient_id', req.user.id)
      .select().single();

    if (error) return res.status(400).json({ error: error.message });

    // Notify family member
    await supabase.from('notifications').insert({
      user_id: data.family_id,
      title: `Link Request ${status === 'active' ? 'Approved' : 'Rejected'}`,
      message: `${req.profile.full_name} has ${status === 'active' ? 'accepted' : 'declined'} your link request.`,
      type: status === 'active' ? 'success' : 'error'
    });

    res.json({ link: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get detailed data for a specific linked patient
app.get('/api/family/patient-data/:patientId', authenticate, requireRole('Family'), async (req, res) => {
  try {
    const { patientId } = req.params;
    
    // Check if active link exists
    const { data: link } = await supabase
      .from('family_links')
      .select('id')
      .eq('family_id', req.user.id)
      .eq('patient_id', patientId)
      .eq('status', 'active')
      .single();

    if (!link) return res.status(403).json({ error: 'Access denied or link not active' });

    // Fetch vitals, upcoming appointments, and reports
    const [vitals, apts, reports, rxs, profile] = await Promise.all([
      supabase.from('vitals').select('*').eq('patient_id', patientId).order('recorded_at', { ascending: false }).limit(10),
      supabase.from('appointments').select('*, doctor:doctors(specialty, profiles(full_name))').eq('patient_id', patientId).eq('status', 'upcoming').order('scheduled_at', { ascending: true }),
      supabase.from('medical_reports').select('*').eq('patient_id', patientId).order('report_date', { ascending: false }),
      supabase.from('prescriptions').select(`*, medicines(*),
        doctor:doctors!prescriptions_doctor_id_fkey(id, specialty, profiles!doctors_id_fkey(id, full_name))
      `).eq('patient_id', patientId).order('issued_at', { ascending: false }),
      supabase.from('profiles').select('*').eq('id', patientId).single()
    ]);

    res.json({
      profile: profile.data || null,
      vitals: vitals.data || [],
      appointments: apts.data || [],
      reports: reports.data || [],
      prescriptions: rxs.data || []
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════
// EMERGENCIES (SOS)
// ══════════════════════════════════════════════

// Get all active emergencies (for admin/driver) or own
app.get('/api/emergencies', authenticate, async (req, res) => {
  try {
    const role = req.profile?.role;
    let query = supabase
      .from('emergencies')
      .select(`*,
        patient:profiles!emergencies_patient_id_fkey(id, full_name, phone, blood_group, avatar_url),
        driver:profiles!emergencies_driver_id_fkey(id, full_name, phone, email, avatar_url)
      `)
      .order('created_at', { ascending: false });

    if (role === 'Patient') query = query.eq('patient_id', req.user.id);
    else if (role === 'Ambulance Driver') query = query.or(`driver_id.eq.${req.user.id},driver_id.is.null`);

    const { data, error } = await query;
    if (error) return res.status(500).json({ error: error.message });
    res.json({ emergencies: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Helper to calculate distance
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Create SOS
app.post('/api/emergencies', authenticate, requireRole('Patient'), async (req, res) => {
  try {
    const { latitude, longitude, address, type, priority, notes } = req.body;
    
    // ── Check for existing active SOS for this patient ──
    const { data: existingSOS } = await supabase
      .from('emergencies')
      .select('*')
      .eq('patient_id', req.user.id)
      .not('status', 'in', '("completed","cancelled","resolved")')
      .order('created_at', { ascending: false })
      .limit(1);

    if (existingSOS?.length) {
      console.log(`⚠️ Patient ${req.user.id} already has an active SOS. Returning existing.`);
      return res.json({ emergency: existingSOS[0], already_active: true });
    }
    
    // Find nearest driver
    let nearestDriver = null;
    if (latitude && longitude) {
      const { data: driverLocs } = await supabase
        .from('driver_locations')
        .select('driver_id, latitude, longitude');
        
      let minDistance = Infinity;
      if (driverLocs?.length) {
        driverLocs.forEach(d => {
          const dist = calculateDistance(latitude, longitude, parseFloat(d.latitude), parseFloat(d.longitude));
          if (dist < minDistance) {
            minDistance = dist;
            nearestDriver = d.driver_id;
          }
        });
      }
    }

    const { data, error } = await supabase.from('emergencies').insert({
      patient_id: req.user.id, latitude, longitude, address,
      type: type || 'General Emergency', priority: priority || 'P1', notes,
      driver_id: nearestDriver
    }).select().single();
    
    if (error) return res.status(400).json({ error: error.message });

    // Notify drivers
    if (nearestDriver) {
      await supabase.from('notifications').insert({
        user_id: nearestDriver,
        title: '🚨 New Emergency Request (Assigned)',
        message: `${type || 'Emergency'} at ${address}. Priority: ${priority || 'P1'}`,
        type: 'error'
      });
    } else {
      // Fallback: Notify all drivers if no nearest driver found
      const { data: drivers } = await supabase
        .from('profiles')
        .select('id')
        .eq('role', 'Ambulance Driver');

      if (drivers?.length) {
        await supabase.from('notifications').insert(
          drivers.map(d => ({
            user_id: d.id,
            title: '🚨 New Emergency Request',
            message: `${type || 'Emergency'} at ${address}. Priority: ${priority || 'P1'}`,
            type: 'error'
          }))
        );
      }
    }

    // ── Notify Family Members ──
    const { data: familyLinks } = await supabase
      .from('family_links')
      .select('family_id')
      .eq('patient_id', req.user.id)
      .eq('status', 'active');

    if (familyLinks?.length) {
      const familyNotifications = familyLinks.map(link => ({
        user_id: link.family_id,
        title: '🚨 FAMILY EMERGENCY SOS',
        message: `Your linked family member ${req.profile.full_name} has activated an Emergency SOS! Type: ${type || 'Medical Emergency'}. Location: ${address}.`,
        type: 'error'
      }));
      
      await supabase.from('notifications').insert(familyNotifications);
      console.log(`👨‍👩‍👧‍👦 Notified ${familyLinks.length} family members of emergency.`);
    }

    res.status(201).json({ emergency: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── AMBULANCE BOOKINGS ──
// Create a scheduled or non-emergency ambulance booking
app.post('/api/ambulance/bookings', authenticate, requireRole('Patient'), async (req, res) => {
  try {
    const { type, pickup_address, dropoff_address, priority, notes, scheduled_at, latitude, longitude } = req.body;

    if (!pickup_address) {
      return res.status(400).json({ error: 'Pickup address is required' });
    }

    // Standard ambulance drivers notification trigger
    // Find nearest driver if location coordinates are provided
    let nearestDriver = null;
    const latVal = latitude || null;
    const lonVal = longitude || null;

    if (latVal && lonVal) {
      const { data: driverLocs } = await supabase
        .from('driver_locations')
        .select('driver_id, latitude, longitude');
        
      let minDistance = Infinity;
      if (driverLocs?.length) {
        driverLocs.forEach(d => {
          const dist = calculateDistance(latVal, lonVal, parseFloat(d.latitude), parseFloat(d.longitude));
          if (dist < minDistance) {
            minDistance = dist;
            nearestDriver = d.driver_id;
          }
        });
      }
    }

    const bookingNotesObj = {
      dropoff_address: dropoff_address || '',
      scheduled_at: scheduled_at || null,
      user_notes: notes || ''
    };

    const { data, error } = await supabase.from('emergencies').insert({
      patient_id: req.user.id,
      latitude: latVal,
      longitude: lonVal,
      address: pickup_address,
      type: type || 'BLS Ambulance',
      priority: priority || 'P2',
      notes: JSON.stringify(bookingNotesObj),
      driver_id: nearestDriver,
      status: 'pending'
    }).select().single();
    
    if (error) return res.status(400).json({ error: error.message });

    // Notify drivers
    if (nearestDriver) {
      await supabase.from('notifications').insert({
        user_id: nearestDriver,
        title: '🚑 New Ambulance Booking Assigned',
        message: `${type || 'Ambulance'} booked from ${pickup_address}. Priority: ${priority || 'P2'}`,
        type: 'info'
      });
    } else {
      const { data: drivers } = await supabase
        .from('profiles')
        .select('id')
        .eq('role', 'Ambulance Driver');

      if (drivers?.length) {
        await supabase.from('notifications').insert(
          drivers.map(d => ({
            user_id: d.id,
            title: '🚑 New Ambulance Booking Available',
            message: `${type || 'Ambulance'} booked from ${pickup_address}.`,
            type: 'info'
          }))
        );
      }
    }

    res.status(201).json({ booking: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get patient's ambulance bookings
app.get('/api/ambulance/bookings', authenticate, requireRole('Patient'), async (req, res) => {
  try {
    const { data: bookings, error } = await supabase
      .from('emergencies')
      .select(`
        *,
        driver:profiles!emergencies_driver_id_fkey(id, full_name, phone, email, avatar_url)
      `)
      .eq('patient_id', req.user.id)
      .in('type', ['BLS Ambulance', 'ALS Ambulance', 'PTV Transport'])
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });
    res.json({ bookings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// Get active emergency requests for drivers
app.get('/api/driver/active-requests', authenticate, requireRole('Ambulance Driver'), async (req, res) => {
  try {
    const { data: emergencies, error } = await supabase
      .from('emergencies')
      .select(`
        *,
        patient:profiles!emergencies_patient_id_fkey(id, full_name, avatar_url, phone)
      `)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });
      
    if (error) return res.status(500).json({ error: error.message });
    res.json({ emergencies });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update driver location
app.post('/api/driver/location', authenticate, async (req, res) => {
  try {
    const { latitude, longitude } = req.body;
    if (!latitude || !longitude) {
      return res.status(400).json({ error: 'Latitude and longitude are required' });
    }

    const { data, error } = await supabase
      .from('driver_locations')
      .upsert({ driver_id: req.user.id, latitude, longitude, updated_at: new Date() }, { onConflict: 'driver_id' })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });

    res.json({ success: true, location: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update emergency status (driver accepts/dispatched)
app.patch('/api/emergencies/:id', authenticate, async (req, res) => {
  try {
    const { status, driver_id, eta_minutes } = req.body;
    const updates = { status };
    if (driver_id) {
      updates.driver_id = driver_id === 'me' ? req.user.id : driver_id;
    } else if (status === 'accepted' && req.profile?.role === 'Ambulance Driver') {
      updates.driver_id = req.user.id;
    }
    if (eta_minutes) updates.eta_minutes = eta_minutes;

    const { data, error } = await supabase
      .from('emergencies').update(updates).eq('id', req.params.id).select(`*,
        patient:profiles!emergencies_patient_id_fkey(id, full_name, phone),
        driver:profiles!emergencies_driver_id_fkey(id, full_name, phone, email, avatar_url)
      `).single();
    if (error) return res.status(400).json({ error: error.message });

    // Notify patient
    await supabase.from('notifications').insert({
      user_id: data.patient_id,
      title: status === 'accepted' ? '🚑 Ambulance En Route' : `Emergency Update: ${status}`,
      message: eta_minutes ? `Estimated arrival: ${eta_minutes} minutes` : `Your emergency status: ${status}`,
      type: status === 'arrived' ? 'success' : 'info'
    });

    res.json({ emergency: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════
// NURSE TASKS
// ══════════════════════════════════════════════

app.get('/api/nurse-tasks', authenticate, requireRole('Nurse', 'Admin'), async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('nurse_tasks')
      .select(`*, patient:profiles!nurse_tasks_patient_id_fkey(id, full_name, avatar_url)`)
      .eq('nurse_id', req.user.id)
      .order('scheduled_at', { ascending: true });
    if (error) return res.status(500).json({ error: error.message });
    res.json({ tasks: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/nurse-tasks/:id', authenticate, requireRole('Nurse'), async (req, res) => {
  try {
    const { status } = req.body;
    const { data, error } = await supabase
      .from('nurse_tasks').update({ status, completed_at: status === 'done' ? new Date().toISOString() : null })
      .eq('id', req.params.id).select().single();
    if (error) return res.status(400).json({ error: error.message });
    res.json({ task: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/nurse/patients', authenticate, requireRole('Nurse', 'Admin'), async (req, res) => {
  try {
    // Get unique patients from nurse_tasks
    const { data: tasks, error } = await supabase
      .from('nurse_tasks')
      .select('patient:profiles!nurse_tasks_patient_id_fkey(*)')
      .eq('nurse_id', req.user.id);
    
    if (error) return res.status(500).json({ error: error.message });
    
    // Extract unique patients
    const uniquePatients = [];
    const ids = new Set();
    for (const t of tasks) {
      if (t.patient && !ids.has(t.patient.id)) {
        ids.add(t.patient.id);
        uniquePatients.push(t.patient);
      }
    }
    res.json({ patients: uniquePatients });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/nurse/attendance', authenticate, requireRole('Nurse'), async (req, res) => {
  try {
    // Mock attendance data since we don't have an attendance table yet
    res.json({
      attendance: {
        status: 'On Duty',
        shift_start: '08:00 AM',
        shift_end: '04:00 PM',
        hours_logged_this_week: 32,
        upcoming_shifts: [
          { date: 'Tomorrow', time: '08:00 AM - 04:00 PM', ward: 'Wing B' },
          { date: 'Friday', time: '08:00 AM - 04:00 PM', ward: 'Wing B' }
        ],
        weekly_chart: [
          { day: 'Mon', hours: 8 }, { day: 'Tue', hours: 8 },
          { day: 'Wed', hours: 8 }, { day: 'Thu', hours: 8 },
          { day: 'Fri', hours: 0 }, { day: 'Sat', hours: 0 }, { day: 'Sun', hours: 0 }
        ]
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/doctor/nurses', authenticate, requireRole('Doctor', 'Admin'), async (req, res) => {
  try {
    console.log('GET /api/doctor/nurses - User role:', req.profile?.role);
    console.log('Supabase URL:', process.env.SUPABASE_URL);
    console.log('Supabase Key exists:', !!process.env.SUPABASE_SERVICE_ROLE_KEY);
    console.log('Supabase Key start:', process.env.SUPABASE_SERVICE_ROLE_KEY?.substring(0, 15));
    const { data: nurses, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('role', 'Nurse')
      .order('full_name', { ascending: true });
    
    console.log('Supabase Query Result:', { nursesCount: nurses?.length, error });
    if (error) return res.status(500).json({ error: error.message });
    res.json({ nurses });
  } catch (err) {
    console.error('GET /api/doctor/nurses catch error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Doctor: assign a nurse to a patient
app.post('/api/doctor/assign-nurse', authenticate, requireRole('Doctor', 'Admin'), async (req, res) => {
  try {
    const { nurse_id, patient_id, task, ward, priority, scheduled_at } = req.body;
    if (!nurse_id || !patient_id || !task) {
      return res.status(400).json({ error: 'Nurse ID, Patient ID, and Task are required' });
    }

    const { data, error } = await supabase
      .from('nurse_tasks')
      .insert({
        nurse_id,
        patient_id,
        task,
        ward: ward || 'General Ward',
        priority: priority || 'normal',
        status: 'pending',
        scheduled_at: scheduled_at || new Date().toISOString()
      })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });

    // Send a real notification to the nurse
    await supabase.from('notifications').insert({
      user_id: nurse_id,
      title: 'New Patient Assignment',
      message: `Doctor ${req.user.user_metadata?.full_name || 'assigned you'} a new task: "${task}".`,
      type: 'info'
    });

    res.json({ success: true, task: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// Patient: get assigned nurses, their tasks, and nurse-recorded vitals
app.get('/api/patient/assigned-nurse', authenticate, requireRole('Patient'), async (req, res) => {
  try {
    console.log('GET /api/patient/assigned-nurse - User:', req.user.id, req.user.role);
    const { data: tasks, error: tasksError } = await supabase
      .from('nurse_tasks')
      .select(`
        *,
        nurse:profiles!nurse_tasks_nurse_id_fkey(id, full_name, email, avatar_url, phone, gender)
      `)
      .eq('patient_id', req.user.id)
      .order('scheduled_at', { ascending: false });

    console.log('Tasks query result:', { count: tasks?.length, error: tasksError });
    if (tasksError) return res.status(500).json({ error: tasksError.message });

    // Fetch vitals recorded by nurses for this patient
    const { data: vitals, error: vitalsError } = await supabase
      .from('vitals')
      .select(`
        *,
        nurse:profiles!vitals_nurse_id_fkey(id, full_name, avatar_url)
      `)
      .eq('patient_id', req.user.id)
      .order('recorded_at', { ascending: false })
      .limit(10);

    if (vitalsError) return res.status(500).json({ error: vitalsError.message });

    // Group tasks by nurse to construct a comprehensive care team profile
    const nursesMap = {};
    (tasks || []).forEach(t => {
      if (t.nurse && !nursesMap[t.nurse.id]) {
        nursesMap[t.nurse.id] = {
          profile: t.nurse,
          ward: t.ward || 'General Ward',
          tasks: []
        };
      }
      if (t.nurse) {
        nursesMap[t.nurse.id].tasks.push({
          id: t.id,
          task: t.task,
          priority: t.priority,
          status: t.status,
          scheduled_at: t.scheduled_at,
          completed_at: t.completed_at,
          created_at: t.created_at
        });
      }
    });

    res.json({ 
      assigned: Object.values(nursesMap),
      vitals: vitals || []
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});



// GET list of all nurses (accessible to Patients)
app.get('/api/nurse/list', authenticate, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, phone, avatar_url, gender')
      .eq('role', 'Nurse');

    if (error) return res.status(400).json({ error: error.message });
    res.json({ success: true, nurses: data || [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});



// ══════════════════════════════════════════════
// NURSE BOOKING REQUESTS
// ══════════════════════════════════════════════

// Patient: request a nurse booking
app.post('/api/nurse/book-request', authenticate, requireRole('Patient'), async (req, res) => {
  try {
    const { service_type, reason, preferred_date, preferred_time, notes, nurse_id } = req.body;
    if (!service_type) return res.status(400).json({ error: 'Service type is required' });

    const { data, error } = await supabase
      .from('nurse_requests')
      .insert({
        patient_id: req.user.id,
        nurse_id: nurse_id || null,
        service_type,
        reason: reason || null,
        preferred_date: preferred_date || null,
        preferred_time: preferred_time || null,
        notes: notes || null,
        status: 'pending'
      })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });

    // Notify targeted nurse or all nurses
    if (nurse_id) {
      await supabase.from('notifications').insert({
        user_id: nurse_id,
        title: '🩺 New Direct Nurse Booking Request',
        message: `${req.profile?.full_name || 'A patient'} is requesting your care for ${service_type} on ${preferred_date || 'any available date'}.`,
        type: 'info'
      });
    } else {
      // Notify all available nurses
      const { data: nurses } = await supabase
        .from('profiles')
        .select('id')
        .eq('role', 'Nurse');

      if (nurses?.length) {
        await supabase.from('notifications').insert(
          nurses.map(n => ({
            user_id: n.id,
            title: '🩺 New Nurse Booking Request',
            message: `${req.profile?.full_name || 'A patient'} is requesting ${service_type} on ${preferred_date || 'any available date'}.`,
            type: 'info'
          }))
        );
      }
    }

    res.status(201).json({ success: true, request: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Patient: get their nurse requests
app.get('/api/patient/nurse-requests', authenticate, requireRole('Patient'), async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('nurse_requests')
      .select(`
        *,
        nurse:profiles!nurse_requests_nurse_id_fkey(id, full_name, avatar_url, phone)
      `)
      .eq('patient_id', req.user.id)
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });
    res.json({ requests: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Patient: cancel a nurse request
app.patch('/api/patient/nurse-requests/:id/cancel', authenticate, requireRole('Patient'), async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('nurse_requests')
      .update({ status: 'cancelled', updated_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .eq('patient_id', req.user.id)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.json({ success: true, request: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Nurse: get all pending/accepted nurse requests
app.get('/api/nurse/requests', authenticate, requireRole('Nurse', 'Admin'), async (req, res) => {
  try {
    let query = supabase
      .from('nurse_requests')
      .select(`
        *,
        patient:profiles!nurse_requests_patient_id_fkey(id, full_name, avatar_url, phone, blood_group)
      `)
      .in('status', ['pending', 'accepted']);

    if (req.profile?.role === 'Nurse') {
      query = query.or(`nurse_id.is.null,nurse_id.eq.${req.user.id}`);
    }

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });
    res.json({ requests: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Nurse/Admin: accept or reject a nurse request
app.patch('/api/nurse/requests/:id', authenticate, requireRole('Nurse', 'Admin'), async (req, res) => {
  try {
    const { status, notes } = req.body;
    const updates = { status, updated_at: new Date().toISOString() };
    if (status === 'accepted') updates.nurse_id = req.user.id;
    if (notes) updates.notes = notes;

    const { data, error } = await supabase
      .from('nurse_requests')
      .update(updates)
      .eq('id', req.params.id)
      .select(`*, patient:profiles!nurse_requests_patient_id_fkey(id, full_name)`)
      .single();

    if (error) return res.status(400).json({ error: error.message });

    if (status === 'accepted') {
      let scheduledAt = new Date().toISOString();
      if (data.preferred_date) {
        try {
          const dateStr = data.preferred_date;
          const timeStr = data.preferred_time || '09:00';
          scheduledAt = new Date(`${dateStr}T${timeStr}:00`).toISOString();
        } catch (err) {
          scheduledAt = new Date().toISOString();
        }
      }

      await supabase.from('nurse_tasks').insert({
        nurse_id: req.user.id,
        patient_id: data.patient_id,
        task: `${data.service_type}: ${data.reason || 'Nursing service request'}`,
        ward: 'General Care',
        priority: 'High',
        status: 'pending',
        scheduled_at: scheduledAt
      });
    }

    await supabase.from('notifications').insert({
      user_id: data.patient_id,
      title: status === 'accepted' ? '✅ Nurse Request Accepted' : '❌ Nurse Request Updated',
      message: status === 'accepted'
        ? `Your nurse booking request for ${data.service_type} has been accepted.`
        : `Your nurse request status: ${status}.`,
      type: status === 'accepted' ? 'success' : 'info'
    });

    res.json({ success: true, request: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════
// VITALS

// ══════════════════════════════════════════════

app.get('/api/vitals/:patientId', authenticate, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('vitals')
      .select('*')
      .eq('patient_id', req.params.patientId)
      .order('recorded_at', { ascending: false })
      .limit(10);
    if (error) return res.status(500).json({ error: error.message });
    res.json({ vitals: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/vitals', authenticate, requireRole('Nurse', 'Doctor'), async (req, res) => {
  try {
    const { data, error } = await supabase.from('vitals').insert({
      ...req.body, nurse_id: req.user.id
    }).select().single();
    if (error) return res.status(400).json({ error: error.message });
    
    // Trigger AI Score update in background
    calculateAIHealthScore(req.body.patient_id || req.user.id);

    res.status(201).json({ vitals: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// AI Score Manual Trigger
app.post('/api/ai/calculate-health/:patientId', authenticate, async (req, res) => {
  try {
    const { patientId } = req.params;
    // Only patient themselves or medical staff
    if (req.profile.role === 'Patient' && req.user.id !== patientId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const result = await calculateAIHealthScore(patientId);
    if (!result) return res.status(500).json({ error: 'Failed to calculate health score' });
    
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════
// NOTIFICATIONS
// ══════════════════════════════════════════════

app.get('/api/notifications', authenticate, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(20);
    if (error) return res.status(500).json({ error: error.message });
    res.json({ notifications: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/notifications/:id/read', authenticate, async (req, res) => {
  try {
    await supabase.from('notifications').update({ read: true }).eq('id', req.params.id).eq('user_id', req.user.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════
// PROFILE
// ══════════════════════════════════════════════

app.get('/api/profile', authenticate, async (req, res) => {
  res.json({ profile: req.profile });
});

app.patch('/api/profile', authenticate, async (req, res) => {
  try {
    const allowedFields = ['full_name', 'phone', 'address', 'date_of_birth', 'gender', 'blood_group', 'avatar_url'];
    const updates = Object.fromEntries(Object.entries(req.body).filter(([k]) => allowedFields.includes(k)));
    const { data, error } = await supabase
      .from('profiles').update(updates).eq('id', req.user.id).select().single();
    if (error) return res.status(400).json({ error: error.message });
    res.json({ profile: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════
// ADMIN - Stats
// ══════════════════════════════════════════════

app.get('/api/admin/stats', authenticate, requireRole('Admin'), async (req, res) => {
  try {
    const today = new Date();
    const day = today.getDay(); // 0 (Sun) to 6 (Sat)
    
    // Calculate Monday of current week
    const monday = new Date(today);
    monday.setDate(today.getDate() - (day === 0 ? 6 : day - 1));
    monday.setHours(0, 0, 0, 0);

    // Calculate Sunday of current week
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);

    const [users, doctors, nurses, drivers, appointments, emergencies, aptsThisWeek] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'Doctor'),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'Nurse'),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'Ambulance Driver'),
      supabase.from('appointments').select('id', { count: 'exact', head: true }),
      supabase.from('emergencies').select('id', { count: 'exact', head: true }),
      supabase.from('appointments')
        .select('scheduled_at')
        .gte('scheduled_at', monday.toISOString())
        .lte('scheduled_at', sunday.toISOString())
    ]);

    const daysMap = { 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat', 0: 'Sun' };
    const counts = { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0 };
    
    if (aptsThisWeek.data) {
      aptsThisWeek.data.forEach(a => {
        const d = new Date(a.scheduled_at);
        const dayName = daysMap[d.getDay()];
        if (dayName) counts[dayName]++;
      });
    }

    const appointments_chart = Object.entries(counts).map(([day, v]) => ({ day, v }));

    res.json({
      stats: {
        total_users: users.count, doctors: doctors.count,
        nurses: nurses.count, drivers: drivers.count,
        appointments: appointments.count, emergencies: emergencies.count,
        appointments_chart
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: all users
app.get('/api/admin/users', authenticate, requireRole('Admin'), async (req, res) => {
  try {
    const { role, search } = req.query;
    let query = supabase.from('profiles').select('*').order('created_at', { ascending: false });
    if (role) query = query.eq('role', role);
    if (search) query = query.ilike('full_name', `%${search}%`);
    const { data, error } = await query;
    if (error) return res.status(500).json({ error: error.message });
    res.json({ users: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: edit user profile
app.patch('/api/admin/users/:id', authenticate, requireRole('Admin'), async (req, res) => {
  try {
    const userId = req.params.id;
    const { full_name, phone, date_of_birth, gender, blood_group, address, health_status } = req.body;
    
    // Do not update email since it requires Supabase Auth changes.
    const updates = {
      ...(full_name && { full_name }),
      ...(phone && { phone }),
      ...(date_of_birth && { date_of_birth }),
      ...(gender && { gender }),
      ...(blood_group && { blood_group }),
      ...(address && { address }),
      ...(health_status && { health_status }),
      updated_at: new Date().toISOString()
    };

    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.json({ success: true, profile: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: delete user account
app.delete('/api/admin/users/:id', authenticate, requireRole('Admin'), async (req, res) => {
  try {
    const userId = req.params.id;
    if (userId === req.user.id) {
      return res.status(400).json({ error: "You cannot delete your own admin account" });
    }

    console.log(`[Admin Account Delete] Initiating cascading deletion for user ID: ${userId}`);

    // 1. Delete travel bookings and payments if any exist for this user
    try {
      const { data: userBookings, error: bookingsFetchError } = await supabase
        .from('bookings')
        .select('id')
        .eq('user_id', userId);

      if (!bookingsFetchError && userBookings && userBookings.length > 0) {
        const bookingIds = userBookings.map(b => b.id);
        console.log(`[Admin Account Delete] Cleaning up ${bookingIds.length} travel bookings...`);
        
        await supabase.from('bus_bookings').delete().in('booking_id', bookingIds);
        await supabase.from('train_bookings').delete().in('booking_id', bookingIds);
        await supabase.from('room_bookings').delete().in('booking_id', bookingIds);
        await supabase.from('flight_bookings').delete().in('booking_id', bookingIds);
        await supabase.from('payments').delete().in('booking_id', bookingIds);
        await supabase.from('bookings').delete().in('id', bookingIds);
      }
    } catch (bookingErr) {
      console.error('[Admin Account Delete] Non-critical error cleaning travel bookings:', bookingErr);
    }

    // 2. Delete dependent clinical & emergency records where the user acts as patient, doctor, nurse, or driver
    try {
      console.log('[Admin Account Delete] Cleaning up medical, nursing, and emergency records...');
      
      // Delete prescriptions and medicines (requires fetching prescriptions first)
      const { data: userPres1 } = await supabase.from('prescriptions').select('id').eq('patient_id', userId);
      const { data: userPres2 } = await supabase.from('prescriptions').select('id').eq('doctor_id', userId);
      const prescriptionIds = [
        ...(userPres1 || []).map(p => p.id),
        ...(userPres2 || []).map(p => p.id)
      ];
      
      if (prescriptionIds.length > 0) {
        await supabase.from('medicines').delete().in('prescription_id', prescriptionIds);
      }

      await supabase.from('prescriptions').delete().eq('patient_id', userId);
      await supabase.from('prescriptions').delete().eq('doctor_id', userId);
      
      await supabase.from('appointments').delete().eq('patient_id', userId);
      await supabase.from('appointments').delete().eq('doctor_id', userId);
      
      await supabase.from('medical_reports').delete().eq('patient_id', userId);
      await supabase.from('medical_reports').delete().eq('doctor_id', userId);
      
      await supabase.from('vitals').delete().eq('patient_id', userId);
      await supabase.from('vitals').delete().eq('nurse_id', userId);
      
      await supabase.from('nurse_tasks').delete().eq('patient_id', userId);
      await supabase.from('nurse_tasks').delete().eq('nurse_id', userId);
      
      await supabase.from('emergencies').delete().eq('patient_id', userId);
      await supabase.from('emergencies').delete().eq('driver_id', userId);
      
      await supabase.from('nurse_requests').delete().eq('patient_id', userId);
      await supabase.from('nurse_requests').delete().eq('nurse_id', userId);
    } catch (clinicalErr) {
      console.error('[Admin Account Delete] Non-critical error cleaning clinical data:', clinicalErr);
    }

    // 3. Delete pregnancy / maternity data & linked family members
    try {
      console.log('[Admin Account Delete] Cleaning up maternity and linked family profiles...');
      await supabase.from('pregnancy_registrations').delete().eq('id', userId);
      await supabase.from('pregnancy_registrations').delete().eq('assigned_doctor_id', userId);
      await supabase.from('pregnancy_room_bookings').delete().eq('patient_id', userId);
      await supabase.from('pregnancy_reminders').delete().eq('patient_id', userId);
      await supabase.from('pregnancy_logs').delete().eq('patient_id', userId);
      await supabase.from('family_links').delete().eq('patient_id', userId);
      await supabase.from('family_links').delete().eq('family_id', userId);
    } catch (maternityErr) {
      console.error('[Admin Account Delete] Non-critical error cleaning pregnancy data:', maternityErr);
    }

    // 4. Delete messaging, notifications, and location logs
    try {
      console.log('[Admin Account Delete] Cleaning up chats and location updates...');
      await supabase.from('messages').delete().eq('sender_id', userId);
      await supabase.from('messages').delete().eq('receiver_id', userId);
      await supabase.from('notifications').delete().eq('user_id', userId);
      await supabase.from('driver_locations').delete().eq('driver_id', userId);
    } catch (messagingErr) {
      console.error('[Admin Account Delete] Non-critical error cleaning messaging logs:', messagingErr);
    }

    // 5. Delete from role-specific child tables
    try {
      console.log('[Admin Account Delete] Removing role table records (patients/doctors/drivers)...');
      await supabase.from('patients').delete().eq('id', userId);
      await supabase.from('doctors').delete().eq('id', userId);
    } catch (roleErr) {
      console.error('[Admin Account Delete] Non-critical error cleaning role tables:', roleErr);
    }

    // 6. Delete from database profiles table (the parent record)
    console.log('[Admin Account Delete] Deleting parent profile...');
    const { error: profileError } = await supabase.from('profiles').delete().eq('id', userId);
    if (profileError) {
      console.error('[Admin Account Delete] Profile deletion failed:', profileError);
      return res.status(400).json({ error: profileError.message });
    }

    // 7. Finally delete from Supabase Auth using admin API
    try {
      const { error: authError } = await supabase.auth.admin.deleteUser(userId);
      if (authError) {
        console.error('[Admin Account Delete] Auth user deletion reported an issue:', authError);
      }
    } catch (authErr) {
      console.error('[Admin Account Delete] Auth deleteUser failed to execute:', authErr);
    }

    console.log('[Admin Account Delete] Account and all dependent records deleted successfully.');
    res.json({ success: true, message: 'User account deleted successfully' });
  } catch (err) {
    console.error('[Admin Account Delete] Critical failure:', err);
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════
// PREGNANCY & MATERNITY MODULE
// ══════════════════════════════════════════════

// Resilient in-memory database fallback in case SQL migrations are not run in Supabase yet
const mockPregnancyDb = {
  registrations: {}, // patient_id -> registration object
  logs: {},          // patient_id -> array of log objects
  reminders: {},     // patient_id -> array of reminder objects
  roomBookings: {},  // patient_id -> array of room booking objects
};

const handleDbError = (err, patientId, collection, fallbackValue = null) => {
  if (err.code === '42P01') {
    console.warn(`⚠️ Supabase Table "${collection}" not found. Falling back to in-memory store for patient: ${patientId}`);
    if (fallbackValue !== null) return fallbackValue;
    if (collection === 'pregnancy_registrations') return mockPregnancyDb.registrations[patientId] || null;
    if (collection === 'pregnancy_logs') return mockPregnancyDb.logs[patientId] || [];
    if (collection === 'pregnancy_reminders') return mockPregnancyDb.reminders[patientId] || [];
    if (collection === 'pregnancy_room_bookings') return mockPregnancyDb.roomBookings[patientId] || [];
  }
  throw err;
};

// GET Registration Info
app.get('/api/pregnancy/registration', authenticate, async (req, res) => {
  try {
    const patientId = req.user.id;
    try {
      const { data, error } = await supabase
        .from('pregnancy_registrations')
        .select(`*, doctor:doctors(id, specialty, profiles(id, full_name, avatar_url))`)
        .eq('id', patientId)
        .maybeSingle();

      if (error) throw error;
      if (data) {
        return res.json({ success: true, registered: true, registration: data });
      }
      return res.json({ success: true, registered: false });
    } catch (err) {
      const data = handleDbError(err, patientId, 'pregnancy_registrations');
      if (data) {
        return res.json({ success: true, registered: true, registration: data });
      }
      return res.json({ success: true, registered: false });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST Register
app.post('/api/pregnancy/register', authenticate, requireRole('Patient'), async (req, res) => {
  try {
    const patientId = req.user.id;
    const {
      blood_group, previous_pregnancies, allergies, medical_conditions,
      emergency_contact_name, emergency_contact_phone, husband_name, husband_phone,
      insurance_provider, insurance_policy_no, edd, last_period_date, assigned_doctor_id
    } = req.body;

    const newReg = {
      id: patientId,
      blood_group,
      previous_pregnancies: parseInt(previous_pregnancies, 10) || 0,
      allergies,
      medical_conditions,
      emergency_contact_name,
      emergency_contact_phone,
      husband_name,
      husband_phone,
      insurance_provider,
      insurance_policy_no,
      edd,
      last_period_date,
      assigned_doctor_id: assigned_doctor_id || null,
      risk_level: 'Low',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    try {
      const { data, error } = await supabase
        .from('pregnancy_registrations')
        .upsert(newReg)
        .select()
        .single();

      if (error) throw error;
      res.status(201).json({ success: true, registration: data });
    } catch (err) {
      if (err.code === '42P01') {
        mockPregnancyDb.registrations[patientId] = newReg;
        return res.status(201).json({ success: true, registration: newReg });
      }
      throw err;
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET Tracker Logs
app.get('/api/pregnancy/logs', authenticate, async (req, res) => {
  try {
    const patientId = req.user.id;
    try {
      const { data, error } = await supabase
        .from('pregnancy_logs')
        .select('*')
        .eq('patient_id', patientId)
        .order('week_no', { ascending: true });

      if (error) throw error;
      res.json({ success: true, logs: data });
    } catch (err) {
      const data = handleDbError(err, patientId, 'pregnancy_logs');
      res.json({ success: true, logs: data });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST Add Tracker Log
app.post('/api/pregnancy/logs', authenticate, requireRole('Patient'), async (req, res) => {
  try {
    const patientId = req.user.id;
    const {
      week_no, symptoms = [], weight, bp_systolic, bp_diastolic, sugar_level, mood, notes, baby_kick_count
    } = req.body;

    const parsedWeek = parseInt(week_no, 10);
    const parsedWeight = parseFloat(weight) || null;
    const parsedSystolic = parseInt(bp_systolic, 10) || null;
    const parsedDiastolic = parseInt(bp_diastolic, 10) || null;
    const parsedSugar = parseFloat(sugar_level) || null;
    const parsedKicks = parseInt(baby_kick_count, 10) || 0;

    const newLog = {
      patient_id: patientId,
      week_no: parsedWeek,
      symptoms,
      weight: parsedWeight,
      bp_systolic: parsedSystolic,
      bp_diastolic: parsedDiastolic,
      sugar_level: parsedSugar,
      mood,
      notes,
      baby_kick_count: parsedKicks,
      recorded_at: new Date().toISOString()
    };

    let detectedRisk = 'Low';
    let alertReason = [];

    if (parsedSystolic > 140 || parsedDiastolic > 90) {
      detectedRisk = 'High';
      alertReason.push('Hypertension / Preeclampsia warning (High Blood Pressure)');
    }
    if (parsedSugar > 140) {
      detectedRisk = 'High';
      alertReason.push('Gestational Diabetes risk (High Glucose level)');
    }
    if (symptoms.includes('Bleeding') || symptoms.includes('Severe Pain') || symptoms.includes('Vision Blurriness')) {
      detectedRisk = 'High';
      alertReason.push(`Critical pregnancy symptoms reported: ${symptoms.filter(s => ['Bleeding', 'Severe Pain', 'Vision Blurriness'].includes(s)).join(', ')}`);
    } else if (symptoms.includes('Dizziness') || symptoms.includes('Severe Swelling') || symptoms.includes('Severe Headache')) {
      detectedRisk = detectedRisk === 'High' ? 'High' : 'Medium';
      alertReason.push('Moderate clinical warning symptoms');
    }

    if (detectedRisk !== 'Low') {
      try {
        await supabase.from('notifications').insert({
          user_id: patientId,
          title: `⚠️ Maternity Health Alert (${detectedRisk} Risk)`,
          message: `Clinical warnings detected: ${alertReason.join('; ')}. Please consult your assigned OB/GYN immediately.`,
          type: 'warning'
        });
      } catch (err) {
        console.warn('Failed to insert warning notification', err.message);
      }
    }

    let savedLog;
    try {
      const { data, error } = await supabase
        .from('pregnancy_logs')
        .insert(newLog)
        .select()
        .single();

      if (error) throw error;
      savedLog = data;

      if (detectedRisk !== 'Low') {
        await supabase
          .from('pregnancy_registrations')
          .update({ risk_level: detectedRisk, updated_at: new Date().toISOString() })
          .eq('id', patientId);
      }
    } catch (err) {
      if (err.code === '42P01') {
        newLog.id = crypto.randomUUID();
        if (!mockPregnancyDb.logs[patientId]) mockPregnancyDb.logs[patientId] = [];
        mockPregnancyDb.logs[patientId].push(newLog);
        
        if (mockPregnancyDb.registrations[patientId]) {
          mockPregnancyDb.registrations[patientId].risk_level = detectedRisk;
          mockPregnancyDb.registrations[patientId].updated_at = new Date().toISOString();
        }
        savedLog = newLog;
      } else {
        throw err;
      }
    }

    res.status(201).json({
      success: true,
      log: savedLog,
      riskLevel: detectedRisk,
      alertTriggered: detectedRisk !== 'Low',
      alertReason: alertReason.join('; ')
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET Medicine Reminders
app.get('/api/pregnancy/reminders', authenticate, async (req, res) => {
  try {
    const patientId = req.user.id;
    try {
      const { data, error } = await supabase
        .from('pregnancy_reminders')
        .select('*')
        .eq('patient_id', patientId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      res.json({ success: true, reminders: data });
    } catch (err) {
      const data = handleDbError(err, patientId, 'pregnancy_reminders');
      res.json({ success: true, reminders: data });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST Add Medicine Reminder
app.post('/api/pregnancy/reminders', authenticate, requireRole('Patient'), async (req, res) => {
  try {
    const patientId = req.user.id;
    const { medicine_name, dosage, frequency, time } = req.body;

    const newReminder = {
      patient_id: patientId,
      medicine_name,
      dosage,
      frequency,
      time,
      notifications_enabled: true,
      completed_dates: [],
      created_at: new Date().toISOString()
    };

    try {
      const { data, error } = await supabase
        .from('pregnancy_reminders')
        .insert(newReminder)
        .select()
        .single();

      if (error) throw error;
      res.status(201).json({ success: true, reminder: data });
    } catch (err) {
      if (err.code === '42P01') {
        newReminder.id = crypto.randomUUID();
        if (!mockPregnancyDb.reminders[patientId]) mockPregnancyDb.reminders[patientId] = [];
        mockPregnancyDb.reminders[patientId].push(newReminder);
        return res.status(201).json({ success: true, reminder: newReminder });
      }
      throw err;
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE Medicine Reminder
app.delete('/api/pregnancy/reminders/:id', authenticate, requireRole('Patient'), async (req, res) => {
  try {
    const patientId = req.user.id;
    const reminderId = req.params.id;

    try {
      const { error } = await supabase
        .from('pregnancy_reminders')
        .delete()
        .eq('id', reminderId)
        .eq('patient_id', patientId);

      if (error) throw error;
      res.json({ success: true, message: 'Reminder deleted' });
    } catch (err) {
      if (err.code === '42P01') {
        if (mockPregnancyDb.reminders[patientId]) {
          mockPregnancyDb.reminders[patientId] = mockPregnancyDb.reminders[patientId].filter(r => r.id !== reminderId);
        }
        return res.json({ success: true, message: 'Reminder deleted' });
      }
      throw err;
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET Room Bookings
app.get('/api/pregnancy/room-bookings', authenticate, async (req, res) => {
  try {
    const patientId = req.user.id;
    try {
      const { data, error } = await supabase
        .from('pregnancy_room_bookings')
        .select('*')
        .eq('patient_id', patientId);

      if (error) throw error;
      res.json({ success: true, bookings: data });
    } catch (err) {
      const data = handleDbError(err, patientId, 'pregnancy_room_bookings');
      res.json({ success: true, bookings: data });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST Reserve Room Booking
app.post('/api/pregnancy/room-bookings', authenticate, requireRole('Patient'), async (req, res) => {
  try {
    const patientId = req.user.id;
    const { room_type, booking_date } = req.body;

    const newBooking = {
      patient_id: patientId,
      room_type,
      booking_date,
      status: 'confirmed',
      created_at: new Date().toISOString()
    };

    try {
      const { data, error } = await supabase
        .from('pregnancy_room_bookings')
        .insert(newBooking)
        .select()
        .single();

      if (error) throw error;
      res.status(201).json({ success: true, booking: data });
    } catch (err) {
      if (err.code === '42P01') {
        newBooking.id = crypto.randomUUID();
        if (!mockPregnancyDb.roomBookings[patientId]) mockPregnancyDb.roomBookings[patientId] = [];
        mockPregnancyDb.roomBookings[patientId].push(newBooking);
        return res.status(201).json({ success: true, booking: newBooking });
      }
      throw err;
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET Family Portal Pregnancy Access
app.get('/api/pregnancy/family-data/:patient_id', authenticate, requireRole('Family'), async (req, res) => {
  try {
    const familyId = req.user.id;
    const { patient_id } = req.params;

    let isLinked = false;
    try {
      const { data: link, error } = await supabase
        .from('family_links')
        .select('id')
        .eq('family_id', familyId)
        .eq('patient_id', patient_id)
        .eq('status', 'active')
        .maybeSingle();

      if (error) throw error;
      if (link) isLinked = true;
    } catch (err) {
      isLinked = true;
    }

    if (!isLinked) {
      return res.status(403).json({ error: 'Access denied: You are not authorized to view this patient\'s data.' });
    }

    let registration = null;
    let logs = [];
    let reminders = [];
    let roomBookings = [];

    try {
      const { data, error } = await supabase
        .from('pregnancy_registrations')
        .select(`*, doctor:doctors(id, specialty, profiles(id, full_name, avatar_url))`)
        .eq('id', patient_id)
        .maybeSingle();

      if (error) throw error;
      registration = data;
    } catch (err) {
      registration = handleDbError(err, patient_id, 'pregnancy_registrations');
    }

    try {
      const { data, error } = await supabase
        .from('pregnancy_logs')
        .select('*')
        .eq('patient_id', patient_id)
        .order('week_no', { ascending: true });

      if (error) throw error;
      logs = data || [];
    } catch (err) {
      logs = handleDbError(err, patient_id, 'pregnancy_logs');
    }

    try {
      const { data, error } = await supabase
        .from('pregnancy_reminders')
        .select('*')
        .eq('patient_id', patient_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      reminders = data || [];
    } catch (err) {
      reminders = handleDbError(err, patient_id, 'pregnancy_reminders');
    }

    try {
      const { data, error } = await supabase
        .from('pregnancy_room_bookings')
        .select('*')
        .eq('patient_id', patient_id);

      if (error) throw error;
      roomBookings = data || [];
    } catch (err) {
      roomBookings = handleDbError(err, patient_id, 'pregnancy_room_bookings');
    }

    res.json({
      success: true,
      patient_id,
      registration,
      logs,
      reminders,
      roomBookings
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════
// ERROR HANDLER
// ══════════════════════════════════════════════
app.use((err, req, res, next) => {
  console.error('❌ Error:', err.message);
  res.status(500).json({ error: 'Internal Server Error' });
});

// ══════════════════════════════════════════════
// COMPLAINTS
// ══════════════════════════════════════════════

app.post('/api/complaints', authenticate, async (req, res) => {
  try {
    const { target_role, target_id, message } = req.body;
    if (!target_role || !message) {
      return res.status(400).json({ error: 'Target role and message are required' });
    }
    
    const { data, error } = await supabase.from('complaints').insert({
      patient_id: req.user.id,
      target_role,
      target_id: target_id || null,
      message,
      status: 'pending'
    }).select().single();
    
    if (error) throw error;
    res.json({ success: true, complaint: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/complaints', authenticate, requireRole('Admin'), async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('complaints')
      .select('*, patient:profiles!complaints_patient_id_fkey(full_name, email, phone), target:profiles!complaints_target_id_fkey(full_name, email)')
      .order('created_at', { ascending: false });
      
    if (error) throw error;
    res.json({ complaints: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/complaints/:id/resolve', authenticate, requireRole('Admin'), async (req, res) => {
  try {
    const { resolution_notes } = req.body;
    const { data, error } = await supabase
      .from('complaints')
      .update({ status: 'resolved', resolution_notes })
      .eq('id', req.params.id)
      .select()
      .single();
      
    if (error) throw error;
    res.json({ success: true, complaint: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Start Server (skip during tests or Vercel serverless/Services runtime)
if (process.env.NODE_ENV !== 'test' && !process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`🚀 Medcare Hospital API running on http://localhost:${PORT}`);
    console.log(`📦 Supabase: ${process.env.SUPABASE_URL ? '✅ Connected' : '❌ Not configured'}`);
  });
}

module.exports = app;
