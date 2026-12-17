import React, { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Search, Edit2, Trash2, Users, User, Phone, Mail, MapPin, X, Eye, ShoppingBag } from 'lucide-react'
import { customerService } from '../services/customerService'
import { useAuth } from '../context/AuthContext'
import { formatCurrency, formatDate, getInitials } from '../utils/formatters'
import toast from 'react-hot-toast'

const MOCK_CUSTOMERS = [
  { id: 1, name: 'Rajesh Kumar', phone: '9876543210', email: 'rajesh@email.com', address: '12, MG Road, Bengaluru', registrationDate: '2026-08-01', totalPurchases: 12400, purchaseCount: 8 },
  { id: 2, name: 'Priya Sharma', phone: '9765432109', email: 'priya@gmail.com', address: '45, Nehru St, Mumbai', registrationDate: '2026-07-15', totalPurchases: 8750, purchaseCount: 5 },
  { id: 3, name: 'Anita Patel', phone: '9654321098', email: 'anita@email.com', address: '8, Gandhi Nagar, Ahmedabad', registrationDate: '2026-09-20', totalPurchases: 21000, purchaseCount: 14 },
  { id: 4, name: 'Mohammad Ali', phone: '9543210987', email: 'mali@email.com', address: '33, Park Ave, Hyderabad', registrationDate: '2026-10-05', totalPurchases: 5300, purchaseCount: 3 },
  { id: 5, name: 'Sunita Verma', phone: '9432109876', email: 'sverma@email.com', address: '77, Civil Lines, Delhi', registrationDate: '2026-06-10', totalPurchases: 34200, purchaseCount: 22 },
]

const AVATAR_COLORS = [
  'from-indigo-500 to-purple-600',
  'from-cyan-500 to-teal-600',
  'from-orange-500 to-amber-600',
  'from-pink-500 to-rose-600',
  'from-violet-500 to-purple-700',
]

