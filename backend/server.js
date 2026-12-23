const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');
const { createClient } = require('@supabase/supabase-js');
const mockDb = require('./mockDb');
const mockRouter = require('./mockRouter');
const geminiService = require('./geminiService');

dotenv.config();

const crypto = require('crypto');
const rawEncryptionKey = (process.env.ENCRYPTION_KEY || '').trim();
const ENCRYPTION_KEY = /^[0-9a-fA-F]{64}$/.test(rawEncryptionKey)
  ? Buffer.from(rawEncryptionKey, 'hex')
  : null;
const ALGORITHM = 'aes-256-cbc';
let encryptionWarned = false;

function encrypt(text) {
  if (!text) return text;
  if (!ENCRYPTION_KEY) {
    if (!encryptionWarned) {
      encryptionWarned = true;
      console.warn('⚠️ ENCRYPTION_KEY (64-char hex) is not configured; storing note without field-level encryption.');
    }
    return text;
  }
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

function decrypt(text) {
  if (!text) return text;
  if (!ENCRYPTION_KEY) return text;
  try {
    const textParts = String(text).split(':');
    if (textParts.length !== 2 || !/^[0-9a-fA-F]{32}$/.test(textParts[0])) return text;
    const iv = Buffer.from(textParts[0], 'hex');
    const encryptedText = Buffer.from(textParts[1], 'hex');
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
const VALID_ROLES = ['Patient', 'Family', 'Doctor', 'Nurse', 'Ambulance Driver', 'Admin'];

function normalizeRole(role) {
  if (!role || typeof role !== 'string') return null;
  const trimmed = role.trim();
  if (trimmed === 'Driver') return 'Ambulance Driver';
  const match = VALID_ROLES.find(r => r.toLowerCase() === trimmed.toLowerCase());
  return match || null;
}

function decodeJwtRole(key) {
  try {
    const parts = String(key || '').split('.');
    if (parts.length !== 3) return null;
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    return payload?.role || null;
  } catch {
    return null;
  }
}

function isPlaceholderVal(val) {
  const s = (val || '').trim();
  return !s || /placeholder|paste_your_|your_supabase/i.test(s);
}

function isSupabaseBasicConfigured() {
  const url = (process.env.SUPABASE_URL || '').trim();
  const anonKey = (process.env.SUPABASE_ANON_KEY || '').trim();
  return Boolean(url && anonKey && !isPlaceholderVal(url) && !isPlaceholderVal(anonKey));
}

function isServiceRoleConfigured() {
  if (process.env.NODE_ENV === 'test') return true;
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (isPlaceholderVal(serviceKey)) return false;
  if (serviceKey.startsWith('sb_secret_')) return true;
  const role = decodeJwtRole(serviceKey);
  if (role && role !== 'service_role') return false;
  return Boolean(role === 'service_role' || serviceKey.length >= 32);
}

function isSupabaseConfigured() {
  return isSupabaseBasicConfigured() && isServiceRoleConfigured();
}

function getDbClientForToken(token) {
  if (isServiceRoleConfigured() || !token) return supabase;
  return createClient(
    supabaseUrl || 'https://placeholder.supabase.co',
    supabaseAnonKey || 'placeholder-anon-key',
    {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { autoRefreshToken: false, persistSession: false },
    }
  );
}

function isUpstreamNetworkError(err) {
  if (!err) return false;
  const msg = String(err.message || err.details || '');
  const code = err.code || err.cause?.code || '';
  return (
    err.status === 0 ||
    code === 'ENOTFOUND' ||
    code === 'ECONNREFUSED' ||
    code === 'ETIMEDOUT' ||
    /fetch failed|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|network/i.test(msg)
  );
}

function isSchemaMissingError(err) {
  if (!err) return false;
  const msg = String(err.message || err.details || '');
  const code = err.code || '';
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    /could not find the table|relation .* does not exist/i.test(msg)
  );
}

const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
const supabaseServiceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const supabaseAnonKey = (process.env.SUPABASE_ANON_KEY || '').trim();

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
const EXTRA_CORS_ORIGINS = (process.env.CORS_ORIGINS || process.env.FRONTEND_URL || '')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (EXTRA_CORS_ORIGINS.includes(origin)) return true;
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true;
  if (/^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)) return true;
  return false;
}

