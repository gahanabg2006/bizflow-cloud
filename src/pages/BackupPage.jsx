import React, { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Upload, Download, CheckCircle, XCircle, Clock, Database, Shield,
  AlertTriangle, RotateCcw, HardDrive, RefreshCw, Info,
  Calendar, Lock, Server, FileJson, FileCheck
} from 'lucide-react'
import { backupService } from '../services/backupService'
import { authService } from '../services/authService'
import { useAuth } from '../context/AuthContext'
import { useNotifications } from '../context/NotificationContext'
import { formatDateTime, downloadBlob } from '../utils/formatters'
import toast from 'react-hot-toast'

const EMPTY_STATUS = {
  lastBackup: null,
  lastBackupFile: null,
  totalBackups: 0,
  successCount: 0,
  failedCount: 0,
  successRate: 100,
  databaseEngine: '—',
  backupFormat: 'JSON v2.0 (SHA-256)',
  appVersion: '1.0.0',
  totalSnapshotBytes: 0,
  totalSnapshotSize: '0 B',
  liveRecords: { products: 0, customers: 0, sales: 0 },
  liveRecordSummary: '0 products, 0 customers, 0 sales',
  autoBackupEnabled: false,
  autoBackupReason: '',
}

function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function getBackupTypeBadge(type) {
  if (type === 'MANUAL') {
    return { label: 'MANUAL', className: 'bg-purple-500/20 text-purple-400 border-purple-500/30' }
  }
  if (type === 'SAFETY_PRE_RESTORE') {
    return { label: 'SAFETY BACKUP', className: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30' }
  }
  return { label: type || 'BACKUP', className: 'bg-blue-500/20 text-blue-400 border-blue-500/30' }
}

// ── Restore confirmation modal (supports both history snapshots and uploaded JSON files) ──
function RestoreModal({ target, onConfirm, onCancel, restoring }) {
  const isUpload = target?.mode === 'upload'
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={e => !restoring && e.target === e.currentTarget && onCancel()}>
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="bg-[#0f1629] border border-white/10 rounded-2xl shadow-2xl w-full max-w-md p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-orange-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-5 h-5 text-orange-400" />
          </div>
          <div>
            <h3 className="font-bold text-white">
              {isUpload ? 'Confirm Restore from File' : 'Confirm Snapshot Restore'}
            </h3>
            <p className="text-xs text-gray-500">
              A safety backup will be created automatically before restoring
            </p>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-xl p-4 mb-5 space-y-2">
          <div className="flex justify-between text-xs gap-3">
            <span className="text-gray-500">File</span>
            <span className="text-white font-mono text-right break-all">{target.fileName}</span>
          </div>
          {target.createdAt && (
            <div className="flex justify-between text-xs gap-3">
              <span className="text-gray-500">Created</span>
              <span className="text-white">{formatDateTime(target.createdAt)}</span>
            </div>
          )}
          <div className="flex justify-between text-xs gap-3">
            <span className="text-gray-500">Size</span>
            <span className="text-white">{target.fileSize}</span>
          </div>
          {target.formatVersion && (
            <div className="flex justify-between text-xs gap-3">
              <span className="text-gray-500">Backup Version</span>
              <span className="text-cyan-400 font-mono">v{target.formatVersion}</span>
            </div>
          )}
          {target.recordSummary && (
            <div className="flex justify-between text-xs gap-3">
              <span className="text-gray-500">Records</span>
              <span className="text-emerald-400 text-right">{target.recordSummary}</span>
            </div>
          )}
        </div>

        <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 mb-5">
          <p className="text-xs text-amber-300">
            Restoring will <strong>replace current business records</strong> (products, customers, and sales) inside a single database transaction with the verified records from this backup. A pre-restore safety snapshot is saved first.
          </p>
        </div>

        <div className="flex gap-3">
          <button onClick={onCancel} disabled={restoring} className="btn-secondary flex-1 disabled:opacity-50">
            Cancel
          </button>
          <button onClick={onConfirm} disabled={restoring}
            className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-orange-500 to-red-500
                       text-white font-semibold px-5 py-2.5 rounded-xl hover:opacity-90 transition-all disabled:opacity-50">
            {restoring
              ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Restoring…</>
              : <><RotateCcw className="w-4 h-4" /> Restore Now</>
            }
          </button>
        </div>
      </motion.div>
    </div>
  )
}

