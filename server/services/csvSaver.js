import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Saves to zyanix-mailer/data/fetched/ folder
const DATA_DIR = path.resolve(__dirname, '../../data/fetched')

/**
 * Save company search results as a CSV file
 * Filename format: YYYY-MM-DD_HH-MM-SS_niche.csv
 */
export function saveResultsToCSV(companies, niches = [], region = 'Global') {
  // Create folder if it doesn't exist
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true })
  }

  // Build filename
  const now = new Date()
  const dateStr = now.toISOString()
    .replace('T', '_')
    .replace(/:/g, '-')
    .slice(0, 19)
  const nicheSlug = niches
    .join('-')
    .replace(/[^a-zA-Z0-9\-]/g, '')
    .slice(0, 40) || 'search'
  const filename = `${dateStr}_${nicheSlug}.csv`
  const filepath = path.join(DATA_DIR, filename)

  // CSV headers
  const headers = [
    'Company Name',
    'Industry',
    'Country',
    'Company Size',
    'Website',
    'Company Email',
    'Company Phone',
    'All Emails',
    'All Phones',
    'Owner / Director Name',
    'Owner Email',
    'Owner Phone',
    'Description',
    'Pain Points',
    'Recommended Service',
    'Suggested Email Subject',
  ]

  const rows = companies.map(c => [
    csvCell(c.name),
    csvCell(c.industry),
    csvCell(c.country),
    csvCell(c.size),
    csvCell(c.website),
    csvCell(c.email),
    csvCell(c.phone),
    csvCell((c.allEmails || []).join(' | ')),
    csvCell((c.allPhones || []).join(' | ')),
    csvCell(c.ownerName),
    csvCell(c.ownerEmail),
    csvCell(c.ownerPhone),
    csvCell(c.description),
    csvCell(c.painPoints),
    csvCell(c.recommendedService),
    csvCell(c.suggestedSubject),
  ])

  const csvContent = [headers, ...rows]
    .map(row => row.join(','))
    .join('\n')

  // Add BOM for Excel UTF-8 compatibility
  fs.writeFileSync(filepath, '\uFEFF' + csvContent, 'utf8')

  console.log(`💾 Saved ${companies.length} companies → ${filepath}`)

  return {
    filename,
    filepath,
    count: companies.length,
    savedAt: now.toISOString(),
  }
}

/**
 * Escape a CSV cell value
 */
function csvCell(val) {
  if (val === null || val === undefined) return ''
  const str = String(val).replace(/"/g, '""')
  // Wrap in quotes if it contains comma, newline, or quotes
  if (str.includes(',') || str.includes('\n') || str.includes('"')) {
    return `"${str}"`
  }
  return str
}

/**
 * List all saved CSV files
 */
export function listSavedFiles() {
  if (!fs.existsSync(DATA_DIR)) return []
  return fs.readdirSync(DATA_DIR)
    .filter(f => f.endsWith('.csv'))
    .map(f => {
      const stat = fs.statSync(path.join(DATA_DIR, f))
      return {
        filename: f,
        size: stat.size,
        createdAt: stat.birthtime,
        path: path.join(DATA_DIR, f),
      }
    })
    .sort((a, b) => b.createdAt - a.createdAt) // newest first
}
