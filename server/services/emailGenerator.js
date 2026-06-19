import { callAI } from './aiClient.js'

const ZYANIX_PROFILE = `
COMPANY: ZYANIX Technology Solutions
CONTACT: support@zyanix.shop | +91 9193706066 | zyanix.shop
SERVICES:
  - ZYANIX WEB: Website & Web App Development
  - ZYANIX AUTOMATION: AI Projects, Automation Systems, Custom Business Solutions, Internal Tools
  - ZYANIX CLOUD: Hosting/DNS Setup, Cloud Infrastructure, Data Management, Backup & Recovery
  - ZYANIX SECURITY: Web Security, Security Audits, Hardening, Protection Services
  - ZYANIX SUPPORT: Bug Fixing, Linux Support, OS Troubleshooting, Technical Support

KEY ADVANTAGES OVER LARGE AGENCIES:
  - Significantly lower cost than large agencies — very affordable for startups and small businesses
  - Fast delivery: most projects within days or a defined short timeline (guaranteed 1 week)
  - Direct founder communication — no middlemen, no waiting
  - Personalized solutions tailored to each client's exact requirements
  - Multiple services under one brand — no need for separate vendors
  - Small business & startup friendly
  - Guarantee: If delivered project doesn't meet expectations, we revise/rebuild at no extra cost until fully satisfied. Payment only when requirements are met.

TONE: Professional but approachable. Confident but not pushy. Helpful and solution-focused.
`

function buildPrompt(company, customNote, subject) {
  const companyContext = `
Target Company Details:
  Name: ${company.name}
  Industry: ${company.industry || 'Not specified'}
  Country: ${company.country || 'Not specified'}
  Description: ${company.description || 'Not available'}
  Company Size: ${company.size || 'Not specified'}
  Likely Pain Points: ${company.painPoints || 'General technology needs'}
  Recommended Service: ${company.recommendedService || 'Technology solutions'}
  Website: ${company.website || 'Not available'}
  AI-Suggested Subject: ${company.suggestedSubject || subject}
`
  return `You are an expert business development writer for ZYANIX Technology Solutions. Write a highly personalized, professional cold email pitch to the target company below.

${ZYANIX_PROFILE}

${companyContext}

${customNote ? `Additional instructions from ZYANIX team: ${customNote}` : ''}

CRITICAL RULES:
1. Address the company by their actual name
2. Reference their specific industry/business context to show you've done your homework
3. The FIRST LINE (pickup line / opener) must be hyper-specific to this company — reference their industry, a likely pain point, or something unique about them. Make it feel like this email was written only for them, not a mass blast.
4. Lead with VALUE to them — what problem you solve for THEM specifically
5. Naturally weave in ZYANIX's key advantages (fast delivery, affordable, personalized, 1-week guarantee)
6. Do NOT mention specific pricing numbers at all
7. Keep it concise: 3-4 short paragraphs maximum
8. End with a clear, low-pressure call to action (e.g., "Would you be open to a quick 15-minute call?")
9. Sign off as the ZYANIX team with contact info
10. Plain text only — no HTML, no markdown, no bullet points
11. Tone: warm, professional, confident, genuine — NOT salesy or spammy
12. Do NOT use phrases like "I hope this email finds you well" or generic openers

Also generate a compelling, personalized subject line for this company (max 60 chars).

Return a JSON object with:
- emailBody: the full email text (plain text, starting with greeting)
- suggestedSubject: the personalized subject line`
}

const SYSTEM_PROMPT = 'You are an expert business development email writer. Write compelling, personalized cold outreach emails with strong opening lines that feel genuine and human. Always return valid JSON.'

/**
 * Parse AI response into { emailBody, suggestedSubject }
 */
function parseResult(text, fallbackSubject) {
  try {
    const parsed = JSON.parse(text)
    return {
      emailBody: parsed.emailBody || parsed.email_body || parsed.body || text,
      suggestedSubject: parsed.suggestedSubject || parsed.subject || fallbackSubject,
    }
  } catch {
    return { emailBody: text, suggestedSubject: fallbackSubject }
  }
}

/**
 * Generate with a specific provider config override
 */
async function generateWith(providerCfg, prompt, fallbackSubject) {
  try {
    const text = await callAI(
      providerCfg,
      [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: prompt },
      ],
      { temperature: 0.75, maxTokens: 800, json: true }
    )
    return parseResult(text, fallbackSubject)
  } catch (err) {
    return null // provider failed/unavailable
  }
}

/**
 * Judge: given multiple candidate emails, pick the best one using an available AI
 */