export default function BackupPage() {
  const { isDemo, updateBusiness } = useAuth()
  const { refreshNotifications } = useNotifications()
  const fileInputRef = useRef(null)

  const [history, setHistory] = useState([])
  const [status, setStatus] = useState(EMPTY_STATUS)
  const [loading, setLoading] = useState(false)
  const [running, setRunning] = useState(false)
  const [downloadingId, setDownloadingId] = useState(null)
  const [restoreTarget, setRestoreTarget] = useState(null)
  const [restoring, setRestoring] = useState(false)
  const [activeTab, setActiveTab] = useState('all')
  const [lastError, setLastError] = useState('')

  const loadData = useCallback(async () => {
    if (isDemo) {
      setHistory([])
      setStatus(EMPTY_STATUS)
      return
    }
    setLoading(true)
    setLastError('')
    try {
      const [hist, stat] = await Promise.all([
        backupService.getHistory(),
        backupService.getStatus(),
      ])
      if (Array.isArray(hist)) setHistory(hist)
      if (stat && typeof stat === 'object') setStatus({ ...EMPTY_STATUS, ...stat })
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load database backup status'
      setLastError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }, [isDemo])

  useEffect(() => { loadData() }, [loadData])

  const handleDownload = async (backup) => {
    if (isDemo) return
    setDownloadingId(backup.id)
    try {
      const blob = await backupService.download(backup.id)
      const filename = backup.fileName || `bizflow_backup_${backup.id}.json`
      downloadBlob(blob, filename)
      toast.success(`Downloaded ${filename}`)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to download backup file')
    } finally {
      setDownloadingId(null)
    }
  }

  const triggerBackup = async () => {
    if (isDemo) {
      toast.error('Database backups require a live authenticated account (not Demo Mode).')
      return
    }
    if (running) return
    setRunning(true)
    setLastError('')
    try {
      const created = await backupService.triggerManual()
      if (!created || !created.id) {
        throw new Error('Unexpected response while generating database backup')
      }
      await loadData()
      refreshNotifications()
      toast.success(`Backup generated: ${created.fileName} (${created.fileSize})`, { duration: 4000 })
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Database backup failed'
      setLastError(msg)
      toast.error(msg)
      await loadData()
    } finally {
      setRunning(false)
    }
  }

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    if (isDemo) {
      toast.error('Database restore requires a live authenticated account (not Demo Mode).')
      return
    }
    if (!file.name.toLowerCase().endsWith('.json') && file.type !== 'application/json') {
      toast.error('Please select a valid .json backup file')
      return
    }

    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (parsed?.format !== 'bizflow-backup' || !parsed?.data) {
        toast.error('Invalid backup file: missing bizflow-backup structure')
        return
      }
      const counts = parsed.counts || {
        products: Array.isArray(parsed.data.products) ? parsed.data.products.length : 0,
        customers: Array.isArray(parsed.data.customers) ? parsed.data.customers.length : 0,
        sales: Array.isArray(parsed.data.sales) ? parsed.data.sales.length : 0,
      }
      setRestoreTarget({
        mode: 'upload',
        file,
        fileName: file.name,
        fileSize: formatBytes(file.size),
        createdAt: parsed.createdAt,
        formatVersion: parsed.backupVersion,
        recordSummary: `${counts.products} products, ${counts.customers} customers, ${counts.sales} sales`,
      })
    } catch {
      toast.error('Corrupted or unreadable JSON backup file')
    }
  }

  const confirmRestore = async () => {
    if (!restoreTarget || isDemo) return
    setRestoring(true)
    const toastId = toast.loading('Validating backup and restoring database…')
    try {
      const result = restoreTarget.mode === 'upload'
        ? await backupService.restoreUpload(restoreTarget.file)
        : await backupService.restore(restoreTarget.id)

      toast.success(
        `Restored ${result.restoredProducts} products, ${result.restoredCustomers} customers, ${result.restoredSales} sales!`,
        { id: toastId, duration: 5000 }
      )
      setRestoreTarget(null)
      try {
        const settings = await authService.getSettings()
        if (settings?.business) updateBusiness(settings.business)
      } catch {}
      await loadData()
      refreshNotifications()
    } catch (err) {
      const msg = err.response?.data?.message || 'Restore failed — no changes were applied'
      toast.error(msg, { id: toastId, duration: 5000 })
    } finally {
      setRestoring(false)
    }
  }

  const filteredHistory = history.filter(b => {
    if (activeTab === 'all') return true
    if (activeTab === 'success') return b.status === 'SUCCESS'
    if (activeTab === 'failed') return b.status === 'FAILED'
    if (activeTab === 'manual') return b.backupType === 'MANUAL'
    if (activeTab === 'safety') return b.backupType === 'SAFETY_PRE_RESTORE'
    return true
  })

  const successCount = history.filter(b => b.status === 'SUCCESS').length
  const failedCount = history.filter(b => b.status === 'FAILED').length

  return (
    <div className="page-wrapper">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="section-title">Database Backup &amp; Restore</h1>
          <p className="section-subtitle">
            Export real database records as versioned JSON snapshots and restore verified backups safely
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileSelect}
            className="hidden"
          />
          <button onClick={loadData} disabled={loading}
            className="btn-secondary flex items-center gap-2 text-sm">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={running || restoring || isDemo}
            className="btn-secondary flex items-center gap-2 text-sm disabled:opacity-50"
          >
            <FileJson className="w-4 h-4 text-orange-400" />
            Restore from File
          </button>
          <button onClick={triggerBackup} disabled={running || isDemo}
            className="btn-primary flex items-center gap-2 disabled:opacity-50">
            {running
              ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Generating…</>
              : <><Upload className="w-4 h-4" /> Backup Now</>}
          </button>
        </div>
      </div>

      {isDemo && (
        <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-start gap-3 text-xs text-amber-200">
          <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
          <span>
            You are currently in <strong>Demo Mode</strong>. Real database export and restore require signing in with a live backend account.
          </span>
        </div>
      )}

      {lastError && (
        <div role="alert" className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl flex items-start gap-3 text-xs text-red-300">
          <XCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
          <span>{lastError}</span>
        </div>
      )}

      {/* Status Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            icon: Database,
            label: 'Active Database',
            value: status.databaseEngine || '—',
            sub: status.backupFormat,
            color: 'text-cyan-400',
            bg: 'bg-cyan-500/10',
            border: 'border-cyan-500/20',
          },
          {
            icon: CheckCircle,
            label: 'Last Backup',
            value: status.lastBackup ? formatDateTime(status.lastBackup) : 'No backups yet',
            sub: status.lastBackupFile || 'Click Backup Now to export',
            color: 'text-emerald-400',
            bg: 'bg-emerald-500/10',
            border: 'border-emerald-500/20',
          },
          {
            icon: Clock,
            label: 'Automatic Backup',
            value: 'Disabled',
            sub: 'Manual export & download mode',
            color: 'text-amber-400',
            bg: 'bg-amber-500/10',
            border: 'border-amber-500/20',
          },
          {
            icon: Shield,
            label: 'Success Rate',
            value: `${status.successRate}%`,
            sub: `${status.totalBackups} total snapshots`,
            color: 'text-purple-400',
            bg: 'bg-purple-500/10',
            border: 'border-purple-500/20',
          },
        ].map((s, i) => (
          <motion.div key={i}
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
            className={`glass-card border ${s.border} p-5 hover:border-white/20 transition-all duration-300`}>
            <div className="flex items-center gap-3 mb-3">
              <div className={`w-9 h-9 ${s.bg} rounded-xl flex items-center justify-center flex-shrink-0`}>
                <s.icon className={`w-4.5 h-4.5 ${s.color}`} />
              </div>
              <p className="text-xs text-gray-500 font-medium">{s.label}</p>
            </div>
            <p className={`text-sm font-bold ${s.color} leading-snug truncate`} title={String(s.value)}>{s.value}</p>
            <p className="text-xs text-gray-600 mt-0.5 truncate" title={String(s.sub)}>{s.sub}</p>
          </motion.div>
        ))}
      </div>

      {/* Mini stats row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="glass-card p-4 flex items-center gap-3">
          <div className="w-9 h-9 bg-emerald-500/10 rounded-xl flex items-center justify-center">
            <CheckCircle className="w-4.5 h-4.5 text-emerald-400" />
          </div>
          <div>
            <p className="text-lg font-bold text-emerald-400">{successCount}</p>
            <p className="text-xs text-gray-500">Successful</p>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-3">
          <div className="w-9 h-9 bg-red-500/10 rounded-xl flex items-center justify-center">
            <XCircle className="w-4.5 h-4.5 text-red-400" />
          </div>
          <div>
            <p className="text-lg font-bold text-red-400">{failedCount}</p>
            <p className="text-xs text-gray-500">Failed</p>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-3">
          <div className="w-9 h-9 bg-purple-500/10 rounded-xl flex items-center justify-center">
            <Database className="w-4.5 h-4.5 text-purple-400" />
          </div>
          <div>
            <p className="text-lg font-bold text-purple-400">{history.length}</p>
            <p className="text-xs text-gray-500">Total Backups</p>
          </div>
        </div>
      </div>

      {/* Snapshot Summary + Schedule Policy */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Database Snapshot Info */}
        <div className="glass-card p-6 space-y-5">
          <h3 className="font-semibold text-white flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-cyan-400" /> Database Snapshot Storage
          </h3>
          <div className="p-4 bg-white/5 rounded-xl flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-400">Stored Snapshot Footprint (Database)</p>
              <p className="text-xl font-bold text-cyan-400 mt-1">{status.totalSnapshotSize || '0 B'}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-400">Live Business Records</p>
              <p className="text-xs font-medium text-white mt-1">{status.liveRecordSummary}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: Server, label: 'Database', value: status.databaseEngine || '—' },
              { icon: FileCheck, label: 'Format', value: status.backupFormat },
              { icon: Lock, label: 'Integrity', value: 'SHA-256 Verified' },
              { icon: Shield, label: 'Access', value: 'JWT Owner Auth' },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-2.5 p-3 bg-white/5 rounded-xl">
                <item.icon className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs text-gray-500">{item.label}</p>
                  <p className="text-xs font-medium text-white truncate">{item.value}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-start gap-2">
            <Info className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
            <p className="text-xs text-gray-400">
              Backups export live business data (products, customers, sales, and business settings) in{' '}
              <strong className="text-emerald-400">versioned JSON v{status.appVersion ? '2.0' : '2.0'}</strong> with SHA-256 verification. Passwords and DB credentials are never exported.
            </p>
          </div>
        </div>

        {/* Automatic Backup & Restore Policy */}
        <div className="glass-card p-6 space-y-4">
          <h3 className="font-semibold text-white flex items-center gap-2">
            <Calendar className="w-4 h-4 text-indigo-400" /> Backup Schedule &amp; Restore Policy
          </h3>

          <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5">
            <div>
              <p className="text-sm font-medium text-white">Automatic Scheduled Backups</p>
              <p className="text-xs text-gray-500">Disabled — manual export &amp; local download recommended</p>
            </div>
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">
              Disabled
            </span>
          </div>

          <div className="p-4 bg-white/5 rounded-xl space-y-1.5">
            <p className="text-xs font-semibold text-white">Why Automatic Backups Are Disabled</p>
            <p className="text-xs text-gray-400 leading-relaxed">
              {status.autoBackupReason ||
                'Render container filesystems are ephemeral and reset across deploys/restarts, and no external object storage (such as paid cloud buckets) is attached. Use Backup Now and Download to save verified JSON backups directly to your device.'}
            </p>
          </div>

          <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
              <div className="text-xs text-gray-400">
                <p className="text-amber-400 font-semibold mb-1">Safe Transactional Restore</p>
                Before restoring from any file or snapshot, BizFlow validates the JSON schema, format version, SHA-256 checksum, and all records, then automatically creates a <strong className="text-white">Safety Backup</strong> before updating the database inside a single transaction.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Backup history */}
      <div className="glass-card overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold text-white flex items-center gap-2">
            <Database className="w-4 h-4 text-purple-400" />
            Backup History
            <span className="text-xs text-gray-500 font-normal">({filteredHistory.length} records)</span>
          </h3>
          <div className="flex gap-1.5 flex-wrap">
            {[
              { id: 'all', label: 'All' },
              { id: 'success', label: 'Success' },
              { id: 'failed', label: 'Failed' },
              { id: 'manual', label: 'Manual' },
              { id: 'safety', label: 'Safety' },
            ].map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all
                  ${activeTab === tab.id ? 'bg-purple-500 text-white' : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'}`}>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/8">
                {['File Name', 'Size', 'Type', 'Created', 'Records', 'Format', 'Status', 'Actions'].map(h => (
                  <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredHistory.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-gray-500">
                    <Database className="w-10 h-10 mx-auto mb-3 opacity-25" />
                    <p className="text-sm">
                      {history.length === 0 ? 'No database backups created yet' : 'No backups match this filter'}
                    </p>
                  </td>
                </tr>
              ) : filteredHistory.map((b, idx) => {
                const isSuccess = b.status === 'SUCCESS'
                const badge = getBackupTypeBadge(b.backupType)
                return (
                  <motion.tr key={b.id}
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: idx * 0.03 }}
                    className="hover:bg-white/3 transition-colors">
                    <td className="px-5 py-4">
                      <p className="text-xs font-mono text-gray-300 max-w-[230px] truncate" title={b.fileName}>
                        {b.fileName}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-400 whitespace-nowrap">{b.fileSize || '—'}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${badge.className}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-gray-500 whitespace-nowrap">
                      {formatDateTime(b.completedAt || b.startedAt)}
                    </td>
                    <td className="px-5 py-4 text-xs text-gray-300 whitespace-nowrap">
                      {b.recordSummary || '—'}
                    </td>
                    <td className="px-5 py-4">
                      <span className="text-xs font-mono text-cyan-400/90 whitespace-nowrap">
                        JSON v{b.formatVersion || '2.0'}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap
                        ${isSuccess ? 'text-emerald-400' : 'text-red-400'}`}>
                        {isSuccess
                          ? <CheckCircle className="w-3.5 h-3.5" />
                          : <XCircle className="w-3.5 h-3.5" />}
                        {b.status}
                      </span>
                      {!isSuccess && b.errorMessage && (
                        <p className="text-xs text-red-400/70 mt-0.5 max-w-[160px] truncate" title={b.errorMessage}>
                          {b.errorMessage}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {isSuccess && b.downloadable !== false ? (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleDownload(b)}
                            disabled={downloadingId === b.id}
                            className="flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300
                                       bg-cyan-500/10 hover:bg-cyan-500/20 px-2.5 py-1.5 rounded-lg transition-all whitespace-nowrap disabled:opacity-50"
                          >
                            <Download className="w-3 h-3" />
                            {downloadingId === b.id ? 'Downloading…' : 'Download'}
                          </button>
                          <button
                            onClick={() => setRestoreTarget({
                              mode: 'history',
                              id: b.id,
                              fileName: b.fileName,
                              fileSize: b.fileSize,
                              createdAt: b.completedAt || b.startedAt,
                              formatVersion: b.formatVersion || '2.0',
                              recordSummary: b.recordSummary,
                            })}
                            className="flex items-center gap-1 text-xs font-medium text-orange-400 hover:text-orange-300
                                       bg-orange-500/10 hover:bg-orange-500/20 px-2.5 py-1.5 rounded-lg transition-all whitespace-nowrap"
                          >
                            <RotateCcw className="w-3 h-3" /> Restore
                          </button>
                        </div>
                      ) : (
                        <span className="text-gray-700 text-xs">—</span>
                      )}
                    </td>
                  </motion.tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Restore confirmation modal */}
      <AnimatePresence>
        {restoreTarget && (
          <RestoreModal
            target={restoreTarget}
            onConfirm={confirmRestore}
            onCancel={() => !restoring && setRestoreTarget(null)}
            restoring={restoring}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
