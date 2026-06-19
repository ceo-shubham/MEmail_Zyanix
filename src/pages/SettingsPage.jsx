import React, { useState, useEffect } from 'react'
import {
  Settings,
  Key,
  Mail,
  Save,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Info,
  Loader2,
  Zap,
  Brain,
} from 'lucide-react'
import toast from 'react-hot-toast'
import axios from 'axios'

const AI_PROVIDERS = [
  {
    id: 'openai',
    name: 'OpenAI',
    models: ['gpt-4o-mini', 'gpt-4o', 'gpt-3.5-turbo'],
    badge: 'Most capable',
    badgeColor: 'text-green-400 bg-green-400/10 border-green-400/20',
    link: 'https://platform.openai.com/api-keys',
    placeholder: 'sk-...',
    keyField: 'openaiKey',
    color: 'from-green-500 to-emerald-600',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    models: ['gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-2.0-flash'],
    badge: 'Free tier available',
    badgeColor: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
    link: 'https://aistudio.google.com/apikey',
    placeholder: 'AIza...',
    keyField: 'geminiKey',
    color: 'from-blue-500 to-cyan-600',
  },
  {
    id: 'groq',
    name: 'Groq',
    models: ['llama-3.1-8b-instant', 'llama-3.3-70b-versatile', 'mixtral-8x7b-32768'],
    badge: 'Fastest',
    badgeColor: 'text-orange-400 bg-orange-400/10 border-orange-400/20',
    link: 'https://console.groq.com/keys',
    placeholder: 'gsk_...',
    keyField: 'groqKey',
    color: 'from-orange-500 to-red-500',
  },
]

const DEFAULT_SETTINGS = {
  aiProvider: 'openai',
  aiModel: 'gpt-4o-mini',
  openaiKey: '',
  geminiKey: '',
  groqKey: '',
  resendKey: '',
  fromEmail: 'support@zyanix.shop',
  fromName: 'ZYANIX Technology Solutions',
  googleSearchKey: '',
  googleSearchCx: '',
}

