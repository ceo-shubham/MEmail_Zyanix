import axios from 'axios'
import * as cheerio from 'cheerio'
import { callAI } from './aiClient.js'

const SCRAPE_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.5',
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export async function searchCompanies({ niches, region, keywords, fetchCount = 10, cfg }) {
  const nicheList = Array.isArray(niches) ? niches : [niches]
  const countPerNiche = Math.max(3, Math.ceil(fetchCount / nicheList.length))

  let companies = []

  if (cfg.googleSearchKey && cfg.googleSearchCx) {
    try {
      companies = await searchWithGoogle({ niches: nicheList, region, keywords, countPerNiche, cfg })
    } catch (err) {
      console.warn('Google search failed, falling back to AI:', err.message)
    }
  }

  if (companies.length === 0) {
    companies = await searchWithAI({ niches: nicheList, region, keywords, fetchCount, cfg })
  }

  companies = companies.slice(0, fetchCount)

  // Scrape contact details (email, phone, owner) for each company
  console.log(`🔍 Scraping contact details for ${companies.length} companies...`)
  companies = await scrapeContactDetails(companies)

  // Enrich with AI (pain points, subject lines, owner guesses for unscraped)
  const enriched = await enrichCompanies({ companies, niches: nicheList, cfg })
  return enriched
}

// ─── Google Search ────────────────────────────────────────────────────────────
async function searchWithGoogle({ niches, region, keywords, countPerNiche, cfg }) {
  const results = []
  const seen = new Set()

  for (const niche of niches) {
    const queries = buildSearchQueries(niche, region, keywords)
    const queriesPerNiche = Math.min(Math.ceil(countPerNiche / 5), 3)

    for (const query of queries.slice(0, queriesPerNiche)) {
      if (results.length >= niches.length * countPerNiche) break
      try {
        const { data } = await axios.get('https://www.googleapis.com/customsearch/v1', {
          params: {
            key: cfg.googleSearchKey,
            cx: cfg.googleSearchCx,
            q: query,
            num: Math.min(countPerNiche, 10),
          },
          timeout: 10000,
        })
        for (const item of (data.items || [])) {
          const domain = extractDomain(item.link)
          if (seen.has(domain)) continue
          seen.add(domain)
          results.push({
            name: cleanCompanyName(item.title, domain),
            website: item.link,
            description: item.snippet || '',
            email: null, phone: null, ownerName: null, ownerEmail: null, ownerPhone: null,
            country: region !== 'Global' ? region : guessCountry(item.link),
            industry: niche,
          })
        }
      } catch (err) {
        console.warn(`Google query failed: ${query}`, err.message)
      }
    }
  }
  return results
}

// ─── AI Fallback ──────────────────────────────────────────────────────────────
async function searchWithAI({ niches, region, keywords, fetchCount, cfg }) {
  const nicheStr = niches.join(', ')
  const countPerNiche = Math.max(3, Math.ceil(fetchCount / niches.length))
  const totalTarget = niches.length * countPerNiche

  const phoneFormat = {
    'India':          '+91 XXXXX XXXXX',
    'United States':  '+1 (XXX) XXX-XXXX',
    'United Kingdom': '+44 XXXX XXXXXX',
    'Australia':      '+61 4XX XXX XXX',
    'Canada':         '+1 (XXX) XXX-XXXX',
    'Europe':         '+XX XXX XXX XXXX',
    'Southeast Asia': '+6X XXXX XXXX',
    'Middle East':    '+971 XX XXX XXXX',
    'Global':         'correct international format for their country with + prefix',
  }[region] || 'correct international format with + country code'

  const prompt = `You are a business researcher. Generate ${totalTarget} realistic companies across: "${nicheStr}" ${region !== 'Global' ? `in ${region}` : 'globally'}.
${keywords ? `Context: ${keywords}` : ''}

For each company provide:
- name: realistic company name
- website: valid URL (https://...)
- email: contact email matching domain (info@, contact@, hello@)
- phone: company phone in format ${phoneFormat}
- country: specific country name
- description: 1 sentence about what they do
- industry: one of [${nicheStr}]
- ownerName: realistic full name of the founder/director/CEO
- ownerEmail: owner's email (firstname@domain or firstname.lastname@domain)
- ownerPhone: owner's direct mobile in format ${phoneFormat}

Return JSON: { "companies": [ { name, website, email, phone, country, description, industry, ownerName, ownerEmail, ownerPhone } ] }

Distribute ~${countPerNiche} companies per industry. Mix sizes: startups, small businesses, mid-size.`

  const text = await callAI(cfg, [{ role: 'user', content: prompt }], { temperature: 0.7, maxTokens: 4000, json: true })

  try {
    const parsed = JSON.parse(text)
    const arr = parsed.companies || parsed.results || parsed.data || Object.values(parsed)[0]
    if (Array.isArray(arr)) return arr.map(c => ({
      name: c.name || '',
      website: c.website || '',
      email: c.email || null,
      phone: c.phone || null,
      country: c.country || '',
      description: c.description || '',
      industry: c.industry || niches[0],
      ownerName: c.ownerName || null,
      ownerEmail: c.ownerEmail || null,
      ownerPhone: c.ownerPhone || null,
    }))
  } catch { }
  return []
}

