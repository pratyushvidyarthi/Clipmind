const OLLAMA_BASE = 'http://localhost:11434'

let cachedModel = null

async function getModel() {
  if (cachedModel) return cachedModel
  try {
    const res = await fetch(`${OLLAMA_BASE}/api/tags`, { signal: AbortSignal.timeout(2000) })
    if (!res.ok) return null
    const data = await res.json()
    const models = data.models ?? []
    // Prefer llama3 variants, then any available model
    const preferred = models.find((m) => m.name.startsWith('llama3')) ?? models[0]
    cachedModel = preferred?.name ?? null
    return cachedModel
  } catch {
    return null
  }
}

export async function isOllamaAvailable() {
  try {
    const model = await getModel()
    return model !== null
  } catch {
    return false
  }
}

export async function summarize(text) {
  try {
    const model = await getModel()
    if (!model) return null
    const res = await fetch(`${OLLAMA_BASE}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        prompt: `Summarize the following text in one concise sentence:\n\n${text}`,
        stream: false,
      }),
      signal: AbortSignal.timeout(30000),
    })
    const data = await res.json()
    return data.response?.trim() ?? null
  } catch {
    return null
  }
}

export async function generateTags(text) {
  try {
    const model = await getModel()
    if (!model) return null
    const res = await fetch(`${OLLAMA_BASE}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        prompt: `Generate 2-3 short, relevant tags for the following text. Return only the tags as comma-separated words, nothing else:\n\n${text}`,
        stream: false,
      }),
      signal: AbortSignal.timeout(30000),
    })
    const data = await res.json()
    return data.response?.trim() ?? null
  } catch {
    return null
  }
}