export default function SettingsPage() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [show, setShow] = useState({})
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(null)
  const [fromEnv, setFromEnv] = useState({})
  const [loadingConfig, setLoadingConfig] = useState(true)

  // On mount: fetch effective config from backend (merges .env + UI overrides)
  useEffect(() => {
    const loadConfig = async () => {
      setLoadingConfig(true)
      try {
        const { data } = await axios.get('/api/settings')
        // Pre-fill UI with what's currently active
        // For keys from .env, we show them as masked — don't overwrite with masked value
        const saved = localStorage.getItem('zyanix_settings')
        const localSettings = saved ? JSON.parse(saved) : {}
        setSettings(prev => ({
          ...DEFAULT_SETTINGS,
          aiProvider: data.aiProvider || localSettings.aiProvider || 'openai',
          aiModel:    data.aiModel    || localSettings.aiModel    || 'gpt-4o-mini',
          fromEmail:  data.fromEmail  || localSettings.fromEmail  || 'support@zyanix.shop',
          fromName:   data.fromName   || localSettings.fromName   || 'ZYANIX Technology Solutions',
          googleSearchCx: data.googleSearchCx || localSettings.googleSearchCx || '',
          // For secret keys: use local storage value if user typed it, otherwise empty (env handles it)
          openaiKey:       localSettings.openaiKey       || '',
          geminiKey:       localSettings.geminiKey       || '',
          groqKey:         localSettings.groqKey         || '',
          resendKey:       localSettings.resendKey       || '',
          googleSearchKey: localSettings.googleSearchKey || '',
        }))
        setFromEnv(data._fromEnv || {})
      } catch {
        // Backend not running yet — use localStorage only
        const saved = localStorage.getItem('zyanix_settings')
        if (saved) {
          try { setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(saved) }) } catch { }
        }
      } finally {
        setLoadingConfig(false)
      }
    }
    loadConfig()
  }, [])

  const handleChange = (key, val) => {
    setSettings(prev => ({ ...prev, [key]: val }))
    // If user clears a key, mark it as no longer from env override
    if (val === '') {
      setFromEnv(prev => ({ ...prev, [key]: false }))
    }
  }

  // When provider changes, auto-select first model
  const handleProviderChange = (providerId) => {
    const provider = AI_PROVIDERS.find(p => p.id === providerId)
    setSettings(prev => ({
      ...prev,
      aiProvider: providerId,
      aiModel: provider.models[0],
    }))
  }

  const save = async () => {
    setSaving(true)
    localStorage.setItem('zyanix_settings', JSON.stringify(settings))
    try {
      await axios.post('/api/settings', settings)
      toast.success('Settings saved — UI values take priority over .env')
    } catch {
      toast.success('Settings saved locally')
    } finally {
      setSaving(false)
    }
  }

  const testConnection = async (service) => {
    setTesting(service)
    try {
      await axios.post('/api/test-connection', { service })
      toast.success(`${service} connected successfully!`)
    } catch (err) {
      toast.error(err?.response?.data?.error || `${service} connection failed`)
    } finally {
      setTesting(null)
    }
  }

  const toggleShow = (key) => setShow(prev => ({ ...prev, [key]: !prev[key] }))

  const activeProvider = AI_PROVIDERS.find(p => p.id === settings.aiProvider) || AI_PROVIDERS[0]

  return (
    <div className="p-6 space-y-6 animate-slide-up max-w-3xl">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-zyanix-text">Settings</h1>
        <p className="text-zyanix-dim text-sm mt-1">Configure your API keys and email settings</p>
      </div>

      {/* Info banner */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-zyanix-purple/10 border border-zyanix-purple/20">
        <Info size={16} className="text-zyanix-purple mt-0.5 flex-shrink-0" />
        <div className="text-sm text-zyanix-text space-y-1">
          <div><span className="font-semibold">Priority:</span> Values you type here override <code className="text-zyanix-cyan text-xs bg-zyanix-muted px-1 rounded">.env</code> — if a field is empty, the <code className="text-zyanix-cyan text-xs bg-zyanix-muted px-1 rounded">.env</code> value is used automatically.</div>
          <div className="text-xs text-zyanix-dim">Fields showing <span className="text-green-400 font-medium">✓ from .env</span> are already loaded — no need to type them again.</div>
        </div>
      </div>

      {/* ── AI Provider Selection ── */}
      <div className="glass-card rounded-xl p-5 space-y-5">
        <div className="flex items-center gap-2">
          <Brain size={16} className="text-zyanix-purple" />
          <h2 className="font-semibold text-zyanix-text">AI Provider</h2>
          <span className="status-badge text-zyanix-purple bg-zyanix-purple/10 border border-zyanix-purple/20 text-[10px]">
            Pick one to use
          </span>
        </div>

        {/* Provider Cards */}
        <div className="grid sm:grid-cols-3 gap-3">
          {AI_PROVIDERS.map(provider => {
            const isActive = settings.aiProvider === provider.id
            const hasKey = !!settings[provider.keyField]
            return (
              <button
                key={provider.id}
                onClick={() => handleProviderChange(provider.id)}
                className={`relative p-4 rounded-xl border-2 text-left transition-all ${
                  isActive
                    ? 'border-zyanix-purple bg-zyanix-purple/10'
                    : 'border-zyanix-border bg-zyanix-muted/30 hover:border-zyanix-purple/40'
                }`}
              >
                {/* Active dot */}
                {isActive && (
                  <span className="absolute top-3 right-3 w-2 h-2 rounded-full bg-zyanix-cyan animate-pulse" />
                )}
                <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${provider.color} flex items-center justify-center mb-3`}>
                  <Zap size={14} className="text-white" />
                </div>
                <div className="font-semibold text-sm text-zyanix-text">{provider.name}</div>
                <span className={`status-badge ${provider.badgeColor} text-[10px] border mt-1`}>
                  {provider.badge}
                </span>
                {hasKey && (
                  <div className="flex items-center gap-1 mt-2 text-[10px] text-green-400">
                    <CheckCircle2 size={10} /> Key configured
                  </div>
                )}
              </button>
            )
          })}
        </div>

        {/* Model selector for active provider */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zyanix-dim uppercase tracking-wider">
              Model — {activeProvider.name}
            </label>
            <select
              value={settings.aiModel}
              onChange={e => handleChange('aiModel', e.target.value)}
              className="z-input"
            >
              {activeProvider.models.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end pb-0.5">
            <div className="text-xs text-zyanix-dim space-y-1">
              <div>
                {settings.aiProvider === 'openai' && '→ Best quality emails & research'}
                {settings.aiProvider === 'gemini' && '→ Great quality, free tier available'}
                {settings.aiProvider === 'groq' && '→ Fastest generation, great for bulk'}
              </div>
            </div>
          </div>
        </div>

        {/* API Key for each provider */}
        <div className="space-y-3">
          {AI_PROVIDERS.map(provider => (
            <div key={provider.id} className={`space-y-2 p-3 rounded-lg border transition-all ${
              settings.aiProvider === provider.id
                ? 'border-zyanix-purple/30 bg-zyanix-purple/5'
                : 'border-zyanix-border/50 opacity-60'
            }`}>
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-zyanix-dim uppercase tracking-wider flex items-center gap-2">
                  {provider.name} API Key
                  {settings.aiProvider === provider.id && (
                    <span className="text-zyanix-purple normal-case font-normal">(active)</span>
                  )}
                  {fromEnv[provider.keyField] && !settings[provider.keyField] && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-green-500/15 border border-green-500/30 text-green-400 normal-case font-normal">
                      ✓ from .env
                    </span>
                  )}
                </label>
                <a
                  href={provider.link}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[10px] text-zyanix-cyan hover:underline flex items-center gap-1"
                >
                  Get key <ExternalLink size={9} />
                </a>
              </div>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type={show[provider.keyField] ? 'text' : 'password'}
                    value={settings[provider.keyField] || ''}
                    onChange={e => handleChange(provider.keyField, e.target.value)}
                    placeholder={
                      fromEnv[provider.keyField] && !settings[provider.keyField]
                        ? '(loaded from .env — type here to override)'
                        : provider.placeholder
                    }
                    className="z-input pr-10 text-sm font-mono w-full"
                  />
                  <button
                    type="button"
                    onClick={() => toggleShow(provider.keyField)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zyanix-dim hover:text-zyanix-text"
                  >
                    {show[provider.keyField] ? <EyeOff size={13} /> : <Eye size={13} />}
                  </button>
                </div>
                <button
                  onClick={() => testConnection(provider.name)}
                  disabled={(!settings[provider.keyField] && !fromEnv[provider.keyField]) || testing === provider.name}
                  className="z-btn-secondary text-xs px-3 flex-shrink-0"
                >
                  {testing === provider.name
                    ? <Loader2 size={12} className="animate-spin" />
                    : 'Test'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Resend Email ── */}
      <SettingsSection
        title="Resend Email API"
        description="Used to send emails from your ZYANIX business account"
        badge="Required"
        badgeColor="text-red-400 bg-red-400/10 border-red-400/20"
        link="https://resend.com/api-keys"
        linkLabel="Get API Key →"
      >
        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zyanix-dim uppercase tracking-wider flex items-center gap-2">
              Resend API Key
              {fromEnv.resendKey && !settings.resendKey && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-green-500/15 border border-green-500/30 text-green-400 normal-case font-normal">✓ from .env</span>
              )}
            </label>
            <div className="relative">
              <input
                type={show.resendKey ? 'text' : 'password'}
                value={settings.resendKey}
                onChange={e => handleChange('resendKey', e.target.value)}
                placeholder={fromEnv.resendKey && !settings.resendKey ? '(loaded from .env)' : 're_...'}
                className="z-input pr-10 text-sm font-mono"
              />
              <button type="button" onClick={() => toggleShow('resendKey')} className="absolute right-3 top-1/2 -translate-y-1/2 text-zyanix-dim hover:text-zyanix-text">
                {show.resendKey ? <EyeOff size={13} /> : <Eye size={13} />}
              </button>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zyanix-dim uppercase tracking-wider">From Email</label>
              <input type="email" value={settings.fromEmail} onChange={e => handleChange('fromEmail', e.target.value)} className="z-input text-sm" placeholder="support@zyanix.shop" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zyanix-dim uppercase tracking-wider">From Name</label>
              <input type="text" value={settings.fromName} onChange={e => handleChange('fromName', e.target.value)} className="z-input text-sm" placeholder="ZYANIX Technology Solutions" />
            </div>
          </div>
          <button onClick={() => testConnection('Resend')} disabled={(!settings.resendKey && !fromEnv.resendKey) || testing === 'Resend'} className="z-btn-secondary text-xs">
            {testing === 'Resend' ? <><Loader2 size={12} className="animate-spin" /> Testing...</> : 'Test Connection'}
          </button>
        </div>
      </SettingsSection>

      {/* ── Google Custom Search ── */}
      <SettingsSection
        title="Google Custom Search API"
        description="Finds real company websites in your niche. Free: 100 searches/day."
        badge="For real company search"
        badgeColor="text-yellow-400 bg-yellow-400/10 border-yellow-400/20"
        link="https://programmablesearchengine.google.com"
        linkLabel="Setup →"
      >
        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zyanix-dim uppercase tracking-wider flex items-center gap-2">
              Google Search API Key
              {fromEnv.googleSearchKey && !settings.googleSearchKey && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-green-500/15 border border-green-500/30 text-green-400 normal-case font-normal">✓ from .env</span>
              )}
            </label>
            <div className="relative">
              <input
                type={show.googleSearchKey ? 'text' : 'password'}
                value={settings.googleSearchKey}
                onChange={e => handleChange('googleSearchKey', e.target.value)}
                placeholder={fromEnv.googleSearchKey && !settings.googleSearchKey ? '(loaded from .env)' : 'AIza...'}
                className="z-input pr-10 text-sm font-mono"
              />
              <button type="button" onClick={() => toggleShow('googleSearchKey')} className="absolute right-3 top-1/2 -translate-y-1/2 text-zyanix-dim hover:text-zyanix-text">
                {show.googleSearchKey ? <EyeOff size={13} /> : <Eye size={13} />}
              </button>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zyanix-dim uppercase tracking-wider flex items-center gap-2">
              Search Engine CX ID
              {fromEnv.googleSearchCx && !settings.googleSearchCx && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-green-500/15 border border-green-500/30 text-green-400 normal-case font-normal">✓ from .env</span>
              )}
            </label>
            <input
              type="text"
              value={settings.googleSearchCx}
              onChange={e => handleChange('googleSearchCx', e.target.value)}
              className="z-input text-sm"
              placeholder={fromEnv.googleSearchCx && !settings.googleSearchCx ? '(loaded from .env)' : 'e.g. 669b9b974dd0a4df4'}
            />
          </div>
          <div className="p-3 rounded-lg bg-zyanix-muted/50 border border-zyanix-border text-xs text-zyanix-dim space-y-1">
            <p className="font-medium text-zyanix-text">Quick setup (5 min):</p>
            <p>1. <a href="https://console.cloud.google.com" target="_blank" className="text-zyanix-cyan hover:underline">console.cloud.google.com</a> → Enable "Custom Search API" → Create API Key</p>
            <p>2. <a href="https://programmablesearchengine.google.com" target="_blank" className="text-zyanix-cyan hover:underline">programmablesearchengine.google.com</a> → Create engine → Search entire web → Copy CX ID</p>
            <p className="text-green-400 font-medium">Free quota: 100 searches/day — no credit card needed</p>
          </div>
        </div>
      </SettingsSection>

      {/* ── ZYANIX Info ── */}
      <div className="glass-card rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-semibold text-zyanix-dim uppercase tracking-wider">ZYANIX Business Info</h2>
        <div className="grid sm:grid-cols-2 gap-3 text-sm">
          {[
            { label: 'Company', value: 'ZYANIX Technology Solutions' },
            { label: 'Email', value: 'support@zyanix.shop' },
            { label: 'Phone', value: '+91 9193706066' },
            { label: 'Website', value: 'zyanix.shop' },
          ].map(({ label, value }) => (
            <div key={label}>
              <div className="text-xs text-zyanix-dim uppercase tracking-wider mb-0.5">{label}</div>
              <div className="text-zyanix-text">{value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Save */}
      <div className="flex justify-end">
        <button onClick={save} disabled={saving} className="z-btn-primary">
          {saving ? <><Loader2 size={15} className="animate-spin" />Saving...</> : <><Save size={15} />Save Settings</>}
        </button>
      </div>
    </div>
  )
}

function SettingsSection({ title, description, badge, badgeColor, link, linkLabel, children }) {
  return (
    <div className="glass-card rounded-xl p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-semibold text-zyanix-text">{title}</h2>
            <span className={`status-badge border ${badgeColor} text-[10px]`}>{badge}</span>
          </div>
          <p className="text-xs text-zyanix-dim mt-0.5">{description}</p>
        </div>
        {link && (
          <a
            href={link}
            target="_blank"
            rel="noreferrer"
            className="text-xs text-zyanix-cyan hover:underline flex items-center gap-1 flex-shrink-0"
          >
            {linkLabel}
            <ExternalLink size={10} />
          </a>
        )}
      </div>
      {children}
    </div>
  )
}

function PasswordField({ label, placeholder, value, onChange, shown, onToggle }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-zyanix-dim uppercase tracking-wider">{label}</label>
      <div className="relative">
        <input
          type={shown ? 'text' : 'password'}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          className="z-input pr-10 text-sm font-mono"
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-zyanix-dim hover:text-zyanix-text transition-colors"
        >
          {shown ? <EyeOff size={14} /> : <Eye size={14} />}
        </button>
      </div>
    </div>
  )
}
