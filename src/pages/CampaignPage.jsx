import React, { useState, useEffect } from 'react'
import {
  BarChart3,
  CheckCircle2,
  XCircle,
  Clock,
  Mail,
  TrendingUp,
  Download,
  Search,
  Filter,
  FolderOpen,
  FileText,
  ExternalLink,
} from 'lucide-react'
import axios from 'axios'
import toast from 'react-hot-toast'

export default function CampaignPage({ campaignHistory }) {
  const [searchQ, setSearchQ] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [savedFiles, setSavedFiles] = useState([])
  const [activeTab, setActiveTab] = useState('emails') // 'emails' | 'csvfiles'

  useEffect(() => {
    axios.get('/api/saved-files')
      .then(({ data }) => setSavedFiles(data.files || []))
      .catch(() => {})
  }, [])

  const openFolder = async () => {
    try {
      await axios.post('/api/open-folder')
    } catch {
      toast('Folder: C:\\Users\\sub08\\Videos\\EMAIL_MARKET\\zyanix-mailer\\data\\fetched', { icon: '📁' })
    }
  }

  const filtered = campaignHistory.filter(h => {
    const matchSearch = h.company.toLowerCase().includes(searchQ.toLowerCase()) ||
      h.email.toLowerCase().includes(searchQ.toLowerCase())
    const matchStatus = filterStatus === 'all' || h.status === filterStatus
    return matchSearch && matchStatus
  }).reverse()

  const totalSent = campaignHistory.filter(h => h.status === 'sent').length
  const totalFailed = campaignHistory.filter(h => h.status === 'failed').length
  const totalPending = campaignHistory.filter(h => h.status === 'pending').length
  const successRate = campaignHistory.length > 0
    ? Math.round((totalSent / campaignHistory.length) * 100)
    : 0

  const downloadCSV = () => {
    const headers = ['Company', 'Email', 'Subject', 'Status', 'Sent At']
    const rows = campaignHistory.map(h => [
      `"${h.company}"`,
      `"${h.email}"`,
      `"${h.subject || ''}"`,
      h.status,
      `"${h.sentAt}"`,
    ])
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `zyanix-campaign-${Date.now()}.csv`
    a.click()
  }

  return (
    <div className="p-6 space-y-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-zyanix-text">History</h1>
          <p className="text-zyanix-dim text-sm mt-1">Email campaigns and saved CSV data files</p>
        </div>
        <div className="flex items-center gap-2">
          {campaignHistory.length > 0 && activeTab === 'emails' && (
            <button onClick={downloadCSV} className="z-btn-secondary text-sm">
              <Download size={15} />
              Export CSV
            </button>
          )}
          <button onClick={openFolder} className="z-btn-secondary text-sm">
            <FolderOpen size={15} />
            Open Data Folder
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-zyanix-muted rounded-lg w-fit">
        <button
          onClick={() => setActiveTab('emails')}
          className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'emails'
              ? 'bg-zyanix-card text-zyanix-text shadow'
              : 'text-zyanix-dim hover:text-zyanix-text'
          }`}
        >
          Email Campaigns
          {campaignHistory.length > 0 && (
            <span className="ml-1.5 text-[10px] bg-zyanix-purple/30 text-zyanix-purple px-1.5 py-0.5 rounded-full">
              {campaignHistory.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('csvfiles')}
          className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'csvfiles'
              ? 'bg-zyanix-card text-zyanix-text shadow'
              : 'text-zyanix-dim hover:text-zyanix-text'
          }`}
        >
          Saved CSV Files
          {savedFiles.length > 0 && (
            <span className="ml-1.5 text-[10px] bg-green-500/30 text-green-400 px-1.5 py-0.5 rounded-full">
              {savedFiles.length}
            </span>
          )}
        </button>
      </div>

      {/* Stats — only show on emails tab */}
      {activeTab === 'emails' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Sent', value: totalSent, icon: Mail, color: 'text-zyanix-cyan', bg: 'bg-zyanix-cyan/10' },
            { label: 'Successful', value: totalSent, icon: CheckCircle2, color: 'text-green-400', bg: 'bg-green-400/10' },
            { label: 'Failed', value: totalFailed, icon: XCircle, color: 'text-red-400', bg: 'bg-red-400/10' },
            { label: 'Success Rate', value: `${successRate}%`, icon: TrendingUp, color: 'text-zyanix-purple', bg: 'bg-zyanix-purple/10' },
          ].map(({ label, value, icon: Icon, color, bg }) => (
            <div key={label} className="glass-card rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-zyanix-dim text-xs font-medium">{label}</span>
                <div className={`w-8 h-8 rounded-lg ${bg} flex items-center justify-center`}>
                  <Icon size={15} className={color} />
                </div>
              </div>
              <div className="text-2xl font-black text-zyanix-text">{value}</div>
            </div>
          ))}
        </div>
      )}

      {/* ── CSV Files Tab ── */}
      {activeTab === 'csvfiles' && (
        <div className="space-y-4 animate-fade-in">
          {/* Folder path info */}
          <div className="flex items-center gap-3 p-3 rounded-xl bg-zyanix-muted/50 border border-zyanix-border">
            <FolderOpen size={16} className="text-zyanix-cyan flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="text-xs text-zyanix-dim">Saved to:</div>
              <div className="text-xs text-zyanix-text font-mono truncate">
                C:\Users\sub08\Videos\EMAIL_MARKET\zyanix-mailer\data\fetched\
              </div>
            </div>
            <button onClick={openFolder} className="z-btn-secondary text-xs flex-shrink-0">
              <FolderOpen size={12} />
              Open
            </button>
          </div>

          {savedFiles.length > 0 ? (
            <div className="glass-card rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-zyanix-border flex items-center justify-between">
                <span className="text-sm font-medium text-zyanix-text">{savedFiles.length} saved file{savedFiles.length > 1 ? 's' : ''}</span>
                <span className="text-xs text-zyanix-dim">Auto-saved on each search run</span>
              </div>
              <div className="divide-y divide-zyanix-border/40">
                {savedFiles.map((file, i) => (
                  <div key={i} className="flex items-center gap-3 px-4 py-3 hover:bg-zyanix-muted/20 transition-colors">
                    <FileText size={16} className="text-green-400 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-zyanix-text truncate">{file.filename}</div>
                      <div className="text-xs text-zyanix-dim mt-0.5">
                        {(file.size / 1024).toFixed(1)} KB · {new Date(file.createdAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="glass-card rounded-xl p-10 text-center">
              <FileText size={36} className="text-zyanix-dim mx-auto mb-3 opacity-50" />
              <p className="text-zyanix-text font-medium">No CSV files yet</p>
              <p className="text-zyanix-dim text-sm mt-1">Run a company search and files will appear here automatically</p>
            </div>
          )}
        </div>
      )}

      {/* ── Email Campaigns Tab ── */}
      {activeTab === 'emails' && (
        <>
          {/* Filters */}
          {campaignHistory.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-48">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zyanix-dim" />
                <input
                  type="text"
                  placeholder="Search company or email..."
                  value={searchQ}
                  onChange={e => setSearchQ(e.target.value)}
                  className="z-input pl-8 text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                {['all', 'sent', 'failed', 'pending'].map(s => (
                  <button
                    key={s}
                    onClick={() => setFilterStatus(s)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors capitalize ${
                      filterStatus === s
                        ? 'bg-zyanix-purple text-white'
                        : 'bg-zyanix-muted text-zyanix-dim hover:text-zyanix-text'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Table */}
          {filtered.length > 0 ? (
            <div className="glass-card rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-zyanix-border">
                      <th className="text-left px-4 py-3 text-xs text-zyanix-dim font-medium uppercase tracking-wider">Company</th>
                      <th className="text-left px-4 py-3 text-xs text-zyanix-dim font-medium uppercase tracking-wider hidden md:table-cell">Email</th>
                      <th className="text-left px-4 py-3 text-xs text-zyanix-dim font-medium uppercase tracking-wider hidden lg:table-cell">Subject</th>
                      <th className="text-left px-4 py-3 text-xs text-zyanix-dim font-medium uppercase tracking-wider">Status</th>
                      <th className="text-left px-4 py-3 text-xs text-zyanix-dim font-medium uppercase tracking-wider hidden sm:table-cell">Sent At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((item, i) => (
                      <tr key={i} className="border-b border-zyanix-border/40 last:border-0 hover:bg-zyanix-muted/20 transition-colors">
                        <td className="px-4 py-3 font-medium text-zyanix-text">{item.company}</td>
                        <td className="px-4 py-3 text-zyanix-dim hidden md:table-cell">{item.email}</td>
                        <td className="px-4 py-3 text-zyanix-dim hidden lg:table-cell max-w-xs truncate">{item.subject}</td>
                        <td className="px-4 py-3"><StatusBadge status={item.status} /></td>
                        <td className="px-4 py-3 text-zyanix-dim text-xs hidden sm:table-cell">{item.sentAt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="glass-card rounded-xl p-10 text-center">
              <BarChart3 size={36} className="text-zyanix-dim mx-auto mb-3 opacity-50" />
              <p className="text-zyanix-text font-medium">
                {campaignHistory.length === 0 ? 'No campaigns yet' : 'No results match your filter'}
              </p>
              <p className="text-zyanix-dim text-sm mt-1">
                {campaignHistory.length === 0 && 'Send your first campaign from the Email Campaign tab'}
              </p>
            </div>
          )}
        </>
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
  const cfg = map[status] || map.pending
  return (
    <span className={`status-badge ${cfg.color}`}>
      <cfg.icon size={10} />
      {cfg.label}
    </span>
  )
}
