import React, { createContext, useContext, useState, useCallback, useEffect } from 'react'
import { notificationService } from '../services/notificationService'
import { useAuth } from './AuthContext'

const NotificationContext = createContext(null)

export function NotificationProvider({ children }) {
  const { user, isDemo } = useAuth()
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)

  const refreshNotifications = useCallback(async () => {
    if (!user || isDemo) return
    try {
      const list = await notificationService.getAll()
      if (Array.isArray(list)) {
        setNotifications(list)
        setUnreadCount(list.filter(n => !n.read).length)
      }
    } catch {
      // keep existing notifications on transient error
    }
  }, [user, isDemo])

  useEffect(() => {
    if (!user) {
      setNotifications([])
      setUnreadCount(0)
      return
    }
    if (!isDemo) {
      refreshNotifications()
    }
  }, [user, isDemo, refreshNotifications])

  const addNotification = useCallback((notification) => {
    const n = {
      id: Date.now(),
      timestamp: new Date(),
      read: false,
      ...notification,
    }
    setNotifications(prev => [n, ...prev].slice(0, 50))
    setUnreadCount(c => c + 1)
  }, [])

  const markAllRead = useCallback(async () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
    setUnreadCount(0)
    if (user && !isDemo) {
      try { await notificationService.markAllRead() } catch {}
    }
  }, [user, isDemo])

  const markRead = useCallback(async (id) => {
    setNotifications(prev => {
      const next = prev.map(n => n.id === id ? { ...n, read: true } : n)
      setUnreadCount(next.filter(n => !n.read).length)
      return next
    })
    if (user && !isDemo) {
      try { await notificationService.markRead(id) } catch {}
    }
  }, [user, isDemo])

  const clearAll = useCallback(async () => {
    setNotifications([])
    setUnreadCount(0)
    if (user && !isDemo) {
      try { await notificationService.clearAll() } catch {}
    }
  }, [user, isDemo])

  return (
    <NotificationContext.Provider value={{
      notifications, unreadCount, addNotification, markAllRead, markRead, clearAll, refreshNotifications
    }}>
      {children}
    </NotificationContext.Provider>
  )
}

export const useNotifications = () => {
  const ctx = useContext(NotificationContext)
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider')
  return ctx
}
