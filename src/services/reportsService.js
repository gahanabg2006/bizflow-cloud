import api from './api'

const unwrap = (r) => r.data?.data ?? r.data

export const reportsService = {
  getSalesReport: (params) => api.get('/reports/sales', { params }).then(unwrap),
  getInventoryReport: (params) => api.get('/reports/inventory', { params }).then(unwrap),
  getCustomerReport: (params) => api.get('/reports/customers', { params }).then(unwrap),
  getLowStockReport: () => api.get('/reports/low-stock').then(unwrap),
  getRevenueReport: (params) => api.get('/reports/revenue', { params }).then(unwrap),
  downloadCSV: async (type, params) => {
    const res = await api.get(`/reports/${type}/csv`, { params, responseType: 'blob' })
    return res.data
  },
}
