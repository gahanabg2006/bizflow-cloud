import React, { createContext, useContext, useState, useEffect } from 'react'
import { authService } from '../services/authService'
import { DEMO_TOKEN } from '../services/api'

const AuthContext = createContext(null)

// ── Demo credentials (only when user explicitly chooses Demo Mode) ─────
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

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [business, setBusiness] = useState(null)
  const [isDemo, setIsDemo] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const stored = localStorage.getItem('bizflow_user')
    const storedBiz = localStorage.getItem('bizflow_business')
    const token = localStorage.getItem('bizflow_token')
    if (stored && token && token !== 'undefined' && token !== 'null') {
      try {
        setUser(JSON.parse(stored))
        if (storedBiz && storedBiz !== 'undefined') setBusiness(JSON.parse(storedBiz))
        setIsDemo(token === DEMO_TOKEN)
      } catch {
        localStorage.removeItem('bizflow_user')
        localStorage.removeItem('bizflow_business')
        localStorage.removeItem('bizflow_token')
      }
    } else {
      localStorage.removeItem('bizflow_user')
      localStorage.removeItem('bizflow_business')
      localStorage.removeItem('bizflow_token')
    }
    setLoading(false)
  }, [])

  const persistSession = (data, demo = false) => {
    setUser(data.user)
    setBusiness(data.business)
    setIsDemo(demo)
    localStorage.setItem('bizflow_user', JSON.stringify(data.user))
    localStorage.setItem('bizflow_business', JSON.stringify(data.business))
    localStorage.setItem('bizflow_token', data.token)
  }

  const login = async (email, password) => {
    const data = await authService.login(email, password)
    if (!data?.token || !data?.user) {
      throw new Error('Invalid login response from server.')
    }
    persistSession(data, false)
    return data
  }

  const demoLogin = () => {
    const demoData = { user: DEMO_USER, business: DEMO_BUSINESS, token: DEMO_TOKEN }
    persistSession(demoData, true)
    return demoData
  }

  const register = async (formData) => {
    return await authService.register(formData)
  }

  const logout = () => {
    setUser(null)
    setBusiness(null)
    setIsDemo(false)
    localStorage.removeItem('bizflow_user')
    localStorage.removeItem('bizflow_business')
    localStorage.removeItem('bizflow_token')
  }

  const updateUser = (u) => {
    setUser(u)
    localStorage.setItem('bizflow_user', JSON.stringify(u))
  }

  const updateBusiness = (biz) => {
    setBusiness(biz)
    localStorage.setItem('bizflow_business', JSON.stringify(biz))
  }

  const updateToken = (token) => {
    if (token) {
      localStorage.setItem('bizflow_token', token)
      setIsDemo(token === DEMO_TOKEN)
    }
  }

  return (
    <AuthContext.Provider value={{
      user, business, isDemo, loading,
      login, demoLogin, register, logout, updateUser, updateBusiness, updateToken
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
