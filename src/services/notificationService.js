import api from './api'

const unwrap = (r) => r.data?.data ?? r.data

export const notificationService = {
  getAll: () => api.get('/notifications').then(unwrap),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then(unwrap),
  markAllRead: () => api.patch('/notifications/read-all').then(unwrap),
  clearAll: () => api.delete('/notifications').then(unwrap),
}
