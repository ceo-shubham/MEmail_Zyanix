import React, { useState } from 'react'
import {
  LayoutDashboard,
  Search,
  Mail,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  Zap,
} from 'lucide-react'

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'search', label: 'Find Companies', icon: Search },
  { id: 'email', label: 'Email Campaign', icon: Mail },
  { id: 'campaigns', label: 'History', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export default function Sidebar({ activePage, setActivePage }) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <aside
      className={`flex flex-col h-screen bg-zyanix-card border-r border-zyanix-border transition-all duration-300 ${
        collapsed ? 'w-16' : 'w-60'
      }`}
    >
      {/* Logo */}
      <div className="flex items-center justify-between px-4 py-5 border-b border-zyanix-border">
        {!collapsed && (
          <div className="flex items-center gap-2 animate-fade-in">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-zyanix-purple to-zyanix-cyan flex items-center justify-center">
              <Zap size={16} className="text-white" />
            </div>
            <div>
              <div className="font-black text-sm tracking-widest gradient-text">ZYANIX</div>
              <div className="text-[9px] text-zyanix-dim tracking-wider uppercase">AI Outreach</div>
            </div>
          </div>
        )}
        {collapsed && (
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-zyanix-purple to-zyanix-cyan flex items-center justify-center mx-auto">
            <Zap size={16} className="text-white" />
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={`p-1 rounded-md text-zyanix-dim hover:text-zyanix-text hover:bg-zyanix-muted transition-colors ${collapsed ? 'mx-auto mt-2' : ''}`}
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-4 space-y-1">
        {navItems.map(({ id, label, icon: Icon }) => {
          const active = activePage === id
          return (
            <button
              key={id}
              onClick={() => setActivePage(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                active
                  ? 'bg-gradient-to-r from-zyanix-purple/20 to-zyanix-blue/10 text-white border border-zyanix-purple/30'
                  : 'text-zyanix-dim hover:text-zyanix-text hover:bg-zyanix-muted'
              } ${collapsed ? 'justify-center' : ''}`}
              title={collapsed ? label : ''}
            >
              <Icon
                size={18}
                className={active ? 'text-zyanix-purple' : 'text-current'}
              />
              {!collapsed && <span>{label}</span>}
              {!collapsed && active && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-zyanix-cyan" />
              )}
            </button>
          )
        })}
      </nav>

      {/* Footer */}
      {!collapsed && (
        <div className="p-4 border-t border-zyanix-border animate-fade-in">
          <div className="text-[10px] text-zyanix-dim text-center">
            <span className="gradient-text font-bold">ZYANIX</span>
            <span className="block opacity-50 mt-0.5">v1.0.0 · AI Powered</span>
          </div>
        </div>
      )}
    </aside>
  )
}
