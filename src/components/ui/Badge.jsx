import React from 'react'

const VARIANTS = {
  green:  'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  orange: 'bg-orange-500/20  text-orange-400  border-orange-500/30',
  red:    'bg-red-500/20     text-red-400     border-red-500/30',
  blue:   'bg-blue-500/20    text-blue-400    border-blue-500/30',
  purple: 'bg-purple-500/20  text-purple-400  border-purple-500/30',
  cyan:   'bg-cyan-500/20    text-cyan-400    border-cyan-500/30',
  gray:   'bg-gray-500/20    text-gray-400    border-gray-500/30',
}

export default function Badge({ children, variant = 'blue', className = '' }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${VARIANTS[variant] ?? VARIANTS.blue} ${className}`}>
      {children}
    </span>
  )
}
