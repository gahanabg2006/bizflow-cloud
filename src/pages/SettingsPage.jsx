import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Building2, User, Bell, Shield, Palette, Globe, DollarSign,
  Save, Eye, EyeOff, CheckCircle, AlertTriangle
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { authService } from '../services/authService'
import toast from 'react-hot-toast'

const CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
]

const THEMES = [
  { id: 'dark-navy', name: 'Dark Navy', preview: 'from-[#080d22] to-[#0d1333]' },
  { id: 'dark-slate', name: 'Dark Slate', preview: 'from-slate-900 to-slate-800' },
  { id: 'dark-forest', name: 'Dark Forest', preview: 'from-gray-900 to-emerald-950' },
]

const CATEGORIES = ['Grocery Store', 'Stationery Shop', 'Clothing Store', 'Electronics Shop', 'Pharmacy', 'Restaurant', 'Hardware Store', 'Other']

function Section({ title, icon: Icon, children }) {
  return (
    <div className="glass-card p-6">
      <div className="flex items-center gap-3 mb-5 pb-4 border-b border-white/8">
        <div className="w-8 h-8 bg-indigo-500/10 rounded-xl flex items-center justify-center">
          <Icon className="w-4 h-4 text-indigo-400" />
        </div>
        <h3 className="font-semibold text-white">{title}</h3>
      </div>
      {children}
    </div>
  )
}

