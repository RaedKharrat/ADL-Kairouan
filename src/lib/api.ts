import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import Cookies from 'js-cookie';

// ─── Base instance ──────────────────────────────────────────────────────────
const api: AxiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15_000,
});

// ─── Request interceptor — attach JWT ───────────────────────────────────────
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = Cookies.get('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Response interceptor — refresh token on 401 ───────────────────────────
let isRefreshing = false;
let queue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

function processQueue(token: string | null, error?: unknown) {
  queue.forEach(({ resolve, reject }) => {
    if (token) {
      resolve(token);
    } else {
      reject(error ?? new Error('Token refresh failed'));
    }
  });
  queue = [];
}

api.interceptors.response.use(
  (response) => {
    if (response.data && response.data.meta && Array.isArray(response.data.data)) {
      const originalData = response.data.data;
      const meta = response.data.meta;
      response.data.data = {
        items: originalData,
        total: meta.total || 0,
        page: meta.page || 1,
        limit: meta.limit || 10,
        totalPages: meta.totalPages || 1,
        hasNext: meta.hasNextPage || false,
        hasPrev: meta.hasPrevPage || false
      };
    }
    return response;
  },
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;

    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !original.url?.includes('/auth/login') &&
      !original.url?.includes('/auth/refresh')
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          queue.push({
            resolve: (token) => {
              original.headers.Authorization = `Bearer ${token}`;
              resolve(api(original));
            },
            reject,
          });
        });
      }

      original._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = Cookies.get('refresh_token');
        const isSecure = typeof window !== 'undefined' && window.location.protocol === 'https:';
        const { data } = await axios.post(
          `${process.env.NEXT_PUBLIC_API_URL}/auth/refresh`,
          { refreshToken },
          { withCredentials: true },
        );
        const { accessToken, refreshToken: newRefreshToken } = data.data || {};
        if (!accessToken) {
          throw new Error('Refresh response missing accessToken');
        }
        Cookies.set('access_token', accessToken, { expires: 1, secure: isSecure, sameSite: 'strict' });
        if (newRefreshToken) {
          Cookies.set('refresh_token', newRefreshToken, { expires: 7, secure: isSecure, sameSite: 'strict' });
        }
        processQueue(accessToken);
        original.headers.Authorization = `Bearer ${accessToken}`;
        return api(original);
      } catch (refreshError) {
        processQueue(null, refreshError);
        Cookies.remove('access_token');
        Cookies.remove('refresh_token');
        if (typeof window !== 'undefined') {
          try {
            localStorage.removeItem('auth-storage');
          } catch {
            // ignore storage errors
          }
          if (
            window.location.pathname.startsWith('/admin') &&
            window.location.pathname !== '/admin/login'
          ) {
            window.location.href = '/admin/login';
          }
        }
        return Promise.reject(error);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  },
);

export default api;

// ─── Typed helpers ──────────────────────────────────────────────────────────
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// ─── Resource endpoints ──────────────────────────────────────────────────────
export const endpoints = {
  auth: {
    login: '/auth/login',
    refresh: '/auth/refresh',
    logout: '/auth/logout',
    me: '/auth/me',
  },
  hero: { active: '/hero/active', base: '/hero' },
  statistics: { active: '/statistics/active', base: '/statistics' },
  projects: '/projects',
  partners: '/partners',
  team: '/team',
  teamPublic: '/team/public',
  blog: '/blog',
  media: '/media',
  videos: '/videos',
  reports: '/reports',
  faq: '/faq',
  testimonials: '/testimonials',
  contact: '/contact',
  newsletter: '/newsletter',
  chatbot: '/chatbot',
  uploads: '/uploads',
  settings: '/settings',
  settingsPublic: '/settings/public',
  seo: '/seo',
  dashboard: {
    summary: '/dashboard/summary',
    activity: '/dashboard/activity',
    messages: '/dashboard/messages',
    topProjects: '/dashboard/top-projects',
    topPosts: '/dashboard/top-posts',
    monthlyStats: '/dashboard/monthly-stats',
  },
  search: '/search',
  categories: {
    base: '/categories',
    projects: '/categories/projects',
    blog: '/categories/blog',
    media: '/categories/media',
    reports: '/categories/reports',
    faq: '/categories/faq',
  },
  tags: '/tags',
  users: '/users',
} as const;
