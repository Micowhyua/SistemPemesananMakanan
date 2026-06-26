import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000',
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
});

export const authService = {
  register: (payload) => api.post('/api/auth/register', payload),
  verifyOtp: (identifier, otp) =>
    api.post('/api/auth/verify-otp', { identifier, otp }),
};

export default api;