function CustomerModal({ customer, onClose, onSave }) {
  const isEdit = !!customer?.id
  const [form, setForm] = useState({
    name: '', phone: '', email: '', address: '', ...customer
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const validate = () => {
    const e = {}
    if (!form.name?.trim()) e.name = 'Required'
    if (!form.phone?.match(/^\+?[\d\s-]{10,}$/)) e.phone = 'Valid phone required'
    if (form.email && !form.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) e.email = 'Valid email'
    setErrors(e)
    return !Object.keys(e).length
  }

  const handleSave = async () => {
    if (!validate()) return
    setSaving(true)
    try { await onSave(form, isEdit) }
    finally { setSaving(false) }
  }

  const F = ({ label, name, type = 'text', placeholder, icon: Icon }) => (
    <div>
      <label className="block text-xs font-medium text-gray-400 mb-1">{label}</label>
      <div className="relative">
        {Icon && <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />}
        <input type={type} value={form[name] ?? ''}
          onChange={e => setForm(f => ({ ...f, [name]: e.target.value }))}
          placeholder={placeholder}
          className={`input-field text-sm py-2.5 ${Icon ? 'pl-9' : ''} ${errors[name] ? 'border-red-500/50' : ''}`} />
      </div>
      {errors[name] && <p className="text-red-400 text-xs mt-0.5">{errors[name]}</p>}
    </div>
  )

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="modal-box p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold text-white">{isEdit ? 'Edit Customer' : 'Add Customer'}</h2>
          <button onClick={onClose} className="w-7 h-7 bg-white/5 hover:bg-white/10 rounded-lg flex items-center justify-center text-gray-400"><X className="w-4 h-4" /></button>
        </div>
        <div className="space-y-4">
          <F label="Full Name *" name="name" placeholder="Customer name" icon={User} />
          <F label="Phone *" name="phone" placeholder="+91 98765 43210" icon={Phone} />
          <F label="Email" name="email" type="email" placeholder="customer@email.com" icon={Mail} />
          <F label="Address" name="address" placeholder="Street, City" icon={MapPin} />
        </div>
        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary flex-1 flex items-center justify-center gap-2">
            {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : null}
            {isEdit ? 'Update' : 'Add Customer'}
          </button>
        </div>
      </motion.div>
    </div>
  )
}

export default function CustomersPage() {
  const { isDemo } = useAuth()
  const [customers, setCustomers] = useState(() => (isDemo ? MOCK_CUSTOMERS : []))
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editCustomer, setEditCustomer] = useState(null)
  const [viewCustomer, setViewCustomer] = useState(null)

  const loadCustomers = useCallback(async () => {
    if (isDemo) {
      setCustomers(MOCK_CUSTOMERS)
      return
    }
    setLoading(true)
    try {
      const data = await customerService.getAll({ search: search || undefined })
      setCustomers(Array.isArray(data) ? data : [])
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load customers')
    } finally {
      setLoading(false)
    }
  }, [isDemo, search])

  useEffect(() => { loadCustomers() }, [loadCustomers])

  const filtered = customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.phone.includes(search) ||
    c.email?.toLowerCase().includes(search.toLowerCase())
  )

  const handleSave = async (data, isEdit) => {
    if (isDemo) {
      if (isEdit) {
        setCustomers(prev => prev.map(c => c.id === data.id ? { ...c, ...data } : c))
        toast.success('Customer updated (Demo)')
      } else {
        const created = { ...data, id: Date.now(), registrationDate: new Date().toISOString(), totalPurchases: 0, purchaseCount: 0 }
        setCustomers(prev => [created, ...prev])
        toast.success('Customer added (Demo)')
      }
      setShowModal(false)
      setEditCustomer(null)
      return
    }
    try {
      if (isEdit) {
        const updated = await customerService.update(data.id, data)
        setCustomers(prev => prev.map(c => c.id === data.id ? (updated || { ...c, ...data }) : c))
        toast.success('Customer updated')
      } else {
        const created = await customerService.create(data)
        setCustomers(prev => [created, ...prev])
        toast.success('Customer added')
      }
      setShowModal(false)
      setEditCustomer(null)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save customer')
      throw err
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this customer?')) return
    if (isDemo) {
      setCustomers(prev => prev.filter(c => c.id !== id))
      toast.success('Customer deleted (Demo)')
      return
    }
    try {
      await customerService.delete(id)
      setCustomers(prev => prev.filter(c => c.id !== id))
      toast.success('Customer deleted')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete customer')
    }
  }

  const totalRevenue = customers.reduce((a, c) => a + (c.totalPurchases || 0), 0)
  const topCustomer = customers.reduce((a, c) => (c.totalPurchases || 0) > (a.totalPurchases || 0) ? c : a, customers[0] || {})

  const statsRow = [
    { label: 'Total Customers', value: customers.length, color: 'text-pink-400' },
    { label: 'Total Revenue', value: formatCurrency(totalRevenue), color: 'text-emerald-400' },
    { label: 'Top Customer', value: topCustomer?.name || '—', color: 'text-indigo-400' },
    { label: 'Avg Spend', value: formatCurrency(totalRevenue / (customers.length || 1)), color: 'text-cyan-400' },
  ]

  return (
    <div className="page-wrapper">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="section-title">Customers</h1>
          <p className="section-subtitle">Manage your customer relationships</p>
        </div>
        <button onClick={() => { setEditCustomer(null); setShowModal(true) }} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Customer
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {statsRow.map((s, i) => (
          <div key={i} className="glass-card p-4">
            <p className="text-xs text-gray-500 font-medium">{s.label}</p>
            <p className={`text-xl font-bold mt-1 truncate ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="glass-card p-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search customers…"
            className="input-field pl-10 py-2.5 text-sm" />
        </div>
      </div>

      {/* Customer cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((c, i) => (
          <motion.div key={c.id}
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="glass-card p-5 hover:border-white/20 transition-all duration-300">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${AVATAR_COLORS[i % AVATAR_COLORS.length]}
                                flex items-center justify-center text-lg font-bold text-white`}>
                  {getInitials(c.name)}
                </div>
                <div>
                  <p className="font-semibold text-white">{c.name}</p>
                  <p className="text-xs text-gray-500">Since {formatDate(c.registrationDate)}</p>
                </div>
              </div>
              <div className="flex gap-1">
                <button onClick={() => setViewCustomer(c)} className="w-7 h-7 bg-indigo-500/10 hover:bg-indigo-500/20 rounded-lg flex items-center justify-center text-indigo-400">
                  <Eye className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => { setEditCustomer(c); setShowModal(true) }} className="w-7 h-7 bg-cyan-500/10 hover:bg-cyan-500/20 rounded-lg flex items-center justify-center text-cyan-400">
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => handleDelete(c.id)} className="w-7 h-7 bg-red-500/10 hover:bg-red-500/20 rounded-lg flex items-center justify-center text-red-400">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <Phone className="w-3.5 h-3.5 text-gray-500" />
                <span className="text-gray-300">{c.phone}</span>
              </div>
              {c.email && (
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="w-3.5 h-3.5 text-gray-500" />
                  <span className="text-gray-300 truncate">{c.email}</span>
                </div>
              )}
              {c.address && (
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="w-3.5 h-3.5 text-gray-500" />
                  <span className="text-gray-400 truncate">{c.address}</span>
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-4 pt-4 border-t border-white/8">
              <div className="flex-1 text-center">
                <p className="text-lg font-bold text-indigo-400">{c.purchaseCount || 0}</p>
                <p className="text-xs text-gray-500">Orders</p>
              </div>
              <div className="flex-1 text-center border-l border-white/8">
                <p className="text-lg font-bold text-emerald-400">{formatCurrency(c.totalPurchases || 0)}</p>
                <p className="text-xs text-gray-500">Total Spend</p>
              </div>
            </div>
          </motion.div>
        ))}

        {filtered.length === 0 && (
          <div className="col-span-3 py-16 text-center text-gray-500">
            <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No customers found</p>
          </div>
        )}
      </div>

      {/* Customer detail modal */}
      <AnimatePresence>
        {viewCustomer && (
          <div className="modal-overlay" onClick={() => setViewCustomer(null)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
              onClick={e => e.stopPropagation()} className="modal-box p-6 max-w-md">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-bold text-white">Customer Profile</h2>
                <button onClick={() => setViewCustomer(null)} className="w-7 h-7 bg-white/5 hover:bg-white/10 rounded-lg flex items-center justify-center text-gray-400"><X className="w-4 h-4" /></button>
              </div>
              <div className="flex items-center gap-4 mb-6">
                <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-2xl font-bold text-white`}>
                  {getInitials(viewCustomer.name)}
                </div>
                <div>
                  <p className="text-xl font-bold text-white">{viewCustomer.name}</p>
                  <p className="text-gray-500 text-sm">Customer since {formatDate(viewCustomer.registrationDate)}</p>
                </div>
              </div>
              <div className="space-y-3 mb-5">
                {[
                  { icon: Phone, label: 'Phone', value: viewCustomer.phone },
                  { icon: Mail, label: 'Email', value: viewCustomer.email },
                  { icon: MapPin, label: 'Address', value: viewCustomer.address },
                ].map(({ icon: Icon, label, value }) => value && (
                  <div key={label} className="flex items-center gap-3 px-4 py-3 bg-white/5 rounded-xl">
                    <Icon className="w-4 h-4 text-gray-500" />
                    <div>
                      <p className="text-xs text-gray-500">{label}</p>
                      <p className="text-sm text-white">{value}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-4 text-center">
                  <ShoppingBag className="w-5 h-5 text-indigo-400 mx-auto mb-1" />
                  <p className="text-xl font-bold text-indigo-400">{viewCustomer.purchaseCount || 0}</p>
                  <p className="text-xs text-gray-500">Total Orders</p>
                </div>
                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 text-center">
                  <p className="text-xs text-gray-500 mb-1">Total Spent</p>
                  <p className="text-lg font-bold text-emerald-400">{formatCurrency(viewCustomer.totalPurchases || 0)}</p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showModal && (
          <CustomerModal
            customer={editCustomer}
            onClose={() => { setShowModal(false); setEditCustomer(null) }}
            onSave={handleSave}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
