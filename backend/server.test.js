const request = require('supertest');

// Mock helpers
const mockGetUser = jest.fn();
const mockMaybeSingle = jest.fn();
const mockSingle = jest.fn();
const mockInsert = jest.fn(() => ({
  select: jest.fn(() => ({
    single: jest.fn(() => ({ data: { id: 'test-user-id', role: 'Patient', email: 'test@example.com' }, error: null }))
  }))
}));

// Mock Supabase client
jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => ({
    auth: {
      getUser: mockGetUser,
      admin: {
        createUser: jest.fn()
      }
    },
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: mockSingle,
      maybeSingle: mockMaybeSingle,
      insert: mockInsert
    }))
  }))
}));

const app = require('./server');

describe('GET /', () => {
  it('should return health check message', async () => {
    const res = await request(app).get('/');
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('message', 'Medcare Hospital API');
    expect(res.body).toHaveProperty('status', 'Active');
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
    mockMaybeSingle.mockResolvedValueOnce({ data: null, error: null }); // profile doesn't exist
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
