const request = require('supertest');

// Mock Supabase helpers
const mockGetUser = jest.fn();
const mockSignInWithPassword = jest.fn();
const mockRefreshSession = jest.fn();
const mockCreateUser = jest.fn();
const mockAdminSignOut = jest.fn();
const mockMaybeSingle = jest.fn();
const mockSingle = jest.fn();
const mockLimit = jest.fn();
const mockInsert = jest.fn(() => ({
  select: jest.fn(() => ({
    single: jest.fn(() => ({ data: { id: 'test-user-id', role: 'Patient', email: 'test@example.com' }, error: null }))
  }))
}));
const mockUpsert = jest.fn(() => ({
  select: jest.fn(() => ({
    maybeSingle: jest.fn(() => Promise.resolve({ data: { id: 'new-user-id', role: 'Patient', email: 'new@example.com' }, error: null }))
  }))
}));

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => ({
    auth: {
      getUser: mockGetUser,
      signInWithPassword: mockSignInWithPassword,
      refreshSession: mockRefreshSession,
      admin: {
        createUser: mockCreateUser,
        signOut: mockAdminSignOut,
      }
    },
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      limit: mockLimit,
      single: mockSingle,
      maybeSingle: mockMaybeSingle,
      insert: mockInsert,
      upsert: mockUpsert,
    }))
  }))
}));

const app = require('./server');
const mockDb = require('./mockDb');

describe('Health & CORS endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('GET / should return health check message', async () => {
    const res = await request(app).get('/');
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('message', 'Medcare Hospital API');
    expect(res.body).toHaveProperty('status', 'Active');
  });

  it('GET /api should return API health check message', async () => {
    const res = await request(app).get('/api');
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('status', 'Active');
  });

  it('GET /api/health should report database connected when Supabase responds', async () => {
    mockLimit.mockResolvedValueOnce({ data: [{ id: '1' }], error: null });
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('status', 'ok');
    expect(res.body).toHaveProperty('database', 'connected');
  });

  it('GET /api/health should return 503 when Supabase database is unreachable', async () => {
    mockLimit.mockResolvedValueOnce({ data: null, error: { message: 'TypeError: fetch failed', code: 'ENOTFOUND' } });
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toEqual(503);
    expect(res.body).toHaveProperty('status', 'degraded');
  });

  it('OPTIONS /api/auth/login should return proper CORS headers for Vercel origin', async () => {
    const origin = 'https://med-care-hospital-management-system-five.vercel.app';
    const res = await request(app)
      .options('/api/auth/login')
      .set('Origin', origin)
      .set('Access-Control-Request-Method', 'POST');

    expect(res.statusCode).toEqual(204);
    expect(res.headers['access-control-allow-origin']).toBe(origin);
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return 400 when email or password is missing', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: '' });
    expect(res.statusCode).toEqual(400);
    expect(res.body.error).toMatch(/required/i);
  });

  it('should return 400 when email format is invalid', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'not-an-email', password: 'SecretPassword1' });
    expect(res.statusCode).toEqual(400);
    expect(res.body.error).toMatch(/valid email/i);
  });

  it('should return 401 on invalid credentials (no mock fallback)', async () => {
    mockSignInWithPassword.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { message: 'Invalid login credentials', status: 400 }
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'user@example.com', password: 'WrongPassword!' });

    expect(res.statusCode).toEqual(401);
    expect(res.body.error).toBe('Invalid login credentials');
  });

  it('should return 503 when Supabase auth service is unreachable', async () => {
    mockSignInWithPassword.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { message: 'fetch failed', status: 0 }
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'user@example.com', password: 'ValidPassword1' });

    expect(res.statusCode).toEqual(503);
    expect(res.body.error).toMatch(/unreachable/i);
  });

  it('should reject login with 403 when user role does not match selected portal role', async () => {
    const user = { id: 'u-1', email: 'patient@hospital.org', user_metadata: { role: 'Patient' } };
    const session = { access_token: 'jwt-real-token', refresh_token: 'rt-real-token' };
    const profile = { id: 'u-1', email: 'patient@hospital.org', role: 'Patient', full_name: 'Real Patient' };

    mockSignInWithPassword.mockResolvedValueOnce({ data: { user, session }, error: null });
    mockMaybeSingle.mockResolvedValueOnce({ data: profile, error: null });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'patient@hospital.org', password: 'RealPassword1', role: 'Doctor' });

    expect(res.statusCode).toEqual(403);
    expect(res.body.error).toMatch(/registered as "Patient"/i);
  });

  const allRoles = ['Patient', 'Family', 'Doctor', 'Nurse', 'Ambulance Driver', 'Admin'];
  it.each(allRoles)('should authenticate existing user successfully for role: %s', async (role) => {
    const email = `${role.toLowerCase().replace(/\s+/g, '.')}@hospital.org`;
    const user = { id: `id-${role}`, email, user_metadata: { role } };
    const session = { access_token: `jwt-${role}`, refresh_token: `refresh-${role}` };
    const profile = { id: `id-${role}`, email, role, full_name: `Test ${role}` };

    mockSignInWithPassword.mockResolvedValueOnce({ data: { user, session }, error: null });
    mockMaybeSingle.mockResolvedValueOnce({ data: profile, error: null });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: `  ${email.toUpperCase()} `, password: 'RealPassword1', role });

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.session.access_token).toBe(`jwt-${role}`);
    expect(res.body.session.refresh_token).toBe(`refresh-${role}`);
    expect(res.body.profile.role).toBe(role);
    expect(mockSignInWithPassword).toHaveBeenCalledWith({ email, password: 'RealPassword1' });
  });
});

