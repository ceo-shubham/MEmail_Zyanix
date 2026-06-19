import React from 'react'
import {
  Search,
  Mail,
  BarChart3,
  TrendingUp,
  Globe,
  Zap,
  ArrowRight,
  CheckCircle2,
  Clock,
  XCircle,
} from 'lucide-react'

const stats = (companies, history) => [
  {
    label: 'Companies Found',
    value: companies.length,
    icon: Globe,
    color: 'text-zyanix-purple',
    bg: 'bg-zyanix-purple/10',
  },
  {
    label: 'Emails Sent',
    value: history.filter(h => h.status === 'sent').length,
    icon: Mail,
    color: 'text-zyanix-cyan',
    bg: 'bg-zyanix-cyan/10',
  },
  {
    label: 'Pending',
    value: history.filter(h => h.status === 'pending').length,
    icon: Clock,
    color: 'text-yellow-400',
    bg: 'bg-yellow-400/10',
  },
  {
    label: 'Total Campaigns',
    value: history.length,
    icon: TrendingUp,
    color: 'text-green-400',
    bg: 'bg-green-400/10',
  },
]

const quickActions = [
  {
    page: 'search',
    label: 'Find New Companies',
    description: 'AI-powered search for potential clients globally',
    icon: Search,
    gradient: 'from-zyanix-purple to-zyanix-blue',
  },
  {
    page: 'email',
    label: 'Launch Email Campaign',
    description: 'Generate AI pitch emails and send with one click',
    icon: Mail,
    gradient: 'from-zyanix-blue to-zyanix-cyan',
  },
  {
    page: 'campaigns',
    label: 'View Campaign History',
    description: 'Track all sent emails and outreach performance',
    icon: BarChart3,
    gradient: 'from-zyanix-cyan to-green-500',
  },
]

export default function Dashboard({ setActivePage, campaignHistory, foundCompanies }) {
  const statCards = stats(foundCompanies, campaignHistory)
  const recent = campaignHistory.slice(-5).reverse()

  return (
    <div className="p-6 space-y-8 animate-slide-up">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-zyanix-purple to-zyanix-cyan flex items-center justify-center">
              <Zap size={20} className="text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-black gradient-text tracking-wide">ZYANIX</h1>
              <p className="text-xs text-zyanix-dim tracking-widest uppercase">AI Email Outreach System</p>
            </div>
          </div>
          <p className="text-zyanix-dim text-sm mt-3 max-w-lg">
            Find companies, generate personalized AI pitches, and send targeted emails — all in one place.
          </p>
        </div>
        <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full bg-green-500/10 border border-green-500/20">
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          <span className="text-green-400 text-xs font-medium">System Online</span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="glass-card rounded-xl p-4 hover:border-zyanix-purple/40 transition-colors">
            <div className="flex items-center justify-between mb-3">
              <span className="text-zyanix-dim text-xs font-medium">{label}</span>
              <div className={`w-8 h-8 rounded-lg ${bg} flex items-center justify-center`}>
                <Icon size={16} className={color} />
              </div>
            </div>
            <div className="text-3xl font-black text-zyanix-text">{value}</div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-sm font-semibold text-zyanix-dim uppercase tracking-wider mb-4">Quick Actions</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {quickActions.map(({ page, label, description, icon: Icon, gradient }) => (
            <button
              key={page}
              onClick={() => setActivePage(page)}
              className="glass-card rounded-xl p-5 text-left hover:border-zyanix-purple/40 transition-all group hover:scale-[1.02] active:scale-95"
            >
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                <Icon size={20} className="text-white" />
              </div>
              <h3 className="font-semibold text-zyanix-text mb-1">{label}</h3>
              <p className="text-xs text-zyanix-dim leading-relaxed">{description}</p>
              <div className="flex items-center gap-1 mt-3 text-xs text-zyanix-purple opacity-0 group-hover:opacity-100 transition-opacity">
                <span>Get started</span>
                <ArrowRight size={12} />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Services Overview */}
      <div>
        <h2 className="text-sm font-semibold text-zyanix-dim uppercase tracking-wider mb-4">ZYANIX Services</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            { name: 'ZYANIX WEB', desc: 'Websites & Web Apps', color: 'text-blue-400', bg: 'bg-blue-400/10 border-blue-400/20' },
            { name: 'ZYANIX AUTOMATION', desc: 'AI & Automation', color: 'text-purple-400', bg: 'bg-purple-400/10 border-purple-400/20' },
            { name: 'ZYANIX CLOUD', desc: 'Cloud & Data', color: 'text-cyan-400', bg: 'bg-cyan-400/10 border-cyan-400/20' },
            { name: 'ZYANIX SECURITY', desc: 'Security & Protection', color: 'text-red-400', bg: 'bg-red-400/10 border-red-400/20' },
            { name: 'ZYANIX SUPPORT', desc: 'Tech Support', color: 'text-green-400', bg: 'bg-green-400/10 border-green-400/20' },
          ].map(s => (
            <div key={s.name} className={`rounded-xl p-3 border ${s.bg}`}>
              <div className={`text-xs font-bold ${s.color}`}>{s.name}</div>
              <div className="text-[11px] text-zyanix-dim mt-0.5">{s.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      {recent.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-zyanix-dim uppercase tracking-wider mb-4">Recent Activity</h2>
          <div className="glass-card rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zyanix-border">
                  <th className="text-left px-4 py-3 text-xs text-zyanix-dim font-medium uppercase tracking-wider">Company</th>
                  <th className="text-left px-4 py-3 text-xs text-zyanix-dim font-medium uppercase tracking-wider hidden md:table-cell">Email</th>
                  <th className="text-left px-4 py-3 text-xs text-zyanix-dim font-medium uppercase tracking-wider">Status</th>
                  <th className="text-left px-4 py-3 text-xs text-zyanix-dim font-medium uppercase tracking-wider hidden sm:table-cell">Time</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((item, i) => (
                  <tr key={i} className="border-b border-zyanix-border/50 last:border-0 hover:bg-zyanix-muted/30 transition-colors">
                    <td className="px-4 py-3 font-medium text-zyanix-text">{item.company}</td>
                    <td className="px-4 py-3 text-zyanix-dim hidden md:table-cell">{item.email}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="px-4 py-3 text-zyanix-dim text-xs hidden sm:table-cell">{item.sentAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {recent.length === 0 && (
        <div className="glass-card rounded-xl p-8 text-center">
          <Mail size={40} className="text-zyanix-purple mx-auto mb-3 opacity-50" />
          <p className="text-zyanix-dim text-sm">No campaigns yet. Start by finding companies in the <button onClick={() => setActivePage('search')} className="text-zyanix-purple hover:underline">Search tab</button>.</p>
        </div>
      )}
    </div>
  )
}

function StatusBadge({ status }) {
  const map = {
    sent: { icon: CheckCircle2, color: 'text-green-400 bg-green-400/10', label: 'Sent' },
    pending: { icon: Clock, color: 'text-yellow-400 bg-yellow-400/10', label: 'Pending' },
    failed: { icon: XCircle, color: 'text-red-400 bg-red-400/10', label: 'Failed' },
  }
  const { icon: Icon, color, label } = map[status] || map.pending
  return (
    <span className={`status-badge ${color}`}>
      <Icon size={12} />
      {label}
    </span>
  )
}
