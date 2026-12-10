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