app.use(cors({
  origin: function (origin, callback) {
    if (isAllowedOrigin(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS policy blocked origin: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-User-Id', 'X-User-Role'],
}));
app.use(express.json());

// ── Demo / Mock Credentials (signed HS256 JWT routed via persistent mockDb) ──
const MOCK_CREDENTIALS = {
  'patient@medcare.com': { password: 'Patient@123', profileId: 'mock-patient-id', role: 'Patient' },
  'family@medcare.com':  { password: 'Family@123',  profileId: 'mock-family-id',  role: 'Family' },
  'doctor@medcare.com':  { password: 'Doctor@123',  profileId: 'mock-doctor-id',  role: 'Doctor' },
  'nurse@medcare.com':   { password: 'Nurse@123',   profileId: 'mock-nurse-id',   role: 'Nurse' },
  'driver@medcare.com':  { password: 'Driver@123',  profileId: 'mock-driver-id',  role: 'Ambulance Driver' },
  'admin@medcare.com':   { password: 'Admin@123',   profileId: 'mock-admin-id',   role: 'Admin' },
};

function getJwtSecret() {
  return (process.env.JWT_SECRET || 'medcare_jwt_secret_fallback_2026').trim();
}

function issueMockSession(profile) {
  const secret = getJwtSecret();
  const payload = {
    sub: profile.id,
    id: profile.id,
    email: profile.email,
    role: profile.role,
    isMock: true,
  };
  const access_token = jwt.sign({ ...payload, tokenType: 'access' }, secret, { expiresIn: '12h' });
  const refresh_token = jwt.sign({ ...payload, tokenType: 'refresh' }, secret, { expiresIn: '7d' });
  const user = {
    id: profile.id,
    email: profile.email,
    role: profile.role,
    full_name: profile.full_name,
    user_metadata: { full_name: profile.full_name, role: profile.role },
  };
  return {
    access_token,
    refresh_token,
    token_type: 'bearer',
    expires_in: 43200,
    user,
  };
}

function tryVerifyMockToken(token, expectedType = null) {
  if (!token || typeof token !== 'string') return null;
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (!decoded || decoded.isMock !== true) return null;
    if (expectedType && decoded.tokenType && decoded.tokenType !== expectedType) return null;
    return decoded;
  } catch {
    return null;
  }
}

// Route data requests for signed-in Demo / Mock sessions through persistent mockRouter
app.use('/api', (req, res, next) => {
  if (
    req.path === '/' ||
    req.path === '/health' ||
    req.path === '/dev/status' ||
    req.path.startsWith('/auth/')
  ) {
    return next();
  }
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const mockDecoded = tryVerifyMockToken(token, 'access');
  if (mockDecoded) {
    req.headers['x-user-id'] = mockDecoded.id;
    req.headers['x-user-role'] = mockDecoded.role;
    req.isMockSession = true;
    return mockRouter(req, res, next);
  }
  return next();
});

// ── JWT Auth Middleware (validates Mock HS256 JWT or Supabase JWT) ──
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing authentication token' });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ error: 'Missing authentication token' });
    }

    const mockDecoded = tryVerifyMockToken(token, 'access');
    if (mockDecoded) {
      const profile =
        mockDb.getProfile(mockDecoded.id) ||
        mockDb.getProfileByEmail(mockDecoded.email) || {
          id: mockDecoded.id,
          email: mockDecoded.email,
          full_name: mockDecoded.email?.split('@')[0] || 'Demo User',
          role: mockDecoded.role || 'Patient',
        };
      req.user = {
        id: profile.id,
        email: profile.email,
        role: profile.role,
        full_name: profile.full_name,
        user_metadata: { full_name: profile.full_name, role: profile.role },
      };
      req.profile = profile;
      req.token = token;
      req.isMockSession = true;
      return next();
    }

    if (process.env.NODE_ENV !== 'test' && !isSupabaseBasicConfigured()) {
      return res.status(503).json({
        error: 'Authentication service is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY.'
      });
    }

    const authClient = isServiceRoleConfigured() ? supabase : supabaseAnon;
    const { data, error } = await authClient.auth.getUser(token);
    if (error) {
      if (isUpstreamNetworkError(error)) {
        return res.status(503).json({ error: 'Authentication service is temporarily unreachable. Please verify database connectivity.' });
      }
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    const user = data?.user;
    if (!user) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    req.user = user;
    req.token = token;

    const dbClient = getDbClientForToken(token);
    const { data: profile } = await dbClient
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    req.profile = profile || {
      id: user.id,
      email: user.email,
      full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || '',
      role: normalizeRole(user.user_metadata?.role) || 'Patient',
    };
    next();
  } catch (err) {
    if (isUpstreamNetworkError(err)) {
      return res.status(503).json({ error: 'Authentication service is temporarily unreachable.' });
    }
    return res.status(401).json({ error: 'Authentication verification failed' });
  }
};

