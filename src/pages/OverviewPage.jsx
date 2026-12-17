import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  TrendingUp, TrendingDown, DollarSign, ShoppingCart, Package,
  AlertTriangle, Users, ArrowUpRight, Plus, UserPlus, FileText,
  BarChart2, Activity
} from 'lucide-react'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useNotifications } from '../context/NotificationContext'
import { analyticsService } from '../services/analyticsService'
import { formatCurrency, formatNumber, formatDateTime } from '../utils/formatters'
import toast from 'react-hot-toast'

// ── Mock data for when API is unavailable ──────────────────────────
const MOCK_SUMMARY = {
  totalRevenue: 248560, revenueChange: 12.5,
  todaySales: 8420, todaySalesChange: 8.2,
  totalProducts: 156, productsChange: 3.1,
  lowStockProducts: 12, lowStockChange: -5.0,
  totalCustomers: 342, customersChange: 15.6,
  monthlyProfit: 52380, profitChange: 9.8,
}
const MOCK_REVENUE = [
  { date: 'Mon', revenue: 4200, profit: 1200 },
  { date: 'Tue', revenue: 5800, profit: 1800 },
  { date: 'Wed', revenue: 3900, profit: 900 },
  { date: 'Thu', revenue: 7200, profit: 2400 },
  { date: 'Fri', revenue: 8100, profit: 2800 },
  { date: 'Sat', revenue: 9400, profit: 3200 },
  { date: 'Sun', revenue: 6300, profit: 2000 },
]
const MOCK_CATEGORY = [
  { name: 'Groceries', value: 35, color: '#6366f1' },
  { name: 'Electronics', value: 25, color: '#06b6d4' },
  { name: 'Clothing', value: 20, color: '#f59e0b' },
  { name: 'Stationery', value: 12, color: '#10b981' },
  { name: 'Others', value: 8, color: '#8b5cf6' },
]
const MOCK_TOP_PRODUCTS = [
  { name: 'Basmati Rice 5kg', sales: 342, revenue: 17100 },
  { name: 'Samsung Headphones', sales: 128, revenue: 25600 },
  { name: 'Notebook Pack', sales: 256, revenue: 5120 },
  { name: 'Olive Oil 1L', sales: 198, revenue: 9900 },
  { name: 'USB-C Cable', sales: 445, revenue: 8900 },
]
const MOCK_INVENTORY_HEALTH = [
  { name: 'In Stock', value: 118, color: '#10b981' },
  { name: 'Low Stock', value: 24, color: '#f59e0b' },
  { name: 'Out of Stock', value: 14, color: '#ef4444' },
]
const MOCK_TRANSACTIONS = [
  { id: 'INV-2611-8432', customer: 'Rajesh Kumar', amount: 2340, time: '2026-11-06T18:22:00', items: 4 },
  { id: 'INV-2611-7821', customer: 'Priya Sharma', amount: 1280, time: '2026-11-06T17:45:00', items: 2 },
  { id: 'INV-2611-7654', customer: 'Walk-in Customer', amount: 890, time: '2026-11-06T16:30:00', items: 3 },
  { id: 'INV-2611-7123', customer: 'Anita Patel', amount: 4560, time: '2026-11-06T15:10:00', items: 7 },
  { id: 'INV-2611-6789', customer: 'Mohammad Ali', amount: 1670, time: '2026-11-06T14:05:00', items: 5 },
]
const MOCK_LOW_STOCK = [
  { name: 'Basmati Rice 5kg', qty: 3, min: 10, category: 'Groceries' },
  { name: 'A4 Paper Ream', qty: 5, min: 20, category: 'Stationery' },
  { name: 'Coconut Oil 1L', qty: 2, min: 15, category: 'Groceries' },
  { name: 'USB Hub 7-Port', qty: 1, min: 5, category: 'Electronics' },
]
// ──────────────────────────────────────────────────────────────────

const CHART_FILTER = ['7D', '30D', '90D']