// ─── Contact Scraper ──────────────────────────────────────────────────────────
async function scrapeContactDetails(companies) {
  const results = await Promise.allSettled(
    companies.map(company => scrapeOneCompany(company))
  )
  return results.map((r, i) => r.status === 'fulfilled' ? r.value : companies[i])
}

async function scrapeOneCompany(company) {
  if (!company.website) return company

  const pagesToTry = [
    company.website,
    `${normalizeUrl(company.website)}/contact`,
    `${normalizeUrl(company.website)}/about`,
    `${normalizeUrl(company.website)}/about-us`,
    `${normalizeUrl(company.website)}/team`,
  ]

  let allEmails = []
  let allPhones = []
  let allText = ''

  for (const url of pagesToTry) {
    try {
      const { data: html } = await axios.get(url, { timeout: 7000, headers: SCRAPE_HEADERS })
      const $ = cheerio.load(html)
      const pageText = $.text()
      allText += ' ' + pageText

      // Extract emails
      const emailMatches = extractEmails(pageText + ' ' + $('a[href^="mailto:"]').map((_, el) => $(el).attr('href')).get().join(' '))
      allEmails.push(...emailMatches)

      // Extract phones
      const phoneMatches = extractPhones(pageText)
      allPhones.push(...phoneMatches)

    } catch { /* page not found or timeout — skip */ }
  }

  // Deduplicate
  const uniqueEmails = [...new Set(allEmails)]
  const uniquePhones = [...new Set(allPhones)]

  // Try to guess owner/manager email from patterns
  const ownerEmail = findOwnerEmail(uniqueEmails, allText)
  const generalEmail = uniqueEmails.find(e => !isOwnerPattern(e)) || uniqueEmails[0] || company.email
  const ownerName = company.ownerName || extractOwnerName(allText)

  return {
    ...company,
    email:      generalEmail || company.email,
    phone:      uniquePhones[0] || company.phone,
    allEmails:  uniqueEmails.slice(0, 5),
    allPhones:  uniquePhones.slice(0, 3),
    ownerEmail: ownerEmail || company.ownerEmail,
    ownerName:  ownerName || company.ownerName,
    ownerPhone: uniquePhones[1] || company.ownerPhone,
  }
}

// ─── Enrich with AI ───────────────────────────────────────────────────────────
async function enrichCompanies({ companies, niches, cfg }) {
  if (companies.length === 0) return []

  const list = companies.map((c, i) =>
    `${i + 1}. ${c.name} (${c.industry || 'General'}, ${c.country || 'Unknown'}) — ${c.description || 'No description'}`
  ).join('\n')

  const prompt = `Based on these companies, identify technology pain points ZYANIX could solve. For companies missing owner info, suggest a realistic owner/director name and email format.

ZYANIX services: Website Dev, AI & Automation, Cloud, Security, Technical Support.

Companies:
${list}

Return JSON: { "enriched": [ {
  index,
  size ("Startup"/"Small Business"/"Mid-size"/"Enterprise"),
  painPoints (1-2 sentences),
  recommendedService,
  suggestedSubject (personalized email subject, max 60 chars),
  ownerName (if missing — realistic full name for this type of company),
  ownerEmail (if missing — guess based on name + domain pattern)
} ] }`

  try {
    const text = await callAI(cfg, [{ role: 'user', content: prompt }], { temperature: 0.6, maxTokens: 3000, json: true })
    const parsed = JSON.parse(text)
    const enrichData = parsed.enriched || []

    return companies.map((c, i) => {
      const e = enrichData.find(d => d.index === i + 1)
      return {
        ...c,
        size:               e?.size               || null,
        painPoints:         e?.painPoints         || null,
        recommendedService: e?.recommendedService || null,
        suggestedSubject:   e?.suggestedSubject   || null,
        ownerName:          c.ownerName  || e?.ownerName  || null,
        ownerEmail:         c.ownerEmail || e?.ownerEmail || null,
      }
    })
  } catch {
    return companies
  }
}

