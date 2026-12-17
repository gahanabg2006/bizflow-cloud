import api from './api'

const unwrap = (r) => r.data?.data ?? r.data

export const salesService = {
  getAll: (params) => api.get('/sales', { params }).then(unwrap),
  getById: (id) => api.get(`/sales/${id}`).then(unwrap),
  create: (data) => api.post('/sales', data).then(unwrap),
  updateStatus: (id, status) => api.patch(`/sales/${id}/status`, { status }).then(unwrap),
  getStats: () => api.get('/sales/stats').then(unwrap),
  downloadInvoice: async (id) => {
    const res = await api.get(`/sales/${id}/invoice`, { responseType: 'blob' })
    return res.data
  },
}
