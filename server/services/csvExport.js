import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
// Save to zyanix-mailer/data/
const DATA_DIR = path.resolve(__dirname, '../../data')

/**
 * Generate a timestamp string like: 2026-06-17_14-30-05
 */
function getTimestamp() {
  const now = new Date()
  const pad = n => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`
}

/**
 * Escape a CSV field value
 */
function csvField(val) {
  if (val === null || val === undefined) return ''
  const str = String(val).replace(/"/g, '""')
  // Wrap in quotes if contains comma, newline or quote
  if (str.includes(',') || str.includes('\n') || str.includes('"')) {
    return `"${str}"`
  }
  return str
}

/**
 * Convert array of company objects to CSV string
 */
function toCSV(companies) {
  const headers = [
    'Company Name',
    'Industry',
    'Country',
    'Company Size',
    'Website',
    'Company Email',
    'Company Phone',
    'Owner / Manager Name',
    'Owner Email',
    'Owner Phone',
    'Description',
    'Pain Points',
    'Recommended Service',
    'Suggested Email Subject',
  ]

  const rows = companies.map(c => [
    csvField(c.name),
    csvField(c.industry),
    csvField(c.country),
    csvField(c.size),
    csvField(c.website),
    csvField(c.email),
    csvField(c.phone),
    csvField(c.ownerName),
    csvField(c.ownerEmail),
    csvField(c.ownerPhone),
    csvField(c.description),
    csvField(c.painPoints),
    csvField(c.recommendedService),
    csvField(c.suggestedSubject),
  ])

  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
}

/**
 * Save companies to a timestamped CSV in the /data folder
 * Returns the filename
 */
export function saveToCSV(companies, niches = [], region = 'Global') {
  // Ensure data directory exists
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true })
  }

  const ts = getTimestamp()
  const nicheSlug = niches.slice(0, 2).join('+').replace(/[^a-zA-Z0-9+]/g, '_').slice(0, 30)
  const filename = `zyanix_leads_${ts}_${nicheSlug || 'all'}.csv`
  const filepath = path.join(DATA_DIR, filename)

  const csv = toCSV(companies)
  fs.writeFileSync(filepath, '\uFEFF' + csv, 'utf8') // BOM for Excel compatibility

  console.log(`📁 Saved ${companies.length} leads → data/${filename}`)
  return filename
}

/**
 * List all saved CSV files
 */
export function listCSVFiles() {
  if (!fs.existsSync(DATA_DIR)) return []
  return fs.readdirSync(DATA_DIR)
    .filter(f => f.endsWith('.csv'))
    .map(f => {
      const stat = fs.statSync(path.join(DATA_DIR, f))
      return {
        filename: f,
        size: stat.size,
        createdAt: stat.birthtime.toLocaleString(),
      }
    })
    .sort((a, b) => b.filename.localeCompare(a.filename)) // newest first
}

/**
 * Read a CSV file and return its content as buffer
 */
export function readCSVFile(filename) {
  // Sanitize filename to prevent path traversal
  const safe = path.basename(filename)
  const filepath = path.join(DATA_DIR, safe)
  if (!fs.existsSync(filepath)) return null
  return fs.readFileSync(filepath)
}