async function judgeEmails(candidates, company, cfg) {
  if (candidates.length === 1) return candidates[0]

  const candidateList = candidates.map((c, i) =>
    `--- CANDIDATE ${i + 1} (${c.provider}) ---\nSubject: ${c.suggestedSubject}\n\n${c.emailBody}`
  ).join('\n\n')

  const judgePrompt = `You are an expert cold email copywriter and sales coach. Below are ${candidates.length} different cold pitch emails written for the same company (${company.name}, ${company.industry || 'Tech'}).

Evaluate each email on:
1. Opening line strength — is it specific, attention-grabbing, NOT generic?
2. Personalization — does it feel written specifically for this company?
3. Value proposition clarity — is the benefit to the reader clear?
4. Tone — professional but human, not salesy or robotic?
5. Call to action — is it clear and low-pressure?

${candidateList}

Return a JSON object with:
- winner: the number of the best candidate (1, 2, or 3)
- reason: one sentence explaining why it wins
- emailBody: the exact emailBody text of the winning candidate
- suggestedSubject: the exact suggestedSubject of the winning candidate`

  try {
    const text = await callAI(
      cfg,
      [
        { role: 'system', content: 'You are an expert email copywriter. Always return valid JSON.' },
        { role: 'user', content: judgePrompt },
      ],
      { temperature: 0.3, maxTokens: 900, json: true }
    )
    const parsed = JSON.parse(text)
    return {
      emailBody: parsed.emailBody || candidates[0].emailBody,
      suggestedSubject: parsed.suggestedSubject || candidates[0].suggestedSubject,
      battleResult: {
        winner: parsed.winner,
        reason: parsed.reason,
        candidates: candidates.map(c => ({
          provider: c.provider,
          subject: c.suggestedSubject,
          preview: c.emailBody?.slice(0, 120) + '...',
        })),
      },
    }
  } catch {
    // Judge failed — return the first candidate
    return candidates[0]
  }
}

/**
 * MAIN: AI Battle Mode
 * All configured providers generate a pitch → judge picks the winner
 */
export async function generatePitchEmail({ company, customNote, subject, cfg }) {
  const prompt = buildPrompt(company, customNote, subject)
  const battle = cfg.emailBattleMode !== false // default ON

  if (!battle) {
    // Single provider mode (legacy)
    const result = await generateWith(cfg, prompt, subject)
    return result || { emailBody: '', suggestedSubject: subject }
  }

  // Build list of available providers based on configured keys
  const providers = []

  if (cfg.openaiKey) {
    providers.push({
      provider: 'OpenAI',
      cfg: { ...cfg, aiProvider: 'openai', aiModel: cfg.openaiKey ? (cfg.aiProvider === 'openai' ? cfg.aiModel : 'gpt-4o-mini') : 'gpt-4o-mini' },
    })
  }
  if (cfg.geminiKey) {
    providers.push({
      provider: 'Gemini',
      cfg: { ...cfg, aiProvider: 'gemini', aiModel: cfg.aiProvider === 'gemini' ? cfg.aiModel : 'gemini-1.5-flash' },
    })
  }
  if (cfg.groqKey) {
    providers.push({
      provider: 'Groq',
      cfg: { ...cfg, aiProvider: 'groq', aiModel: cfg.aiProvider === 'groq' ? cfg.aiModel : 'llama-3.3-70b-versatile' },
    })
  }

  if (providers.length === 0) {
    return { emailBody: '', suggestedSubject: subject }
  }

  if (providers.length === 1) {
    // Only one provider available — no battle needed
    const result = await generateWith(providers[0].cfg, prompt, subject)
    return result || { emailBody: '', suggestedSubject: subject }
  }

  // Run all providers in parallel
  console.log(`⚔️  AI Battle: ${providers.map(p => p.provider).join(' vs ')} — generating for ${company.name}`)

  const results = await Promise.all(
    providers.map(async ({ provider, cfg: provCfg }) => {
      const result = await generateWith(provCfg, prompt, subject)
      if (!result || !result.emailBody) return null
      return { ...result, provider }
    })
  )

  const valid = results.filter(Boolean)
  console.log(`⚔️  Battle results: ${valid.length}/${providers.length} providers responded`)

  if (valid.length === 0) {
    return { emailBody: '', suggestedSubject: subject }
  }
  if (valid.length === 1) {
    return valid[0]
  }

  // Judge picks the winner
  console.log(`🏆  Judging ${valid.length} candidates...`)
  const winner = await judgeEmails(valid, company, cfg)
  console.log(`🏆  Winner: ${winner.battleResult?.winner ? `Candidate ${winner.battleResult.winner}` : 'selected'} — ${winner.battleResult?.reason || ''}`)

  return winner
}
