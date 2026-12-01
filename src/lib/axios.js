import axios from 'axios';
import toast from 'react-hot-toast';

// Unified backend server URL from environment
export const backendUrl = import.meta.env.VITE_BACKEND_URL || import.meta.env.VITE_SERVER_URL || import.meta.env.VITE_BASE_URL || '';

// Configure default axios for backward compatibility
axios.defaults.baseURL = backendUrl;

// Dedicated plain axios client for /health probes (no auth header preflight, no retry stacking)
export const healthClient = axios.create({
    baseURL: backendUrl,
    timeout: 8000,
});

// Create configured custom axios instance
export const api = axios.create({
    baseURL: backendUrl,
    timeout: 30000,
});

let isLoggingOut = false;
let sessionExpiredCallback = null;

/**
 * Register a callback from AuthContext to clean up sockets and React state on 401
 */
export const registerSessionExpiredHandler = (callback) => {
    sessionExpiredCallback = callback;
};

// Request Interceptor: automatically attach token header from localStorage
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token && !config.headers['token']) {
            config.headers['token'] = token;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Response Interceptor: idempotent GET retries + single 401 session expiration handler
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const config = error.config;
        const status = error.response?.status;
        const url = config?.url || '';

        // ── 1. Idempotent GET Request Retries (Max 3 attempts with exponential backoff) ──
        const isGetRequest = config && config.method && config.method.toLowerCase() === 'get';
        const isNetworkOr5xx = !error.response || (status >= 500 && status <= 504) || error.code === 'ERR_NETWORK';

        if (isGetRequest && isNetworkOr5xx && config) {
            config._retryCount = config._retryCount || 0;
            if (config._retryCount < 3) {
                config._retryCount += 1;
                const delayMs = Math.pow(2, config._retryCount - 1) * 1000;
                await new Promise((resolve) => setTimeout(resolve, delayMs));
                return api(config);
            }
        }

        // ── 2. Centralized 401 Handler (Token expired or tokenVersion mismatch) ──
        const isAuthAttempt = url.includes('/api/auth/login') || url.includes('/api/auth/signup');
        if (status === 401 && !isAuthAttempt) {
            if (!isLoggingOut) {
                isLoggingOut = true;

                try {
                    localStorage.removeItem('token');
                    delete api.defaults.headers.common['token'];
                    delete axios.defaults.headers.common['token'];

                    if (typeof sessionExpiredCallback === 'function') {
                        sessionExpiredCallback();
                    }

                    // Single deduplicated toast with fixed ID
                    toast.error('Session expired. Please log in again.', {
                        id: 'session-expired-toast',
                        duration: 4000
                    });

                    if (window.location.pathname !== '/login') {
                        // Clean redirect to login
                        window.location.href = '/login';
                    }
                } finally {
                    setTimeout(() => {
                        isLoggingOut = false;
                    }, 2000);
                }
            }
        }

        // ── 3. Centralized 429 Handler (Deduplicate rate limit toasts with fixed ID) ──
        if (status === 429) {
            const msg = error.response?.data?.message || 'Too many requests across the Grand Line. Please slow down.';
            toast.error(msg, { id: 'rate-limit-toast', duration: 4000 });
        }

        // Note: Network errors and 5xx explicitly DO NOT log out the user
        return Promise.reject(error);
    }
);

// Helper to check if a request targets our own backend (so we never leak auth tokens to third-party URLs)
const isBackendRequest = (url = '') => {
    if (!url || !/^https?:\/\//i.test(url)) return true;
    return Boolean(backendUrl && url.startsWith(backendUrl));
};

// Also attach the same interceptor to default axios to guard any ad-hoc backend axios calls
axios.interceptors.request.use(
    (config) => {
        if (isBackendRequest(config.url)) {
            const token = localStorage.getItem('token');
            if (token && !config.headers['token']) {
                config.headers['token'] = token;
            }
        }
        return config;
    },
    (error) => Promise.reject(error)
);

axios.interceptors.response.use(
    (response) => response,
    async (error) => {
        const config = error.config;
        const status = error.response?.status;
        const url = config?.url || '';

        const isGetRequest = config && config.method && config.method.toLowerCase() === 'get';
        const isNetworkOr5xx = !error.response || (status >= 500 && status <= 504) || error.code === 'ERR_NETWORK';

        if (isGetRequest && isNetworkOr5xx && config) {
            config._retryCount = config._retryCount || 0;
            if (config._retryCount < 3) {
                config._retryCount += 1;
                const delayMs = Math.pow(2, config._retryCount - 1) * 1000;
                await new Promise((resolve) => setTimeout(resolve, delayMs));
                return axios(config);
            }
        }

        const isAuthAttempt = url.includes('/api/auth/login') || url.includes('/api/auth/signup');
        if (status === 401 && !isAuthAttempt) {
            if (!isLoggingOut) {
                isLoggingOut = true;
                try {
                    localStorage.removeItem('token');
                    delete axios.defaults.headers.common['token'];
                    delete api.defaults.headers.common['token'];

                    if (typeof sessionExpiredCallback === 'function') {
                        sessionExpiredCallback();
                    }

                    toast.error('Session expired. Please log in again.', {
                        id: 'session-expired-toast',
                        duration: 4000
                    });

                    if (window.location.pathname !== '/login') {
                        window.location.href = '/login';
                    }
                } finally {
                    setTimeout(() => {
                        isLoggingOut = false;
                    }, 2000);
                }
            }
        }

        // ── 3. Centralized 429 Handler (Deduplicate rate limit toasts with fixed ID) ──
        if (status === 429) {
            const msg = error.response?.data?.message || 'Too many requests across the Grand Line. Please slow down.';
            toast.error(msg, { id: 'rate-limit-toast', duration: 4000 });
        }

        return Promise.reject(error);
    }
);

export default api;
