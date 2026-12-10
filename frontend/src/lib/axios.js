import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const isProd = import.meta.env.PROD;

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || (isProd ? '/api' : 'http://localhost:5000/api'),
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

api.interceptors.request.use(
  (config) => {
    // Get auth state from zustand store
    const { token, user, role } = useAuthStore.getState();
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    if (user?.id) {
      config.headers['X-User-Id'] = user.id;
    }
    if (role) {
      config.headers['X-User-Role'] = role;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;
