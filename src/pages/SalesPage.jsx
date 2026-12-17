import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus, Search, X, ShoppingCart, User, Trash2, FileText,
  CheckCircle, Package, ChevronDown, Calendar, Filter, Download
} from 'lucide-react'
import { salesService } from '../services/salesService'
import { inventoryService } from '../services/inventoryService'
import { customerService } from '../services/customerService'
import { useAuth } from '../context/AuthContext'
import { useNotifications } from '../context/NotificationContext'
import { formatCurrency, formatDateTime, generateInvoiceNumber } from '../utils/formatters'
import toast from 'react-hot-toast'
import jsPDF from 'jspdf'
import 'jspdf-autotable'

const MOCK_PRODUCTS = [
  { id: 1, name: 'Basmati Rice 5kg', sellingPrice: 450, quantity: 45, category: 'Groceries' },
  { id: 2, name: 'Samsung Headphones', sellingPrice: 2499, quantity: 18, category: 'Electronics' },
  { id: 3, name: 'Notebook Pack (5)', sellingPrice: 120, quantity: 80, category: 'Stationery' },
  { id: 4, name: 'Olive Oil 1L', sellingPrice: 380, quantity: 22, category: 'Groceries' },
  { id: 5, name: 'USB-C Cable 2m', sellingPrice: 199, quantity: 45, category: 'Electronics' },
]

const MOCK_CUSTOMERS = [
  { id: 1, name: 'Rajesh Kumar', phone: '9876543210', email: 'rajesh@email.com' },
  { id: 2, name: 'Priya Sharma', phone: '9765432109', email: 'priya@email.com' },
  { id: 3, name: 'Anita Patel', phone: '9654321098', email: 'anita@email.com' },
]

const MOCK_SALES = [
  { id: 1, invoiceNumber: 'INV-2611-8432', customerName: 'Rajesh Kumar', totalAmount: 2340, discount: 0, finalAmount: 2340, saleDate: '2026-11-06T18:22:00', itemCount: 4, status: 'COMPLETED' },
  { id: 2, invoiceNumber: 'INV-2611-7821', customerName: 'Priya Sharma', totalAmount: 1280, discount: 50, finalAmount: 1230, saleDate: '2026-11-06T17:45:00', itemCount: 2, status: 'COMPLETED' },
  { id: 3, invoiceNumber: 'INV-2611-7654', customerName: 'Walk-in Customer', totalAmount: 890, discount: 0, finalAmount: 890, saleDate: '2026-11-06T16:30:00', itemCount: 3, status: 'COMPLETED' },
  { id: 4, invoiceNumber: 'INV-2611-7123', customerName: 'Anita Patel', totalAmount: 4560, discount: 200, finalAmount: 4360, saleDate: '2026-11-06T15:10:00', itemCount: 7, status: 'COMPLETED' },
  { id: 5, invoiceNumber: 'INV-2611-6789', customerName: 'Mohammad Ali', totalAmount: 1670, discount: 0, finalAmount: 1670, saleDate: '2026-11-05T14:05:00', itemCount: 5, status: 'COMPLETED' },
]

