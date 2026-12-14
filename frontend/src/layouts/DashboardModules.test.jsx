import { describe, it, expect, vi, beforeEach } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import DashboardLayout from './DashboardLayout';
import PatientDashboard from '../pages/patient/PatientDashboard';
import FindDoctors from '../pages/patient/FindDoctors';
import Appointments from '../pages/patient/Appointments';
import Prescriptions from '../pages/patient/Prescriptions';
import MedicalReports from '../pages/patient/MedicalReports';
import NurseAssigned from '../pages/patient/NurseAssigned';
import BookAmbulance from '../pages/patient/BookAmbulance';
import EmergencySOS from '../pages/patient/EmergencySOS';
import Messages from '../pages/Messages';
import Profile from '../pages/Profile';
import DoctorDashboard from '../pages/doctor/DoctorDashboard';
import NurseDashboard from '../pages/nurse/NurseDashboard';
import NurseAttendance from '../pages/nurse/NurseAttendance';
import DriverDashboard from '../pages/driver/DriverDashboard';
import FamilyDashboard from '../pages/family/FamilyDashboard';
import AdminDashboard from '../pages/admin/AdminDashboard';
import { useAuthStore } from '../store/authStore';
import api from '../lib/axios';

vi.mock('../lib/supabase', () => {
  const noopChannel = {
    on() { return this; },
    subscribe() { return this; },
    unsubscribe() { return Promise.resolve('ok'); },
  };
  return {
    isSupabaseConfigured: false,
    supabase: {
      channel: () => noopChannel,
      removeChannel: () => Promise.resolve('ok'),
      auth: {
        setSession: () => Promise.resolve({ data: {}, error: null }),
        getSession: () => Promise.resolve({ data: { session: null }, error: null }),
        signOut: () => Promise.resolve({ error: null }),
      },
      storage: {
        from: () => ({
          upload: () => Promise.resolve({ data: {}, error: null }),
          getPublicUrl: () => ({ data: { publicUrl: '' } }),
          remove: () => Promise.resolve({ data: {}, error: null }),
        }),
      },
    },
  };
});

vi.mock('../lib/axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
    loading: vi.fn(),
    dismiss: vi.fn(),
  },
}));

vi.mock('framer-motion', () => {
  const React = require('react');
  const stripMotionProps = ({ initial, animate, exit, transition, variants, whileHover, whileTap, layout, ...rest }) => rest;
  const motion = new Proxy({}, {
    get: (_, tag) => React.forwardRef((props, ref) => React.createElement(tag, { ...stripMotionProps(props), ref }, props.children)),
  });
  return {
    AnimatePresence: ({ children }) => <>{children}</>,
    motion,
  };
});

