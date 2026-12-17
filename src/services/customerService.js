import api from './api'

const unwrap = (r) => r.data?.data ?? r.data

export const customerService = {
  getAll: (params) => api.get('/customers', { params }).then(unwrap),
  getById: (id) => api.get(`/customers/${id}`).then(unwrap),
  create: (data) => api.post('/customers', data).then(unwrap),
  update: (id, data) => api.put(`/customers/${id}`, data).then(unwrap),
  delete: (id) => api.delete(`/customers/${id}`).then(unwrap),
  getPurchaseHistory: (id) => api.get(`/customers/${id}/purchases`).then(unwrap),
}
