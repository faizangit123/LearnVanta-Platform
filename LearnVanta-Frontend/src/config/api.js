// Centralized API Configuration

// ============================================
// API CONFIGURATION
// ============================================

export const API_CONFIG = {
  baseUrl: (import.meta.env.VITE_API_BASE_URL?.trim() || (import.meta.env.DEV
    ? 'http://localhost:8000'
    : 'https://learnvanta-platform.onrender.com')).replace(/\/+$/, '').replace(/(?:\/api(?:\/v1)?)?$/, '/api/v1'),
  useMock: false,
  timeout: 30000,
  apiPrefix: '',
};

// ============================================
// API ENDPOINTS
// ============================================

export const API_ENDPOINTS = {

  // =========================
  // AUTH
  // =========================
  auth: {
    login: '/auth/login/',
    register: '/auth/register/',
    logout: '/auth/logout/',
    profile: '/auth/profile/',
    verifyEmail: '/auth/verify-email/',
    resendVerification: '/auth/resend-verification/',
    passwordReset: '/auth/password-reset/',
    passwordResetConfirm: '/auth/password-reset/confirm/',
    tokenRefresh: '/auth/token/refresh/',
    validateToken: '/auth/token/validate/',
  },

  // =========================
  // CONTENT
  // =========================
  classes: {
    list: '/content/classes/',
    detail: (id) => `/content/classes/${id}/`,
  },

  subjects: {
    list: '/content/subjects/',
    byClass: (classId) => `/content/subjects/${classId}/`,
    search: '/content/subjects/search/',
  },

  chapters: {
    bySubject: (subjectId) => `/content/chapters/${subjectId}/`,
    search: '/content/chapters/search/',
  },

  // =========================
  // VIDEOS
  // =========================
  videos: {
    list: '/content/videos/',
    byChapter: (chapterId) => `/content/videos/chapter/${chapterId}/`,
    detail: (id) => `/content/videos/${id}/`,
    trending: '/content/videos/trending/',
  },

  // =========================
  // USERDATA
  // =========================
  history: {
    list: '/userdata/history/',
    add: '/userdata/history/',
    remove: (videoId) => `/userdata/history/${videoId}/`,
    clear: '/userdata/history/clear/',
  },

  progress: {
    get: (videoId) => `/userdata/progress/${videoId}/`,
    update: (videoId) => `/userdata/progress/${videoId}/`,
  },

  favorites: {
    list: '/userdata/favorites/',
    toggle: (videoId) => `/userdata/favorites/${videoId}/toggle/`,
    add: (videoId) => `/userdata/favorites/${videoId}/add/`,
    remove: (videoId) => `/userdata/favorites/${videoId}/remove/`,
  },

  notes: {
    byVideo: (videoId) => `/userdata/notes/video/${videoId}/`,
    list: '/userdata/notes/',
    detail: (noteId) => `/userdata/notes/${noteId}/`,
  },

  playlists: {
    list: '/userdata/playlists/',
    detail: (id) => `/userdata/playlists/${id}/`,
    create: '/userdata/playlists/',
    delete: (id) => `/userdata/playlists/${id}/`,
    addVideo: (id) => `/userdata/playlists/${id}/add-video/`,
    removeVideo: (id) => `/userdata/playlists/${id}/remove-video/`,
    reorder: (id) => `/userdata/playlists/${id}/reorder/`,
  },

  // =========================
  // RESOURCES
  // =========================
  resources: {
    list: '/resources/',
    byChapter: (chapterId) => `/resources/chapters/${chapterId}/`,
    detail: (id) => `/resources/${id}/`,
    trackDownload: (id) => `/resources/${id}/track-download/`,
  },

  // =========================
  // ACTIVITIES
  // =========================
  activities: {
    list: '/activities/',
    create: '/activities/create/',
    recent: '/activities/recent/',
    clear: '/activities/clear/',
    stats: '/activities/stats/',
  },

  // =========================
  // ADMIN USERS
  // =========================
  users: {
    list: '/auth/admin/users/',
    role: (id) => `/auth/admin/users/${id}/role/`,
    delete: (id) => `/auth/admin/users/${id}/`,
  },
};

