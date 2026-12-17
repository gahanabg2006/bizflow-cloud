import api from './api'

const unwrap = (r) => r.data?.data ?? r.data

export const backupService = {
  triggerManual: () => api.post('/backup/manual').then(unwrap),
  getHistory: () => api.get('/backup/history').then(unwrap),
  restore: (id) => api.post(`/backup/restore/${id}`).then(unwrap),
  getStatus: () => api.get('/backup/status').then(unwrap),
  download: async (id) => {
    const res = await api.get(`/backup/download/${id}`, { responseType: 'blob' })
    return res.data
  },
}
