import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
import { searchCompanies } from './services/companySearch.js'
import { generatePitchEmail } from './services/emailGenerator.js'
import { sendEmail } from './services/emailSender.js'
import { saveResultsToCSV, listSavedFiles } from './services/csvSaver.js'

// Load .env from root zyanix-mailer folder (one level up from server/)
const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '../.env') })

const app = express()
app.use(cors())
app.use(express.json())

// ─── ENV baseline (your .env key names mapped to internal names) ──────────────
const ENV_DEFAULTS = {
  aiProvider:      process.env.AI_PROVIDER      || 'auto', // 'auto' = pick first available
  aiModel:         process.env.AI_MODEL         || '',
  openaiKey:       process.env.chatgpt_API      || '',
  geminiKey:       process.env.gemini_API       || '',
  groqKey:         process.env.groq_API         || '',
  resendKey:       process.env.RESEND_API_KEY   || '',
  fromEmail:       process.env.FROM_EMAIL       || 'support@zyanix.shop',
  fromName:        process.env.FROM_NAME        || 'ZYANIX Technology Solutions',
  googleSearchKey: process.env.g_API            || '',
  googleSearchCx:  process.env.g_CX_ID          || '',
}

/**
 * Auto-select the best available provider when aiProvider is 'auto' or not set.
 * Priority: groq (free+fast) > gemini (free) > openai (paid)
 */
function resolveProvider(cfg) {
  if (cfg.aiProvider && cfg.aiProvider !== 'auto') {
    return { provider: cfg.aiProvider, model: cfg.aiModel || defaultModel(cfg.aiProvider) }
  }
  // Auto-detect: pick first provider that has a key
  if (cfg.groqKey)   return { provider: 'groq',   model: cfg.aiModel || 'llama-3.3-70b-versatile' }
  if (cfg.geminiKey) return { provider: 'gemini', model: cfg.aiModel || 'gemini-1.5-flash' }
  if (cfg.openaiKey) return { provider: 'openai', model: cfg.aiModel || 'gpt-4o-mini' }
  return { provider: 'openai', model: 'gpt-4o-mini' } // fallback (will fail with no key)
}

function defaultModel(provider) {
  if (provider === 'groq')   return 'llama-3.3-70b-versatile'
  if (provider === 'gemini') return 'gemini-1.5-flash'
  return 'gpt-4o-mini'
}

// Settings overrides from the UI (in-memory, set by /api/settings)
// Priority: UI settings > .env
let uiOverrides = {}

/**
 * Merge: UI overrides take priority, fall back to .env values
 * If a UI field is empty string, use the .env value instead
 */
function getConfig() {
  const merged = { ...ENV_DEFAULTS }
  for (const [key, val] of Object.entries(uiOverrides)) {
    if (val !== undefined && val !== null && val !== '') {
      merged[key] = val
    }
  }
  // Resolve the actual provider + model to use
  const { provider, model } = resolveProvider(merged)
  merged.aiProvider = provider
  merged.aiModel    = model
  return merged
}

// ─── Settings ────────────────────────────────────────────────────────────────
app.post('/api/settings', (req, res) => {
  // Store UI overrides (empty strings are allowed — they mean "fall back to .env")
  uiOverrides = { ...req.body }
  res.json({ success: true })
})

// Return current effective config (for pre-filling the Settings page)
app.get('/api/settings', (req, res) => {
  const cfg = getConfig()
  // Mask key values partially for security (show only first 8 chars)
  const safe = {
    aiProvider:      cfg.aiProvider,
    aiModel:         cfg.aiModel,
    openaiKey:       maskKey(cfg.openaiKey),
    geminiKey:       maskKey(cfg.geminiKey),
    groqKey:         maskKey(cfg.groqKey),
    resendKey:       maskKey(cfg.resendKey),
    fromEmail:       cfg.fromEmail,
    fromName:        cfg.fromName,
    googleSearchKey: maskKey(cfg.googleSearchKey),
    googleSearchCx:  cfg.googleSearchCx,
    // Flags to tell the UI which keys came from .env (so UI can show them as pre-filled)
    _fromEnv: {
      openaiKey:       !uiOverrides.openaiKey       && !!ENV_DEFAULTS.openaiKey,
      geminiKey:       !uiOverrides.geminiKey       && !!ENV_DEFAULTS.geminiKey,
      groqKey:         !uiOverrides.groqKey         && !!ENV_DEFAULTS.groqKey,
      resendKey:       !uiOverrides.resendKey       && !!ENV_DEFAULTS.resendKey,
      googleSearchKey: !uiOverrides.googleSearchKey && !!ENV_DEFAULTS.googleSearchKey,
      googleSearchCx:  !uiOverrides.googleSearchCx  && !!ENV_DEFAULTS.googleSearchCx,
    }
  }
  res.json(safe)
})

function maskKey(key) {
  if (!key) return ''
  if (key.length <= 8) return '••••••••'
  return key.slice(0, 8) + '••••••••••••'
}