// ─── Extraction Helpers ───────────────────────────────────────────────────────

function extractEmails(text) {
  const regex = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,6}/g
  const matches = text.match(regex) || []
  return matches.filter(e =>
    !e.includes('example.com') &&
    !e.includes('sentry.io') &&
    !e.includes('wixpress.com') &&
    !e.includes('squarespace.com') &&
    !e.endsWith('.png') &&
    !e.endsWith('.jpg') &&
    !e.endsWith('.gif') &&
    !e.startsWith('noreply') &&
    !e.startsWith('no-reply') &&
    e.length < 80
  )
}

function extractPhones(text) {
  const phones = []

  // ── International formats (covers 95%+ of global numbers) ──

  // Full international with + prefix: +1 555 123 4567, +44 20 7123 4567, +91 98765 43210, etc.
  const intlFull = /\+[1-9]\d{0,3}[\s\-./()]?\d{1,4}[\s\-./()]?\d{2,4}[\s\-./()]?\d{2,4}[\s\-./()]?\d{0,4}/g
  phones.push(...(text.match(intlFull) || []))

  // ── Region-specific patterns ──

  // India: +91 or 0 prefix, starts with 6-9, 10 digits
  const india = /(?:\+91[\s\-]?|0)[6-9]\d{4}[\s\-]?\d{5}/g
  phones.push(...(text.match(india) || []))

  // US / Canada: (555) 123-4567 | 555-123-4567 | 555.123.4567 | 5551234567
  const northAmerica = /(?:\+1[\s\-.]?)?\(?[2-9]\d{2}\)?[\s\-.]?[2-9]\d{2}[\s\-.]?\d{4}/g
  phones.push(...(text.match(northAmerica) || []))

  // UK: +44 20 1234 5678 | 020 1234 5678 | 07911 123456
  const uk = /(?:\+44[\s\-.]?|0)(?:1\d{3}|2\d{3}|3\d{3}|7\d{3}|800)[\s\-.]?\d{3,4}[\s\-.]?\d{3,4}/g
  phones.push(...(text.match(uk) || []))

  // Australia: +61 4xx xxx xxx | 04xx xxx xxx | (02) 1234 5678
  const australia = /(?:\+61[\s\-.]?|0)(?:4\d{2}|[2-9])[\s\-.]?\d{3,4}[\s\-.]?\d{3,4}/g
  phones.push(...(text.match(australia) || []))

  // Europe generic: +33, +49, +34, +39, +31, +32, +41, +46, +47, +45, +358 etc.
  const europe = /\+(?:3[0-9]|4[0-9]|7[0-9])[\s\-.]?\d{1,3}[\s\-.]?\d{3,4}[\s\-.]?\d{3,4}[\s\-.]?\d{0,4}/g
  phones.push(...(text.match(europe) || []))

  // Middle East / Gulf: +971, +966, +968, +973, +974, +965, +20
  const middleEast = /\+(?:971|966|968|973|974|965|20|212|213|216|218)[\s\-.]?\d{1,2}[\s\-.]?\d{3,4}[\s\-.]?\d{3,4}/g
  phones.push(...(text.match(middleEast) || []))

  // Southeast Asia: +65 (SG), +60 (MY), +62 (ID), +63 (PH), +66 (TH), +84 (VN)
  const seAsia = /\+(?:65|60|62|63|66|84|880|94|977|92)[\s\-.]?\d{1,4}[\s\-.]?\d{3,4}[\s\-.]?\d{3,4}/g
  phones.push(...(text.match(seAsia) || []))

  // General fallback: any number 7–15 digits with common separators
  const generic = /(?<!\d)\d{2,4}[\s\-.]?\d{3,4}[\s\-.]?\d{3,4}(?!\d)/g
  const genericMatches = (text.match(generic) || []).filter(p => {
    const digits = p.replace(/\D/g, '')
    return digits.length >= 7 && digits.length <= 12
  })
  phones.push(...genericMatches)

  // ── Clean and deduplicate ──
  const cleaned = phones
    .map(p => p.trim().replace(/\s+/g, ' ').replace(/[()]/g, '').trim())
    .filter(p => {
      const digits = p.replace(/\D/g, '')
      // Valid: 7-15 digits, not all same digit (e.g. 0000000), not a year/date
      return (
        digits.length >= 7 &&
        digits.length <= 15 &&
        !/^(\d)\1{6,}$/.test(digits) && // not 1111111
        !/^(19|20)\d{6}$/.test(digits)  // not a date like 20240101
      )
    })

  // Deduplicate by normalized digits
  const seen = new Set()
  const unique = []
  for (const phone of cleaned) {
    const key = phone.replace(/\D/g, '')
    if (!seen.has(key)) {
      seen.add(key)
      unique.push(phone)
    }
  }

  return unique.slice(0, 8) // return up to 8 numbers per company
}

