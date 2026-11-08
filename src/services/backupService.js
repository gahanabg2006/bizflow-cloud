import api from './api'

export const backupService = {
  triggerManual: () => api.post('/backup/manual').then(r => r.data),
  getHistory: () => api.get('/backup/history').then(r => r.data),
  restore: (id) => api.post(`/backup/restore/${id}`).then(r => r.data),
  getStatus: () => api.get('/backup/status').then(r => r.data),
}