// ─── Test Connection ──────────────────────────────────────────────────────────
app.post('/api/test-connection', async (req, res) => {
  const { service } = req.body
  const cfg = getConfig()

  try {
    if (service === 'OpenAI') {
      const { default: OpenAI } = await import('openai')
      const openai = new OpenAI({ apiKey: cfg.openaiKey })
      await openai.models.list()
      return res.json({ success: true })
    }
    if (service === 'Google Gemini') {
      const { GoogleGenerativeAI } = await import('@google/generative-ai')
      const genAI = new GoogleGenerativeAI(cfg.geminiKey)
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })
      await model.generateContent('Say OK')
      return res.json({ success: true })
    }
    if (service === 'Groq') {
      const Groq = (await import('groq-sdk')).default
      const groq = new Groq({ apiKey: cfg.groqKey })
      await groq.models.list()
      return res.json({ success: true })
    }
    if (service === 'Resend') {
      const { Resend } = await import('resend')
      const resend = new Resend(cfg.resendKey)
      await resend.domains.list()
      return res.json({ success: true })
    }
    res.status(400).json({ error: 'Unknown service' })
  } catch (err) {
    res.status(400).json({ error: err.message || 'Connection failed' })
  }
})

// ─── Open data folder in Explorer ────────────────────────────────────────────
import { execSync } from 'child_process'

app.post('/api/open-folder', (req, res) => {
  try {
    const folderPath = path.resolve(__dirname, '../data/fetched')
    execSync(`explorer "${folderPath}"`)
    res.json({ success: true })
  } catch {
    res.json({ success: false })
  }
})

// ─── List saved CSV files ─────────────────────────────────────────────────────
app.get('/api/saved-files', (req, res) => {
  try {
    const files = listSavedFiles()
    res.json({ files })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ─── Company Search ───────────────────────────────────────────────────────────
app.post('/api/search-companies', async (req, res) => {
  const { niche, niches, region, keywords, fetchCount } = req.body

  const nicheList = niches || (niche ? [niche] : null)
  if (!nicheList || nicheList.length === 0) {
    return res.status(400).json({ error: 'At least one niche is required' })
  }

  const cfg = getConfig()
  const activeKey = cfg.aiProvider === 'gemini' ? cfg.geminiKey
    : cfg.aiProvider === 'groq' ? cfg.groqKey
    : cfg.openaiKey

  if (!activeKey) {
    return res.status(400).json({
      error: `No AI key found. Add Groq (free), Gemini, or OpenAI key in Settings or .env file.`
    })
  }

  try {
    const companies = await searchCompanies({
      niches: nicheList,
      region,
      keywords,
      fetchCount: Math.min(fetchCount || 10, 100),
      cfg,
    })

    // Auto-save to CSV
    let csvInfo = null
    try {
      csvInfo = saveResultsToCSV(companies, nicheList, region)
    } catch (csvErr) {
      console.warn('CSV save failed:', csvErr.message)
    }

    res.json({ companies, csvInfo })
  } catch (err) {
    console.error('Search error:', err)
    res.status(500).json({ error: err.message || 'Company search failed' })
  }
})

// ─── Generate Email ───────────────────────────────────────────────────────────
app.post('/api/generate-email', async (req, res) => {
  const { company, customNote, subject } = req.body
  if (!company) return res.status(400).json({ error: 'Company data required' })

  const cfg = getConfig()
  const activeKey = cfg.aiProvider === 'gemini' ? cfg.geminiKey
    : cfg.aiProvider === 'groq' ? cfg.groqKey
    : cfg.openaiKey

  if (!activeKey) {
    return res.status(400).json({
      error: `No AI key found. Add Groq (free), Gemini, or OpenAI key in Settings or .env file.`
    })
  }

  try {
    const result = await generatePitchEmail({ company, customNote, subject, cfg })
    res.json({
      emailBody: result.emailBody,
      suggestedSubject: result.suggestedSubject,
    })
  } catch (err) {
    console.error('Generate error:', err)
    res.status(500).json({ error: err.message || 'Email generation failed' })
  }
})

// ─── Send Email ───────────────────────────────────────────────────────────────
app.post('/api/send-email', async (req, res) => {
  const { to, subject, body, companyName } = req.body
  if (!to || !subject || !body) {
    return res.status(400).json({ error: 'Missing required fields: to, subject, body' })
  }

  const cfg = getConfig()

  if (!cfg.resendKey) {
    return res.status(400).json({ error: 'Resend API key not found. Add it in Settings or in your .env file.' })
  }

  try {
    const result = await sendEmail({ to, subject, body, companyName, cfg })
    res.json({ success: true, id: result.id })
  } catch (err) {
    console.error('Send error:', err)
    res.status(500).json({ error: err.message || 'Email send failed' })
  }
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  const cfg = getConfig()
  console.log(`\n🚀 ZYANIX Mailer Server running on port ${PORT}`)
  console.log(`   AI Provider : ${cfg.aiProvider} (${cfg.aiModel})`)
  console.log(`   OpenAI Key  : ${cfg.openaiKey  ? '✅ loaded' : '❌ missing'}`)
  console.log(`   Gemini Key  : ${cfg.geminiKey  ? '✅ loaded' : '❌ missing'}`)
  console.log(`   Groq Key    : ${cfg.groqKey    ? '✅ loaded' : '❌ missing'}`)
  console.log(`   Resend Key  : ${cfg.resendKey  ? '✅ loaded' : '❌ missing'}`)
  console.log(`   Google Search: ${cfg.googleSearchKey ? '✅ loaded' : '❌ missing'}`)
  console.log(`\n   ⚡ Active provider: ${cfg.aiProvider} — ${cfg.aiModel}\n`)
})
