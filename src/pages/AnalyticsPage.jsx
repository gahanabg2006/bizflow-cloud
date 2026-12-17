import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts'
import { TrendingUp, TrendingDown, DollarSign, ShoppingCart, BarChart2, Activity } from 'lucide-react'
import { analyticsService } from '../services/analyticsService'
import { useAuth } from '../context/AuthContext'
import { formatCurrency, formatNumber } from '../utils/formatters'
import toast from 'react-hot-toast'

const PERIODS = ['Today', '7 Days', '30 Days', '90 Days', 'This Year', 'Custom']

const MOCK_REVENUE = [
  { date: 'Oct 31', revenue: 8200, profit: 2100, transactions: 18 },
  { date: 'Nov 1', revenue: 9400, profit: 2700, transactions: 22 },
  { date: 'Nov 2', revenue: 7100, profit: 1900, transactions: 15 },
  { date: 'Nov 3', revenue: 11200, profit: 3400, transactions: 28 },
  { date: 'Nov 4', revenue: 13500, profit: 4200, transactions: 34 },
  { date: 'Nov 5', revenue: 10800, profit: 3100, transactions: 26 },
  { date: 'Nov 6', revenue: 15600, profit: 5200, transactions: 41 },
]

const MOCK_CATEGORIES = [
  { name: 'Groceries', revenue: 48200, profit: 9200, color: '#6366f1' },
  { name: 'Electronics', revenue: 62400, profit: 18600, color: '#06b6d4' },
  { name: 'Clothing', revenue: 28900, profit: 11200, color: '#f59e0b' },
  { name: 'Stationery', revenue: 12800, profit: 3900, color: '#10b981' },
  { name: 'Pharmacy', revenue: 18600, profit: 5200, color: '#8b5cf6' },
  { name: 'Others', revenue: 9400, profit: 2100, color: '#f43f5e' },
]

const MOCK_HOURLY = [
  { hour: '9am', sales: 4 }, { hour: '10am', sales: 8 }, { hour: '11am', sales: 12 },
  { hour: '12pm', sales: 18 }, { hour: '1pm', sales: 14 }, { hour: '2pm', sales: 10 },
  { hour: '3pm', sales: 16 }, { hour: '4pm', sales: 22 }, { hour: '5pm', sales: 28 },
  { hour: '6pm', sales: 24 }, { hour: '7pm', sales: 19 }, { hour: '8pm', sales: 11 },
]

const MOCK_SUMMARY = {
  totalRevenue: 248560, totalProfit: 68400, totalTransactions: 892,
  avgOrderValue: 2784, bestProduct: 'Samsung Headphones', bestCategory: 'Electronics',
  revenueChange: 12.5, profitChange: 9.8, transactionsChange: 8.4, aovChange: 3.7,
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#0f1629] border border-white/10 rounded-xl px-4 py-3 shadow-xl">
      <p className="text-gray-400 text-xs mb-2">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="text-sm font-semibold" style={{ color: p.color }}>
          {p.name}: {p.name === 'transactions' ? formatNumber(p.value) : formatCurrency(p.value)}
        </p>
      ))}
    </div>
  )
}

function MetricCard({ title, value, change, icon: Icon, color, prefix = '' }) {
  const positive = change >= 0
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-5">
      <div className="flex items-start justify-between mb-3">
        <p className="text-sm text-gray-400">{title}</p>
        <div className={`w-9 h-9 rounded-xl ${color} flex items-center justify-center`}>
          <Icon className="w-4.5 h-4.5 text-white" />
        </div>
      </div>
      <p className="text-2xl font-bold text-white mb-1">{prefix}{typeof value === 'number' ? formatNumber(value) : value}</p>
      <div className={`flex items-center gap-1 text-xs ${positive ? 'text-emerald-400' : 'text-red-400'}`}>
        {positive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
        {Math.abs(change)}% vs previous period
      </div>
    </motion.div>
  )
}

const EMPTY_SUMMARY = {
  totalRevenue: 0, totalProfit: 0, totalTransactions: 0,
  avgOrderValue: 0, bestProduct: '—', bestCategory: '—',
  revenueChange: 0, profitChange: 0, transactionsChange: 0, aovChange: 0,
}

