import React, { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, Search, Calendar, ChevronDown, Check, Trash2, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../../context/AuthContext'
import { useNotifications } from '../../context/NotificationContext'
import { getInitials, formatDateTime } from '../../utils/formatters'
import { format } from 'date-fns'

export default function TopNav() {
  const { user, business, logout } = useAuth()
  const { notifications, unreadCount, markAllRead, markRead, clearAll } = useNotifications()
  const [showNotifs, setShowNotifs] = useState(false)
  const [showProfile, setShowProfile] = useState(false)
  const [search, setSearch] = useState('')
  const notifsRef = useRef(null)
  const profileRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    function handler(e) {
      if (notifsRef.current && !notifsRef.current.contains(e.target)) setShowNotifs(false)
      if (profileRef.current && !profileRef.current.contains(e.target)) setShowProfile(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const today = format(new Date(), 'EEEE, d MMMM yyyy')

  const getNotifIcon = (type) => {
    const icons = {
      LOW_STOCK: '📦',
      OUT_OF_STOCK: '🚫',
      SALE_SUCCESS: '✅',
      BACKUP_SUCCESS: '☁️',
      BACKUP_FAILURE: '❌',
      INFO: 'ℹ️',
    }
    return icons[type] || 'ℹ️'
  }

  return (
    <header className="h-16 bg-[#080e24]/80 backdrop-blur-lg border-b border-white/5 flex items-center px-6 gap-4 sticky top-0 z-10">
      {/* Search */}
      <div className="flex-1 max-w-md">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            placeholder="Search products, customers, invoices…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-sm
                       text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500/50
                       focus:bg-white/8 transition-all duration-200"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 ml-auto">
        {/* Date */}
        <div className="hidden lg:flex items-center gap-2 text-sm text-gray-400 bg-white/5 px-3 py-2 rounded-xl border border-white/8">
          <Calendar className="w-4 h-4 text-indigo-400" />
          <span>{today}</span>
        </div>

        {/* Notification Bell */}
        <div className="relative" ref={notifsRef}>
          <button
            onClick={() => { setShowNotifs(v => !v); setShowProfile(false) }}
            className="relative w-9 h-9 bg-white/5 border border-white/10 rounded-xl flex items-center
                       justify-center hover:bg-white/10 transition-all duration-200"
          >
            <Bell className="w-4 h-4 text-gray-300" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-[10px] font-bold
                               text-white flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {showNotifs && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 mt-2 w-80 bg-[#0f1629] border border-white/10 rounded-2xl
                           shadow-2xl overflow-hidden"
              >
                <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
                  <span className="font-semibold text-white text-sm">Notifications</span>
                  <div className="flex gap-2">
                    {unreadCount > 0 && (
                      <button onClick={markAllRead} className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
                        <Check className="w-3 h-3" /> Mark all read
                      </button>
                    )}
                    {notifications.length > 0 && (
                      <button onClick={clearAll} className="text-xs text-red-400 hover:text-red-300">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-white/5">
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-gray-500 text-sm">
                      <Bell className="w-8 h-8 mx-auto mb-2 opacity-30" />
                      No notifications yet
                    </div>
                  ) : (
                    notifications.slice(0, 15).map(n => (
                      <div
                        key={n.id}
                        onClick={() => markRead(n.id)}
                        className={`flex gap-3 px-4 py-3 cursor-pointer hover:bg-white/5 transition-colors
                          ${!n.read ? 'bg-indigo-500/5' : ''}`}
                      >
                        <span className="text-lg">{getNotifIcon(n.type)}</span>
                        <div className="flex-1 min-w-0">
                          <p className={`text-xs font-medium ${!n.read ? 'text-white' : 'text-gray-300'}`}>
                            {n.title}
                          </p>
                          <p className="text-xs text-gray-500 mt-0.5 truncate">{n.message}</p>
                          <p className="text-xs text-gray-600 mt-1">{formatDateTime(n.timestamp)}</p>
                        </div>
                        {!n.read && <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full mt-1 flex-shrink-0" />}
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Profile */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => { setShowProfile(v => !v); setShowNotifs(false) }}
            className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-1.5
                       hover:bg-white/10 transition-all duration-200"
          >
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600
                           flex items-center justify-center text-xs font-bold text-white">
              {getInitials(user?.name || 'U')}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-white leading-tight">{user?.name}</p>
              <p className="text-xs text-gray-500 leading-tight truncate max-w-24">{user?.email}</p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
          </button>

          <AnimatePresence>
            {showProfile && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 mt-2 w-52 bg-[#0f1629] border border-white/10 rounded-2xl
                           shadow-2xl overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-white/10">
                  <p className="font-semibold text-white text-sm">{user?.name}</p>
                  <p className="text-xs text-gray-500">{user?.email}</p>
                  {business && <p className="text-xs text-indigo-400 mt-1">{business.name}</p>}
                </div>
                <div className="py-1">
                  <button
                    onClick={() => { navigate('/dashboard/settings'); setShowProfile(false) }}
                    className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-white/5 transition-colors"
                  >
                    Settings
                  </button>
                  <button
                    onClick={() => { logout(); navigate('/login') }}
                    className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
                  >
                    Sign out
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  )
}
