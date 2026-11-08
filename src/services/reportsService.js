import api from './api'

export const reportsService = {
  getSalesReport: (params) => api.get('/reports/sales', { params }).then(r => r.data),
  getInventoryReport: (params) => api.get('/reports/inventory', { params }).then(r => r.data),
  getCustomerReport: (params) => api.get('/reports/customers', { params }).then(r => r.data),
  getLowStockReport: () => api.get('/reports/low-stock').then(r => r.data),
  getRevenueReport: (params) => api.get('/reports/revenue', { params }).then(r => r.data),
  downloadCSV: async (type, params) => {
    const res = await api.get(`/reports/${type}/csv`, { params, responseType: 'blob' })
    return res.data
  },
}
