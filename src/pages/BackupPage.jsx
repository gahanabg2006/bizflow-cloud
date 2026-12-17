import React, { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Cloud, Upload, CheckCircle, XCircle, Clock, Database, Shield,
  AlertTriangle, RotateCcw, HardDrive, RefreshCw, Info,
  Calendar, Zap, Lock, Server, Activity
} from 'lucide-react'
import { backupService } from '../services/backupService'
import { useAuth } from '../context/AuthContext'
import { formatDateTime } from '../utils/formatters'
import toast from 'react-hot-toast'

// ── Mock data – used when backend is not running ────────────────────
const MOCK_HISTORY = [
  {
    id: 1, fileName: 'backup_bizflow_db_biz1_20261106_180000.sql.gz',
    fileSize: '2.4 MB', status: 'SUCCESS', backupType: 'MANUAL',
    startedAt: '2026-11-06T18:00:00', completedAt: '2026-11-06T18:00:45',
    s3Key: 'backups/business-1/backup_bizflow_db_biz1_20261106_180000.sql.gz',
    s3Bucket: 'bizflow-backups-prod',
  },
  {
    id: 2, fileName: 'backup_bizflow_db_biz1_20261106_060000.sql.gz',
    fileSize: '2.3 MB', status: 'SUCCESS', backupType: 'SCHEDULED',
    startedAt: '2026-11-06T06:00:00', completedAt: '2026-11-06T06:00:38',
    s3Key: 'backups/business-1/backup_bizflow_db_biz1_20261106_060000.sql.gz',
    s3Bucket: 'bizflow-backups-prod',
  },
  {
    id: 3, fileName: 'backup_bizflow_db_biz1_20261105_060000.sql.gz',
    fileSize: '2.2 MB', status: 'SUCCESS', backupType: 'SCHEDULED',
    startedAt: '2026-11-05T06:00:00', completedAt: '2026-11-05T06:00:41',
    s3Key: 'backups/business-1/backup_bizflow_db_biz1_20261105_060000.sql.gz',
    s3Bucket: 'bizflow-backups-prod',
  },
  {
    id: 4, fileName: 'backup_bizflow_db_biz1_20261104_060000.sql.gz',
    fileSize: '2.1 MB', status: 'FAILED', backupType: 'SCHEDULED',
    startedAt: '2026-11-04T06:00:00', completedAt: '2026-11-04T06:00:12',
    s3Key: null, s3Bucket: 'bizflow-backups-prod',
    errorMessage: 'Connection timeout to AWS S3',
  },
  {
    id: 5, fileName: 'backup_bizflow_db_biz1_20261103_060000.sql.gz',
    fileSize: '2.0 MB', status: 'SUCCESS', backupType: 'SCHEDULED',
    startedAt: '2026-11-03T06:00:00', completedAt: '2026-11-03T06:00:36',
    s3Key: 'backups/business-1/backup_bizflow_db_biz1_20261103_060000.sql.gz',
    s3Bucket: 'bizflow-backups-prod',
  },
  {
    id: 6, fileName: 'backup_bizflow_db_biz1_20261102_060000.sql.gz',
    fileSize: '1.9 MB', status: 'SUCCESS', backupType: 'SCHEDULED',
    startedAt: '2026-11-02T06:00:00', completedAt: '2026-11-02T06:00:33',
    s3Key: 'backups/business-1/backup_bizflow_db_biz1_20261102_060000.sql.gz',
    s3Bucket: 'bizflow-backups-prod',
  },
  {
    id: 7, fileName: 'backup_bizflow_db_biz1_20261101_060000.sql.gz',
    fileSize: '1.8 MB', status: 'SUCCESS', backupType: 'MANUAL',
    startedAt: '2026-11-01T10:22:00', completedAt: '2026-11-01T10:22:31',
    s3Key: 'backups/business-1/backup_bizflow_db_biz1_20261101_060000.sql.gz',
    s3Bucket: 'bizflow-backups-prod',
  },
]

const MOCK_STATUS = {
  storageUsed: '12.4 GB',
  storageTotal: '50 GB',
  storagePercent: 24.8,
  lastBackup: '2026-11-06T18:00:45',
  nextScheduled: '2026-11-07T06:00:00',
  successRate: 92,
  totalBackups: MOCK_HISTORY.length,
  s3Bucket: 'bizflow-backups-prod',
  awsRegion: 'ap-south-1 (Mumbai)',
}

