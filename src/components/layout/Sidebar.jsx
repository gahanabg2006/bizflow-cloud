import React, { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, Package, ShoppingCart, Users, BarChart3,
  FileText, Database, Settings, LogOut, ChevronLeft, ChevronRight,
  Zap, TrendingUp
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

const navItems = [
  { icon: LayoutDashboard, label: 'Overview',     path: '/dashboard',           color: 'from-indigo-500 to-purple-500' },
  { icon: Package,         label: 'Inventory',    path: '/dashboard/inventory', color: 'from-cyan-500 to-teal-500' },
  { icon: ShoppingCart,    label: 'Sales & Billing', path: '/dashboard/sales',  color: 'from-orange-500 to-amber-500' },
  { icon: Users,           label: 'Customers',    path: '/dashboard/customers', color: 'from-pink-500 to-rose-500' },
  { icon: BarChart3,       label: 'Analytics',    path: '/dashboard/analytics', color: 'from-violet-500 to-purple-500' },
  { icon: FileText,        label: 'Reports',      path: '/dashboard/reports',   color: 'from-blue-500 to-indigo-500' },
  { icon: Database,        label: 'Database Backup', path: '/dashboard/backup', color: 'from-sky-500 to-cyan-500' },
  { icon: Settings,        label: 'Settings',     path: '/dashboard/settings',  color: 'from-slate-400 to-gray-500' },
]

export default function Sidebar({ collapsed, onToggle }) {
  const { logout, business } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    toast.success('Logged out successfully')
    navigate('/login')
  }

  return (
    <motion.aside
      animate={{ width: collapsed ? 72 : 256 }}
      transition={{ duration: 0.25, ease: 'easeInOut' }}
      className="h-screen flex flex-col bg-[#080e24] border-r border-white/5 relative z-20 overflow-hidden"
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/5">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center flex-shrink-0 shadow-glow-purple">
          <Zap className="w-5 h-5 text-white" />
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
            >
              <p className="font-bold text-white text-sm leading-tight">BizFlow</p>
              <p className="text-indigo-400 text-xs font-medium">Cloud</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Business name pill */}
      {!collapsed && business && (
        <div className="mx-3 mt-3 px-3 py-2 rounded-xl bg-white/5 border border-white/10">
          <p className="text-xs text-gray-500 font-medium">Active Business</p>
          <p className="text-sm text-white font-semibold truncate">{business.name}</p>
          <p className="text-xs text-indigo-400">{business.category}</p>
        </div>
      )}

      {/* Nav items */}
      <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
        {navItems.map(({ icon: Icon, label, path, color }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/dashboard'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative
               ${isActive
                 ? 'bg-gradient-to-r from-indigo-500/15 to-purple-500/10 border border-indigo-500/25 text-white'
                 : 'text-gray-500 hover:text-gray-200 hover:bg-white/5'
               }`
            }
          >
            {({ isActive }) => (
              <>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0
                  ${isActive ? `bg-gradient-to-br ${color}` : 'bg-white/5 group-hover:bg-white/10'}`}>
                  <Icon className="w-4 h-4 text-white" />
                </div>
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="text-sm font-medium whitespace-nowrap"
                    >
                      {label}
                    </motion.span>
                  )}
                </AnimatePresence>
                {isActive && (
                  <motion.div
                    layoutId="activeIndicator"
                    className="absolute right-2 w-1.5 h-1.5 bg-indigo-400 rounded-full"
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className="px-2 pb-4 pt-2 border-t border-white/5">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl w-full text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-all duration-200"
        >
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/5 flex-shrink-0">
            <LogOut className="w-4 h-4" />
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-sm font-medium"
              >
                Logout
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={onToggle}
        className="absolute top-1/2 -right-3 w-6 h-6 bg-indigo-600 border-2 border-[#080e24]
                   rounded-full flex items-center justify-center hover:bg-indigo-500
                   transition-colors duration-200 z-30"
      >
        {collapsed
          ? <ChevronRight className="w-3 h-3 text-white" />
          : <ChevronLeft className="w-3 h-3 text-white" />
        }
      </button>
    </motion.aside>
  )
}
