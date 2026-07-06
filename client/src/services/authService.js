import { apiFetch } from './apiClient';

export const authService = {
  login(credentials) {
    return apiFetch('/api/auth/login', {
      method: 'POST',
      body: credentials,
      auth: false,
    });
  },

  register(payload) {
    return apiFetch('/api/auth/register', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  },

  verifyOtp(payload) {
    return apiFetch('/api/auth/verify-otp', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  },

  resendOtp(payload) {
    return apiFetch('/api/auth/resend-otp', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  },

  requestPasswordReset(email) {
    return apiFetch('/api/auth/request-password-reset', {
      method: 'POST',
      body: { email },
      auth: false,
    });
  },

  resetPassword(payload) {
    return apiFetch('/api/auth/reset-password', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  },

  activateInvitation(payload) {
    return apiFetch('/api/auth/activate-invitation', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  },
};