// ── Backup progress steps ───────────────────────────────────────────
const BACKUP_STEPS = [
  { label: 'Connecting to database…', duration: 600 },
  { label: 'Running mysqldump…', duration: 1200 },
  { label: 'Compressing backup file…', duration: 700 },
  { label: 'Encrypting with AES-256…', duration: 500 },
  { label: 'Uploading to AWS S3…', duration: 1400 },
  { label: 'Verifying integrity…', duration: 400 },
]

// ── Restore confirmation modal ──────────────────────────────────────
function RestoreModal({ backup, onConfirm, onCancel, restoring }) {
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={e => e.target === e.currentTarget && onCancel()}>
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="bg-[#0f1629] border border-white/10 rounded-2xl shadow-2xl w-full max-w-md p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-orange-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-5 h-5 text-orange-400" />
          </div>
          <div>
            <h3 className="font-bold text-white">Confirm Data Restore</h3>
            <p className="text-xs text-gray-500">This action cannot be undone</p>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-xl p-4 mb-5 space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-gray-500">File</span>
            <span className="text-white font-mono text-right max-w-[60%] break-all">{backup.fileName}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-gray-500">Backed up</span>
            <span className="text-white">{formatDateTime(backup.startedAt)}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-gray-500">Size</span>
            <span className="text-white">{backup.fileSize}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-gray-500">S3 Location</span>
            <span className="text-cyan-400 font-mono text-right max-w-[60%] break-all">{backup.s3Key}</span>
          </div>
        </div>

        <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 mb-5">
          <p className="text-xs text-amber-300">
            ⚠️ Restoring will <strong>overwrite all current data</strong> with the snapshot from {formatDateTime(backup.startedAt)}.
            Any records created after this backup will be permanently lost.
          </p>
        </div>

        <div className="flex gap-3">
          <button onClick={onCancel} className="btn-secondary flex-1">Cancel</button>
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

// ── Backup progress overlay ─────────────────────────────────────────
function BackupProgress({ step, stepLabel, progress }) {
  return (
    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
      className="glass-card p-5 border-indigo-500/30">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-8 h-8 bg-indigo-500/20 rounded-xl flex items-center justify-center">
          <Activity className="w-4 h-4 text-indigo-400 animate-pulse" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-white">Backup in progress</p>
          <p className="text-xs text-indigo-300">{stepLabel}</p>
        </div>
        <span className="text-sm font-bold text-indigo-400">{progress}%</span>
      </div>
      <div className="h-2 bg-white/5 rounded-full overflow-hidden">
        <motion.div
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 rounded-full"
        />
      </div>
      <div className="flex items-center gap-1.5 mt-2">
        {BACKUP_STEPS.map((s, i) => (
          <div key={i} className={`flex-1 h-1 rounded-full transition-all duration-300
            ${i < step ? 'bg-indigo-500' : i === step ? 'bg-indigo-300 animate-pulse' : 'bg-white/10'}`} />
        ))}
      </div>
    </motion.div>
  )
}

const EMPTY_STATUS = {
  lastBackup: null,
  totalBackups: 0,
  successRate: 100,
  s3Bucket: 'bizflow-backups-dev',
  awsRegion: 'ap-south-1',
  storageUsed: '0 B',
  storageTotal: '50 GB',
  storagePercent: 0,
}

export default function BackupPage() {
  const { isDemo } = useAuth()
  const [history, setHistory]           = useState(() => (isDemo ? MOCK_HISTORY : []))
  const [status, setStatus]             = useState(() => (isDemo ? MOCK_STATUS : EMPTY_STATUS))
  const [loading, setLoading]           = useState(false)
  const [running, setRunning]           = useState(false)
  const [backupStep, setBackupStep]     = useState(0)
  const [backupProgress, setBackupProgress] = useState(0)
  const [stepLabel, setStepLabel]       = useState('')
  const [restoreTarget, setRestoreTarget] = useState(null)
  const [restoring, setRestoring]       = useState(false)
  const [scheduleEnabled, setScheduleEnabled] = useState(true)
  const [scheduleTime, setScheduleTime] = useState('06:00')
  const [activeTab, setActiveTab]       = useState('all')

  // ── Load live data on mount ───────────────────────────────────────
  const loadData = useCallback(async () => {
    if (isDemo) {
      setHistory(MOCK_HISTORY)
      setStatus(MOCK_STATUS)
      return
    }
    setLoading(true)
    try {
      const [hist, stat] = await Promise.all([
        backupService.getHistory(),
        backupService.getStatus(),
      ])
      if (Array.isArray(hist)) setHistory(hist)
      if (stat && typeof stat === 'object') setStatus(stat)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load backup status')
    } finally {
      setLoading(false)
    }
  }, [isDemo])

  useEffect(() => { loadData() }, [loadData])

  // ── Run animated backup steps ─────────────────────────────────────
  const triggerBackup = async () => {
    setRunning(true)
    setBackupStep(0)
    setBackupProgress(0)

    for (let i = 0; i < BACKUP_STEPS.length; i++) {
      setBackupStep(i)
      setStepLabel(BACKUP_STEPS[i].label)
      setBackupProgress(Math.round(((i) / BACKUP_STEPS.length) * 90))
      await new Promise(r => setTimeout(r, BACKUP_STEPS[i].duration))
    }
    setBackupProgress(95)

    if (isDemo) {
      setBackupProgress(100)
      await new Promise(r => setTimeout(r, 300))
      const now = new Date()
      const ts  = now.toISOString().replace(/[-:T.]/g, '').slice(0, 14)
      const newBackup = {
        id:           Date.now(),
        fileName:     `backup_bizflow_db_biz1_${ts}.sql.gz`,
        fileSize:     `${(2.3 + Math.random() * 0.4).toFixed(1)} MB`,
        status:       'SUCCESS',
        backupType:   'MANUAL',
        startedAt:    now.toISOString(),
        completedAt:  new Date(Date.now() + 4800).toISOString(),
        s3Key:        `backups/business-1/backup_bizflow_db_biz1_${ts}.sql.gz`,
        s3Bucket:     'bizflow-backups-prod',
      }
      setHistory(prev => [newBackup, ...prev])
      setStatus(prev => ({
        ...prev,
        lastBackup:    newBackup.completedAt,
        totalBackups:  prev.totalBackups + 1,
      }))
      toast.success('Backup completed (Demo)!', { duration: 4000 })
      setRunning(false)
      setBackupProgress(0)
      return
    }

    try {
      const created = await backupService.triggerManual()
      setBackupProgress(100)
      await new Promise(r => setTimeout(r, 300))
      if (created) {
        setHistory(prev => [created, ...prev])
      }
      await loadData()
      toast.success('Backup completed!', { duration: 4000 })
    } catch (err) {
      toast.error(err.response?.data?.message || 'Backup failed')
    } finally {
      setRunning(false)
      setBackupProgress(0)
    }
  }

  // ── Restore flow ──────────────────────────────────────────────────
  const confirmRestore = async () => {
    setRestoring(true)
    const toastId = toast.loading('Restoring backup…')
    if (isDemo) {
      await new Promise(r => setTimeout(r, 1200))
      toast.success('Restore completed (demo mode).', { id: toastId })
      setRestoring(false)
      setRestoreTarget(null)
      return
    }
    try {
      await backupService.restore(restoreTarget.id)
      toast.success('Data restored successfully!', { id: toastId })
      await loadData()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Restore failed', { id: toastId })
    } finally {
      setRestoring(false)
      setRestoreTarget(null)
    }
  }

  // ── Filtered history ──────────────────────────────────────────────
  const filteredHistory = history.filter(b => {
    if (activeTab === 'all')       return true
    if (activeTab === 'success')   return b.status === 'SUCCESS'
    if (activeTab === 'failed')    return b.status === 'FAILED'
    if (activeTab === 'manual')    return b.backupType === 'MANUAL'
    if (activeTab === 'scheduled') return b.backupType === 'SCHEDULED'
    return true
  })

  const successCount   = history.filter(b => b.status === 'SUCCESS').length
  const failedCount    = history.filter(b => b.status === 'FAILED').length
  const storagePercent = Math.min(100, status.storagePercent ?? 0)

  return (
    <div className="page-wrapper">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="section-title">Cloud Backup</h1>
          <p className="section-subtitle">Automated & manual backups stored on AWS S3 with AES-256 encryption</p>
        </div>
        <div className="flex gap-3">
          <button onClick={loadData} disabled={loading}
            className="btn-secondary flex items-center gap-2 text-sm">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button onClick={triggerBackup} disabled={running}
            className="btn-primary flex items-center gap-2">
            {running
              ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Backing up…</>
              : <><Upload className="w-4 h-4" /> Backup Now</>}
          </button>
        </div>
      </div>

      {/* Animated backup progress */}
      <AnimatePresence>
        {running && (
          <BackupProgress step={backupStep} stepLabel={stepLabel} progress={backupProgress} />
        )}
      </AnimatePresence>

      {/* Status Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            icon: Cloud,
            label: 'S3 Bucket',
            value: status.s3Bucket,
            sub: status.awsRegion,
            color: 'text-cyan-400',
            bg: 'bg-cyan-500/10',
            border: 'border-cyan-500/20',
          },
          {
            icon: CheckCircle,
            label: 'Last Backup',
            value: formatDateTime(status.lastBackup),
            sub: '✓ Successful',
            color: 'text-emerald-400',
            bg: 'bg-emerald-500/10',
            border: 'border-emerald-500/20',
          },
          {
            icon: Clock,
            label: 'Next Scheduled',
            value: formatDateTime(status.nextScheduled),
            sub: 'Auto daily backup',
            color: 'text-indigo-400',
            bg: 'bg-indigo-500/10',
            border: 'border-indigo-500/20',
          },
          {
            icon: Shield,
            label: 'Success Rate',
            value: `${status.successRate}%`,
            sub: `${status.totalBackups} total backups`,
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
            <p className={`text-sm font-bold ${s.color} leading-snug`}>{s.value}</p>
            <p className="text-xs text-gray-600 mt-0.5">{s.sub}</p>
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

      {/* Storage + Schedule */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

        {/* Storage gauge */}
        <div className="glass-card p-6 space-y-5">
          <h3 className="font-semibold text-white flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-cyan-400" /> Cloud Storage Usage
          </h3>
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-gray-400">Used: <strong className="text-cyan-400">{status.storageUsed}</strong></span>
              <span className="text-gray-400">Total: <strong className="text-white">{status.storageTotal}</strong></span>
            </div>
            <div className="h-3 bg-white/5 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${storagePercent}%` }}
                transition={{ duration: 1.2, ease: 'easeOut' }}
                className={`h-full rounded-full ${storagePercent > 80 ? 'bg-gradient-to-r from-orange-500 to-red-500' : 'bg-gradient-to-r from-cyan-500 to-indigo-500'}`}
              />
            </div>
            <p className="text-xs text-gray-500 mt-1.5">{storagePercent}% of {status.storageTotal} used</p>
          </div>

          {/* AWS info */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: Server,   label: 'Region',     value: status.awsRegion },
              { icon: Lock,     label: 'Encryption', value: 'AES-256 / KMS' },
              { icon: Shield,   label: 'Access',     value: 'IAM Role Only' },
              { icon: Zap,      label: 'Storage',    value: 'S3 Standard-IA' },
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
              All backup files are <strong className="text-emerald-400">encrypted at rest</strong> using AWS KMS and
              in-transit with TLS 1.3. Public access is blocked. Only IAM roles can access the bucket.
            </p>
          </div>
        </div>

        {/* Schedule settings */}
        <div className="glass-card p-6 space-y-4">
          <h3 className="font-semibold text-white flex items-center gap-2">
            <Calendar className="w-4 h-4 text-indigo-400" /> Backup Schedule
          </h3>

          {/* Toggle */}
          <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
            <div>
              <p className="text-sm font-medium text-white">Automatic Daily Backups</p>
              <p className="text-xs text-gray-500">Run backup automatically every day</p>
            </div>
            <button onClick={() => setScheduleEnabled(v => !v)}
              className={`relative w-11 h-6 rounded-full transition-colors duration-200 flex-shrink-0
                ${scheduleEnabled ? 'bg-indigo-500' : 'bg-white/10'}`}>
              <motion.div
                animate={{ x: scheduleEnabled ? 20 : 2 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                className="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow"
              />
            </button>
          </div>

          {/* Time picker */}
          <AnimatePresence>
            {scheduleEnabled && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <label className="block text-xs font-medium text-gray-400 mb-1.5">Backup Time (24h format)</label>
                <div className="flex items-center gap-3">
                  <input type="time" value={scheduleTime}
                    onChange={e => setScheduleTime(e.target.value)}
                    className="input-field text-sm py-2.5 w-36" />
                  <p className="text-xs text-gray-500">Daily at {scheduleTime} (server local time)</p>
                </div>
                <p className="text-xs text-indigo-400 mt-1.5 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Next scheduled: {scheduleTime} tomorrow
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Retention policy */}
          <div className="p-4 bg-white/5 rounded-xl space-y-2">
            <p className="text-xs font-semibold text-white">Retention Policy</p>
            {[
              ['Daily backups',   'Keep for 7 days'],
              ['Weekly backups',  'Keep for 4 weeks'],
              ['Monthly backups', 'Keep for 12 months'],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between text-xs">
                <span className="text-gray-500">{label}</span>
                <span className="text-indigo-400 font-medium">{value}</span>
              </div>
            ))}
          </div>

          {/* Warning */}
          <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
              <div className="text-xs text-gray-400">
                <p className="text-amber-400 font-semibold mb-1">Before Restoring</p>
                Always take a fresh manual backup before restoring from an older snapshot.
                Restore operations overwrite all current data and cannot be undone.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Backup history */}
      <div className="glass-card overflow-hidden">
        {/* Header + filters */}
        <div className="px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold text-white flex items-center gap-2">
            <Database className="w-4 h-4 text-purple-400" />
            Backup History
            <span className="text-xs text-gray-500 font-normal">({filteredHistory.length} records)</span>
          </h3>
          <div className="flex gap-1.5 flex-wrap">
            {[
              { id: 'all', label: 'All' },
              { id: 'success', label: '✓ Success' },
              { id: 'failed', label: '✗ Failed' },
              { id: 'manual', label: 'Manual' },
              { id: 'scheduled', label: 'Scheduled' },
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
                {['File Name', 'Size', 'Type', 'Started', 'Duration', 'S3 Location', 'Status', 'Action'].map(h => (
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
                    <p className="text-sm">No backups match this filter</p>
                  </td>
                </tr>
              ) : filteredHistory.map((b, idx) => {
                const durationSec = b.completedAt
                  ? Math.round((new Date(b.completedAt) - new Date(b.startedAt)) / 1000)
                  : null
                const isSuccess = b.status === 'SUCCESS'
                return (
                  <motion.tr key={b.id}
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: idx * 0.03 }}
                    className="hover:bg-white/3 transition-colors">
                    <td className="px-5 py-4">
                      <p className="text-xs font-mono text-gray-300 max-w-[220px] truncate" title={b.fileName}>
                        {b.fileName}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-400 whitespace-nowrap">{b.fileSize || '—'}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border
                        ${b.backupType === 'MANUAL'
                          ? 'bg-purple-500/20 text-purple-400 border-purple-500/30'
                          : 'bg-blue-500/20 text-blue-400 border-blue-500/30'}`}>
                        {b.backupType}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-gray-500 whitespace-nowrap">{formatDateTime(b.startedAt)}</td>
                    <td className="px-5 py-4 text-sm text-gray-400 whitespace-nowrap">
                      {durationSec !== null ? `${durationSec}s` : '—'}
                    </td>
                    <td className="px-5 py-4">
                      {b.s3Key
                        ? <p className="text-xs font-mono text-cyan-400/80 max-w-[180px] truncate" title={b.s3Key}>{b.s3Key}</p>
                        : <span className="text-xs text-gray-600">—</span>
                      }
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
                        <p className="text-xs text-red-400/70 mt-0.5 max-w-[140px] truncate" title={b.errorMessage}>
                          {b.errorMessage}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {isSuccess && b.s3Key ? (
                        <button
                          onClick={() => setRestoreTarget(b)}
                          className="flex items-center gap-1.5 text-xs font-medium text-orange-400 hover:text-orange-300
                                     bg-orange-500/10 hover:bg-orange-500/20 px-3 py-1.5 rounded-lg transition-all whitespace-nowrap">
                          <RotateCcw className="w-3 h-3" /> Restore
                        </button>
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
            backup={restoreTarget}
            onConfirm={confirmRestore}
            onCancel={() => !restoring && setRestoreTarget(null)}
            restoring={restoring}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
