import React, { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { X, Info } from 'lucide-react'
import Sidebar from './Sidebar'
import TopNav from './TopNav'

export default function DashboardLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [showDemoBanner, setShowDemoBanner] = useState(true)

  const isDemo = localStorage.getItem('bizflow_token') === 'demo-token-no-backend'

  return (
    <div className="flex h-screen bg-dashboard overflow-hidden">
      <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(v => !v)} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Demo mode banner */}
        {isDemo && showDemoBanner && (
          <div className="flex items-center justify-between px-4 py-2 bg-gradient-to-r from-indigo-600/90 to-cyan-600/90 text-white text-xs flex-shrink-0">
            <div className="flex items-center gap-2">
              <Info className="w-3.5 h-3.5 flex-shrink-0" />
              <span>
                <strong>Demo Mode</strong> — displaying sample data. Connect the Spring Boot backend + MySQL to use live data.
              </span>
            </div>
            <button onClick={() => setShowDemoBanner(false)} className="ml-4 hover:opacity-70 transition-opacity flex-shrink-0">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        <TopNav />
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
