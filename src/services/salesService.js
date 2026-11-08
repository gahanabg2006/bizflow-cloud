import api from './api'

export const salesService = {
  getAll: (params) => api.get('/sales', { params }).then(r => r.data),
  getById: (id) => api.get(`/sales/${id}`).then(r => r.data),
  create: (data) => api.post('/sales', data).then(r => r.data),
  getStats: () => api.get('/sales/stats').then(r => r.data),
  downloadInvoice: async (id) => {
    const res = await api.get(`/sales/${id}/invoice`, { responseType: 'blob' })
    return res.data
  },
}
