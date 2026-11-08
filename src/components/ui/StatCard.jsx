import React from 'react'
import { motion } from 'framer-motion'
import { TrendingUp, TrendingDown } from 'lucide-react'

export default function StatCard({ title, value, change, icon: Icon, gradient, prefix = '', delay = 0 }) {
  const positive = (change ?? 0) >= 0
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.35 }}
      className={`rounded-2xl p-6 relative overflow-hidden text-white ${gradient}`}
    >
      {/* Decorative circles */}
      <div className="absolute -right-6 -top-6 w-28 h-28 bg-white/10 rounded-full pointer-events-none" />
      <div className="absolute -right-2 -bottom-5 w-16 h-16 bg-white/5 rounded-full pointer-events-none" />

      <div className="relative z-10">
        <div className="flex items-start justify-between mb-4">
          <p className="text-white/75 text-sm font-medium">{title}</p>
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
            <Icon className="w-5 h-5 text-white" />
          </div>
        </div>
        <p className="text-3xl font-extrabold tracking-tight mb-2">
          {prefix}{value}
        </p>
        {change !== undefined && (
          <div className={`flex items-center gap-1 text-xs font-medium ${positive ? 'text-emerald-200' : 'text-red-200'}`}>
            {positive ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
            {Math.abs(change)}% vs last period
          </div>
        )}
      </div>
    </motion.div>
  )
}
