import api from './api'

const unwrap = (r) => r.data?.data ?? r.data

export const analyticsService = {
  getSummary: (params) => api.get('/analytics/summary', { params }).then(unwrap),
  getRevenue: (params) => api.get('/analytics/revenue', { params }).then(unwrap),
  getTopProducts: (params) => api.get('/analytics/top-products', { params }).then(unwrap),
  getInventoryHealth: () => api.get('/analytics/inventory').then(unwrap),
  getCategoryRevenue: (params) => api.get('/analytics/category-revenue', { params }).then(unwrap),
  getSalesPerformance: (params) => api.get('/analytics/sales-performance', { params }).then(unwrap),
  getRecentTransactions: () => api.get('/analytics/recent-transactions').then(unwrap),
  getLowStock: () => api.get('/analytics/low-stock').then(unwrap),
}
