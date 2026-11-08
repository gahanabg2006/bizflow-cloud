import React, { createContext, useContext, useState, useEffect } from 'react'
import { authService } from '../services/authService'

const AuthContext = createContext(null)

// ── Demo credentials (used when backend is not running) ─────────────
const DEMO_USER = {
  id: 1,
  name: 'Ravi Sharma',
  email: 'demo@bizflow.com',
  phone: '+91 98765 43210',
  role: 'OWNER',
}

const DEMO_BUSINESS = {
  id: 1,
  name: 'Sharma General Store',
  category: 'Grocery Store',
  phone: '+91 98765 43210',
  address: '12, MG Road, Bengaluru – 560001',
  currency: 'INR',
  taxRate: 18,
  lowStockThreshold: 10,
}

const DEMO_TOKEN = 'demo-token-no-backend'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [business, setBusiness] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const stored = localStorage.getItem('bizflow_user')
    const storedBiz = localStorage.getItem('bizflow_business')
    if (stored) {
      try {
        setUser(JSON.parse(stored))
        if (storedBiz) setBusiness(JSON.parse(storedBiz))
      } catch {
        localStorage.clear()
      }
    }
    setLoading(false)
  }, [])

  const login = async (email, password) => {
    try {
      const data = await authService.login(email, password)
      setUser(data.user)
      setBusiness(data.business)
      localStorage.setItem('bizflow_user', JSON.stringify(data.user))
      localStorage.setItem('bizflow_business', JSON.stringify(data.business))
      localStorage.setItem('bizflow_token', data.token)
      return data
    } catch (err) {
      // If backend is unreachable (network error), fall back to demo mode
      const isNetworkError =
        !err.response ||
        err.code === 'ERR_NETWORK' ||
        err.code === 'ECONNREFUSED'

      if (isNetworkError) {
        // Accept any credentials in demo mode
        const demoData = { user: DEMO_USER, business: DEMO_BUSINESS, token: DEMO_TOKEN }
        setUser(DEMO_USER)
        setBusiness(DEMO_BUSINESS)
        localStorage.setItem('bizflow_user', JSON.stringify(DEMO_USER))
        localStorage.setItem('bizflow_business', JSON.stringify(DEMO_BUSINESS))
        localStorage.setItem('bizflow_token', DEMO_TOKEN)
        return demoData
      }
      throw err
    }
  }

  const demoLogin = () => {
    setUser(DEMO_USER)
    setBusiness(DEMO_BUSINESS)
    localStorage.setItem('bizflow_user', JSON.stringify(DEMO_USER))
    localStorage.setItem('bizflow_business', JSON.stringify(DEMO_BUSINESS))
    localStorage.setItem('bizflow_token', DEMO_TOKEN)
    return { user: DEMO_USER, business: DEMO_BUSINESS, token: DEMO_TOKEN }
  }

  const register = async (formData) => {
    try {
      return await authService.register(formData)
    } catch (err) {
      const isNetworkError = !err.response || err.code === 'ERR_NETWORK'
      if (isNetworkError) {
        // Demo: simulate successful registration
        return { message: 'Demo mode: account created. Please sign in.' }
      }
      throw err
    }
  }

  const logout = () => {
    setUser(null)
    setBusiness(null)
    localStorage.removeItem('bizflow_user')
    localStorage.removeItem('bizflow_business')
    localStorage.removeItem('bizflow_token')
  }

  const updateBusiness = (biz) => {
    setBusiness(biz)
    localStorage.setItem('bizflow_business', JSON.stringify(biz))
  }

  return (
    <AuthContext.Provider value={{ user, business, loading, login, demoLogin, register, logout, updateBusiness }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