const requireRole = (...roles) => (req, res, next) => {
  const userRole = normalizeRole(req.profile?.role);
  if (!userRole || !roles.includes(userRole)) {
    return res.status(403).json({ error: 'Access denied' });
  }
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
app.get('/api', (req, res) => res.json({ message: 'Medcare Hospital API', status: 'Active', version: '2.0.0' }));

app.get('/api/health', async (req, res) => {
  const basicConfigured = isSupabaseBasicConfigured();
  const serviceConfigured = isServiceRoleConfigured();
  if (!basicConfigured && process.env.NODE_ENV !== 'test') {
    return res.status(503).json({
      status: 'degraded',
      database: 'unconfigured',
      supabaseConfigured: false,
      anonConfigured: false,
      serviceRoleConfigured: false,
      error: 'Missing SUPABASE_URL or SUPABASE_ANON_KEY environment variables.',
      timestamp: new Date().toISOString()
    });
  }

  try {
    const probeQuery = serviceConfigured
      ? supabase.from('profiles').select('id').limit(1)
      : supabaseAnon.from('mediverse_medicines').select('id').limit(1);
    const { error } = await probeQuery;
    if (error) {
      return res.status(503).json({
        status: 'degraded',
        database: 'error',
        supabaseConfigured: serviceConfigured,
        anonConfigured: basicConfigured,
        serviceRoleConfigured: serviceConfigured,
        error: isUpstreamNetworkError(error)
          ? 'Unable to reach Supabase host. Verify SUPABASE_URL is active.'
          : error.message,
        timestamp: new Date().toISOString()
      });
    }
    return res.json({
      status: serviceConfigured ? 'ok' : 'partial',
      database: serviceConfigured ? 'connected' : 'connected_anon_only',
      supabaseConfigured: serviceConfigured,
      anonConfigured: basicConfigured,
      serviceRoleConfigured: serviceConfigured,
      geminiConfigured: geminiService.isGeminiConfigured(),
      mockPortalAvailable: true,
      ...(serviceConfigured ? {} : {
        warning: 'SUPABASE_SERVICE_ROLE_KEY is missing or set to an anon key; paste your real service_role secret key for full admin & RLS-bypass backend access.'
      }),
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    return res.status(503).json({
      status: 'degraded',
      database: 'unreachable',
      supabaseConfigured: serviceConfigured,
      anonConfigured: basicConfigured,
      serviceRoleConfigured: serviceConfigured,
      error: err.message,
      timestamp: new Date().toISOString()
    });
  }
});

// ══════════════════════════════════════════════
// AUTH ROUTES
// ══════════════════════════════════════════════

// In-memory OTP cache for phone login
const activeOTPs = new Map();

// Register
app.post('/api/auth/register', async (req, res) => {
  try {
    if (process.env.NODE_ENV !== 'test' && !isSupabaseBasicConfigured()) {
      return res.status(503).json({
        error: 'Supabase environment variables are missing on the server. Please configure SUPABASE_URL and SUPABASE_ANON_KEY.'
      });
    }

    const { email, password, full_name, phone, role = 'Patient', specialty, hospital_name } = req.body || {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanName = typeof full_name === 'string' ? full_name.trim() : '';
    const cleanPhone = typeof phone === 'string' ? phone.trim() : '';
    const normalizedRole = normalizeRole(role);

    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }
    if (!cleanName) {
      return res.status(400).json({ error: 'Full name is required.' });
    }
    if (!normalizedRole) {
      return res.status(400).json({ error: `Invalid role. Allowed roles: ${VALID_ROLES.join(', ')}` });
    }

    const hasServiceRole = isServiceRoleConfigured();
    const { data, error } = hasServiceRole
      ? await supabase.auth.admin.createUser({
          email: normalizedEmail,
          password,
          email_confirm: true,
          user_metadata: { full_name: cleanName, role: normalizedRole, phone: cleanPhone || null }
        })
      : await supabaseAnon.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: { full_name: cleanName, role: normalizedRole, phone: cleanPhone || null }
          }
        });

    if (error) {
      if (isUpstreamNetworkError(error)) {
        return res.status(503).json({ error: 'Unable to reach authentication database. Please verify SUPABASE_URL.' });
      }
      const status = /already|exists|registered/i.test(error.message) ? 409 : 400;
      return res.status(status).json({ error: error.message });
    }

    const dbClient = hasServiceRole ? supabase : getDbClientForToken(data?.session?.access_token);
    const profilePayload = {
      id: data.user.id,
      email: normalizedEmail,
      phone: cleanPhone || null,
      full_name: cleanName,
      role: normalizedRole
    };

    let savedProfile = null;
    if (hasServiceRole || data?.session?.access_token) {
      const { data: upserted, error: profileError } = await dbClient
        .from('profiles')
        .upsert(profilePayload, { onConflict: 'id' })
        .select()
        .maybeSingle();

      if (profileError) {
        console.error('Failed to upsert profile:', profileError);
      } else {
        savedProfile = upserted;
      }

      if (normalizedRole === 'Doctor') {
        const { error: doctorError } = await dbClient.from('doctors').upsert({
          id: data.user.id,
          specialty: specialty || 'General Physician',
          experience_years: 0,
          fee: 500,
          rating: 5.0,
          reviews_count: 0,
          available: true,
          bio: 'Consultant physician at Medcare Hospital',
          hospital: hospital_name || 'Medcare Main Hospital'
        }, { onConflict: 'id' });
        if (doctorError) {
          console.error('Failed to upsert doctor record:', doctorError);
        }
      }
    }

    res.status(201).json({
      success: true,
      user: data.user,
      profile: savedProfile || profilePayload,
      requiresEmailConfirmation: !hasServiceRole && !data?.session
    });
  } catch (err) {
    if (isUpstreamNetworkError(err)) {
      return res.status(503).json({ error: 'Unable to reach authentication database.' });
    }
    res.status(500).json({ error: err.message });
  }
});

