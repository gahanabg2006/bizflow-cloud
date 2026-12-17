import api from './api'

const unwrap = (r) => r.data?.data ?? r.data

export const inventoryService = {
  getAll: (params) => api.get('/products', { params }).then(unwrap),
  getById: (id) => api.get(`/products/${id}`).then(unwrap),
  create: (data) => api.post('/products', data).then(unwrap),
  update: (id, data) => api.put(`/products/${id}`, data).then(unwrap),
  delete: (id) => api.delete(`/products/${id}`).then(unwrap),
  updateStock: (id, quantity) => api.patch(`/products/${id}/stock`, { quantity }).then(unwrap),
  getStats: () => api.get('/products/stats').then(unwrap),
  getCategories: () => api.get('/categories').then(unwrap),
}
