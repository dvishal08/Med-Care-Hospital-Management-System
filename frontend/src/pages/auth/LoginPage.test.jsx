import { describe, it, expect, vi, beforeEach } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import LoginPage from './LoginPage';
import { useAuthStore } from '../../store/authStore';
import api from '../../lib/axios';

vi.mock('../../lib/axios', () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
  },
}));

vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('../../components/ui/ElectricBorder', () => ({
  default: ({ children }) => <div>{children}</div>,
}));

vi.mock('framer-motion', () => ({
  AnimatePresence: ({ children }) => <>{children}</>,
  motion: {
    div: ({ children, initial, animate, exit, transition, ...rest }) => <div {...rest}>{children}</div>,
  },
}));

function renderLogin(initialPath = '/login', props = {}) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/login" element={<LoginPage {...props} />} />
        <Route path="/dashboard" element={<div>Patient Dashboard View</div>} />
        <Route path="/family/dashboard" element={<div>Family Dashboard View</div>} />
        <Route path="/doctor/dashboard" element={<div>Doctor Dashboard View</div>} />
        <Route path="/nurse/dashboard" element={<div>Nurse Dashboard View</div>} />
        <Route path="/driver/dashboard" element={<div>Driver Dashboard View</div>} />
        <Route path="/admin/dashboard" element={<div>Admin Dashboard View</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('LoginPage authentication and role navigation', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    useAuthStore.getState().logout();
    window.localStorage.clear();
  });

  it('renders entry portals and quick-fill mock credentials for demo roles', () => {
    renderLogin();
    expect(screen.getByText('MedCare Portal')).toBeInTheDocument();
    expect(screen.getByText('Patient & Family')).toBeInTheDocument();
    expect(screen.getByText('Hospital Staff')).toBeInTheDocument();
    expect(screen.getByText('System Admin')).toBeInTheDocument();

    fireEvent.click(screen.getByText('System Admin'));
    expect(screen.getByText(/Mock Credentials/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Fill Demo/i }));
    expect(screen.getByPlaceholderText('you@medcare.com')).toHaveValue('admin@medcare.com');
    expect(screen.getByPlaceholderText('••••••••')).toHaveValue('Admin@123');
  });

  it('validates empty fields before calling login API', async () => {
    renderLogin();
    fireEvent.click(screen.getByText('System Admin'));
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('displays server error on unsuccessful login and keeps user unauthenticated', async () => {
    api.post.mockRejectedValueOnce({
      response: { status: 401, data: { error: 'Invalid login credentials' } },
    });

    renderLogin();
    fireEvent.click(screen.getByText('Patient & Family'));
    fireEvent.click(await screen.findByText('Patient'));

    fireEvent.change(screen.getByPlaceholderText('you@medcare.com'), { target: { value: 'real@patient.org' } });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'wrongpass' } });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid login credentials');
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  const roleFlows = [
    { role: 'Patient', steps: ['Patient & Family', 'Patient'], target: 'Patient Dashboard View' },
    { role: 'Family', steps: ['Patient & Family', 'Family Member'], target: 'Family Dashboard View' },
    { role: 'Doctor', steps: ['Hospital Staff', 'Continue to Staff Roles', 'Doctor'], target: 'Doctor Dashboard View' },
    { role: 'Nurse', steps: ['Hospital Staff', 'Continue to Staff Roles', 'Nurse'], target: 'Nurse Dashboard View' },
    { role: 'Ambulance Driver', steps: ['Hospital Staff', 'Continue to Staff Roles', 'Ambulance'], target: 'Driver Dashboard View' },
    { role: 'Admin', steps: ['System Admin'], target: 'Admin Dashboard View' },
  ];

  it.each(roleFlows)('logs in via real API and redirects to dashboard for $role', async ({ role, steps, target }) => {
    const email = `${role.toLowerCase().replace(/\s+/g, '.')}@hospital.org`;
    api.post.mockResolvedValueOnce({
      data: {
        success: true,
        session: { access_token: `real-jwt-${role}`, refresh_token: `real-rt-${role}` },
        user: { id: `uid-${role}`, email },
        profile: { id: `uid-${role}`, email, role, full_name: `Real ${role}` },
      },
    });

    renderLogin();
    for (const label of steps) {
      fireEvent.click(await screen.findByRole('button', { name: new RegExp(`^${label}`, 'i') }));
    }

    fireEvent.change(await screen.findByPlaceholderText('you@medcare.com'), { target: { value: email } });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'RealPassword123' } });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(await screen.findByText(target)).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith('/auth/login', {
      email,
      password: 'RealPassword123',
      role,
    });

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(true);
    expect(state.token).toBe(`real-jwt-${role}`);
    expect(state.refreshToken).toBe(`real-rt-${role}`);
    expect(state.role).toBe(role);
  });

  it('handles registration failure visibly instead of silently succeeding', async () => {
    api.post.mockRejectedValueOnce({
      response: { status: 409, data: { error: 'User already registered' } },
    });

    renderLogin('/login', { initialRegister: true });
    fireEvent.click(screen.getByRole('button', { name: /Patient & Family/i }));
    fireEvent.click(await screen.findByRole('button', { name: /^Patient$/i }));

    fireEvent.change(await screen.findByPlaceholderText('John Doe'), { target: { value: 'Jane Real' } });
    fireEvent.change(screen.getByPlaceholderText('you@medcare.com'), { target: { value: 'jane@hospital.org' } });
    fireEvent.change(screen.getByPlaceholderText('e.g. 9876543218'), { target: { value: '9876543210' } });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'SecurePass123' } });
    fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('User already registered');
  });

  it('clears persisted session cleanly on logout', () => {
    useAuthStore.getState().login(
      { id: 'u1', email: 'doc@hospital.org' },
      'jwt-token',
      'Doctor',
      { id: 'u1', role: 'Doctor' },
      'refresh-token'
    );
    expect(useAuthStore.getState().isAuthenticated).toBe(true);

    useAuthStore.getState().logout();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().token).toBeNull();
    expect(useAuthStore.getState().refreshToken).toBeNull();
    expect(useAuthStore.getState().role).toBeNull();
  });
});