describe('POST /api/auth/register', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return 400 for short password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'new@hospital.org', password: '123', full_name: 'Test User', role: 'Patient' });

    expect(res.statusCode).toEqual(400);
    expect(res.body.error).toMatch(/at least 6/i);
  });

  it('should return 409 when user already exists', async () => {
    mockCreateUser.mockResolvedValueOnce({
      data: { user: null },
      error: { message: 'User already registered' }
    });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'dup@hospital.org', password: 'StrongPassword1', full_name: 'Dup User', role: 'Patient' });

    expect(res.statusCode).toEqual(409);
  });

  it('should register a new user and upsert profile successfully', async () => {
    const createdUser = { id: 'new-user-id', email: 'new@hospital.org' };
    mockCreateUser.mockResolvedValueOnce({ data: { user: createdUser }, error: null });

    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'new@hospital.org',
        password: 'StrongPassword1',
        full_name: 'New Patient',
        phone: '9876543210',
        role: 'Family'
      });

    expect(res.statusCode).toEqual(201);
    expect(res.body.success).toBe(true);
    expect(res.body.user.id).toBe('new-user-id');
  });
});

describe('JWT middleware, /api/auth/me, /api/auth/refresh, /api/auth/logout', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('GET /api/auth/me should reject requests without Authorization token with 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.statusCode).toEqual(401);
  });

  it('GET /api/auth/me should reject invalid JWT tokens with 401', async () => {
    mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: { message: 'JWT expired' } });
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer expired-jwt');
    expect(res.statusCode).toEqual(401);
  });

  it('GET /api/auth/me should return user & profile for a valid JWT', async () => {
    const user = { id: 'u-42', email: 'doc@hospital.org', user_metadata: { role: 'Doctor' } };
    const profile = { id: 'u-42', email: 'doc@hospital.org', role: 'Doctor', full_name: 'Dr. House' };
    mockGetUser.mockResolvedValueOnce({ data: { user }, error: null });
    mockMaybeSingle.mockResolvedValueOnce({ data: profile, error: null });

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer valid-jwt-token');

    expect(res.statusCode).toEqual(200);
    expect(res.body.profile.role).toBe('Doctor');
  });

  it('GET /api/admin/stats should return 403 for non-Admin roles', async () => {
    const user = { id: 'u-p', email: 'p@hospital.org', user_metadata: { role: 'Patient' } };
    const profile = { id: 'u-p', email: 'p@hospital.org', role: 'Patient', full_name: 'Patient' };
    mockGetUser.mockResolvedValueOnce({ data: { user }, error: null });
    mockMaybeSingle.mockResolvedValueOnce({ data: profile, error: null });

    const res = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', 'Bearer valid-patient-jwt');

    expect(res.statusCode).toEqual(403);
    expect(res.body.error).toBe('Access denied');
  });

  it('POST /api/auth/refresh should issue new tokens for a valid refresh_token', async () => {
    const user = { id: 'u-42', email: 'doc@hospital.org', user_metadata: { role: 'Doctor' } };
    const session = { access_token: 'new-jwt', refresh_token: 'new-rt' };
    mockRefreshSession.mockResolvedValueOnce({ data: { user, session }, error: null });
    mockMaybeSingle.mockResolvedValueOnce({ data: { id: 'u-42', role: 'Doctor' }, error: null });

    const res = await request(app)
      .post('/api/auth/refresh')
      .send({ refresh_token: 'old-rt' });

    expect(res.statusCode).toEqual(200);
    expect(res.body.session.access_token).toBe('new-jwt');
  });

  it('POST /api/auth/logout should succeed cleanly', async () => {
    mockAdminSignOut.mockResolvedValueOnce({ error: null });
    const res = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', 'Bearer valid-jwt-token');

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
  });
});