function renderModule(path, element) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route path={path} element={element} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe('DashboardLayout stacking context and all Patient modules', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    useAuthStore.setState({
      user: { id: 'patient-1', email: 'patient@hospital.org', full_name: 'Alex Patient' },
      role: 'Patient',
      token: 'valid-jwt',
      refreshToken: 'valid-rt',
      profile: { id: 'patient-1', email: 'patient@hospital.org', full_name: 'Alex Patient', role: 'Patient' },
      isAuthenticated: true,
    });

    api.get.mockImplementation((url) => {
      if (url.startsWith('/notifications')) return Promise.resolve({ data: { notifications: [] } });
      if (url.startsWith('/profile')) return Promise.resolve({ data: { profile: { id: 'patient-1', full_name: 'Alex Patient', role: 'Patient', phone: '9876543210', date_of_birth: '1996-05-14', blood_group: 'O+', address: 'Chennai' } } });
      if (url.startsWith('/appointments')) return Promise.resolve({ data: { appointments: [] } });
      if (url.startsWith('/doctors')) return Promise.resolve({ data: { doctors: [] } });
      if (url.startsWith('/prescriptions')) return Promise.resolve({ data: { prescriptions: [] } });
      if (url.startsWith('/reports')) return Promise.resolve({ data: { reports: [] } });
      if (url.startsWith('/patient/assigned-nurse')) return Promise.resolve({ data: { assigned: [], vitals: [] } });
      if (url.startsWith('/patient/nurse-requests')) return Promise.resolve({ data: { requests: [] } });
      if (url.startsWith('/nurse/list')) return Promise.resolve({ data: { nurses: [] } });
      if (url.startsWith('/ambulance/bookings')) return Promise.resolve({ data: { bookings: [] } });
      if (url.startsWith('/emergencies')) return Promise.resolve({ data: { emergencies: [] } });
      if (url.startsWith('/messages')) return Promise.resolve({ data: { messages: [] } });
      if (url.startsWith('/patient/family-requests')) return Promise.resolve({ data: { requests: [] } });
      if (url.startsWith('/nurse-tasks')) return Promise.resolve({ data: { tasks: [] } });
      if (url.startsWith('/nurse/requests')) return Promise.resolve({ data: { requests: [] } });
      if (url.startsWith('/nurse/attendance')) return Promise.resolve({ data: { attendance: { hours_logged_this_week: 32, shifts_completed: 4, upcoming_shifts: [] } } });
      if (url.startsWith('/driver/active-requests')) return Promise.resolve({ data: { emergencies: [], requests: [] } });
      if (url.startsWith('/family/members')) return Promise.resolve({ data: { members: [], patients: [] } });
      if (url.startsWith('/family/active-emergencies')) return Promise.resolve({ data: { emergencies: [] } });
      if (url.startsWith('/admin/stats')) return Promise.resolve({ data: { total_users: 10, doctors: 3, nurses: 2, drivers: 1, appointments: 5, emergencies: 0, appointments_chart: [] } });
      if (url.startsWith('/admin/users')) return Promise.resolve({ data: { users: [] } });
      if (url.startsWith('/admin/complaints')) return Promise.resolve({ data: { complaints: [] } });
      return Promise.resolve({ data: {} });
    });
  });

  it('keeps AnimatedBackground behind content (-z-10 inside isolated root)', () => {
    const { container } = renderModule('/dashboard', <PatientDashboard />);
    const root = container.firstChild;
    expect(root.className).toContain('isolate');

    const bg = container.querySelector('.fixed.inset-0.pointer-events-none');
    expect(bg).toBeTruthy();
    expect(bg.className).toContain('-z-10');
    expect(bg.className).not.toContain(' z-0 ');
  });

  const modules = [
    { name: 'PatientDashboard', path: '/dashboard', element: <PatientDashboard />, expectedText: /Upcoming Appointments/i },
    { name: 'FindDoctors', path: '/dashboard/find-doctors', element: <FindDoctors />, expectedText: /Search doctor or specialty/i },
    { name: 'Appointments', path: '/dashboard/appointments', element: <Appointments />, expectedText: /Book New Appointment|Appointments/i },
    { name: 'Prescriptions', path: '/dashboard/prescriptions', element: <Prescriptions />, expectedText: /Prescriptions/i },
    { name: 'MedicalReports', path: '/dashboard/reports', element: <MedicalReports />, expectedText: /Medical Reports/i },
    { name: 'NurseAssigned', path: '/dashboard/nurse', element: <NurseAssigned />, expectedText: /Assigned Nurse|Book a Nurse/i },
    { name: 'BookAmbulance', path: '/dashboard/book-ambulance', element: <BookAmbulance />, expectedText: /New Ambulance Request/i },
    { name: 'EmergencySOS', path: '/dashboard/emergency', element: <EmergencySOS />, expectedText: /PRESS FOR HELP/i },
    { name: 'Messages', path: '/dashboard/messages', element: <Messages />, expectedText: /Search contacts/i },
    { name: 'Profile', path: '/dashboard/profile', element: <Profile />, expectedText: /Profile|Personal/i },
  ];

  it.each(modules)('renders $name inside DashboardLayout without runtime errors', async ({ path, element, expectedText }) => {
    renderModule(path, element);
    await waitFor(() => {
      const matches = screen.queryAllByText(expectedText);
      const placeholderMatches = screen.queryAllByPlaceholderText(expectedText);
      expect(matches.length + placeholderMatches.length).toBeGreaterThan(0);
    });
  });

  const roleDashboards = [
    { role: 'Doctor', path: '/doctor/dashboard', element: <DoctorDashboard /> },
    { role: 'Nurse', path: '/nurse/dashboard', element: <NurseDashboard /> },
    { role: 'Nurse', path: '/nurse/attendance', element: <NurseAttendance /> },
    { role: 'Ambulance Driver', path: '/driver/dashboard', element: <DriverDashboard /> },
    { role: 'Family', path: '/family/dashboard', element: <FamilyDashboard /> },
    { role: 'Admin', path: '/admin/dashboard', element: <AdminDashboard /> },
  ];

  it.each(roleDashboards)('renders $role view ($path) cleanly without crashing', async ({ role, path, element }) => {
    useAuthStore.setState({
      user: { id: `user-${role}`, email: 'staff@hospital.org', full_name: `Test ${role}` },
      role,
      token: 'valid-jwt',
      refreshToken: 'valid-rt',
      profile: { id: `user-${role}`, email: 'staff@hospital.org', full_name: `Test ${role}`, role },
      isAuthenticated: true,
    });
    const { container } = renderModule(path, element);
    await waitFor(() => {
      expect(container.querySelector('main')).toBeTruthy();
      expect(container.querySelector('main').textContent.length).toBeGreaterThan(0);
    });
  });
});