function generatePDF(sale, items, businessName = 'BizFlow Store') {
  const doc = new jsPDF()
  doc.setFillColor(8, 14, 36)
  doc.rect(0, 0, 210, 297, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(22)
  doc.setFont('helvetica', 'bold')
  doc.text('INVOICE', 14, 25)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(180, 180, 200)
  doc.text(businessName, 14, 33)
  doc.text(`Invoice #: ${sale.invoiceNumber}`, 14, 40)
  doc.text(`Date: ${new Date(sale.saleDate).toLocaleString('en-IN')}`, 14, 47)
  doc.text(`Customer: ${sale.customerName}`, 14, 54)
  doc.autoTable({
    startY: 65,
    head: [['Product', 'Qty', 'Unit Price', 'Total']],
    body: items.map(i => [i.productName, i.quantity, `₹${i.unitPrice}`, `₹${i.quantity * i.unitPrice}`]),
    styles: { fillColor: [15, 22, 41], textColor: [226, 232, 240], lineColor: [255, 255, 255, 20] },
    headStyles: { fillColor: [99, 102, 241], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [20, 30, 55] },
  })
  const finalY = doc.lastAutoTable.finalY + 10
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(11)
  doc.text(`Subtotal: ₹${sale.totalAmount}`, 140, finalY)
  if (sale.discount > 0) {
    doc.setTextColor(16, 185, 129)
    doc.text(`Discount: -₹${sale.discount}`, 140, finalY + 8)
  }
  doc.setTextColor(99, 102, 241)
  doc.setFont('helvetica', 'bold')
  doc.text(`Total: ₹${sale.finalAmount}`, 140, finalY + 16)
  doc.setTextColor(100, 100, 120)
  doc.setFontSize(8)
  doc.text('Thank you for your business! — BizFlow Cloud', 14, 285)
  doc.save(`${sale.invoiceNumber}.pdf`)
}

function NewSaleModal({ onClose, onSuccess, isDemo }) {
  const [products, setProducts] = useState(() => (isDemo ? MOCK_PRODUCTS : []))
  const [customers, setCustomers] = useState(() => (isDemo ? MOCK_CUSTOMERS : []))
  const [cart, setCart] = useState([])
  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const [discount, setDiscount] = useState(0)
  const [productSearch, setProductSearch] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (isDemo) return
    Promise.all([inventoryService.getAll(), customerService.getAll()])
      .then(([p, c]) => {
        setProducts(Array.isArray(p) ? p : [])
        setCustomers(Array.isArray(c) ? c : [])
      })
      .catch(err => {
        toast.error(err.response?.data?.message || 'Failed to load products or customers')
      })
  }, [isDemo])

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(productSearch.toLowerCase())
  )

  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(i => i.productId === product.id)
      if (existing) return prev.map(i => i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i)
      return [...prev, { productId: product.id, productName: product.name, unitPrice: product.sellingPrice, quantity: 1, maxQty: product.quantity }]
    })
  }

  const updateQty = (productId, qty) => {
    if (qty <= 0) removeFromCart(productId)
    else setCart(prev => prev.map(i => i.productId === productId ? { ...i, quantity: qty } : i))
  }

  const removeFromCart = (productId) => setCart(prev => prev.filter(i => i.productId !== productId))

  const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0)
  const finalAmount = Math.max(0, subtotal - Number(discount))

  const handleComplete = async () => {
    if (!cart.length) { toast.error('Add at least one product'); return }
    setSaving(true)
    const saleData = {
      customerId: selectedCustomer?.id || null,
      customerName: selectedCustomer?.name || 'Walk-in Customer',
      items: cart.map(i => ({ productId: i.productId, productName: i.productName, quantity: i.quantity, unitPrice: i.unitPrice })),
      totalAmount: subtotal,
      discount: Number(discount) || 0,
      finalAmount,
      invoiceNumber: generateInvoiceNumber(),
      saleDate: new Date().toISOString(),
    }
    if (isDemo) {
      toast.success('Sale completed! (Demo)')
      onSuccess(saleData)
      setSaving(false)
      return
    }
    try {
      const created = await salesService.create(saleData)
      toast.success('Sale completed!')
      onSuccess(created || saleData)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to complete sale')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="modal-box p-0 w-full max-w-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-orange-400" /> New Sale
          </h2>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 text-gray-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-5 gap-5 max-h-[75vh] overflow-y-auto">
          {/* Product list */}
          <div className="col-span-3 space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input value={productSearch} onChange={e => setProductSearch(e.target.value)}
                placeholder="Search products…"
                className="input-field pl-10 text-sm py-2.5" />
            </div>
            <div className="space-y-1 max-h-60 overflow-y-auto">
              {filteredProducts.map(p => (
                <div key={p.id} onClick={() => addToCart(p)}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-white/8 cursor-pointer transition-colors border border-white/5">
                  <div>
                    <p className="text-sm font-medium text-white">{p.name}</p>
                    <p className="text-xs text-gray-500">{p.category} · {p.quantity} in stock</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-indigo-400">{formatCurrency(p.sellingPrice)}</p>
                    <button className="text-xs text-emerald-400">+ Add</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Cart / summary */}
          <div className="col-span-2 flex flex-col gap-4">
            {/* Customer */}
            <div>
              <p className="text-xs font-medium text-gray-400 mb-1.5">Customer (optional)</p>
              <select
                value={selectedCustomer?.id || ''}
                onChange={e => setSelectedCustomer(customers.find(c => c.id === Number(e.target.value)) || null)}
                className="input-field text-sm py-2.5">
                <option value="">Walk-in Customer</option>
                {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>

            {/* Cart items */}
            <div className="flex-1">
              <p className="text-xs font-medium text-gray-400 mb-1.5">Cart ({cart.length} items)</p>
              {cart.length === 0 ? (
                <div className="text-center py-8 text-gray-600 text-xs">
                  <ShoppingCart className="w-8 h-8 mx-auto mb-1 opacity-30" />
                  No items added
                </div>
              ) : (
                <div className="space-y-2 max-h-44 overflow-y-auto">
                  {cart.map(item => (
                    <div key={item.productId} className="flex items-center gap-2 px-3 py-2 bg-white/5 rounded-lg">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-white truncate">{item.productName}</p>
                        <p className="text-xs text-gray-500">{formatCurrency(item.unitPrice)} × {item.quantity}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button onClick={() => updateQty(item.productId, item.quantity - 1)}
                          className="w-5 h-5 bg-white/10 rounded text-xs text-white hover:bg-white/20">-</button>
                        <span className="text-xs text-white w-6 text-center">{item.quantity}</span>
                        <button onClick={() => updateQty(item.productId, item.quantity + 1)}
                          disabled={item.quantity >= item.maxQty}
                          className="w-5 h-5 bg-white/10 rounded text-xs text-white hover:bg-white/20 disabled:opacity-30">+</button>
                      </div>
                      <button onClick={() => removeFromCart(item.productId)} className="text-red-400 hover:text-red-300">
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Totals */}
            <div className="space-y-2 border-t border-white/10 pt-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Subtotal</span>
                <span className="text-white">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-gray-400">Discount (₹)</span>
                <input type="number" value={discount} onChange={e => setDiscount(e.target.value)}
                  min="0" max={subtotal}
                  className="w-24 bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-sm text-white text-right focus:outline-none focus:border-indigo-500/50" />
              </div>
              <div className="flex justify-between text-base font-bold">
                <span className="text-white">Total</span>
                <span className="text-indigo-400">{formatCurrency(finalAmount)}</span>
              </div>
            </div>

            <button onClick={handleComplete} disabled={!cart.length || saving}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3 disabled:opacity-50">
              {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <CheckCircle className="w-4 h-4" />}
              {saving ? 'Processing…' : 'Complete Sale'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

export default function SalesPage() {
  const { isDemo, business } = useAuth()
  const { refreshNotifications } = useNotifications()
  const [sales, setSales] = useState(() => (isDemo ? MOCK_SALES : []))
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [dateFilter, setDateFilter] = useState('all')

  const loadSales = React.useCallback(async () => {
    if (isDemo) {
      setSales(MOCK_SALES)
      return
    }
    setLoading(true)
    try {
      const data = await salesService.getAll({ search: search || undefined, period: dateFilter })
      setSales(Array.isArray(data) ? data : [])
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load sales')
    } finally {
      setLoading(false)
    }
  }, [isDemo, search, dateFilter])

  useEffect(() => { loadSales() }, [loadSales])

  const handleSaleSuccess = (saleData) => {
    const newSale = saleData?.id ? saleData : {
      id: Date.now(),
      ...saleData,
      status: 'COMPLETED',
      itemCount: saleData.items?.length || 0,
    }
    setSales(prev => [newSale, ...prev])
    setShowModal(false)
    if (!isDemo) refreshNotifications()
  }

  const filtered = sales.filter(s =>
    s.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
    s.customerName.toLowerCase().includes(search.toLowerCase())
  )

  const todayTotal = sales.filter(s => new Date(s.saleDate).toDateString() === new Date().toDateString())
    .reduce((a, s) => a + s.finalAmount, 0)

  const statsRow = [
    { label: 'Total Sales', value: sales.length, color: 'text-indigo-400' },
    { label: "Today's Revenue", value: formatCurrency(todayTotal), color: 'text-emerald-400' },
    { label: 'Total Revenue', value: formatCurrency(sales.reduce((a, s) => a + s.finalAmount, 0)), color: 'text-purple-400' },
    { label: 'Avg Order Value', value: formatCurrency(sales.reduce((a, s) => a + s.finalAmount, 0) / (sales.length || 1)), color: 'text-cyan-400' },
  ]

  return (
    <div className="page-wrapper">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="section-title">Sales & Billing</h1>
          <p className="section-subtitle">Track transactions and manage invoices</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> New Sale
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {statsRow.map((s, i) => (
          <div key={i} className="glass-card p-4">
            <p className="text-xs text-gray-500 font-medium">{s.label}</p>
            <p className={`text-xl font-bold mt-1 ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="glass-card p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search invoice or customer…"
            className="input-field pl-10 py-2.5 text-sm" />
        </div>
        {['all', 'today', 'week', 'month'].map(f => (
          <button key={f} onClick={() => setDateFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all
              ${dateFilter === f ? 'bg-orange-500 text-white' : 'bg-white/5 text-gray-400 hover:bg-white/10'}`}>
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10">
                <th className="text-left px-5 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Invoice</th>
                <th className="text-left px-4 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Customer</th>
                <th className="text-right px-4 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Subtotal</th>
                <th className="text-right px-4 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Discount</th>
                <th className="text-right px-4 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Total</th>
                <th className="text-center px-4 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                <th className="text-center px-4 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="text-center px-4 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.length === 0 ? (
                <tr><td colSpan={8} className="py-16 text-center text-gray-500">
                  <ShoppingCart className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  No sales found
                </td></tr>
              ) : filtered.map(s => (
                <tr key={s.id} className="hover:bg-white/3 transition-colors">
                  <td className="px-5 py-4">
                    <p className="text-sm font-mono font-medium text-indigo-400">{s.invoiceNumber}</p>
                    <p className="text-xs text-gray-500">{s.itemCount} items</p>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 bg-purple-500/20 rounded-lg flex items-center justify-center">
                        <User className="w-3.5 h-3.5 text-purple-400" />
                      </div>
                      <span className="text-sm text-white">{s.customerName}</span>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-right text-sm text-gray-400">{formatCurrency(s.totalAmount)}</td>
                  <td className="px-4 py-4 text-right text-sm text-emerald-400">
                    {s.discount > 0 ? `-${formatCurrency(s.discount)}` : '—'}
                  </td>
                  <td className="px-4 py-4 text-right text-sm font-bold text-white">{formatCurrency(s.finalAmount)}</td>
                  <td className="px-4 py-4 text-center text-xs text-gray-400">{formatDateTime(s.saleDate)}</td>
                  <td className="px-4 py-4 text-center">
                    <span className="badge badge-green">{s.status}</span>
                  </td>
                  <td className="px-4 py-4 text-center">
                    <button
                      onClick={() => generatePDF(s, s.items || [], business?.name || 'BizFlow Store')}
                      className="w-7 h-7 bg-orange-500/10 hover:bg-orange-500/20 rounded-lg flex items-center justify-center text-orange-400 mx-auto transition-colors">
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {showModal && (
          <NewSaleModal isDemo={isDemo} onClose={() => setShowModal(false)} onSuccess={handleSaleSuccess} />
        )}
      </AnimatePresence>
    </div>
  )
}