describe('POST /api/auth/google-sync', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should fail if token is missing', async () => {
    const res = await request(app)
      .post('/api/auth/google-sync')
      .send({ role: 'Patient' });
    expect(res.statusCode).toEqual(400);
    expect(res.body).toHaveProperty('error', 'Token is required');
  });

  it('should fail if token is invalid in Supabase', async () => {
    mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: { message: 'Invalid token' } });
    const res = await request(app)
      .post('/api/auth/google-sync')
      .send({ token: 'bad-token', role: 'Patient' });
    expect(res.statusCode).toEqual(401);
    expect(res.body).toHaveProperty('error', 'Invalid Google session token');
  });

  it('should log in existing user successfully', async () => {
    const mockUser = { id: 'existing-id', email: 'existing@example.com' };
    const mockProfile = { id: 'existing-id', email: 'existing@example.com', role: 'Patient', full_name: 'Existing User' };

    mockGetUser.mockResolvedValueOnce({ data: { user: mockUser }, error: null });
    mockMaybeSingle.mockResolvedValueOnce({ data: mockProfile, error: null });

    const res = await request(app)
      .post('/api/auth/google-sync')
      .send({ token: 'good-token', role: 'Patient' });

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.profile).toEqual(mockProfile);
    expect(res.body.user).toEqual(mockUser);
  });

  it('should register new user profile successfully', async () => {
    const mockUser = { id: 'new-id', email: 'new@example.com', user_metadata: { full_name: 'New Google User' } };
    const mockProfile = { id: 'new-id', email: 'new@example.com', role: 'Nurse', full_name: 'New Google User' };

    mockGetUser.mockResolvedValueOnce({ data: { user: mockUser }, error: null });
    mockMaybeSingle.mockResolvedValueOnce({ data: null, error: null });
    mockInsert.mockReturnValueOnce({
      select: jest.fn().mockReturnValueOnce({
        single: jest.fn().mockResolvedValueOnce({ data: mockProfile, error: null })
      })
    });

    const res = await request(app)
      .post('/api/auth/google-sync')
      .send({ token: 'good-token', role: 'Nurse' });

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.profile).toEqual(mockProfile);
  });
});