export default function AnalyticsPage() {
  const { isDemo } = useAuth()
  const [period, setPeriod] = useState('7 Days')
  const [summary, setSummary] = useState(() => (isDemo ? MOCK_SUMMARY : EMPTY_SUMMARY))
  const [revenue, setRevenue] = useState(() => (isDemo ? MOCK_REVENUE : []))
  const [categories, setCategories] = useState(() => (isDemo ? MOCK_CATEGORIES : []))
  const [hourly, setHourly] = useState(() => (isDemo ? MOCK_HOURLY : []))
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isDemo) {
      setSummary(MOCK_SUMMARY)
      setRevenue(MOCK_REVENUE)
      setCategories(MOCK_CATEGORIES)
      setHourly(MOCK_HOURLY)
      return
    }
    const load = async () => {
      setLoading(true)
      try {
        const [sum, rev, cats, hr] = await Promise.all([
          analyticsService.getSummary({ period }),
          analyticsService.getRevenue({ period }),
          analyticsService.getCategoryRevenue({ period }),
          analyticsService.getSalesPerformance({ period }),
        ])
        if (sum) setSummary(sum)
        if (Array.isArray(rev)) setRevenue(rev)
        if (Array.isArray(cats)) setCategories(cats)
        if (Array.isArray(hr)) setHourly(hr)
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load analytics')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [period, isDemo])

  const metrics = [
    { title: 'Total Revenue', value: summary.totalRevenue, change: summary.revenueChange, icon: DollarSign, color: 'bg-indigo-500/20', prefix: '₹' },
    { title: 'Total Profit', value: summary.totalProfit, change: summary.profitChange, icon: TrendingUp, color: 'bg-emerald-500/20', prefix: '₹' },
    { title: 'Transactions', value: summary.totalTransactions, change: summary.transactionsChange, icon: ShoppingCart, color: 'bg-orange-500/20' },
    { title: 'Avg Order Value', value: summary.avgOrderValue, change: summary.aovChange, icon: BarChart2, color: 'bg-purple-500/20', prefix: '₹' },
  ]

  return (
    <div className="page-wrapper">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="section-title">Analytics</h1>
          <p className="section-subtitle">Deep insights into your business performance</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {PERIODS.filter(p => p !== 'Custom').map(p => (
            <button key={p} onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all
                ${period === p ? 'bg-violet-500 text-white' : 'bg-white/5 text-gray-400 hover:bg-white/10'}`}>
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {metrics.map((m, i) => <MetricCard key={i} {...m} />)}
      </div>

      {/* Highlight stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="glass-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 bg-cyan-500/20 rounded-2xl flex items-center justify-center">
            <Activity className="w-6 h-6 text-cyan-400" />
          </div>
          <div>
            <p className="text-xs text-gray-500">Best Selling Product</p>
            <p className="text-lg font-bold text-white">{summary.bestProduct}</p>
          </div>
        </div>
        <div className="glass-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 bg-amber-500/20 rounded-2xl flex items-center justify-center">
            <BarChart2 className="w-6 h-6 text-amber-400" />
          </div>
          <div>
            <p className="text-xs text-gray-500">Top Category</p>
            <p className="text-lg font-bold text-white">{summary.bestCategory}</p>
          </div>
        </div>
      </div>

      {/* Revenue trend chart */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-semibold text-white">Revenue & Profit Trend</h3>
            <p className="text-gray-500 text-xs mt-0.5">Daily breakdown for selected period</p>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={revenue}>
            <defs>
              <linearGradient id="aRevenue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="aProfit" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ color: '#6b7280', fontSize: '11px' }} />
            <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#6366f1" strokeWidth={2.5} fill="url(#aRevenue)" />
            <Area type="monotone" dataKey="profit" name="Profit" stroke="#10b981" strokeWidth={2.5} fill="url(#aProfit)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Category Revenue */}
        <div className="glass-card p-6">
          <h3 className="font-semibold text-white mb-1">Revenue by Category</h3>
          <p className="text-gray-500 text-xs mb-5">Comparing revenue and profit per category</p>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={categories}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="name" tick={{ fill: '#6b7280', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `₹${v/1000}k`} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ color: '#6b7280', fontSize: '11px' }} />
              <Bar dataKey="revenue" name="Revenue" fill="#6366f1" radius={[4, 4, 0, 0]} />
              <Bar dataKey="profit" name="Profit" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Hourly sales */}
        <div className="glass-card p-6">
          <h3 className="font-semibold text-white mb-1">Sales by Hour</h3>
          <p className="text-gray-500 text-xs mb-5">Peak business hours today</p>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={hourly}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="hour" tick={{ fill: '#6b7280', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#0f1629', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }} />
              <Bar dataKey="sales" name="Transactions" radius={[4, 4, 0, 0]}>
                {hourly.map((e, i) => (
                  <Cell key={i} fill={e.sales === Math.max(...hourly.map(h => h.sales), 0) && e.sales > 0 ? '#f59e0b' : '#06b6d4'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Category pie */}
      <div className="glass-card p-6">
        <h3 className="font-semibold text-white mb-1">Category Distribution</h3>
        <p className="text-gray-500 text-xs mb-5">Revenue share across product categories</p>
        <div className="flex items-center gap-8">
          <ResponsiveContainer width={200} height={200}>
            <PieChart>
              <Pie data={categories} cx="50%" cy="50%" innerRadius={55} outerRadius={85}
                dataKey="revenue" paddingAngle={3}>
                {categories.map((e, i) => <Cell key={i} fill={e.color} />)}
              </Pie>
              <Tooltip formatter={v => formatCurrency(v)} contentStyle={{ background: '#0f1629', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex-1 grid grid-cols-2 gap-2">
            {categories.map((c, i) => (
              <div key={i} className="flex items-center gap-2.5 p-3 bg-white/3 rounded-xl">
                <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: c.color }} />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-white truncate">{c.name}</p>
                  <p className="text-xs text-gray-500">{formatCurrency(c.revenue)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
