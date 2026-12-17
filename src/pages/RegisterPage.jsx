import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Eye, EyeOff, Zap, AlertCircle, Building2, User, Mail, Phone, Lock, CheckCircle, PlayCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

const CATEGORIES = [
  'Grocery Store', 'Stationery Shop', 'Clothing Store',
  'Electronics Shop', 'Pharmacy', 'Restaurant', 'Hardware Store', 'Other'
]

export default function RegisterPage() {
  const [form, setForm] = useState({
    businessName: '', ownerName: '', email: '', phone: '',
    businessCategory: '', password: '', confirmPassword: ''
  })
  const [showPass, setShowPass] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const { register, demoLogin } = useAuth()
  const navigate = useNavigate()

  const handleDemoLogin = () => {
    demoLogin()
    toast.success('Entered Demo Mode!')
    navigate('/dashboard')
  }

  const validate = () => {
    const e = {}
    if (!form.businessName.trim()) e.businessName = 'Business name required'
    if (!form.ownerName.trim()) e.ownerName = 'Owner name required'
    if (!form.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) e.email = 'Valid email required'
    if (!form.phone.match(/^\+?[\d\s-]{10,}$/)) e.phone = 'Valid phone required'
    if (!form.businessCategory) e.businessCategory = 'Select a category'
    if (form.password.length < 8) e.password = 'Minimum 8 characters'
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      await register(form)
      toast.success('Account created! Please sign in.')
      navigate('/login')
    } catch (err) {
      const msg = err.response?.data?.message
        || (!err.response || err.code === 'ERR_NETWORK'
          ? 'Unable to connect to the backend server. Please try again shortly.'
          : err.message || 'Registration failed. Please try again.')
      setErrors({ general: msg })
    } finally {
      setLoading(false)
    }
  }

  const Field = ({ name, label, type = 'text', icon: Icon, placeholder, extra }) => (
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-1.5">{label}</label>
      <div className="relative">
        {Icon && <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />}
        <input
          type={type}
          value={form[name]}
          onChange={e => setForm(f => ({ ...f, [name]: e.target.value }))}
          placeholder={placeholder}
          className={`input-field ${Icon ? 'pl-10' : ''} ${extra || ''} ${errors[name] ? 'border-red-500/50' : ''}`}
        />
      </div>
      {errors[name] && <p className="text-red-400 text-xs mt-1">{errors[name]}</p>}
    </div>
  )

  return (
    <div className="min-h-screen bg-dashboard flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg"
      >
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl
                          bg-gradient-to-br from-indigo-500 to-purple-600 shadow-glow-purple mb-3">
            <Zap className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Create your account</h1>
          <p className="text-gray-400 mt-1 text-sm">Set up BizFlow Cloud for your business</p>
        </div>

        <div className="glass-card p-8">
          {errors.general && (
            <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-400
                            rounded-xl px-4 py-3 mb-5 text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {errors.general}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Field name="ownerName" label="Owner Name" icon={User} placeholder="John Doe" />
              <Field name="phone" label="Phone Number" icon={Phone} placeholder="+91 98765 43210" />
            </div>

            <Field name="businessName" label="Business Name" icon={Building2} placeholder="My Shop Name" />
            <Field name="email" label="Email Address" type="email" icon={Mail} placeholder="owner@business.com" />

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Business Category</label>
              <select
                value={form.businessCategory}
                onChange={e => setForm(f => ({ ...f, businessCategory: e.target.value }))}
                className={`input-field ${errors.businessCategory ? 'border-red-500/50' : ''}`}
              >
                <option value="" disabled>Select business type…</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              {errors.businessCategory && <p className="text-red-400 text-xs mt-1">{errors.businessCategory}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  type={showPass ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder="Min 8 characters"
                  className={`input-field pl-10 pr-10 ${errors.password ? 'border-red-500/50' : ''}`}
                />
                <button type="button" onClick={() => setShowPass(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="text-red-400 text-xs mt-1">{errors.password}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Confirm Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  type={showConfirm ? 'text' : 'password'}
                  value={form.confirmPassword}
                  onChange={e => setForm(f => ({ ...f, confirmPassword: e.target.value }))}
                  placeholder="Repeat password"
                  className={`input-field pl-10 pr-10 ${errors.confirmPassword ? 'border-red-500/50' : ''}`}
                />
                <button type="button" onClick={() => setShowConfirm(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.confirmPassword && <p className="text-red-400 text-xs mt-1">{errors.confirmPassword}</p>}
              {form.password && form.confirmPassword && form.password === form.confirmPassword && (
                <p className="text-emerald-400 text-xs mt-1 flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" /> Passwords match
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3 mt-2"
            >
              {loading ? (
                <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Creating account…</>
              ) : (
                'Create Account'
              )}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-indigo-400 hover:text-indigo-300 font-medium">Sign in</Link>
          </p>
          <div className="mt-4 pt-4 border-t border-white/8 text-center">
            <p className="text-xs text-gray-500 mb-2">Just want to explore?</p>
            <button onClick={handleDemoLogin}
              className="text-sm text-cyan-400 hover:text-cyan-300 flex items-center gap-1.5 mx-auto">
              <PlayCircle className="w-4 h-4" /> Launch Demo Dashboard
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