describe('Demo Mock Credentials, Mock Data & Google Gemini AI endpoints', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.GEMINI_API_KEY = 'PASTE_YOUR_GEMINI_API_KEY_HERE';
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('authenticates valid mock credentials for Patient and serves populated mock appointments & doctors', async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'patient@medcare.com', password: 'Patient@123', role: 'Patient' });

    expect(loginRes.statusCode).toEqual(200);
    expect(loginRes.body.success).toBe(true);
    expect(loginRes.body.isMock).toBe(true);
    expect(loginRes.body.session.access_token).toBeTruthy();

    const token = loginRes.body.session.access_token;
    const docsRes = await request(app).get('/api/doctors').set('Authorization', `Bearer ${token}`);
    expect(docsRes.statusCode).toEqual(200);
    expect(Array.isArray(docsRes.body.doctors)).toBe(true);
    expect(docsRes.body.doctors.length).toBeGreaterThanOrEqual(5);

    const aptRes = await request(app).get('/api/appointments').set('Authorization', `Bearer ${token}`);
    expect(aptRes.statusCode).toEqual(200);
    expect(Array.isArray(aptRes.body.appointments)).toBe(true);
    expect(aptRes.body.appointments.length).toBeGreaterThan(0);

    const meRes = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(meRes.statusCode).toEqual(200);
    expect(meRes.body.profile.role).toBe('Patient');
  });

  it('rejects mock credential login with 403 if wrong portal role is chosen', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'patient@medcare.com', password: 'Patient@123', role: 'Doctor' });
    expect(res.statusCode).toEqual(403);
  });

  it('falls back gracefully on /api/ai/chat first_aid mode when GEMINI_API_KEY is unconfigured', async () => {
    const res = await request(app)
      .post('/api/ai/chat')
      .send({ mode: 'first_aid', message: 'I have chest pain' });
    expect(res.statusCode).toEqual(200);
    expect(res.body.urgent).toBe(true);
    expect(res.body.source).toBe('fallback');
    expect(res.body.response).toMatch(/emergency|108|SOS/i);
  });

  it('calls Google Gemini generateContent when GEMINI_API_KEY is configured in env', async () => {
    process.env.GEMINI_API_KEY = 'AIzaSyTestLiveKeyForUnitTest';
    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: 'Stay calm, rinse mild burn under cool water for 15 minutes.' }] } }],
      }),
    });

    const res = await request(app)
      .post('/api/ai/chat')
      .send({ mode: 'first_aid', message: 'Minor kitchen burn on finger' });

    expect(res.statusCode).toEqual(200);
    expect(res.body.source).toBe('gemini');
    expect(res.body.response).toContain('cool water');
    expect(global.fetch).toHaveBeenCalledTimes(1);
    const [fetchUrl, fetchInit] = global.fetch.mock.calls[0];
    expect(fetchUrl).toMatch(/generativelanguage\.googleapis\.com/);
    expect(fetchInit.headers['x-goog-api-key']).toBe('AIzaSyTestLiveKeyForUnitTest');
  });

  it('supports bidirectional Patient <-> Doctor messaging with mock sessions and validates payloads', async () => {
    const initialMessages = [...mockDb.data.messages];
    try {
      const pLogin = await request(app)
        .post('/api/auth/login')
        .send({ email: 'patient@medcare.com', password: 'Patient@123', role: 'Patient' });
      const dLogin = await request(app)
        .post('/api/auth/login')
        .send({ email: 'doctor@medcare.com', password: 'Doctor@123', role: 'Doctor' });

      const pToken = pLogin.body.session.access_token;
      const dToken = dLogin.body.session.access_token;

      // Patient sends message to Doctor
      const pSend = await request(app)
        .post('/api/messages')
        .set('Authorization', `Bearer ${pToken}`)
        .send({ receiver_id: 'mock-doctor-id', content: 'Hello Dr. Smith from Jest' });
      expect(pSend.statusCode).toEqual(201);
      expect(pSend.body.success).toBe(true);
      expect(pSend.body.message.sender_id).toBe('mock-patient-id');
      expect(pSend.body.message.receiver_id).toBe('mock-doctor-id');

      // Doctor reads messages and replies to Patient
      const dMsgs = await request(app)
        .get('/api/messages')
        .set('Authorization', `Bearer ${dToken}`);
      expect(dMsgs.statusCode).toEqual(200);
      expect(dMsgs.body.messages.some(m => m.content === 'Hello Dr. Smith from Jest')).toBe(true);

      const dSend = await request(app)
        .post('/api/messages')
        .set('Authorization', `Bearer ${dToken}`)
        .send({ receiver_id: 'mock-patient-id', content: 'Reply to Alex from Jest' });
      expect(dSend.statusCode).toEqual(201);
      expect(dSend.body.success).toBe(true);

      const pMsgs = await request(app)
        .get('/api/messages')
        .set('Authorization', `Bearer ${pToken}`);
      expect(pMsgs.statusCode).toEqual(200);
      expect(pMsgs.body.messages.some(m => m.content === 'Reply to Alex from Jest')).toBe(true);

      // Rejects empty message payload
      const badSend = await request(app)
        .post('/api/messages')
        .set('Authorization', `Bearer ${pToken}`)
        .send({ receiver_id: 'mock-doctor-id', content: '   ' });
      expect(badSend.statusCode).toEqual(400);
    } finally {
      mockDb.data.messages = initialMessages;
      mockDb.save();
    }
  });

  it('returns clear 503 guidance when Supabase messages table is missing', async () => {
    mockGetUser.mockResolvedValueOnce({
      data: { user: { id: 'sb-pat-1', email: 'pat@example.com', user_metadata: { role: 'Patient' } } },
      error: null,
    });
    mockMaybeSingle.mockResolvedValueOnce({
      data: { id: 'sb-pat-1', email: 'pat@example.com', full_name: 'Pat', role: 'Patient' },
      error: null,
    });
    mockInsert.mockReturnValueOnce({
      select: jest.fn(() => Promise.resolve({
        data: null,
        error: { code: 'PGRST205', message: "Could not find the table 'public.messages' in the schema cache" },
      })),
    });

    const res = await request(app)
      .post('/api/messages')
      .set('Authorization', 'Bearer real-supabase-jwt')
      .send({ receiver_id: 'sb-doc-1', content: 'Hello Doctor' });

    expect(res.statusCode).toEqual(503);
    expect(res.body.error).toMatch(/supabase_schema\.sql/i);
  });
});
