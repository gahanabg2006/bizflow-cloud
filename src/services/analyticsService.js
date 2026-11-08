import api from './api'

export const analyticsService = {
  getSummary: (params) => api.get('/analytics/summary', { params }).then(r => r.data),
  getRevenue: (params) => api.get('/analytics/revenue', { params }).then(r => r.data),
  getTopProducts: (params) => api.get('/analytics/top-products', { params }).then(r => r.data),
  getInventoryHealth: () => api.get('/analytics/inventory').then(r => r.data),
  getCategoryRevenue: (params) => api.get('/analytics/category-revenue', { params }).then(r => r.data),
  getSalesPerformance: (params) => api.get('/analytics/sales-performance', { params }).then(r => r.data),
}