// Login (via Supabase — returns real JWT session tokens for API & RLS)
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password, role: requestedRole } = req.body || {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!normalizedEmail || !password || typeof password !== 'string') {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    // Authenticate explicit verified Demo / Mock accounts (wrong passwords do NOT bypass auth)
    const mockCred = MOCK_CREDENTIALS[normalizedEmail];
    if (mockCred && password === mockCred.password) {
      const profile = mockDb.getProfile(mockCred.profileId) || {
        id: mockCred.profileId,
        email: normalizedEmail,
        full_name: `Demo ${mockCred.role}`,
        role: mockCred.role,
      };
      const normalizedProfileRole = normalizeRole(profile.role) || mockCred.role;
      const expectedRole = normalizeRole(requestedRole);
      if (expectedRole && normalizedProfileRole !== expectedRole) {
        return res.status(403).json({
          error: `This account is registered as "${normalizedProfileRole}". Please sign in through the ${normalizedProfileRole} portal.`
        });
      }
      const session = issueMockSession({ ...profile, role: normalizedProfileRole });
      return res.json({
        success: true,
        isMock: true,
        session,
        user: session.user,
        profile: { ...profile, role: normalizedProfileRole },
      });
    }

    if (process.env.NODE_ENV !== 'test' && !isSupabaseBasicConfigured()) {
      return res.status(503).json({
        error: 'Supabase environment variables are missing on the server. Please configure SUPABASE_URL and SUPABASE_ANON_KEY in Vercel.'
      });
    }

    // Authenticate with real Supabase Auth
    const { data, error } = await supabaseAnon.auth.signInWithPassword({
      email: normalizedEmail,
      password
    });

    if (error) {
      if (isUpstreamNetworkError(error)) {
        return res.status(503).json({
          error: 'Authentication database is unreachable. Please verify SUPABASE_URL and network connectivity.'
        });
      }
      return res.status(401).json({ error: error.message || 'Invalid email or password.' });
    }

    if (!data?.user || !data?.session?.access_token) {
      return res.status(401).json({ error: 'Authentication did not return a valid session.' });
    }

    const dbClient = getDbClientForToken(data.session.access_token);
    let { data: profile, error: profileError } = await dbClient
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle();

    if (profileError || !profile) {
      const inferredRole = normalizeRole(data.user.user_metadata?.role) || normalizeRole(requestedRole) || 'Patient';
      profile = {
        id: data.user.id,
        email: data.user.email,
        full_name: data.user.user_metadata?.full_name || data.user.email?.split('@')[0] || '',
        phone: data.user.user_metadata?.phone || null,
        role: inferredRole
      };
      await dbClient.from('profiles').upsert(profile, { onConflict: 'id' });
    }

    const normalizedProfileRole = normalizeRole(profile.role) || profile.role;
    profile = { ...profile, role: normalizedProfileRole };

    if (requestedRole) {
      const expectedRole = normalizeRole(requestedRole);
      if (expectedRole && normalizedProfileRole && normalizedProfileRole !== expectedRole) {
        return res.status(403).json({
          error: `This account is registered as "${normalizedProfileRole}". Please sign in through the ${normalizedProfileRole} portal.`
        });
      }
    }

    res.json({ success: true, session: data.session, user: data.user, profile });
  } catch (err) {
    if (isUpstreamNetworkError(err)) {
      return res.status(503).json({ error: 'Authentication database is unreachable.' });
    }
    res.status(500).json({ error: err.message });
  }
});

