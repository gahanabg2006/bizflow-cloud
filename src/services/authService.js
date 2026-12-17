import api from './api'

const unwrap = (res) => res.data?.data ?? res.data

export const authService = {
  login: async (email, password) => {
    const res = await api.post('/auth/login', { email, password })
    return unwrap(res)
  },

  register: async (data) => {
    const res = await api.post('/auth/register', data)
    return unwrap(res)
  },

  forgotPassword: async (email) => {
    const res = await api.post('/auth/forgot-password', { email })
    return unwrap(res)
  },

  changePassword: async (currentPassword, newPassword) => {
    const res = await api.post('/auth/change-password', { currentPassword, newPassword })
    return unwrap(res)
  },

  getSettings: () => api.get('/settings').then(unwrap),
  updateBusiness: (data) => api.put('/settings/business', data).then(unwrap),
  updateOwner: (data) => api.put('/settings/owner', data).then(unwrap),
}