function KPICard({ title, value, change, icon: Icon, gradient, prefix = '', loading }) {
  const positive = change >= 0
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className={`gradient-card ${gradient} text-white relative overflow-hidden`}
    >
      <div className="absolute inset-0 opacity-10">
        <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/20" />
        <div className="absolute -right-2 -bottom-6 w-20 h-20 rounded-full bg-white/10" />
      </div>
      <div className="relative z-10">
        <div className="flex items-start justify-between mb-4">
          <p className="text-white/70 text-sm font-medium">{title}</p>
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
            <Icon className="w-5 h-5 text-white" />
          </div>
        </div>
        {loading ? (
          <div className="h-8 w-32 bg-white/20 rounded-lg animate-pulse mb-2" />
        ) : (
          <p className="text-3xl font-bold text-white mb-2">{prefix}{typeof value === 'number' ? formatNumber(value) : value}</p>
        )}
        <div className={`flex items-center gap-1 text-sm ${positive ? 'text-emerald-200' : 'text-red-200'}`}>
          {positive ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
          <span>{Math.abs(change)}% vs last period</span>
        </div>
      </div>
    </motion.div>
  )
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#0f1629] border border-white/10 rounded-xl px-4 py-3 shadow-xl">
      <p className="text-gray-400 text-xs mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="text-sm font-semibold" style={{ color: p.color }}>
          {p.name}: {formatCurrency(p.value)}
        </p>
      ))}
    </div>
  )
}

const EMPTY_SUMMARY = {
  totalRevenue: 0, revenueChange: 0,
  todaySales: 0, todaySalesChange: 0,
  totalProducts: 0, productsChange: 0,
  lowStockProducts: 0, lowStockChange: 0,
  totalCustomers: 0, customersChange: 0,
  monthlyProfit: 0, profitChange: 0,
}