// ============================================
// TOKEN MANAGEMENT
// ============================================

const TOKEN_KEY = 'token';
const REFRESH_TOKEN_KEY = 'refresh_token';

export const getAuthToken = () => localStorage.getItem(TOKEN_KEY);
export const setAuthToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearAuthToken = () => localStorage.removeItem(TOKEN_KEY);

export const getRefreshToken = () => localStorage.getItem(REFRESH_TOKEN_KEY);
export const setRefreshToken = (token) => localStorage.setItem(REFRESH_TOKEN_KEY, token);
export const clearRefreshToken = () => localStorage.removeItem(REFRESH_TOKEN_KEY);

export const clearAllTokens = () => {
  clearAuthToken();
  clearRefreshToken();
};

// ============================================
// API REQUEST HELPER
// ============================================

const pending = new Map();
let useStarterUntil = 0;
const isCatalog = endpoint => /^\/content\/(classes|subjects|chapters|videos)\//.test(endpoint);
const anonymousAuth = /^\/auth\/(login|register|verify-email|resend-verification|password-reset)\//;

export const apiRequest = (endpoint, options = {}) => {
  const catalog = isCatalog(endpoint) && (!options.method || options.method === 'GET');
  if (!catalog) return request(endpoint, options, false);
  if (Date.now() < useStarterUntil) {
    return import("./starter.js").then(({starterData}) => starterData(endpoint) ?? request(endpoint, options, true));
  }
  if (!pending.has(endpoint)) {
    pending.set(endpoint, request(endpoint, options, true)
      .finally(() => pending.delete(endpoint)));
  }
  return pending.get(endpoint);
};

async function request(endpoint, options, catalog) {
  const token = catalog || anonymousAuth.test(endpoint) ? null : getAuthToken();
  const headers = {
    ...(options.body && !(options.body instanceof FormData) && {'Content-Type': 'application/json'}),
    ...(token && {Authorization: 'Token ' + token}),
    ...options.headers,
  };
  const controller = new AbortController();
  const wait = catalog ? 4500 : endpoint === "/auth/logout/" ? 7000 : API_CONFIG.timeout;
  const timer = setTimeout(() => controller.abort(), wait);
  try {
    const response = await fetch(getApiUrl(endpoint), {...options, headers, signal: controller.signal});
    if (response.status === 204) return {success: true};
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      if (response.status === 401 && token && token === getAuthToken()) {
        clearAllTokens();
        window.dispatchEvent(new Event('learnvanta:expired'));
      }
      const message = data?.detail || data?.error || data?.message ||
        Object.values(data ?? {}).flat().join(' ') || 'Request failed (' + response.status + ')';
      throw Object.assign(new Error(message), {status: response.status});
    }
    if (data === null) throw new Error('The server returned an unreadable response.');
    return data;
  } catch (error) {
    if (catalog && (!error.status || error.status >= 500)) {
      const {starterData} = await import('./starter.js');
      const result = starterData(endpoint);
      if (result !== undefined) {
        // Avoid another cold-start timeout for every navigation through the same lessons.
        useStarterUntil = Date.now() + 30000;
        window.dispatchEvent(new Event('learnvanta:starter'));
        return result;
      }
    }
    if (error.name === 'AbortError' || error instanceof TypeError || (error.status >= 500 && error.status !== 503)) {
      throw new Error('The learning server is unavailable. Please try again shortly.');
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

// ============================================
// UTILITIES
// ============================================

export const isMockMode = () => API_CONFIG.useMock;
export const mockDelay = (ms = 100) => new Promise(resolve => setTimeout(resolve, ms));
export const getApiUrl = (endpoint) => `${API_CONFIG.baseUrl}${API_CONFIG.apiPrefix}${endpoint}`;

export const formatApiError = (error) => {
  if (error.response?.data?.detail) return error.response.data.detail;
  if (error.response?.data?.message) return error.response.data.message;
  if (error.message) return error.message;
  return 'An unexpected error occurred';
};

// ============================================
// SAFE HELPERS
// ============================================

export const safeArray = (data) => {
  return Array.isArray(data) ? data : [];
};
