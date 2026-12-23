import { describe, it, expect, vi, beforeEach } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Messages from './Messages';
import { useAuthStore } from '../store/authStore';
import api from '../lib/axios';
import toast from 'react-hot-toast';

const mockChannelState = {
  isConfigured: false,
  sendShouldFail: false,
};

vi.mock('../lib/supabase', () => ({
  get isSupabaseConfigured() {
    return mockChannelState.isConfigured;
  },
  supabase: {
    channel: () => ({
      on() { return this; },
      subscribe(cb) {
        if (typeof cb === 'function') cb('SUBSCRIBED');
        return this;
      },
      send() {
        if (mockChannelState.sendShouldFail) {
          return Promise.reject(new Error('Realtime channel disconnected'));
        }
        return Promise.resolve('ok');
      },
      unsubscribe() { return Promise.resolve('ok'); },
    }),
    removeChannel: () => Promise.resolve('ok'),
    auth: {
      setSession: () => Promise.resolve({ data: {}, error: null }),
      signOut: () => Promise.resolve({ error: null }),
    },
  },
}));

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
  },
}));

describe('Messages Patient <-> Doctor bidirectional chat', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockChannelState.isConfigured = false;
    mockChannelState.sendShouldFail = false;
    Element.prototype.scrollIntoView = vi.fn();
  });

  it('allows Patient to send message to Doctor even when Supabase Realtime is disabled/unconfigured', async () => {
    useAuthStore.setState({
      user: { id: 'mock-patient-id', email: 'patient@medcare.com', full_name: 'Alex Patient' },
      role: 'Patient',
      token: 'mock-jwt',
      isAuthenticated: true,
    });

    api.get.mockImplementation((url) => {
      if (url === '/doctors') {
        return Promise.resolve({
          data: {
            doctors: [{
              id: 'mock-doctor-id',
              specialty: 'Cardiologist',
              experience_years: 14,
              fee: 150,
              profiles: { id: 'mock-doctor-id', full_name: 'Dr. John Smith' },
            }],
          },
        });
      }
      if (url === '/patient/family-members') return Promise.resolve({ data: { members: [] } });
      if (url === '/messages') return Promise.resolve({ data: { messages: [] } });
      return Promise.resolve({ data: {} });
    });

    api.post.mockResolvedValueOnce({
      data: {
        success: true,
        message: {
          id: 'msg-p2d-1',
          sender_id: 'mock-patient-id',
          receiver_id: 'mock-doctor-id',
          content: 'Hello Dr. John Smith!',
          created_at: new Date().toISOString(),
        },
      },
    });

    render(
      <MemoryRouter>
        <Messages />
      </MemoryRouter>
    );

    const input = await screen.findByPlaceholderText('Message Dr. John Smith...');
    fireEvent.change(input, { target: { value: 'Hello Dr. John Smith!' } });
    fireEvent.submit(input.closest('form'));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/messages', {
        receiver_id: 'mock-doctor-id',
        content: 'Hello Dr. John Smith!',
      });
    });

    expect(await screen.findByText('Hello Dr. John Smith!')).toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('loads real patients for Doctor (without hardcoded angath) and sends replies even if broadcast rejects', async () => {
    mockChannelState.isConfigured = true;
    mockChannelState.sendShouldFail = true;

    useAuthStore.setState({
      user: { id: 'mock-doctor-id', email: 'doctor@medcare.com', full_name: 'Dr. John Smith' },
      role: 'Doctor',
      token: 'mock-doc-jwt',
      isAuthenticated: true,
    });

    api.get.mockImplementation((url) => {
      if (url === '/patients') {
        return Promise.resolve({
          data: {
            patients: [{
              id: 'mock-patient-id',
              profiles: { id: 'mock-patient-id', full_name: 'Alex Patient' },
            }],
          },
        });
      }
      if (url === '/messages') return Promise.resolve({ data: { messages: [] } });
      return Promise.resolve({ data: {} });
    });

    api.post.mockResolvedValueOnce({
      data: {
        success: true,
        message: {
          id: 'msg-d2p-1',
          sender_id: 'mock-doctor-id',
          receiver_id: 'mock-patient-id',
          content: 'Take rest and monitor BP',
          created_at: new Date().toISOString(),
        },
      },
    });

    render(
      <MemoryRouter>
        <Messages />
      </MemoryRouter>
    );

    expect(screen.queryByText('angath')).not.toBeInTheDocument();
    const input = await screen.findByPlaceholderText('Message Alex Patient...');
    fireEvent.change(input, { target: { value: 'Take rest and monitor BP' } });
    fireEvent.submit(input.closest('form'));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/messages', {
        receiver_id: 'mock-patient-id',
        content: 'Take rest and monitor BP',
      });
    });

    expect(await screen.findByText('Take rest and monitor BP')).toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
  });
});
