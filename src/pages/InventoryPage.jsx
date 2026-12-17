import React, { useState, useEffect, useCallback, useRef, forwardRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus, Search, Filter, Edit2, Trash2, Package, AlertTriangle,
  X, ChevronDown, UploadCloud, Eye, RefreshCw, Tag
} from 'lucide-react'
import { inventoryService } from '../services/inventoryService'
import { useAuth } from '../context/AuthContext'
import { useNotifications } from '../context/NotificationContext'
import { formatCurrency, formatDate, formatNumber } from '../utils/formatters'
import toast from 'react-hot-toast'

const CATEGORIES = ['All', 'Groceries', 'Electronics', 'Clothing', 'Stationery', 'Pharmacy', 'Hardware', 'Other']

const INITIAL_PRODUCT_FORM = {
  name: '',
  category: 'Groceries',
  description: '',
  purchasePrice: '',
  sellingPrice: '',
  quantity: '',
  minStockThreshold: '',
}

function getApiErrorMessage(err, fallback = 'Failed to save product') {
  const resData = err?.response?.data
  if (resData?.data && typeof resData.data === 'object' && !Array.isArray(resData.data)) {
    const fieldMsgs = Object.entries(resData.data)
      .map(([field, msg]) => `${field}: ${msg}`)
      .join(', ')
    if (fieldMsgs) {
      return resData.message ? `${resData.message} (${fieldMsgs})` : fieldMsgs
    }
  }
  if (resData?.message) return resData.message
  if (err?.code === 'ERR_NETWORK' || !err?.response) {
    return 'Unable to reach the server. Please check your connection and try again.'
  }
  return err?.message || fallback
}

const MOCK_PRODUCTS = [
  { id: 1, name: 'Basmati Rice 5kg', category: 'Groceries', purchasePrice: 320, sellingPrice: 450, quantity: 3, minStockThreshold: 10, description: 'Premium quality basmati rice', dateAdded: '2026-09-15' },
  { id: 2, name: 'Samsung Headphones', category: 'Electronics', purchasePrice: 1800, sellingPrice: 2499, quantity: 18, minStockThreshold: 5, description: 'Wireless over-ear headphones', dateAdded: '2026-10-01' },
  { id: 3, name: 'Notebook Pack (5)', category: 'Stationery', purchasePrice: 80, sellingPrice: 120, quantity: 5, minStockThreshold: 20, description: '200-page ruled notebooks', dateAdded: '2026-10-10' },
  { id: 4, name: 'Olive Oil 1L', category: 'Groceries', purchasePrice: 280, sellingPrice: 380, quantity: 22, minStockThreshold: 8, description: 'Extra virgin olive oil', dateAdded: '2026-10-12' },
  { id: 5, name: 'USB-C Cable 2m', category: 'Electronics', purchasePrice: 120, sellingPrice: 199, quantity: 45, minStockThreshold: 15, description: 'Fast charging USB-C cable', dateAdded: '2026-10-18' },
  { id: 6, name: 'Cotton T-Shirt M', category: 'Clothing', purchasePrice: 200, sellingPrice: 399, quantity: 0, minStockThreshold: 10, description: '100% cotton round neck T-shirt', dateAdded: '2026-10-22' },
  { id: 7, name: 'Paracetamol 500mg', category: 'Pharmacy', purchasePrice: 15, sellingPrice: 25, quantity: 120, minStockThreshold: 50, description: 'Pain relief tablets, strip of 10', dateAdded: '2026-11-01' },
  { id: 8, name: 'Ball Pen Pack (10)', category: 'Stationery', purchasePrice: 40, sellingPrice: 65, quantity: 80, minStockThreshold: 30, description: 'Blue ink ball pens', dateAdded: '2026-11-02' },
]

const MOCK_STATS = {
  totalProducts: 156, totalQuantity: 4280,
  totalInventoryValue: 342800, lowStockCount: 12, outOfStockCount: 8,
}

function getStockStatus(qty, min) {
  if (qty === 0) return { label: 'Out of Stock', className: 'badge-red' }
  if (qty <= min) return { label: 'Low Stock', className: 'badge-orange' }
  return { label: 'In Stock', className: 'badge-green' }
}

const ProductField = forwardRef(function ProductField(
  { label, name, value, onChange, error, type = 'text', placeholder, min, step, disabled },
  ref
) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-400 mb-1">{label}</label>
      <input
        ref={ref}
        type={type}
        value={value ?? ''}
        onChange={e => onChange(name, e.target.value)}
        placeholder={placeholder}
        min={min}
        step={step}
        disabled={disabled}
        className={`input-field text-sm py-2.5 ${error ? 'border-red-500/50' : ''}`}
      />
      {error && <p className="text-red-400 text-xs mt-0.5">{error}</p>}
    </div>
  )
})

