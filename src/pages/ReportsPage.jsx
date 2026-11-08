import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { FileText, Download, Calendar, TrendingUp, Package, Users, AlertTriangle, BarChart2, ShoppingCart } from 'lucide-react'
import { reportsService } from '../services/reportsService'
import { formatCurrency, formatDate, downloadBlob } from '../utils/formatters'
import toast from 'react-hot-toast'
import jsPDF from 'jspdf'
import 'jspdf-autotable'

const REPORT_TYPES = [
  { id: 'sales',          label: 'Daily Sales Report',    icon: ShoppingCart, color: 'from-orange-500 to-amber-500',   description: 'All sales transactions for the day' },
  { id: 'weekly_sales',   label: 'Weekly Sales Report',   icon: BarChart2,    color: 'from-indigo-500 to-purple-500',  description: 'Sales summary for the past week' },
  { id: 'monthly_sales',  label: 'Monthly Sales Report',  icon: TrendingUp,   color: 'from-cyan-500 to-teal-500',      description: 'Complete monthly sales analysis' },
  { id: 'inventory',      label: 'Inventory Report',      icon: Package,      color: 'from-violet-500 to-purple-600',  description: 'Current stock levels and valuation' },
  { id: 'customers',      label: 'Customer Report',       icon: Users,        color: 'from-pink-500 to-rose-500',      description: 'Customer list with purchase history' },
  { id: 'low_stock', label: 'Low Stock Report', icon: AlertTriangle, color: 'from-red-500 to-rose-600', description: 'Products below minimum stock level' },
  { id: 'revenue', label: 'Revenue & Profit', icon: TrendingUp, color: 'from-emerald-500 to-green-600', description: 'Detailed revenue and profit breakdown' },
]



const MOCK_SALES_REPORT = [
  { invoiceNumber: 'INV-2611-8432', customerName: 'Rajesh Kumar', items: 4, totalAmount: 2340, discount: 0, finalAmount: 2340, date: '2026-11-06' },
  { invoiceNumber: 'INV-2611-7821', customerName: 'Priya Sharma', items: 2, totalAmount: 1280, discount: 50, finalAmount: 1230, date: '2026-11-06' },
  { invoiceNumber: 'INV-2611-7654', customerName: 'Walk-in Customer', items: 3, totalAmount: 890, discount: 0, finalAmount: 890, date: '2026-11-06' },
]

const MOCK_INVENTORY_REPORT = [
  { name: 'Basmati Rice 5kg', category: 'Groceries', quantity: 3, minThreshold: 10, sellingPrice: 450, totalValue: 1350, status: 'Low Stock' },
  { name: 'Samsung Headphones', category: 'Electronics', quantity: 18, minThreshold: 5, sellingPrice: 2499, totalValue: 44982, status: 'In Stock' },
  { name: 'Cotton T-Shirt M', category: 'Clothing', quantity: 0, minThreshold: 10, sellingPrice: 399, totalValue: 0, status: 'Out of Stock' },
]

