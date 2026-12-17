import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const SERVER_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

export const TOKEN_STORAGE_KEY = 'iam_auth_token';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const url = error.config?.url || '';
      if (!url.includes('/auth/login') && !url.includes('/auth/register')) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
      }
    }
    return Promise.reject(error);
  }
);

export const getFileUrl = (assetOrUrl) => {
  const rawUrl = typeof assetOrUrl === 'string' ? assetOrUrl : assetOrUrl?.url;
  if (!rawUrl) return '';
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;

  const normalized = rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`;
  const full = `${SERVER_ORIGIN}${normalized}`;
  if (normalized.includes('/api/files/private/')) {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    return token ? `${full}?token=${encodeURIComponent(token)}` : full;
  }
  return full;
};

export default api;