function ProductModal({ product, onClose, onSave }) {
  const isEdit = !!product?.id
  const nameInputRef = useRef(null)
  const [form, setForm] = useState(() => (
    product ? { ...INITIAL_PRODUCT_FORM, ...product } : { ...INITIAL_PRODUCT_FORM }
  ))
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [addedCount, setAddedCount] = useState(0)
  const [focusTrigger, setFocusTrigger] = useState(0)

  useEffect(() => {
    setForm(product ? { ...INITIAL_PRODUCT_FORM, ...product } : { ...INITIAL_PRODUCT_FORM })
    setErrors({})
    setSubmitError('')
  }, [product])

  useEffect(() => {
    if (!isEdit) {
      const frameId = requestAnimationFrame(() => {
        nameInputRef.current?.focus()
      })
      return () => cancelAnimationFrame(frameId)
    }
  }, [focusTrigger, isEdit])

  const handleFieldChange = (field, value) => {
    setForm(f => ({ ...f, [field]: value }))
    if (errors[field]) {
      setErrors(e => {
        const next = { ...e }
        delete next[field]
        return next
      })
    }
    if (submitError) setSubmitError('')
  }

  const validate = () => {
    const e = {}
    if (!form.name?.trim()) e.name = 'Required'
    const selling = Number(form.sellingPrice)
    if (form.sellingPrice === '' || form.sellingPrice === null || Number.isNaN(selling) || selling <= 0) {
      e.sellingPrice = 'Must be > 0'
    }
    if (form.purchasePrice !== '' && form.purchasePrice !== null && form.purchasePrice !== undefined) {
      const purchase = Number(form.purchasePrice)
      if (Number.isNaN(purchase) || purchase < 0) e.purchasePrice = 'Must be >= 0'
    }
    const qty = Number(form.quantity)
    if (form.quantity === '' || form.quantity === null || form.quantity === undefined) {
      e.quantity = 'Required'
    } else if (Number.isNaN(qty) || qty < 0) {
      e.quantity = 'Must be >= 0'
    }
    const minStock = Number(form.minStockThreshold)
    if (form.minStockThreshold === '' || form.minStockThreshold === null || form.minStockThreshold === undefined) {
      e.minStockThreshold = 'Required'
    } else if (Number.isNaN(minStock) || minStock < 1) {
      e.minStockThreshold = 'Must be >= 1'
    }
    setErrors(e)
    return !Object.keys(e).length
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (saving) return
    if (!validate()) {
      if (!form.name?.trim()) nameInputRef.current?.focus()
      return
    }
    setSaving(true)
    setSubmitError('')
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        purchasePrice: parseFloat(form.purchasePrice) || 0,
        sellingPrice: parseFloat(form.sellingPrice),
        quantity: parseInt(form.quantity, 10),
        minStockThreshold: parseInt(form.minStockThreshold, 10),
      }
      await onSave(payload, isEdit)
      if (!isEdit) {
        setForm({ ...INITIAL_PRODUCT_FORM })
        setErrors({})
        setSubmitError('')
        setAddedCount(c => c + 1)
        setSaving(false)
        setFocusTrigger(t => t + 1)
      }
    } catch (err) {
      setSubmitError(getApiErrorMessage(err, 'Failed to save product'))
      setSaving(false)
    }
  }

  const handleRequestClose = () => {
    if (saving) return
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && handleRequestClose()}>
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="modal-box p-6 w-full max-w-lg">
        <div className="flex items-start justify-between mb-5">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-bold text-white">{isEdit ? 'Edit Product' : 'Add New Product'}</h2>
              {!isEdit && addedCount > 0 && (
                <span className="badge badge-green">{addedCount} added</span>
              )}
            </div>
            {!isEdit && (
              <p className="text-xs text-gray-400 mt-1">
                Continuous add mode — form clears automatically after each save
              </p>
            )}
          </div>
          <button type="button" onClick={handleRequestClose} disabled={saving} aria-label="Close modal"
            className="w-7 h-7 flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 disabled:opacity-50">
            <X className="w-4 h-4" />
          </button>
        </div>

        {submitError && (
          <div role="alert" className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl px-4 py-2.5 mb-4 text-xs">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="space-y-4">
            <ProductField
              ref={nameInputRef}
              label="Product Name *"
              name="name"
              value={form.name}
              onChange={handleFieldChange}
              error={errors.name}
              placeholder="Enter product name"
              disabled={saving}
            />
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1">Category</label>
              <select
                value={form.category}
                onChange={e => handleFieldChange('category', e.target.value)}
                disabled={saving}
                className="input-field text-sm py-2.5"
              >
                {CATEGORIES.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <ProductField
              label="Description"
              name="description"
              value={form.description}
              onChange={handleFieldChange}
              error={errors.description}
              placeholder="Optional product description"
              disabled={saving}
            />
            <div className="grid grid-cols-2 gap-3">
              <ProductField
                label="Purchase Price (₹)"
                name="purchasePrice"
                type="number"
                min="0"
                step="0.01"
                value={form.purchasePrice}
                onChange={handleFieldChange}
                error={errors.purchasePrice}
                placeholder="0.00"
                disabled={saving}
              />
              <ProductField
                label="Selling Price (₹) *"
                name="sellingPrice"
                type="number"
                min="0.01"
                step="0.01"
                value={form.sellingPrice}
                onChange={handleFieldChange}
                error={errors.sellingPrice}
                placeholder="0.00"
                disabled={saving}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <ProductField
                label="Current Quantity *"
                name="quantity"
                type="number"
                min="0"
                step="1"
                value={form.quantity}
                onChange={handleFieldChange}
                error={errors.quantity}
                placeholder="0"
                disabled={saving}
              />
              <ProductField
                label="Min Stock Level *"
                name="minStockThreshold"
                type="number"
                min="1"
                step="1"
                value={form.minStockThreshold}
                onChange={handleFieldChange}
                error={errors.minStockThreshold}
                placeholder="5"
                disabled={saving}
              />
            </div>
          </div>
          <div className="flex gap-3 mt-6">
            <button type="button" onClick={handleRequestClose} disabled={saving} className="btn-secondary flex-1 disabled:opacity-50">
              {isEdit ? 'Cancel' : 'Done'}
            </button>
            <button type="submit" disabled={saving} className="btn-primary flex-1 flex items-center justify-center gap-2 disabled:opacity-60">
              {saving ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving…</> : (isEdit ? 'Update Product' : 'Save Product')}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  )
}

const EMPTY_STATS = {
  totalProducts: 0, totalQuantity: 0,
  totalInventoryValue: 0, lowStockCount: 0, outOfStockCount: 0,
}

export default function InventoryPage() {
  const { isDemo } = useAuth()
  const { refreshNotifications } = useNotifications()
  const [products, setProducts] = useState(() => (isDemo ? MOCK_PRODUCTS : []))
  const [stats, setStats] = useState(() => (isDemo ? MOCK_STATS : EMPTY_STATS))
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [sortBy, setSortBy] = useState('name')
  const [showModal, setShowModal] = useState(false)
  const [editProduct, setEditProduct] = useState(null)

  const loadProducts = useCallback(async () => {
    if (isDemo) {
      setProducts(MOCK_PRODUCTS)
      setStats(MOCK_STATS)
      setLoadError('')
      return
    }
    setLoading(true)
    setLoadError('')
    try {
      const [data, statsData] = await Promise.all([
        inventoryService.getAll({ search, category: category === 'All' ? '' : category, sortBy }),
        inventoryService.getStats(),
      ])
      setProducts(Array.isArray(data) ? data : [])
      if (statsData && typeof statsData === 'object') {
        setStats(statsData)
      }
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Failed to load inventory')
      setLoadError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }, [isDemo, search, category, sortBy])

  useEffect(() => { loadProducts() }, [loadProducts])

  const filtered = products.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase())
    const matchCat = category === 'All' || p.category === category
    return matchSearch && matchCat
  })

  const refreshStats = useCallback(() => {
    if (isDemo) return
    inventoryService.getStats()
      .then(statsData => {
        if (statsData && typeof statsData === 'object') {
          setStats(statsData)
        }
      })
      .catch(() => {})
  }, [isDemo])

  const handleSave = async (payload, isEdit) => {
    if (isDemo) {
      if (isEdit) {
        setProducts(prev => prev.map(p => p.id === payload.id ? payload : p))
        toast.success('Product updated (Demo)')
        setShowModal(false)
        setEditProduct(null)
      } else {
        const created = { ...payload, id: Date.now(), dateAdded: new Date().toISOString() }
        setProducts(prev => [created, ...prev])
        toast.success(`"${created.name}" added (Demo)`)
      }
      return
    }
    try {
      if (isEdit) {
        const updated = await inventoryService.update(payload.id, payload)
        const savedProduct = updated && updated.id ? updated : payload
        setProducts(prev => prev.map(p => p.id === payload.id ? savedProduct : p))
        toast.success('Product updated')
        setShowModal(false)
        setEditProduct(null)
      } else {
        const created = await inventoryService.create(payload)
        if (!created || !created.id) {
          throw new Error('Unexpected response from server while creating product')
        }
        setProducts(prev => [created, ...prev])
        toast.success(`"${created.name}" added`)
      }
      refreshStats()
      refreshNotifications()
    } catch (err) {
      const message = getApiErrorMessage(err, 'Failed to save product')
      toast.error(message)
      throw err
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this product?')) return
    if (isDemo) {
      setProducts(prev => prev.filter(p => p.id !== id))
      toast.success('Product deleted (Demo)')
      return
    }
    try {
      await inventoryService.delete(id)
      setProducts(prev => prev.filter(p => p.id !== id))
      toast.success('Product deleted')
      refreshStats()
      refreshNotifications()
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete product'))
    }
  }

  const statCards = [
    { label: 'Total Products', value: stats.totalProducts, color: 'text-indigo-400', bg: 'bg-indigo-500/10' },
    { label: 'Total Stock Units', value: formatNumber(stats.totalQuantity), color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
    { label: 'Inventory Value', value: formatCurrency(stats.totalInventoryValue), color: 'text-purple-400', bg: 'bg-purple-500/10' },
    { label: 'Low Stock', value: stats.lowStockCount, color: 'text-orange-400', bg: 'bg-orange-500/10' },
    { label: 'Out of Stock', value: stats.outOfStockCount, color: 'text-red-400', bg: 'bg-red-500/10' },
  ]

  return (
    <div className="page-wrapper">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="section-title">Inventory</h1>
          <p className="section-subtitle">Manage your products and stock levels</p>
        </div>
        <button onClick={() => { setEditProduct(null); setShowModal(true) }} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      {/* Stats */}
      {loadError && (
        <div role="alert" className="flex items-center justify-between gap-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl px-4 py-3 text-sm">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{loadError}</span>
          </div>
          <button onClick={loadProducts} className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {statCards.map((s, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
            className="glass-card p-4">
            <p className="text-xs text-gray-500 font-medium">{s.label}</p>
            <p className={`text-xl font-bold mt-1 ${s.color}`}>{s.value}</p>
          </motion.div>
        ))}
      </div>

      {/* Filters */}
      <div className="glass-card p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search products…"
            className="input-field pl-10 py-2.5 text-sm" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {CATEGORIES.map(c => (
            <button key={c} onClick={() => setCategory(c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all
                ${category === c ? 'bg-indigo-500 text-white' : 'bg-white/5 text-gray-400 hover:bg-white/10'}`}>
              {c}
            </button>
          ))}
        </div>
        <select value={sortBy} onChange={e => setSortBy(e.target.value)}
          className="bg-white/5 border border-white/10 text-gray-300 rounded-lg px-3 py-2.5 text-xs focus:outline-none">
          <option value="name">Sort: Name</option>
          <option value="price_asc">Price: Low → High</option>
          <option value="price_desc">Price: High → Low</option>
          <option value="quantity_asc">Qty: Low → High</option>
          <option value="date_desc">Newest First</option>
        </select>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10">
                <th className="text-left px-5 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Product</th>
                <th className="text-left px-4 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Category</th>
                <th className="text-right px-4 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Purchase</th>
                <th className="text-right px-4 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Selling</th>
                <th className="text-right px-4 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Stock</th>
                <th className="text-center px-4 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="text-center px-4 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="py-16 text-center text-gray-500">
                  <Package className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p>No products found</p>
                </td></tr>
              ) : filtered.map((p) => {
                const status = getStockStatus(p.quantity, p.minStockThreshold)
                const margin = p.purchasePrice ? (((p.sellingPrice - p.purchasePrice) / p.purchasePrice) * 100).toFixed(0) : null
                return (
                  <motion.tr key={p.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="hover:bg-white/3 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-indigo-500/10 flex items-center justify-center flex-shrink-0">
                          <Tag className="w-4 h-4 text-indigo-400" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-white">{p.name}</p>
                          <p className="text-xs text-gray-500">Added {formatDate(p.dateAdded)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="badge badge-blue text-xs">{p.category}</span>
                    </td>
                    <td className="px-4 py-4 text-right text-sm text-gray-400">{formatCurrency(p.purchasePrice)}</td>
                    <td className="px-4 py-4 text-right">
                      <div>
                        <p className="text-sm font-semibold text-white">{formatCurrency(p.sellingPrice)}</p>
                        {margin && <p className="text-xs text-emerald-400">{margin}% margin</p>}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div>
                        <p className="text-sm font-bold text-white">{p.quantity}</p>
                        <p className="text-xs text-gray-500">min {p.minStockThreshold}</p>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-center">
                      <span className={`badge ${status.className}`}>{status.label}</span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => { setEditProduct(p); setShowModal(true) }}
                          className="w-7 h-7 bg-indigo-500/10 hover:bg-indigo-500/20 rounded-lg flex items-center justify-center text-indigo-400 transition-colors">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => handleDelete(p.id)}
                          className="w-7 h-7 bg-red-500/10 hover:bg-red-500/20 rounded-lg flex items-center justify-center text-red-400 transition-colors">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <ProductModal
            product={editProduct}
            onClose={() => { setShowModal(false); setEditProduct(null) }}
            onSave={handleSave}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