export default function SettingsPage() {
  const { user, business, isDemo, updateUser, updateBusiness, updateToken } = useAuth()
  const [businessForm, setBusinessForm] = useState({
    name: business?.name || '',
    category: business?.category || 'Grocery Store',
    phone: business?.phone || '',
    address: business?.address || '',
    taxRate: business?.taxRate ?? 18,
    currency: business?.currency || 'INR',
    lowStockThreshold: business?.lowStockThreshold ?? 10,
  })
  const [ownerForm, setOwnerForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
  })
  const [passForm, setPassForm] = useState({ current: '', newPass: '', confirm: '' })
  const [showPasses, setShowPasses] = useState({ current: false, new: false, confirm: false })
  const [notifPrefs, setNotifPrefs] = useState({
    lowStock: true, outOfStock: true, saleComplete: true, backupDone: true, backupFail: true
  })
  const [theme, setTheme] = useState('dark-navy')
  const [saving, setSaving] = useState('')

  useEffect(() => {
    if (isDemo) return
    authService.getSettings()
      .then(res => {
        if (res?.business) {
          updateBusiness(res.business)
          setBusinessForm({
            name: res.business.name || '',
            category: res.business.category || 'Grocery Store',
            phone: res.business.phone || '',
            address: res.business.address || '',
            taxRate: res.business.taxRate ?? 18,
            currency: res.business.currency || 'INR',
            lowStockThreshold: res.business.lowStockThreshold ?? 10,
          })
        }
        if (res?.user) {
          updateUser(res.user)
          setOwnerForm({
            name: res.user.name || '',
            email: res.user.email || '',
            phone: res.user.phone || '',
          })
        }
      })
      .catch(() => {})
  }, [isDemo]) // eslint-disable-line

  const save = async (section, data) => {
    setSaving(section)
    try {
      if (isDemo) {
        await new Promise(r => setTimeout(r, 300))
        if (section === 'business' || section === 'prefs') {
          updateBusiness({ ...business, ...data })
        } else if (section === 'owner') {
          updateUser({ ...user, ...data })
        }
        toast.success('Settings saved (Demo)')
        return
      }
      if (section === 'business' || section === 'prefs') {
        const updated = await authService.updateBusiness({
          name: data.name,
          category: data.category,
          phone: data.phone,
          address: data.address,
          currency: data.currency,
          taxRate: Number(data.taxRate),
          lowStockThreshold: parseInt(data.lowStockThreshold, 10) || 10,
        })
        updateBusiness(updated)
      } else if (section === 'owner') {
        const updated = await authService.updateOwner(data)
        if (updated?.user) updateUser(updated.user)
        if (updated?.business) updateBusiness(updated.business)
        if (updated?.token) updateToken(updated.token)
      }
      toast.success('Settings saved')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save settings')
    } finally {
      setSaving('')
    }
  }

  const handlePasswordChange = async () => {
    if (!passForm.current || !passForm.newPass) { toast.error('Fill all password fields'); return }
    if (passForm.newPass !== passForm.confirm) { toast.error('New passwords do not match'); return }
    if (passForm.newPass.length < 8) { toast.error('Minimum 8 characters'); return }
    setSaving('password')
    try {
      if (!isDemo) {
        await authService.changePassword(passForm.current, passForm.newPass)
      } else {
        await new Promise(r => setTimeout(r, 300))
      }
      toast.success('Password changed successfully')
      setPassForm({ current: '', newPass: '', confirm: '' })
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password')
    } finally {
      setSaving('')
    }
  }

  const InputField = ({ label, value, onChange, type = 'text', placeholder }) => (
    <div>
      <label className="block text-xs font-medium text-gray-400 mb-1.5">{label}</label>
      <input type={type} value={value} onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="input-field text-sm py-2.5" />
    </div>
  )

  return (
    <div className="page-wrapper">
      <div>
        <h1 className="section-title">Settings</h1>
        <p className="section-subtitle">Configure your business preferences and account settings</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Business Profile */}
        <Section title="Business Profile" icon={Building2}>
          <div className="space-y-4">
            <InputField label="Business Name" value={businessForm.name}
              onChange={v => setBusinessForm(f => ({ ...f, name: v }))} placeholder="Your business name" />
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">Business Category</label>
              <select value={businessForm.category} onChange={e => setBusinessForm(f => ({ ...f, category: e.target.value }))}
                className="input-field text-sm py-2.5">
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <InputField label="Phone Number" value={businessForm.phone}
              onChange={v => setBusinessForm(f => ({ ...f, phone: v }))} placeholder="+91 98765 43210" />
            <InputField label="Address" value={businessForm.address}
              onChange={v => setBusinessForm(f => ({ ...f, address: v }))} placeholder="Business address" />
            <button onClick={() => save('business', businessForm)} disabled={saving === 'business'}
              className="btn-primary flex items-center gap-2 mt-2">
              {saving === 'business' ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
              Save Business Info
            </button>
          </div>
        </Section>

        {/* Owner Info */}
        <Section title="Owner Information" icon={User}>
          <div className="space-y-4">
            <InputField label="Full Name" value={ownerForm.name}
              onChange={v => setOwnerForm(f => ({ ...f, name: v }))} placeholder="Your full name" />
            <InputField label="Email Address" value={ownerForm.email}
              onChange={v => setOwnerForm(f => ({ ...f, email: v }))} type="email" placeholder="email@example.com" />
            <InputField label="Phone" value={ownerForm.phone}
              onChange={v => setOwnerForm(f => ({ ...f, phone: v }))} placeholder="Phone number" />
            <button onClick={() => save('owner', ownerForm)} disabled={saving === 'owner'}
              className="btn-primary flex items-center gap-2 mt-2">
              {saving === 'owner' ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
              Save Owner Info
            </button>
          </div>
        </Section>

        {/* Business Preferences */}
        <Section title="Business Preferences" icon={Globe}>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">Currency</label>
              <select value={businessForm.currency} onChange={e => setBusinessForm(f => ({ ...f, currency: e.target.value }))}
                className="input-field text-sm py-2.5">
                {CURRENCIES.map(c => (
                  <option key={c.code} value={c.code}>{c.symbol} — {c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">Tax Rate (%)</label>
              <input type="number" min="0" max="100" value={businessForm.taxRate}
                onChange={e => setBusinessForm(f => ({ ...f, taxRate: e.target.value }))}
                className="input-field text-sm py-2.5 w-32" />
              <p className="text-xs text-gray-600 mt-1">Default GST/tax rate applied to invoices</p>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">Low Stock Alert Threshold</label>
              <input type="number" min="1" max="1000" value={businessForm.lowStockThreshold}
                onChange={e => setBusinessForm(f => ({ ...f, lowStockThreshold: e.target.value }))}
                className="input-field text-sm py-2.5 w-32" />
              <p className="text-xs text-gray-600 mt-1">Alert when product quantity falls below this level</p>
            </div>
            <button onClick={() => save('prefs', businessForm)} disabled={saving === 'prefs'}
              className="btn-primary flex items-center gap-2 mt-2">
              {saving === 'prefs' ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
              Save Preferences
            </button>
          </div>
        </Section>

        {/* Password */}
        <Section title="Change Password" icon={Shield}>
          <div className="space-y-4">
            {[
              { key: 'current', label: 'Current Password', value: passForm.current, field: 'current' },
              { key: 'new', label: 'New Password', value: passForm.newPass, field: 'newPass' },
              { key: 'confirm', label: 'Confirm New Password', value: passForm.confirm, field: 'confirm' },
            ].map(({ key, label, value, field }) => (
              <div key={key}>
                <label className="block text-xs font-medium text-gray-400 mb-1.5">{label}</label>
                <div className="relative">
                  <input
                    type={showPasses[key] ? 'text' : 'password'}
                    value={value}
                    onChange={e => setPassForm(f => ({ ...f, [field]: e.target.value }))}
                    placeholder="••••••••"
                    className="input-field text-sm py-2.5 pr-10"
                  />
                  <button type="button" onClick={() => setShowPasses(p => ({ ...p, [key]: !p[key] }))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
                    {showPasses[key] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            ))}
            {passForm.newPass && passForm.confirm && passForm.newPass === passForm.confirm && (
              <p className="text-emerald-400 text-xs flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Passwords match</p>
            )}
            <button onClick={handlePasswordChange} disabled={saving === 'password'}
              className="btn-primary flex items-center gap-2 mt-2">
              {saving === 'password' ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Shield className="w-4 h-4" />}
              Change Password
            </button>
          </div>
        </Section>

        {/* Notifications */}
        <Section title="Notification Preferences" icon={Bell}>
          <div className="space-y-3">
            {[
              { key: 'lowStock', label: 'Low Stock Alerts', desc: 'When product qty falls below threshold' },
              { key: 'outOfStock', label: 'Out of Stock Alerts', desc: 'When a product runs out completely' },
              { key: 'saleComplete', label: 'Sale Notifications', desc: 'After every successful sale' },
              { key: 'backupDone', label: 'Backup Success', desc: 'When a backup completes successfully' },
              { key: 'backupFail', label: 'Backup Failure', desc: 'When a backup fails' },
            ].map(({ key, label, desc }) => (
              <div key={key} className="flex items-center justify-between p-3.5 bg-white/5 rounded-xl">
                <div>
                  <p className="text-sm font-medium text-white">{label}</p>
                  <p className="text-xs text-gray-500">{desc}</p>
                </div>
                <button onClick={() => setNotifPrefs(p => ({ ...p, [key]: !p[key] }))}
                  className={`relative w-10 h-5.5 rounded-full transition-colors duration-200
                    ${notifPrefs[key] ? 'bg-indigo-500' : 'bg-white/10'}`}>
                  <div className={`absolute top-0.5 w-4.5 h-4.5 bg-white rounded-full shadow transition-transform duration-200
                    ${notifPrefs[key] ? 'translate-x-5' : 'translate-x-0.5'}`} />
                </button>
              </div>
            ))}
            <button onClick={() => save('notifs', notifPrefs)} disabled={saving === 'notifs'}
              className="btn-primary flex items-center gap-2 mt-2">
              {saving === 'notifs' ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
              Save Notifications
            </button>
          </div>
        </Section>

        {/* Theme */}
        <Section title="Theme" icon={Palette}>
          <div className="space-y-3">
            {THEMES.map(t => (
              <button key={t.id} onClick={() => setTheme(t.id)}
                className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-all duration-200
                  ${theme === t.id ? 'border-indigo-500/50 bg-indigo-500/10' : 'border-white/8 bg-white/5 hover:bg-white/8'}`}>
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${t.preview} flex-shrink-0 border border-white/10`} />
                <span className="text-sm font-medium text-white">{t.name}</span>
                {theme === t.id && <CheckCircle className="w-4 h-4 text-indigo-400 ml-auto" />}
              </button>
            ))}
            <p className="text-xs text-gray-500 mt-2">More themes coming soon</p>
          </div>
        </Section>
      </div>
    </div>
  )
}