function generateSalesReportPDF(data, title, dateRange) {
  const doc = new jsPDF()
  doc.setFillColor(8, 14, 36)
  doc.rect(0, 0, 210, 297, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(20)
  doc.setFont('helvetica', 'bold')
  doc.text(title, 14, 22)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(180, 180, 200)
  doc.text(`BizFlow Cloud — Generated on ${new Date().toLocaleDateString('en-IN')}`, 14, 30)
  doc.text(`Period: ${dateRange}`, 14, 37)

  const totalRevenue = data.reduce((a, r) => a + r.finalAmount, 0)
  const totalDiscount = data.reduce((a, r) => a + r.discount, 0)

  doc.setTextColor(99, 102, 241)
  doc.setFontSize(11)
  doc.text(`Total Revenue: ${formatCurrency(totalRevenue)}  |  Total Discounts: ${formatCurrency(totalDiscount)}  |  Transactions: ${data.length}`, 14, 47)

  doc.autoTable({
    startY: 56,
    head: [['Invoice #', 'Customer', 'Items', 'Amount', 'Discount', 'Final']],
    body: data.map(r => [r.invoiceNumber, r.customerName, r.items, formatCurrency(r.totalAmount), formatCurrency(r.discount), formatCurrency(r.finalAmount)]),
    styles: { fillColor: [15, 22, 41], textColor: [226, 232, 240], lineColor: [255, 255, 255, 20], fontSize: 9 },
    headStyles: { fillColor: [99, 102, 241], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [20, 30, 55] },
  })

  doc.setTextColor(100, 100, 120)
  doc.setFontSize(8)
  doc.text('BizFlow Cloud — Smart Business Management', 14, 285)
  doc.save(`${title.replace(/\s/g, '_')}_${Date.now()}.pdf`)
}

function generateInventoryPDF(data, title) {
  const doc = new jsPDF()
  doc.setFillColor(8, 14, 36)
  doc.rect(0, 0, 210, 297, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(20)
  doc.setFont('helvetica', 'bold')
  doc.text(title, 14, 22)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(180, 180, 200)
  doc.text(`Generated: ${new Date().toLocaleDateString('en-IN')}`, 14, 30)

  doc.autoTable({
    startY: 40,
    head: [['Product', 'Category', 'Qty', 'Min', 'Price', 'Value', 'Status']],
    body: data.map(r => [r.name, r.category, r.quantity, r.minThreshold, formatCurrency(r.sellingPrice), formatCurrency(r.totalValue), r.status]),
    styles: { fillColor: [15, 22, 41], textColor: [226, 232, 240], lineColor: [255, 255, 255, 20], fontSize: 9 },
    headStyles: { fillColor: [99, 102, 241], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [20, 30, 55] },
  })
  doc.save(`${title.replace(/\s/g, '_')}_${Date.now()}.pdf`)
}

function exportCSV(data, filename) {
  if (!data.length) return
  const keys = Object.keys(data[0])
  const header = keys.join(',')
  const rows = data.map(r => keys.map(k => `"${r[k] ?? ''}"`).join(','))
  const csv = [header, ...rows].join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  downloadBlob(blob, `${filename}_${Date.now()}.csv`)
}

export default function ReportsPage() {
  const [selectedReport, setSelectedReport] = useState(null)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [generating, setGenerating] = useState(null)

  const handleGenerate = async (reportId, format) => {
    setGenerating(`${reportId}-${format}`)
    toast.loading('Generating report…', { id: 'report' })
    await new Promise(r => setTimeout(r, 800))

    try {
      if (format === 'pdf') {
        if (reportId === 'inventory' || reportId === 'low_stock') {
          generateInventoryPDF(MOCK_INVENTORY_REPORT, REPORT_TYPES.find(r => r.id === reportId)?.label || 'Report')
        } else {
          generateSalesReportPDF(MOCK_SALES_REPORT, REPORT_TYPES.find(r => r.id === reportId)?.label || 'Report', `${dateFrom || 'All'} to ${dateTo || 'Now'}`)
        }
      } else {
        if (reportId === 'inventory' || reportId === 'low_stock') {
          exportCSV(MOCK_INVENTORY_REPORT, reportId)
        } else {
          exportCSV(MOCK_SALES_REPORT, reportId)
        }
      }
      toast.success('Report generated!', { id: 'report' })
    } catch {
      toast.error('Failed to generate report', { id: 'report' })
    } finally {
      setGenerating(null)
    }
  }

  return (
    <div className="page-wrapper">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="section-title">Reports</h1>
          <p className="section-subtitle">Generate and download business reports</p>
        </div>
      </div>

      {/* Date Range */}
      <div className="glass-card p-5 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1.5">From Date</label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
              className="input-field pl-10 py-2.5 text-sm w-44" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1.5">To Date</label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
              className="input-field pl-10 py-2.5 text-sm w-44" />
          </div>
        </div>
        <div className="text-xs text-gray-500 pb-2.5">
          Leave blank to include all records
        </div>
      </div>

      {/* Report Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {REPORT_TYPES.map((report, i) => {
          const Icon = report.icon
          const isPdfGenerating = generating === `${report.id}-pdf`
          const isCsvGenerating = generating === `${report.id}-csv`
          return (
            <motion.div key={report.id}
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
              className="glass-card p-5 hover:border-white/20 transition-all duration-300">
              <div className="flex items-start gap-4 mb-4">
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${report.color} flex items-center justify-center flex-shrink-0`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-white">{report.label}</h3>
                  <p className="text-xs text-gray-500 mt-0.5">{report.description}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleGenerate(report.id, 'pdf')}
                  disabled={!!generating}
                  className="flex-1 flex items-center justify-center gap-2 bg-indigo-500/10 hover:bg-indigo-500/20
                             border border-indigo-500/20 text-indigo-400 rounded-xl py-2.5 text-xs font-medium
                             transition-all duration-200 disabled:opacity-50"
                >
                  {isPdfGenerating ? <div className="w-3 h-3 border border-indigo-400 border-t-transparent rounded-full animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
                  PDF
                </button>
                <button
                  onClick={() => handleGenerate(report.id, 'csv')}
                  disabled={!!generating}
                  className="flex-1 flex items-center justify-center gap-2 bg-emerald-500/10 hover:bg-emerald-500/20
                             border border-emerald-500/20 text-emerald-400 rounded-xl py-2.5 text-xs font-medium
                             transition-all duration-200 disabled:opacity-50"
                >
                  {isCsvGenerating ? <div className="w-3 h-3 border border-emerald-400 border-t-transparent rounded-full animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  CSV
                </button>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Preview section */}
      <div className="glass-card p-6">
        <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
          <BarChart2 className="w-4 h-4 text-indigo-400" />
          Quick Preview – Recent Sales
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10">
                {['Invoice #', 'Customer', 'Items', 'Amount', 'Discount', 'Final Amount', 'Date'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {MOCK_SALES_REPORT.map((r, i) => (
                <tr key={i} className="hover:bg-white/3 transition-colors">
                  <td className="px-4 py-3 text-xs font-mono text-indigo-400">{r.invoiceNumber}</td>
                  <td className="px-4 py-3 text-sm text-white">{r.customerName}</td>
                  <td className="px-4 py-3 text-sm text-gray-400">{r.items}</td>
                  <td className="px-4 py-3 text-sm text-gray-400">{formatCurrency(r.totalAmount)}</td>
                  <td className="px-4 py-3 text-sm text-emerald-400">{r.discount > 0 ? `-${formatCurrency(r.discount)}` : '—'}</td>
                  <td className="px-4 py-3 text-sm font-semibold text-white">{formatCurrency(r.finalAmount)}</td>
                  <td className="px-4 py-3 text-xs text-gray-500">{formatDate(r.date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
