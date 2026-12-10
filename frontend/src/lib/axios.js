import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const isProd = import.meta.env.PROD;
const rawBaseUrl = import.meta.env.VITE_API_URL || (isProd ? '/api' : 'http://localhost:5000/api');
const baseURL = rawBaseUrl.replace(/\/+$/, '');

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

const AUTH_SKIP_REFRESH_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
  '/auth/google-sync',
  '/auth/send-otp',
  '/auth/verify-otp',
];

let refreshPromise = null;

api.interceptors.request.use(
  (config) => {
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
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const requestUrl = originalRequest?.url || '';
    const isAuthPath = AUTH_SKIP_REFRESH_PATHS.some((path) => requestUrl.includes(path));

    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthPath) {
      const { refreshToken, setTokens, logout } = useAuthStore.getState();

      if (refreshToken) {
        originalRequest._retry = true;
        try {
          if (!refreshPromise) {
            refreshPromise = axios
              .post(`${baseURL}/auth/refresh`, { refresh_token: refreshToken }, { withCredentials: true })
              .then((res) => {
                const newAccess = res.data?.session?.access_token;
                const newRefresh = res.data?.session?.refresh_token || refreshToken;
                if (!newAccess) throw new Error('Refresh response missing access token');
                setTokens(newAccess, newRefresh);
                return newAccess;
              })
              .finally(() => {
                refreshPromise = null;
              });
          }

          const newToken = await refreshPromise;
          originalRequest.headers['Authorization'] = `Bearer ${newToken}`;
          return api(originalRequest);
        } catch (refreshError) {
          logout();
          if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
            window.location.assign('/login');
          }
          return Promise.reject(refreshError);
        }
      }

      logout();
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    }

    return Promise.reject(error);
  }
);

export default api;
