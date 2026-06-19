import React, { useState, useRef } from 'react'
import {
  Mail,
  Sparkles,
  Send,
  Eye,
  Edit3,
  Loader2,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  Copy,
  RefreshCw,
  Building2,
  AlertCircle,
  Play,
  Pause,
  Trophy,
  Swords,
} from 'lucide-react'
import toast from 'react-hot-toast'
import axios from 'axios'

export default function EmailPage({ foundCompanies, campaignHistory, setCampaignHistory }) {
  const [subject, setSubject] = useState('Partnership Opportunity – ZYANIX Technology Solutions')
  const [customNote, setCustomNote] = useState('')
  const [generatedEmails, setGeneratedEmails] = useState({})
  const [editedEmails, setEditedEmails] = useState({})
  const [editingIdx, setEditingIdx] = useState(null)
  const [expandedIdx, setExpandedIdx] = useState(null)
  const [generatingIdx, setGeneratingIdx] = useState(null)
  const [sendingIdx, setSendingIdx] = useState(null)
  const [sentStatus, setSentStatus] = useState({})
  const [battleResults, setBattleResults] = useState({})
  const [bulkRunning, setBulkRunning] = useState(false)
  const [bulkProgress, setBulkProgress] = useState(0)
  const stopBulk = useRef(false)

  const getEmailBody = (idx) =>
    editedEmails[idx] !== undefined ? editedEmails[idx] : generatedEmails[idx] || ''

  const generateOne = async (company, idx) => {
    setGeneratingIdx(idx)
    try {
      const { data } = await axios.post('/api/generate-email', {
        company,
        customNote,
        subject,
      })
      setGeneratedEmails(prev => ({ ...prev, [idx]: data.emailBody }))
      if (data.suggestedSubject) {
        foundCompanies[idx].suggestedSubject = data.suggestedSubject
      }
      // Store battle result if available
      if (data.battleResult) {
        setBattleResults(prev => ({ ...prev, [idx]: data.battleResult }))
      }
      setEditedEmails(prev => {
        const copy = { ...prev }
        delete copy[idx]
        return copy
      })
      setExpandedIdx(idx)
      const winner = data.battleResult?.winner
        ? `🏆 ${data.battleResult.candidates?.[data.battleResult.winner - 1]?.provider} won the AI battle!`
        : `Email generated for ${company.name}`
      toast.success(winner)
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Failed to generate email')
    } finally {
      setGeneratingIdx(null)
    }
  }

  const generateAll = async () => {
    const companies = foundCompanies.filter(c => c.email)
    if (companies.length === 0) {
      toast.error('No companies with emails found')
      return
    }
    toast.loading(`Generating ${companies.length} emails...`, { id: 'gen-all' })
    for (let i = 0; i < foundCompanies.length; i++) {
      if (!foundCompanies[i].email) continue
      setGeneratingIdx(i)
      try {
        const { data } = await axios.post('/api/generate-email', {
          company: foundCompanies[i],
          customNote,
          subject,
        })
        setGeneratedEmails(prev => ({ ...prev, [i]: data.emailBody }))
      } catch { /* continue */ }
      setGeneratingIdx(null)
    }
    toast.success('All emails generated!', { id: 'gen-all' })
  }

  const sendOne = async (company, idx) => {
    if (!company.email) {
      toast.error('No email address for this company')
      return
    }
    const body = getEmailBody(idx)
    if (!body) {
      toast.error('Generate the email first')
      return
    }
    // Use AI-suggested subject if available, else fallback to campaign subject
    const finalSubject = company.suggestedSubject || subject
    setSendingIdx(idx)
    try {
      await axios.post('/api/send-email', {
        to: company.email,
        subject: finalSubject,
        body,
        companyName: company.name,
      })
      setSentStatus(prev => ({ ...prev, [idx]: 'sent' }))
      setCampaignHistory(prev => [
        ...prev,
        {
          company: company.name,
          email: company.email,
          status: 'sent',
          sentAt: new Date().toLocaleString(),
          subject: finalSubject,
        },
      ])
      toast.success(`Email sent to ${company.name}!`)
    } catch (err) {
      setSentStatus(prev => ({ ...prev, [idx]: 'failed' }))
      setCampaignHistory(prev => [
        ...prev,
        {
          company: company.name,
          email: company.email,
          status: 'failed',
          sentAt: new Date().toLocaleString(),
          subject: finalSubject,
        },
      ])
      toast.error(err?.response?.data?.error || `Failed to send to ${company.name}`)
    } finally {
      setSendingIdx(null)
    }
  }

  const sendAll = async () => {
    const toSend = foundCompanies.filter((c, i) => c.email && getEmailBody(i) && sentStatus[i] !== 'sent')
    if (toSend.length === 0) {
      toast.error('No ready emails to send. Generate emails first.')
      return
    }
    stopBulk.current = false
    setBulkRunning(true)
    setBulkProgress(0)
    let done = 0
    for (let i = 0; i < foundCompanies.length; i++) {
      if (stopBulk.current) break
      const company = foundCompanies[i]
      if (!company.email || !getEmailBody(i) || sentStatus[i] === 'sent') continue
      setSendingIdx(i)
      const finalSubject = company.suggestedSubject || subject
      try {
        await axios.post('/api/send-email', {
          to: company.email,
          subject: finalSubject,
          body: getEmailBody(i),
          companyName: company.name,
        })
        setSentStatus(prev => ({ ...prev, [i]: 'sent' }))
        setCampaignHistory(prev => [
          ...prev,
          { company: company.name, email: company.email, status: 'sent', sentAt: new Date().toLocaleString(), subject: finalSubject },
        ])
      } catch {
        setSentStatus(prev => ({ ...prev, [i]: 'failed' }))
      }
      setSendingIdx(null)
      done++
      setBulkProgress(Math.round((done / toSend.length) * 100))
      // Small delay between sends to avoid rate limits
      await new Promise(r => setTimeout(r, 1500))
    }
    setBulkRunning(false)
    toast.success(`Bulk send complete. Sent ${done} emails.`)
  }

  const readyCount = foundCompanies.filter((c, i) => c.email && getEmailBody(i)).length
  const sentCount = Object.values(sentStatus).filter(s => s === 'sent').length

  return (
    <div className="p-6 space-y-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-zyanix-text">Email Campaign</h1>
          <p className="text-zyanix-dim text-sm mt-1">
            AI generates a personalized pitch for each company, then you send with one click.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-zyanix-dim">
          <span className="px-2 py-1 rounded-full bg-zyanix-muted border border-zyanix-border">
            {foundCompanies.length} companies
          </span>
          <span className="px-2 py-1 rounded-full bg-green-500/10 border border-green-500/20 text-green-400">
            {readyCount} ready
          </span>
          <span className="px-2 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400">
            {sentCount} sent
          </span>
        </div>
      </div>

      {foundCompanies.length === 0 && (
        <div className="glass-card rounded-xl p-10 text-center">
          <AlertCircle size={36} className="text-zyanix-dim mx-auto mb-3" />
          <p className="text-zyanix-text font-medium">No companies loaded</p>
          <p className="text-zyanix-dim text-sm mt-1">Go to <span className="text-zyanix-purple">Find Companies</span> first</p>
        </div>
      )}

      {foundCompanies.length > 0 && (
        <>
          {/* Campaign Settings */}
          <div className="glass-card rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-zyanix-dim uppercase tracking-wider">Campaign Settings</h2>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zyanix-dim uppercase tracking-wider">Email Subject</label>
              <input
                type="text"
                value={subject}
                onChange={e => setSubject(e.target.value)}
                className="z-input"
                placeholder="Email subject line..."
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zyanix-dim uppercase tracking-wider">
                Custom Note for AI <span className="text-zyanix-dim/60">(optional — extra context to include)</span>
              </label>
              <textarea
                value={customNote}
                onChange={e => setCustomNote(e.target.value)}
                rows={2}
                placeholder="e.g. Focus on their automation needs, mention our 1-week delivery guarantee..."
                className="z-input resize-none"
              />
            </div>

            {/* Bulk Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button onClick={generateAll} className="z-btn-primary text-sm">
                <Sparkles size={15} />
                Generate All Pitches
              </button>
              {!bulkRunning ? (
                <button
                  onClick={sendAll}
                  disabled={readyCount === 0}
                  className="z-btn-secondary text-sm"
                >
                  <Send size={15} />
                  Send All Ready ({readyCount})
                </button>
              ) : (
                <button
                  onClick={() => { stopBulk.current = true; setBulkRunning(false) }}
                  className="z-btn-secondary text-sm text-red-400"
                >
                  <Pause size={15} />
                  Stop Sending
                </button>
              )}
              {/* Battle mode indicator */}
              <div className="flex items-center gap-1.5 text-xs text-yellow-400 bg-yellow-400/10 border border-yellow-400/20 px-2.5 py-1.5 rounded-lg">
                <Swords size={12} />
                <span>AI Battle Mode ON</span>
              </div>
            </div>

            {bulkRunning && (
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-zyanix-dim">
                  <span>Sending emails...</span>
                  <span>{bulkProgress}%</span>
                </div>
                <div className="h-1.5 bg-zyanix-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-zyanix-purple to-zyanix-cyan transition-all duration-300"
                    style={{ width: `${bulkProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Company Email Cards */}
          <div className="space-y-3">
            {foundCompanies.map((company, idx) => (
              <EmailCard
                key={idx}
                company={company}
                idx={idx}
                emailBody={getEmailBody(idx)}
                isGenerating={generatingIdx === idx}
                isSending={sendingIdx === idx}
                sentStatus={sentStatus[idx]}
                battleResult={battleResults[idx]}
                editingIdx={editingIdx}
                setEditingIdx={setEditingIdx}
                expanded={expandedIdx === idx}
                onExpand={() => setExpandedIdx(expandedIdx === idx ? null : idx)}
                onGenerate={() => generateOne(company, idx)}
                onSend={() => sendOne(company, idx)}
                onEdit={(val) => setEditedEmails(prev => ({ ...prev, [idx]: val }))}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function EmailCard({
  company, idx, emailBody, isGenerating, isSending, sentStatus,
  battleResult, editingIdx, setEditingIdx, expanded, onExpand, onGenerate, onSend, onEdit
}) {
  const isEditing = editingIdx === idx
  const [editVal, setEditVal] = useState(emailBody)

  // Sync editVal when emailBody changes
  React.useEffect(() => { setEditVal(emailBody) }, [emailBody])

  const statusColor = sentStatus === 'sent'
    ? 'border-green-500/30 bg-green-500/5'
    : sentStatus === 'failed'
    ? 'border-red-500/30 bg-red-500/5'
    : 'border-zyanix-border'

  return (
    <div className={`glass-card rounded-xl transition-all ${statusColor}`}>
      {/* Card Header */}
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-zyanix-purple/20 to-zyanix-blue/20 flex items-center justify-center flex-shrink-0">
          <Building2 size={16} className="text-zyanix-purple" />
        </div>

          <div className="flex-1 min-w-0">
            <div className="font-semibold text-zyanix-text text-sm">{company.name}</div>
            <div className="flex flex-wrap items-center gap-2 mt-0.5">
              {company.email ? (
                <span className="text-xs text-zyanix-dim flex items-center gap-1">
                  <Mail size={10} className="text-zyanix-cyan" />
                  {company.email}
                </span>
              ) : (
                <span className="text-xs text-red-400">No email available</span>
              )}
              {company.industry && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-zyanix-muted border border-zyanix-border text-zyanix-dim hidden sm:inline">
                  {company.industry}
                </span>
              )}
            </div>
            {/* AI-generated subject line preview */}
            {company.suggestedSubject && (
              <div className="mt-1 text-[11px] text-zyanix-purple/80 flex items-center gap-1">
                <span className="opacity-60">✦</span>
                <span className="italic truncate">{company.suggestedSubject}</span>
              </div>
            )}
          </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Status */}
          {sentStatus === 'sent' && (
            <span className="status-badge text-green-400 bg-green-400/10 hidden sm:flex">
              <CheckCircle2 size={10} /> Sent
            </span>
          )}
          {sentStatus === 'failed' && (
            <span className="status-badge text-red-400 bg-red-400/10 hidden sm:flex">
              <XCircle size={10} /> Failed
            </span>
          )}

          {/* Generate */}
          {!emailBody && !isGenerating && (
            <button
              onClick={onGenerate}
              disabled={!company.email}
              className="z-btn-primary text-xs px-3 py-1.5"
            >
              <Sparkles size={12} />
              Generate
            </button>
          )}
          {isGenerating && (
            <span className="flex items-center gap-1 text-xs text-zyanix-purple">
              <Loader2 size={12} className="animate-spin" />
              <span className="hidden sm:inline">⚔️ AIs battling...</span>
              <span className="sm:hidden">Generating...</span>
            </span>
          )}
          {emailBody && !isGenerating && (
            <>
              <button
                onClick={onGenerate}
                className="p-1.5 text-zyanix-dim hover:text-zyanix-purple hover:bg-zyanix-purple/10 rounded-md transition-colors"
                title="Regenerate"
              >
                <RefreshCw size={14} />
              </button>
              <button
                onClick={onSend}
                disabled={isSending || sentStatus === 'sent' || !company.email}
                className={`z-btn-primary text-xs px-3 py-1.5 ${sentStatus === 'sent' ? 'opacity-50' : ''}`}
              >
                {isSending ? (
                  <><Loader2 size={12} className="animate-spin" />Sending...</>
                ) : sentStatus === 'sent' ? (
                  <><CheckCircle2 size={12} />Sent</>
                ) : (
                  <><Send size={12} />Send</>
                )}
              </button>
            </>
          )}

          <button
            onClick={onExpand}
            className="p-1.5 text-zyanix-dim hover:text-zyanix-text hover:bg-zyanix-muted rounded-md transition-colors"
          >
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>

      {/* Email Preview / Edit */}
      {expanded && emailBody && (
        <div className="px-4 pb-4 pt-0 border-t border-zyanix-border/50 animate-fade-in">
          <div className="flex items-center justify-between mt-3 mb-2">
            <span className="text-xs text-zyanix-dim uppercase tracking-wider font-medium">Email Preview</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => { navigator.clipboard.writeText(emailBody); toast.success('Copied!') }}
                className="p-1.5 text-zyanix-dim hover:text-zyanix-text hover:bg-zyanix-muted rounded-md transition-colors"
                title="Copy"
              >
                <Copy size={13} />
              </button>
              <button
                onClick={() => {
                  if (isEditing) {
                    onEdit(editVal)
                    setEditingIdx(null)
                    toast.success('Saved')
                  } else {
                    setEditVal(emailBody)
                    setEditingIdx(idx)
                  }
                }}
                className="p-1.5 text-zyanix-dim hover:text-zyanix-purple hover:bg-zyanix-purple/10 rounded-md transition-colors"
                title={isEditing ? 'Save' : 'Edit'}
              >
                <Edit3 size={13} />
              </button>
            </div>
          </div>

          {isEditing ? (
            <textarea
              value={editVal}
              onChange={e => setEditVal(e.target.value)}
              rows={14}
              className="z-input resize-none text-sm font-mono leading-relaxed"
            />
          ) : (
            <div className="space-y-3">
              {/* AI Subject line preview */}
              {company.suggestedSubject && (
                <div className="flex items-start gap-2 p-2.5 rounded-lg bg-zyanix-purple/10 border border-zyanix-purple/20">
                  <span className="text-[10px] text-zyanix-purple font-bold uppercase tracking-wider mt-0.5 flex-shrink-0">Subject:</span>
                  <span className="text-xs text-zyanix-text">{company.suggestedSubject}</span>
                </div>
              )}

              {/* ⚔️ Battle Result */}
              {battleResult && (
                <div className="rounded-lg border border-yellow-500/20 bg-yellow-500/5 overflow-hidden">
                  <div className="flex items-center gap-2 px-3 py-2 bg-yellow-500/10 border-b border-yellow-500/20">
                    <Swords size={12} className="text-yellow-400" />
                    <span className="text-xs font-semibold text-yellow-400">AI Battle Result</span>
                    <Trophy size={11} className="text-yellow-400 ml-auto" />
                    <span className="text-xs text-yellow-300 font-bold">
                      {battleResult.candidates?.[battleResult.winner - 1]?.provider} won
                    </span>
                  </div>
                  <div className="p-3 space-y-2">
                    {/* Winner reason */}
                    <p className="text-xs text-zyanix-dim italic">"{battleResult.reason}"</p>
                    {/* All candidates */}
                    <div className="grid gap-1.5">
                      {battleResult.candidates?.map((c, i) => (
                        <div key={i} className={`flex items-start gap-2 p-2 rounded-lg text-xs ${
                          i + 1 === battleResult.winner
                            ? 'bg-yellow-500/10 border border-yellow-500/30'
                            : 'bg-zyanix-muted/30 border border-zyanix-border/50 opacity-60'
                        }`}>
                          <span className={`font-bold flex-shrink-0 ${i + 1 === battleResult.winner ? 'text-yellow-400' : 'text-zyanix-dim'}`}>
                            {i + 1 === battleResult.winner ? '🏆' : `#${i + 1}`}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold text-zyanix-text">{c.provider}</div>
                            <div className="text-zyanix-dim truncate">{c.preview}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="bg-zyanix-dark/50 rounded-lg p-4 text-sm text-zyanix-text whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto border border-zyanix-border/50">
                {emailBody}
              </div>
            </div>
          )}

          {isEditing && (
            <div className="flex gap-2 mt-2">
              <button
                onClick={() => { onEdit(editVal); setEditingIdx(null); toast.success('Saved') }}
                className="z-btn-primary text-xs"
              >
                Save Changes
              </button>
              <button
                onClick={() => setEditingIdx(null)}
                className="z-btn-secondary text-xs"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      )}

      {expanded && !emailBody && !isGenerating && (
        <div className="px-4 pb-4 pt-3 border-t border-zyanix-border/50 text-center animate-fade-in">
          <p className="text-zyanix-dim text-sm">Click <span className="text-zyanix-purple font-medium">Generate</span> to create an AI-powered pitch for this company.</p>
        </div>
      )}
    </div>
  )
}
