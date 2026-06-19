/**
 * Universal AI client — wraps OpenAI, Gemini, and Groq
 * All providers use the same interface: { role, content } messages → string response
 */

/**
 * Call the configured AI provider
 * @param {object} cfg - runtime settings (aiProvider, aiModel, keys)
 * @param {Array}  messages - [{role:'system'|'user', content: string}]
 * @param {object} options - { temperature, maxTokens, json }
 * @returns {string} - AI response text
 */
export async function callAI(cfg, messages, options = {}) {
  const { temperature = 0.7, maxTokens = 800, json = false } = options
  const provider = cfg.aiProvider || 'openai'

  switch (provider) {
    case 'openai':
      return callOpenAI(cfg, messages, { temperature, maxTokens, json })
    case 'gemini':
      return callGemini(cfg, messages, { temperature, maxTokens, json })
    case 'groq':
      return callGroq(cfg, messages, { temperature, maxTokens, json })
    default:
      return callOpenAI(cfg, messages, { temperature, maxTokens, json })
  }
}

// ─── OpenAI ──────────────────────────────────────────────────────────────────
async function callOpenAI(cfg, messages, { temperature, maxTokens, json }) {
  const { default: OpenAI } = await import('openai')
  const openai = new OpenAI({ apiKey: cfg.openaiKey })

  const params = {
    model: cfg.aiModel || 'gpt-4o-mini',
    messages,
    temperature,
    max_tokens: maxTokens,
  }
  if (json) params.response_format = { type: 'json_object' }

  const res = await openai.chat.completions.create(params)
  return res.choices[0].message.content.trim()
}

// ─── Google Gemini ────────────────────────────────────────────────────────────
async function callGemini(cfg, messages, { temperature, maxTokens, json }) {
  const { GoogleGenerativeAI } = await import('@google/generative-ai')
  const genAI = new GoogleGenerativeAI(cfg.geminiKey)

  const modelName = cfg.aiModel || 'gemini-1.5-flash'
  const model = genAI.getGenerativeModel({
    model: modelName,
    generationConfig: {
      temperature,
      maxOutputTokens: maxTokens,
      ...(json ? { responseMimeType: 'application/json' } : {}),
    },
  })

  // Convert messages array to Gemini format
  // Gemini uses { role: 'user'|'model', parts: [{text}] }
  // System message becomes first user turn
  const systemMsg = messages.find(m => m.role === 'system')
  const userMessages = messages.filter(m => m.role !== 'system')

  const history = []
  let prompt = ''

  if (systemMsg) {
    // Prepend system context to first user message
    const firstUser = userMessages[0]
    prompt = `${systemMsg.content}\n\n${firstUser?.content || ''}`
    for (let i = 1; i < userMessages.length; i++) {
      history.push({
        role: userMessages[i].role === 'assistant' ? 'model' : 'user',
        parts: [{ text: userMessages[i].content }],
      })
    }
  } else {
    prompt = userMessages[userMessages.length - 1]?.content || ''
    for (let i = 0; i < userMessages.length - 1; i++) {
      history.push({
        role: userMessages[i].role === 'assistant' ? 'model' : 'user',
        parts: [{ text: userMessages[i].content }],
      })
    }
  }

  const chat = model.startChat({ history })
  const result = await chat.sendMessage(prompt)
  return result.response.text().trim()
}

// ─── Groq ─────────────────────────────────────────────────────────────────────
async function callGroq(cfg, messages, { temperature, maxTokens, json }) {
  const Groq = (await import('groq-sdk')).default
  const groq = new Groq({ apiKey: cfg.groqKey })

  const params = {
    model: cfg.aiModel || 'llama-3.1-8b-instant',
    messages,
    temperature,
    max_tokens: maxTokens,
  }
  if (json) params.response_format = { type: 'json_object' }

  const res = await groq.chat.completions.create(params)
  return res.choices[0].message.content.trim()
}

/**
 * Get the active API key for the configured provider
 */
export function getActiveKey(cfg) {
  switch (cfg.aiProvider) {
    case 'openai':  return cfg.openaiKey
    case 'gemini':  return cfg.geminiKey
    case 'groq':    return cfg.groqKey
    default:        return cfg.openaiKey
  }
}
