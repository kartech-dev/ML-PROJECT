import axios from 'axios';

export const apiClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
    // In mock mode, pass a dummy token
    Authorization: 'token demo_key:demo_secret',
  },
  timeout: 30000,
});

// Response interceptor for error normalisation
apiClient.interceptors.response.use(
  (res) => res,
  (err) => {
    if (!err.response) {
      if (err.code === 'ECONNABORTED') {
        return Promise.reject(new Error('Backend request timed out'));
      }

      return Promise.reject(new Error('Cannot connect to backend on port 4000'));
    }

    const message =
      err.response?.data?.error?.message ??
      err.response?.data?.error ??
      err.message ??
      'Unknown error';
    return Promise.reject(new Error(message));
  },
);