export default function OverviewPage() {
  const { business, isDemo } = useAuth()
  const navigate = useNavigate()
  const { addNotification } = useNotifications()
  const [summary, setSummary] = useState(() => (isDemo ? MOCK_SUMMARY : EMPTY_SUMMARY))
  const [revenueData, setRevenueData] = useState(() => (isDemo ? MOCK_REVENUE : []))
  const [categoryData, setCategoryData] = useState(() => (isDemo ? MOCK_CATEGORY : []))
  const [topProducts, setTopProducts] = useState(() => (isDemo ? MOCK_TOP_PRODUCTS : []))
  const [inventoryHealth, setInventoryHealth] = useState(() => (isDemo ? MOCK_INVENTORY_HEALTH : []))
  const [recentTx, setRecentTx] = useState(() => (isDemo ? MOCK_TRANSACTIONS : []))
  const [lowStock, setLowStock] = useState(() => (isDemo ? MOCK_LOW_STOCK : []))
  const [filter, setFilter] = useState('7D')
  const [apiLoading, setApiLoading] = useState(!isDemo)
  const [notifiedLowStock, setNotifiedLowStock] = useState(false)

  useEffect(() => {
    if (isDemo) {
      setSummary(MOCK_SUMMARY)
      setRevenueData(MOCK_REVENUE)
      setCategoryData(MOCK_CATEGORY)
      setTopProducts(MOCK_TOP_PRODUCTS)
      setInventoryHealth(MOCK_INVENTORY_HEALTH)
      setRecentTx(MOCK_TRANSACTIONS)
      setLowStock(MOCK_LOW_STOCK)
      setApiLoading(false)
      return
    }
    const load = async () => {
      setApiLoading(true)
      try {
        const [sumData, revData, catData, topData, healthData, txData, lowData] = await Promise.all([
          analyticsService.getSummary({ period: filter }),
          analyticsService.getRevenue({ period: filter }),
          analyticsService.getCategoryRevenue({ period: filter }),
          analyticsService.getTopProducts({ period: filter }),
          analyticsService.getInventoryHealth(),
          analyticsService.getRecentTransactions(),
          analyticsService.getLowStock(),
        ])
        if (sumData) setSummary(sumData)
        if (Array.isArray(revData)) setRevenueData(revData)
        if (Array.isArray(catData)) setCategoryData(catData)
        if (Array.isArray(topData)) setTopProducts(topData)
        if (healthData && typeof healthData === 'object') {
          setInventoryHealth([
            { name: 'In Stock', value: healthData.inStock ?? 0, color: '#10b981' },
            { name: 'Low Stock', value: healthData.lowStock ?? 0, color: '#f59e0b' },
            { name: 'Out of Stock', value: healthData.outOfStock ?? 0, color: '#ef4444' },
          ])
        }
        if (Array.isArray(txData)) setRecentTx(txData)
        if (Array.isArray(lowData)) setLowStock(lowData)
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load dashboard overview')
      } finally {
        setApiLoading(false)
      }
    }
    load()
  }, [filter, isDemo])

  // Fire demo low-stock notifications once in demo mode
  useEffect(() => {
    if (!isDemo || notifiedLowStock) return
    setNotifiedLowStock(true)
    MOCK_LOW_STOCK.forEach(item => {
      addNotification({
        title: item.qty === 0 ? 'Out of Stock' : 'Low Stock Alert',
        message: `${item.name} — only ${item.qty} units left (min: ${item.min})`,
        type: item.qty === 0 ? 'OUT_OF_STOCK' : 'LOW_STOCK',
      })
    })
  }, [isDemo]) // eslint-disable-line

  const kpiCards = [
    { title: 'Total Revenue', value: summary.totalRevenue, change: summary.revenueChange, icon: DollarSign, gradient: 'bg-gradient-to-br from-indigo-600 to-purple-700', prefix: '₹' },
    { title: "Today's Sales", value: summary.todaySales, change: summary.todaySalesChange, icon: ShoppingCart, gradient: 'bg-gradient-to-br from-cyan-500 to-teal-600', prefix: '₹' },
    { title: 'Total Products', value: summary.totalProducts, change: summary.productsChange, icon: Package, gradient: 'bg-gradient-to-br from-violet-600 to-indigo-700' },
    { title: 'Low Stock Alerts', value: summary.lowStockProducts, change: summary.lowStockChange, icon: AlertTriangle, gradient: 'bg-gradient-to-br from-orange-500 to-amber-600' },
    { title: 'Total Customers', value: summary.totalCustomers, change: summary.customersChange, icon: Users, gradient: 'bg-gradient-to-br from-pink-500 to-rose-600' },
    { title: 'Monthly Profit', value: summary.monthlyProfit, change: summary.profitChange, icon: TrendingUp, gradient: 'bg-gradient-to-br from-emerald-500 to-green-600', prefix: '₹' },
  ]

  const quickActions = [
    { label: 'Add Product', icon: Plus, color: 'from-cyan-500 to-teal-500', path: '/dashboard/inventory' },
    { label: 'Create Sale', icon: ShoppingCart, color: 'from-orange-500 to-amber-500', path: '/dashboard/sales' },
    { label: 'Add Customer', icon: UserPlus, color: 'from-pink-500 to-rose-500', path: '/dashboard/customers' },
    { label: 'View Reports', icon: FileText, color: 'from-indigo-500 to-purple-500', path: '/dashboard/reports' },
  ]

  return (
    <div className="page-wrapper">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="section-title">
            Welcome back,{' '}
            <span className="text-gradient">{business?.name || 'Your Business'}</span>
          </h1>
          <p className="section-subtitle">Here's what's happening with your business today.</p>
        </div>
        <div className="flex items-center gap-2">
          {CHART_FILTER.map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200
                ${filter === f
                  ? 'bg-indigo-500 text-white'
                  : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'}`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpiCards.map((card, i) => (
          <KPICard key={i} {...card} loading={apiLoading} />
        ))}
      </div>

      {/* Quick Actions */}
      <div className="glass-card p-5">
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {quickActions.map(({ label, icon: Icon, color, path }) => (
            <button
              key={label}
              onClick={() => navigate(path)}
              className={`flex flex-col items-center gap-2 p-4 rounded-xl bg-gradient-to-br ${color}
                         hover:opacity-90 transition-all duration-200 hover:scale-105 active:scale-95`}
            >
              <Icon className="w-6 h-6 text-white" />
              <span className="text-sm font-semibold text-white">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Sales Overview */}
        <div className="xl:col-span-2 glass-card p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-semibold text-white">Sales Overview</h3>
              <p className="text-gray-500 text-xs mt-0.5">Revenue & profit trends</p>
            </div>
            <Activity className="w-4 h-4 text-indigo-400" />
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={revenueData}>
              <defs>
                <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `₹${v/1000}k`} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ color: '#6b7280', fontSize: '11px' }} />
              <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#6366f1" strokeWidth={2} fill="url(#colorRev)" />
              <Area type="monotone" dataKey="profit" name="Profit" stroke="#10b981" strokeWidth={2} fill="url(#colorProfit)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Revenue by Category */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-semibold text-white">Revenue by Category</h3>
              <p className="text-gray-500 text-xs mt-0.5">Sales distribution</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={categoryData} cx="50%" cy="50%" innerRadius={50} outerRadius={75}
                dataKey="value" paddingAngle={3}>
                {categoryData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(v) => `${v}%`} contentStyle={{ background: '#0f1629', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-2 mt-2">
            {categoryData.map((c, i) => (
              <div key={i} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: c.color }} />
                  <span className="text-gray-400">{c.name}</span>
                </div>
                <span className="text-white font-medium">{c.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Top Selling Products */}
        <div className="xl:col-span-2 glass-card p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-semibold text-white">Top Selling Products</h3>
              <p className="text-gray-500 text-xs mt-0.5">Units sold this period</p>
            </div>
            <BarChart2 className="w-4 h-4 text-cyan-400" />
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={topProducts} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
              <XAxis type="number" tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" width={130} tick={{ fill: '#9ca3af', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(v, name) => [formatNumber(v), name === 'sales' ? 'Units' : 'Revenue']}
                contentStyle={{ background: '#0f1629', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
              />
              <Bar dataKey="sales" name="sales" fill="url(#barGradient)" radius={[0, 4, 4, 0]}>
                <defs>
                  <linearGradient id="barGradient" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#06b6d4" />
                    <stop offset="100%" stopColor="#6366f1" />
                  </linearGradient>
                </defs>
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Inventory Health */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-semibold text-white">Inventory Health</h3>
              <p className="text-gray-500 text-xs mt-0.5">Stock status overview</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={inventoryHealth} cx="50%" cy="50%" innerRadius={50} outerRadius={75}
                dataKey="value" paddingAngle={3}>
                {inventoryHealth.map((e, i) => (
                  <Cell key={i} fill={e.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: '#0f1629', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-2 mt-2">
            {inventoryHealth.map((item, i) => (
              <div key={i} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: item.color }} />
                  <span className="text-gray-400">{item.name}</span>
                </div>
                <span className="text-white font-medium">{item.value} products</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recent Transactions */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-semibold text-white">Recent Transactions</h3>
              <p className="text-gray-500 text-xs">Latest sales activity</p>
            </div>
            <button onClick={() => navigate('/dashboard/sales')}
              className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
              View all <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-3">
            {recentTx.map((tx, i) => (
              <div key={i} className="flex items-center justify-between py-2.5 border-b border-white/5 last:border-0">
                <div>
                  <p className="text-sm font-medium text-white">{tx.customer}</p>
                  <p className="text-xs text-gray-500">{tx.id} · {tx.items} items · {formatDateTime(tx.time)}</p>
                </div>
                <span className="text-sm font-bold text-emerald-400">{formatCurrency(tx.amount)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-semibold text-white">Low Stock Alerts</h3>
              <p className="text-gray-500 text-xs">Products needing restock</p>
            </div>
            <button onClick={() => navigate('/dashboard/inventory')}
              className="text-xs text-orange-400 hover:text-orange-300 flex items-center gap-1">
              Manage <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-3">
            {lowStock.map((item, i) => (
              <div key={i} className="flex items-center gap-3 py-2.5 border-b border-white/5 last:border-0">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0
                  ${item.qty === 0 ? 'bg-red-500/20' : item.qty <= 3 ? 'bg-orange-500/20' : 'bg-yellow-500/20'}`}>
                  <AlertTriangle className={`w-4 h-4 ${item.qty === 0 ? 'text-red-400' : item.qty <= 3 ? 'text-orange-400' : 'text-yellow-400'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{item.name}</p>
                  <p className="text-xs text-gray-500">{item.category} · Min: {item.min}</p>
                </div>
                <div className="text-right">
                  <span className={`text-sm font-bold ${item.qty === 0 ? 'text-red-400' : 'text-orange-400'}`}>
                    {item.qty} left
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