const OWNER_PATTERNS = ['ceo@', 'founder@', 'director@', 'owner@', 'md@', 'cto@', 'hello@', 'manager@']
const GENERIC_PATTERNS = ['info@', 'contact@', 'support@', 'admin@', 'sales@', 'office@', 'enquiry@', 'enquiries@']

function isOwnerPattern(email) {
  const lower = email.toLowerCase()
  return OWNER_PATTERNS.some(p => lower.startsWith(p))
}

function findOwnerEmail(emails, text) {
  // First try known owner-pattern emails
  const ownerMatch = emails.find(e => isOwnerPattern(e))
  if (ownerMatch) return ownerMatch

  // Try to find a personal email (firstname.lastname@ or firstname@)
  const personal = emails.find(e => {
    const local = e.split('@')[0].toLowerCase()
    return /^[a-z]{2,15}(\.[a-z]{2,15})?$/.test(local) &&
      !GENERIC_PATTERNS.some(p => e.toLowerCase().startsWith(p))
  })
  return personal || null
}

function extractOwnerName(text) {
  // Look for patterns like "CEO John Smith", "Founded by Jane Doe", "Director: Mike Johnson"
  const patterns = [
    /(?:CEO|Founder|Director|Owner|MD|President|Head)\s+(?:is\s+)?([A-Z][a-z]+ [A-Z][a-z]+)/,
    /(?:Founded by|Led by|Run by)\s+([A-Z][a-z]+ [A-Z][a-z]+)/,
    /([A-Z][a-z]+ [A-Z][a-z]+),?\s+(?:CEO|Founder|Director|Owner|MD)/,
  ]
  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match && match[1]) return match[1]
  }
  return null
}

// ─── URL / Domain Helpers ─────────────────────────────────────────────────────

function normalizeUrl(url) {
  try {
    const u = new URL(url)
    return `${u.protocol}//${u.hostname}`
  } catch {
    return url
  }
}

function extractDomain(url) {
  try { return new URL(url).hostname.replace('www.', '') }
  catch { return url }
}

function cleanCompanyName(title, domain) {
  return title.replace(/\s*[-|·]\s*.*/g, '').replace(/\.com|\.io|\.net/g, '').trim() || domain
}

function guessCountry(url) {
  if (url.includes('.in/') || url.endsWith('.in')) return 'India'
  if (url.includes('.uk/') || url.endsWith('.uk')) return 'United Kingdom'
  if (url.includes('.au/') || url.endsWith('.au')) return 'Australia'
  if (url.includes('.ca/') || url.endsWith('.ca')) return 'Canada'
  return 'Global'
}

function buildSearchQueries(niche, region, keywords) {
  const r = region !== 'Global' ? ` ${region}` : ''
  const k = keywords ? ` ${keywords}` : ''
  return [
    `${niche}${r} company contact email phone${k}`,
    `${niche}${r} small business website${k}`,
    `${niche}${r} startup company${k}`,
  ]
}
