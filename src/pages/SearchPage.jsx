import React, { useState, useRef, useEffect } from 'react'
import {
  Search,
  Globe,
  Building2,
  Mail,
  ChevronDown,
  ChevronUp,
  Loader2,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  RefreshCw,
  X,
  Tag,
} from 'lucide-react'
import toast from 'react-hot-toast'
import axios from 'axios'

const NICHES = [
  'E-commerce & Retail',
  'SaaS & Software',
  'Digital Marketing Agency',
  'Healthcare & MedTech',
  'FinTech & Finance',
  'EdTech & E-learning',
  'Real Estate & PropTech',
  'Logistics & Supply Chain',
  'Manufacturing & Industry',
  'Hospitality & Travel',
  'Legal & Compliance',
  'Non-Profit & NGO',
  'Media & Entertainment',
  'Startups (General)',
  'Restaurant & Food',
  'Fitness & Wellness',
  'Fashion & Apparel',
  'Architecture & Interior Design',
  'Event Management',
  'IT Services & Consulting',
]

const REGIONS = [
  'Global',
  'India',
  'United States',
  'United Kingdom',
  'Australia',
  'Canada',
  'Europe',
  'Southeast Asia',
  'Middle East',
]

// Multi-niche picker component
function NichePicker({ selectedNiches, onChange }) {
  const [open, setOpen] = useState(false)
  const [customVal, setCustomVal] = useState('')
  const ref = useRef()

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const toggle = (n) => {
    onChange(selectedNiches.includes(n) ? selectedNiches.filter(x => x !== n) : [...selectedNiches, n])
  }

  const addCustom = () => {
    const v = customVal.trim()
    if (v && !selectedNiches.includes(v)) {
      onChange([...selectedNiches, v])
      setCustomVal('')
    }
  }

  return (
    <div ref={ref} className="relative">
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="z-input text-left flex items-center justify-between"
      >
        <span className={selectedNiches.length === 0 ? 'text-zyanix-dim' : 'text-zyanix-text'}>
          {selectedNiches.length === 0
            ? 'Select one or more niches...'
            : `${selectedNiches.length} niche${selectedNiches.length > 1 ? 's' : ''} selected`}
        </span>
        <ChevronDown size={14} className={`text-zyanix-dim transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {/* Selected tags */}
      {selectedNiches.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {selectedNiches.map(n => (
            <span key={n} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-zyanix-purple/20 border border-zyanix-purple/30 text-xs text-zyanix-text">
              <Tag size={9} className="text-zyanix-purple" />
              {n}
              <button onClick={() => toggle(n)} className="hover:text-red-400 transition-colors ml-0.5">
                <X size={9} />
              </button>
            </span>
          ))}
          <button onClick={() => onChange([])} className="text-[10px] text-zyanix-dim hover:text-red-400 transition-colors px-1">
            Clear all
          </button>
        </div>
      )}

      {/* Dropdown */}
      {open && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-zyanix-card border border-zyanix-border rounded-xl shadow-xl overflow-hidden animate-fade-in">
          <div className="max-h-64 overflow-y-auto p-2 space-y-0.5">
            {NICHES.map(n => (
              <button
                key={n}
                type="button"
                onClick={() => toggle(n)}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center gap-2 ${
                  selectedNiches.includes(n)
                    ? 'bg-zyanix-purple/20 text-white border border-zyanix-purple/30'
                    : 'text-zyanix-dim hover:text-zyanix-text hover:bg-zyanix-muted'
                }`}
              >
                <span className={`w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                  selectedNiches.includes(n) ? 'bg-zyanix-purple border-zyanix-purple' : 'border-zyanix-border'
                }`}>
                  {selectedNiches.includes(n) && <CheckCircle2 size={10} className="text-white" />}
                </span>
                {n}
              </button>
            ))}
          </div>
          {/* Custom niche input */}
          <div className="p-2 border-t border-zyanix-border">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add custom niche..."
                value={customVal}
                onChange={e => setCustomVal(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addCustom()}
                className="z-input text-xs flex-1 py-2"
              />
              <button onClick={addCustom} className="z-btn-primary text-xs px-3 py-2">
                <Plus size={12} /> Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function SearchPage({ setActivePage, foundCompanies, setFoundCompanies }) {
  const [selectedNiches, setSelectedNiches] = useState([])
  const [region, setRegion] = useState('Global')
  const [keywords, setKeywords] = useState('')
  const [fetchCount, setFetchCount] = useState(10)
  const [loading, setLoading] = useState(false)
  const [expandedRow, setExpandedRow] = useState(null)
  const [selected, setSelected] = useState([])
  const [searchDone, setSearchDone] = useState(false)

  const handleSearch = async () => {
    if (selectedNiches.length === 0) {
      toast.error('Please select at least one niche')
      return
    }
    setLoading(true)
    setSearchDone(false)
    try {
      const { data } = await axios.post('/api/search-companies', {
        niches: selectedNiches,
        region,
        keywords,
        fetchCount,
      })
      setFoundCompanies(data.companies || [])
      setSelected([])
      setSearchDone(true)
      const csvMsg = data.csvInfo
        ? ` · Saved to ${data.csvInfo.filename}`
        : ''
      toast.success(`Found ${data.companies?.length || 0} companies${csvMsg}`)
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Search failed. Check your API keys in Settings.')
    } finally {
      setLoading(false)
    }
  }

  const toggleSelect = (idx) => {
    setSelected(prev =>
      prev.includes(idx) ? prev.filter(i => i !== idx) : [...prev, idx]
    )
  }

  const selectAll = () => {
    if (selected.length === foundCompanies.length) {
      setSelected([])
    } else {
      setSelected(foundCompanies.map((_, i) => i))
    }
  }

  const removeCompany = (idx) => {
    setFoundCompanies(prev => prev.filter((_, i) => i !== idx))
    setSelected(prev => prev.filter(i => i !== idx).map(i => (i > idx ? i - 1 : i)))
  }

  const proceedToEmail = () => {
    const toSend = selected.length > 0
      ? foundCompanies.filter((_, i) => selected.includes(i))
      : foundCompanies
    setFoundCompanies(toSend)
    setActivePage('email')
  }

  return (
    <div className="p-6 space-y-6 animate-slide-up">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-zyanix-text">Find Target Companies</h1>
        <p className="text-zyanix-dim text-sm mt-1">
          AI searches globally for companies that need ZYANIX services, then finds their contact emails.
        </p>
      </div>

      {/* Search Form */}
      <div className="glass-card rounded-xl p-5 space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          {/* Multi-Niche Picker */}
          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-medium text-zyanix-dim uppercase tracking-wider flex items-center gap-2">
              Target Niches *
              <span className="normal-case text-[10px] bg-zyanix-purple/20 text-zyanix-purple px-2 py-0.5 rounded-full border border-zyanix-purple/30">
                Select multiple
              </span>
            </label>
            <NichePicker selectedNiches={selectedNiches} onChange={setSelectedNiches} />
          </div>

          {/* Region */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zyanix-dim uppercase tracking-wider">Region</label>
            <select
              value={region}
              onChange={e => setRegion(e.target.value)}
              className="z-input"
            >
              {REGIONS.map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          {/* Fetch Count */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zyanix-dim uppercase tracking-wider flex items-center justify-between">
              <span>Companies to Fetch</span>
              <span className="text-zyanix-purple font-bold text-sm normal-case">{fetchCount}</span>
            </label>
            <div className="space-y-2">
              <input
                type="range"
                min={5}
                max={100}
                step={5}
                value={fetchCount}
                onChange={e => setFetchCount(Number(e.target.value))}
                className="w-full accent-zyanix-purple cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-zyanix-dim">
                <span>5 <span className="opacity-60">(fast)</span></span>
                <span>25</span>
                <span>50</span>
                <span>100 <span className="opacity-60">(slow)</span></span>
              </div>
              {fetchCount > 50 && (
                <div className="flex items-center gap-1.5 text-[11px] text-yellow-400">
                  <AlertCircle size={11} />
                  Large batches use more API quota and take longer
                </div>
              )}
            </div>
          </div>

          {/* Niche summary */}
          {selectedNiches.length > 1 && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-zyanix-purple/5 border border-zyanix-purple/20 md:col-span-2">
              <Tag size={13} className="text-zyanix-purple flex-shrink-0" />
              <span className="text-xs text-zyanix-dim">
                AI will search across <span className="text-zyanix-text font-semibold">{selectedNiches.length} niches</span> — ~{Math.round(fetchCount / selectedNiches.length)} companies per niche
              </span>
            </div>
          )}
        </div>

        {/* Keywords */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-zyanix-dim uppercase tracking-wider">
            Additional Keywords <span className="text-zyanix-dim/60">(optional)</span>
          </label>
          <input
            type="text"
            placeholder="e.g. no website, needs automation, small business..."
            value={keywords}
            onChange={e => setKeywords(e.target.value)}
            className="z-input"
          />
        </div>

        {/* Search Button */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleSearch}
            disabled={loading}
            className="z-btn-primary"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Searching...
              </>
            ) : (
              <>
                <Search size={16} />
                Search Companies
              </>
            )}
          </button>
          {foundCompanies.length > 0 && (
            <button
              onClick={handleSearch}
              disabled={loading}
              className="z-btn-secondary text-xs"
            >
              <RefreshCw size={14} />
              Refresh
            </button>
          )}        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="glass-card rounded-xl p-8 text-center space-y-4">
          <Loader2 size={36} className="text-zyanix-purple animate-spin mx-auto" />
          <div>
            <p className="text-zyanix-text font-medium">AI is searching for companies...</p>
            <p className="text-zyanix-dim text-sm mt-1">Scanning the web, finding emails, and analyzing potential clients</p>
          </div>
          <div className="flex justify-center gap-4 text-xs text-zyanix-dim">
            {['Finding companies', 'Extracting emails', 'Analyzing potential'].map((step, i) => (
              <div key={step} className="flex items-center gap-1">
                <Loader2 size={10} className="animate-spin opacity-70" />
                {step}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {!loading && foundCompanies.length > 0 && (
        <div className="space-y-4 animate-fade-in">
          {/* Toolbar */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-sm text-zyanix-dim">
                <span className="text-zyanix-text font-semibold">{foundCompanies.length}</span> companies found
              </span>
              <button
                onClick={selectAll}
                className="text-xs text-zyanix-purple hover:text-zyanix-cyan transition-colors"
              >
                {selected.length === foundCompanies.length ? 'Deselect All' : 'Select All'}
              </button>
            </div>
            <button
              onClick={proceedToEmail}
              className="z-btn-primary text-sm"
            >
              {selected.length > 0
                ? `Email ${selected.length} Selected`
                : 'Email All'}
              <ArrowRight size={14} />
            </button>
          </div>

          {/* Company Cards */}
          <div className="space-y-2">
            {foundCompanies.map((company, idx) => (
              <CompanyCard
                key={idx}
                company={company}
                idx={idx}
                selected={selected.includes(idx)}
                onToggle={() => toggleSelect(idx)}
                onRemove={() => removeCompany(idx)}
                expanded={expandedRow === idx}
                onExpand={() => setExpandedRow(expandedRow === idx ? null : idx)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Empty state after search */}
      {!loading && searchDone && foundCompanies.length === 0 && (
        <div className="glass-card rounded-xl p-10 text-center">
          <AlertCircle size={36} className="text-zyanix-dim mx-auto mb-3" />
          <p className="text-zyanix-text font-medium">No companies found</p>
          <p className="text-zyanix-dim text-sm mt-1">Try changing the niche, region, or keywords</p>
        </div>
      )}
    </div>
  )
}

function CompanyCard({ company, idx, selected, onToggle, onRemove, expanded, onExpand }) {
  return (
    <div className={`glass-card rounded-xl transition-all ${selected ? 'border-zyanix-purple/50' : ''}`}>
      <div className="flex items-center gap-3 px-4 py-3">
        {/* Checkbox */}
        <button
          onClick={onToggle}
          className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
            selected ? 'bg-zyanix-purple border-zyanix-purple' : 'border-zyanix-border hover:border-zyanix-purple'
          }`}
        >
          {selected && <CheckCircle2 size={12} className="text-white" />}
        </button>

        {/* Icon */}
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-zyanix-purple/20 to-zyanix-blue/20 flex items-center justify-center flex-shrink-0">
          <Building2 size={16} className="text-zyanix-purple" />
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-zyanix-text text-sm truncate">{company.name}</span>
            {company.website && (
              <a
                href={company.website}
                target="_blank"
                rel="noreferrer"
                onClick={e => e.stopPropagation()}
                className="text-zyanix-cyan hover:underline text-xs flex items-center gap-0.5 flex-shrink-0"
              >
                <Globe size={10} />
                {new URL(company.website).hostname.replace('www.', '')}
              </a>
            )}
          </div>
          <div className="flex items-center gap-3 mt-0.5">
            {company.email && (
              <span className="text-xs text-zyanix-dim flex items-center gap-1">
                <Mail size={10} className="text-zyanix-cyan" />
                {company.email}
              </span>
            )}
            {company.industry && (
              <span className="text-xs text-zyanix-dim hidden sm:block">· {company.industry}</span>
            )}
            {company.country && (
              <span className="text-xs text-zyanix-dim hidden md:block">· {company.country}</span>
            )}
          </div>        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 flex-shrink-0">
          {company.email ? (
            <span className="status-badge text-green-400 bg-green-400/10 text-xs hidden sm:flex">
              <CheckCircle2 size={10} />
              Email found
            </span>
          ) : (
            <span className="status-badge text-yellow-400 bg-yellow-400/10 text-xs hidden sm:flex">
              <AlertCircle size={10} />
              No email
            </span>
          )}
          <button
            onClick={onExpand}
            className="p-1.5 text-zyanix-dim hover:text-zyanix-text hover:bg-zyanix-muted rounded-md transition-colors"
          >
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          <button
            onClick={onRemove}
            className="p-1.5 text-zyanix-dim hover:text-red-400 hover:bg-red-400/10 rounded-md transition-colors"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Expanded details */}
      {expanded && (
        <div className="px-4 pb-4 pt-0 border-t border-zyanix-border/50 mt-0 space-y-3 animate-fade-in">
          <div className="grid sm:grid-cols-2 gap-3 mt-3">
            {company.description && (
              <div className="sm:col-span-2">
                <div className="text-xs text-zyanix-dim uppercase tracking-wider mb-1">About</div>
                <p className="text-sm text-zyanix-text">{company.description}</p>
              </div>
            )}

            {/* Company contact */}
            <div className="space-y-2">
              <div className="text-xs text-zyanix-dim uppercase tracking-wider font-medium">Company Contact</div>
              {company.email && <ContactRow icon="✉" label="Email" value={company.email} />}
              {company.phone && <ContactRow icon="📞" label="Phone" value={company.phone} />}
              {company.allEmails?.length > 1 && (
                <div>
                  <div className="text-[10px] text-zyanix-dim mb-1">All emails found:</div>
                  {company.allEmails.map((e, i) => <ContactRow key={i} icon="✉" value={e} />)}
                </div>
              )}
              {company.allPhones?.length > 1 && (
                <div>
                  <div className="text-[10px] text-zyanix-dim mb-1">All phones found:</div>
                  {company.allPhones.map((p, i) => <ContactRow key={i} icon="📞" value={p} />)}
                </div>
              )}
            </div>

            {/* Owner / Director */}
            <div className="space-y-2">
              <div className="text-xs text-zyanix-dim uppercase tracking-wider font-medium flex items-center gap-1">
                Owner / Director
                {(company.ownerName || company.ownerEmail) && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-zyanix-cyan/10 border border-zyanix-cyan/20 text-zyanix-cyan normal-case">found</span>
                )}
              </div>
              {company.ownerName  && <ContactRow icon="👤" label="Name"  value={company.ownerName} />}
              {company.ownerEmail && <ContactRow icon="✉"  label="Email" value={company.ownerEmail} />}
              {company.ownerPhone && <ContactRow icon="📞" label="Phone" value={company.ownerPhone} />}
              {!company.ownerName && !company.ownerEmail && (
                <div className="text-xs text-zyanix-dim/60 italic">Not found publicly</div>
              )}
            </div>

            {company.painPoints && (
              <div>
                <div className="text-xs text-zyanix-dim uppercase tracking-wider mb-1">Potential Needs</div>
                <p className="text-sm text-zyanix-text">{company.painPoints}</p>
              </div>
            )}
            {company.recommendedService && (
              <div>
                <div className="text-xs text-zyanix-dim uppercase tracking-wider mb-1">Best Service Match</div>
                <span className="text-xs px-2 py-1 rounded-full bg-zyanix-purple/20 border border-zyanix-purple/30 text-zyanix-purple">{company.recommendedService}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function ContactRow({ icon, label, value }) {
  if (!value) return null
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="text-[11px]">{icon}</span>
      {label && <span className="text-zyanix-dim flex-shrink-0">{label}:</span>}
      <span className="text-zyanix-text truncate">{value}</span>
    </div>
  )
}