// Refresh Session Token
app.post('/api/auth/refresh', async (req, res) => {
  try {
    const { refresh_token } = req.body || {};
    if (!refresh_token) {
      return res.status(400).json({ error: 'Refresh token is required.' });
    }

    const mockRefresh = tryVerifyMockToken(refresh_token, 'refresh');
    if (mockRefresh) {
      const profile = mockDb.getProfile(mockRefresh.id) || {
        id: mockRefresh.id,
        email: mockRefresh.email,
        full_name: mockRefresh.email?.split('@')[0] || 'Demo User',
        role: mockRefresh.role || 'Patient',
      };
      const session = issueMockSession(profile);
      return res.json({ success: true, isMock: true, session, user: session.user, profile });
    }

    if (process.env.NODE_ENV !== 'test' && !isSupabaseBasicConfigured()) {
      return res.status(503).json({ error: 'Authentication service is not configured.' });
    }

    const { data, error } = await supabaseAnon.auth.refreshSession({ refresh_token });
    if (error || !data?.session?.access_token) {
      if (isUpstreamNetworkError(error)) {
        return res.status(503).json({ error: 'Authentication service is unreachable.' });
      }
      return res.status(401).json({ error: 'Session expired. Please sign in again.' });
    }

    const dbClient = getDbClientForToken(data.session.access_token);
    const { data: profile } = await dbClient
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle();

    res.json({
      success: true,
      session: data.session,
      user: data.user,
      profile: profile || {
        id: data.user.id,
        email: data.user.email,
        full_name: data.user.user_metadata?.full_name || '',
        role: normalizeRole(data.user.user_metadata?.role) || 'Patient'
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Logout
app.post('/api/auth/logout', async (req, res) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (token && supabase.auth?.admin?.signOut && (isSupabaseConfigured() || process.env.NODE_ENV === 'test')) {
      try {
        await supabase.auth.admin.signOut(token);
      } catch (e) {
        // Ignore revoke errors if token already expired
      }
    }
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Google Auth Sync (logs in or registers a Google user)
app.post('/api/auth/google-sync', async (req, res) => {
  try {
    if (process.env.NODE_ENV !== 'test' && !isSupabaseBasicConfigured()) {
      return res.status(503).json({
        error: 'Supabase environment variables are missing on the server.'
      });
    }

    const { token, refresh_token, role } = req.body || {};
    if (!token) return res.status(400).json({ error: 'Token is required' });

    // 1. Verify the Supabase token and get the user
    const authClient = isServiceRoleConfigured() ? supabase : supabaseAnon;
    const authRes = await authClient.auth.getUser(token);
    const user = authRes?.data?.user;
    const error = authRes?.error;
    if (error && isUpstreamNetworkError(error)) {
      return res.status(503).json({ error: 'Authentication service is unreachable.' });
    }
    if (error || !user) return res.status(401).json({ error: 'Invalid Google session token' });

    const dbClient = getDbClientForToken(token);

    // 2. Look up the profile in database
    let { data: profile, error: profileError } = await dbClient
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    // 3. If no profile exists, create a new one
    if (!profile) {
      const normalizedRole = normalizeRole(role);
      if (!normalizedRole) {
        return res.status(400).json({ error: 'Please select a role first before signing in with Google.' });
      }

      const { data: newProfile, error: createError } = await dbClient
        .from('profiles')
        .insert({
          id: user.id,
          email: user.email,
          full_name: user.user_metadata?.full_name || user.email.split('@')[0],
          role: normalizedRole,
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
      if (normalizedRole === 'Doctor') {
        const { error: doctorError } = await dbClient.from('doctors').insert({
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

    res.json({
      success: true,
      user,
      profile,
      session: { access_token: token, refresh_token: refresh_token || null }
    });
  } catch (err) {
    if (isUpstreamNetworkError(err)) {
      return res.status(503).json({ error: 'Authentication service is unreachable.' });
    }
    res.status(500).json({ error: err.message });
  }
});

// Send OTP via phone and role
app.post('/api/auth/send-otp', async (req, res) => {
  try {
    if (process.env.NODE_ENV !== 'test' && !isSupabaseConfigured()) {
      return res.status(503).json({ error: 'Authentication service is not configured.' });
    }
    const { phone, role } = req.body || {};
    const normalizedRole = normalizeRole(role);
    if (!phone || !normalizedRole) {
      return res.status(400).json({ error: 'Phone number and valid role are required' });
    }

    // Lookup user in profiles by phone and role
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('phone', phone.trim())
      .eq('role', normalizedRole)
      .maybeSingle();

    if (error) {
      if (isUpstreamNetworkError(error)) {
        return res.status(503).json({ error: 'Database is unreachable.' });
      }
      return res.status(500).json({ error: error.message });
    }

    if (!profile) {
      return res.status(404).json({ error: `No registered account found with phone number ${phone} as a ${normalizedRole}` });
    }

    // Generate a cryptographically random 6-digit OTP
    const otp = crypto.randomInt(100000, 1000000).toString();

    // Store in-memory with a 5-minute expiry
    activeOTPs.set(phone.trim(), {
      otp,
      expiresAt: Date.now() + 5 * 60 * 1000,
      email: profile.email,
      role: normalizedRole
    });

    const responsePayload = {
      success: true,
      message: `OTP sent to ${phone}`
    };
    if (process.env.NODE_ENV !== 'production') {
      responsePayload.otp = otp;
    }
    res.json(responsePayload);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Verify OTP and Login (issues a real Supabase session via magiclink token_hash without hardcoded passwords)
app.post('/api/auth/verify-otp', async (req, res) => {
  try {
    if (process.env.NODE_ENV !== 'test' && !isSupabaseConfigured()) {
      return res.status(503).json({ error: 'Authentication service is not configured.' });
    }
    const { phone, otp, role } = req.body || {};
    const normalizedRole = normalizeRole(role);
    if (!phone || !otp || !normalizedRole) {
      return res.status(400).json({ error: 'Phone, OTP, and valid role are required' });
    }

    const cleanPhone = phone.trim();
    const cached = activeOTPs.get(cleanPhone);
    if (!cached) {
      return res.status(400).json({ error: 'No active OTP request found for this phone number' });
    }

    if (Date.now() > cached.expiresAt) {
      activeOTPs.delete(cleanPhone);
      return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
    }

    if (cached.otp !== String(otp).trim() || cached.role !== normalizedRole) {
      return res.status(400).json({ error: 'Invalid OTP code. Please try again.' });
    }

    // OTP verified! Clear it.
    activeOTPs.delete(cleanPhone);

    // Get the user's email from profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('phone', cleanPhone)
      .eq('role', normalizedRole)
      .maybeSingle();

    if (profileError || !profile) {
      return res.status(404).json({ error: 'User profile not found' });
    }

    // Generate a real Supabase one-time session without relying on any hardcoded password
    const { data: linkData, error: linkError } = await supabase.auth.admin.generateLink({
      type: 'magiclink',
      email: profile.email
    });

    if (linkError || !linkData?.properties?.hashed_token) {
      return res.status(401).json({ error: `Session generation failed: ${linkError?.message || 'Unable to generate auth link'}` });
    }

    const { data, error } = await supabaseAnon.auth.verifyOtp({
      token_hash: linkData.properties.hashed_token,
      type: 'magiclink'
    });

    if (error || !data?.session) {
      return res.status(401).json({ error: `Login failed: ${error?.message || 'Unable to verify session'}` });
    }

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
    const dbClient = isServiceRoleConfigured() ? supabase : getDbClientForToken(req.token);
    const { data, error } = await dbClient
      .from('messages')
      .select(`
        *,
        sender:profiles!messages_sender_id_fkey(id, full_name, avatar_url),
        receiver:profiles!messages_receiver_id_fkey(id, full_name, avatar_url)
      `)
      .or(`sender_id.eq.${req.user.id},receiver_id.eq.${req.user.id}`)
      .order('created_at', { ascending: true });

    if (error) {
      if (isSchemaMissingError(error)) {
        return res.status(503).json({
          error: 'Database tables are not initialized. Run backend/supabase_schema.sql in Supabase SQL Editor.'
        });
      }
      return res.status(400).json({ error: error.message });
    }
    res.json({ messages: data || [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Send a message
app.post('/api/messages', authenticate, async (req, res) => {
  try {
    const { receiver_id, content } = req.body || {};
    const trimmedContent = typeof content === 'string' ? content.trim() : '';
    if (!receiver_id || !trimmedContent) {
      return res.status(400).json({ error: 'receiver_id and non-empty message content are required' });
    }

    const dbClient = isServiceRoleConfigured() ? supabase : getDbClientForToken(req.token);

    // Ensure sender profile exists so foreign key constraint on messages.sender_id succeeds
    await dbClient
      .from('profiles')
      .upsert(
        {
          id: req.user.id,
          email: req.user.email || req.profile?.email || null,
          full_name: req.profile?.full_name || req.user.user_metadata?.full_name || req.user.email?.split('@')[0] || 'User',
          role: normalizeRole(req.profile?.role) || 'Patient',
        },
        { onConflict: 'id' }
      );

    const { data, error } = await dbClient
      .from('messages')
      .insert({ sender_id: req.user.id, receiver_id, content: trimmedContent })
      .select(`
        *,
        sender:profiles!messages_sender_id_fkey(id, full_name, avatar_url),
        receiver:profiles!messages_receiver_id_fkey(id, full_name, avatar_url)
      `);

    if (error) {
      if (isSchemaMissingError(error)) {
        return res.status(503).json({
          error: 'Database tables are not initialized. Run backend/supabase_schema.sql in Supabase SQL Editor.'
        });
      }
      if (error.code === '23503') {
        return res.status(400).json({ error: 'Recipient profile not found in database.' });
      }
      return res.status(400).json({ error: error.message });
    }

    const created = Array.isArray(data) ? data[0] : data;
    res.status(201).json({ success: true, message: created });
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
    const dbClient = isServiceRoleConfigured() ? supabase : getDbClientForToken(req.token);
    const { data, error } = await dbClient
      .from('profiles')
      .select('id, full_name, avatar_url, email')
      .eq('role', 'Patient');
    if (error) {
      if (isSchemaMissingError(error)) {
        return res.status(503).json({
          error: 'Database tables are not initialized. Run backend/supabase_schema.sql in Supabase SQL Editor.'
        });
      }
      return res.status(400).json({ error: error.message });
    }
    res.json({ patients: (data || []).map(p => ({ id: p.id, profiles: p })) });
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

// ══════════════════════════════════════════════
// MEDIVERSE (SCAN FOR MED) CLINICAL CATALOG & AI ROUTES
// ══════════════════════════════════════════════
app.get('/api/medicines', async (req, res) => {
  try {
    if (process.env.NODE_ENV !== 'test' && !isSupabaseBasicConfigured()) {
      return res.status(503).json({ error: 'Database is not configured on the server.' });
    }
    const q = (req.query.q || req.query.search || '').trim();
    const dbClient = isServiceRoleConfigured() ? supabase : supabaseAnon;
    let query = dbClient.from('mediverse_medicines').select('*');
    if (q) {
      query = query.or(`name.ilike.%${q}%,genericName.ilike.%${q}%,category.ilike.%${q}%`);
    }
    const { data, error } = await query;
    if (error) {
      if (isUpstreamNetworkError(error)) {
        return res.status(503).json({ error: 'Database is unreachable.' });
      }
      return res.status(500).json({ error: error.message });
    }
    res.json((data || []).map(m => ({ ...m, _id: m.id })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/medicines/:id', async (req, res) => {
  try {
    if (process.env.NODE_ENV !== 'test' && !isSupabaseBasicConfigured()) {
      return res.status(503).json({ error: 'Database is not configured on the server.' });
    }
    const dbClient = isServiceRoleConfigured() ? supabase : supabaseAnon;
    const { data, error } = await dbClient.from('mediverse_medicines').select('*').eq('id', req.params.id).maybeSingle();
    if (error) return res.status(500).json({ error: error.message });
    if (!data) return res.status(404).json({ error: 'Medicine not found' });
    res.json({ ...data, _id: data.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/medicines', authenticate, requireRole('Admin', 'Doctor'), async (req, res) => {
  try {
    const { data, error } = await supabase.from('mediverse_medicines').insert(req.body).select().single();
    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json({ ...data, _id: data.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/medicines/:id', authenticate, requireRole('Admin', 'Doctor'), async (req, res) => {
  try {
    const { data, error } = await supabase.from('mediverse_medicines').update(req.body).eq('id', req.params.id).select().single();
    if (error) return res.status(400).json({ error: error.message });
    res.json({ ...data, _id: data.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/medicines/:id', authenticate, requireRole('Admin'), async (req, res) => {
  try {
    const { error } = await supabase.from('mediverse_medicines').delete().eq('id', req.params.id);
    if (error) return res.status(400).json({ error: error.message });
    res.json({ success: true, message: 'Medicine deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/medicines/scan', async (req, res) => {
  try {
    const text = (req.body?.text || '').trim();
    if (!text) return res.status(400).json({ error: 'Scanned text is required' });
    if (process.env.NODE_ENV !== 'test' && !isSupabaseBasicConfigured()) {
      return res.status(503).json({ error: 'Database is not configured on the server.' });
    }
    const dbClient = isServiceRoleConfigured() ? supabase : supabaseAnon;
    const { data: medicines, error } = await dbClient.from('mediverse_medicines').select('*');
    if (error) return res.status(500).json({ error: error.message });
    const upper = text.toUpperCase();
    const match = (medicines || []).find((m) =>
      (m.name && upper.includes(m.name.toUpperCase())) ||
      (m.genericName && upper.includes(m.genericName.toUpperCase()))
    );
    if (!match) return res.status(404).json({ found: false, error: 'Medicine not found in catalog' });
    res.json({ found: true, medicine: { ...match, _id: match.id } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/ai/scan', async (req, res) => {
  try {
    const text = (req.body?.text || '').trim();
    if (!text) return res.status(400).json({ error: 'Text is required for scanning' });

    if (isSupabaseBasicConfigured()) {
      const dbClient = isServiceRoleConfigured() ? supabase : supabaseAnon;
      const { data: medicines } = await dbClient.from('mediverse_medicines').select('*');
      const upper = text.toUpperCase();
      const match = (medicines || []).find(
        (m) => (m.name && upper.includes(m.name.toUpperCase())) || (m.genericName && upper.includes(m.genericName.toUpperCase()))
      );
      if (match) {
        return res.json({ success: true, matchType: 'database', medicine: { ...match, _id: match.id }, extractedName: match.name });
      }
    }

    const analyzed = await geminiService.analyzeMedicineTextWithGemini({ text });
    return res.json({ success: true, ...analyzed });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/ai/analyze-raw', async (req, res) => {
  try {
    const text = (req.body?.text || '').trim();
    if (!text) return res.status(400).json({ error: 'Text is required for analysis' });
    const analyzed = await geminiService.analyzeMedicineTextWithGemini({ text });
    return res.json(analyzed);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/ai/chat', async (req, res) => {
  try {
    const { message, language, medicineContext, medicineId, mode, history } = req.body || {};
    if (!message || !String(message).trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    if (mode === 'first_aid') {
      const aiRes = await geminiService.generateFirstAidChat({ message, history, language });
      return res.json({ ...aiRes, reply: aiRes.response });
    }

    let resolvedMed = medicineContext || null;
    if (!resolvedMed && medicineId && isSupabaseBasicConfigured()) {
      const dbClient = isServiceRoleConfigured() ? supabase : supabaseAnon;
      const { data: medRow } = await dbClient
        .from('mediverse_medicines')
        .select('*')
        .eq('id', medicineId)
        .maybeSingle();
      if (medRow) resolvedMed = medRow;
    }

    if (resolvedMed) {
      const aiRes = await geminiService.generateMedicineChat({ message, medicine: resolvedMed, history, language });
      return res.json({ ...aiRes, reply: aiRes.response });
    }

    const aiRes = await geminiService.generateFirstAidChat({ message, history, language });
    return res.json({ ...aiRes, reply: aiRes.response });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/dev/status', async (req, res) => {
  const start = Date.now();
  const basicConfigured = isSupabaseBasicConfigured();
  const serviceConfigured = isServiceRoleConfigured();
  let dbStatus = basicConfigured ? 'online' : 'unconfigured';
  if (basicConfigured) {
    try {
      const client = serviceConfigured ? supabase : supabaseAnon;
      const { error } = await client.from('mediverse_medicines').select('id').limit(1);
      if (error) dbStatus = 'degraded';
    } catch {
      dbStatus = 'unreachable';
    }
  }
  res.json({
    status: dbStatus === 'online' ? 'active' : 'degraded',
    servers: {
      backend: 'online',
      frontend: 'online',
      database: dbStatus,
      databaseType: 'Supabase PostgreSQL',
      serviceRoleConfigured: serviceConfigured,
      geminiConfigured: geminiService.isGeminiConfigured(),
      mockPortalAvailable: true,
    },
    latencyMs: Date.now() - start,
    timestamp: new Date().toISOString(),
  });
});

// Start Server (skip during tests or Vercel serverless/Services runtime)
if (process.env.NODE_ENV !== 'test' && !process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`🚀 Medcare Hospital API running on http://localhost:${PORT}`);
    console.log(`📦 Supabase: ${process.env.SUPABASE_URL ? '✅ Connected' : '❌ Not configured'}`);
  });
}

module.exports = app;
