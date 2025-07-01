import type { StreamChunk, ModelInfo, ChatParams, Provider } from '../types'
import { ProviderUnreachableError } from '../lib/errors'

const DEFAULT_BASE_URL = 'http://localhost:18789'

// ─── Discovery ────────────────────────────────────────────────────────────────

export async function discoverModels(baseUrl = DEFAULT_BASE_URL): Promise<ModelInfo[]> {
  try {
    const res = await fetch(`${baseUrl}/health`, {
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    // BetterClaw /health returns available models in the models field
    const data = (await res.json()) as { models?: Record<string, unknown> }
    const models: ModelInfo[] = []

    if (data.models) {
      for (const [name] of Object.entries(data.models)) {
        models.push({
          id: `${baseUrl}|betterclaw|${name}`,
          name,
          provider: 'betterclaw' as Provider,
          label: name,
          reachable: true,
        })
      }
    }

    return models
  } catch {
    throw new ProviderUnreachableError('betterclaw', baseUrl)
  }
}

// ─── Streaming Chat ───────────────────────────────────────────────────────────

/**
 * BetterClaw exposes a chat completions endpoint compatible with OpenAI format.
 * It streams via SSE (data: {...} lines).
 */
export async function* streamChat(
  params: ChatParams
): AsyncGenerator<StreamChunk, void, unknown> {
  const { baseUrl = DEFAULT_BASE_URL, model, messages, temperature, maxTokens } = params

  const body = {
    model,
    messages: params.systemPrompt
      ? [{ role: 'system', content: params.systemPrompt }, ...messages]
      : messages,
    stream: true,
    temperature: temperature ?? 0.7,
    max_tokens: maxTokens ?? 4096,
  }

  const res = await fetch(`${baseUrl}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`BetterClaw returned HTTP ${res.status}: ${text}`)
  }

  if (!res.body) throw new Error('BetterClaw response has no body')

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  let inputTokens = 0
  let outputTokens = 0

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        const data = line.slice(6)
        if (data === '[DONE]') {
          yield {
            model,
            provider: 'betterclaw',
            delta: '',
            done: true,
            usage: { inputTokens, outputTokens },
          }
          return
        }

        try {
          const chunk = JSON.parse(data) as {
            choices?: Array<{
              delta?: { content?: string }
              finish_reason?: string
            }>
            usage?: { prompt_tokens?: number; completion_tokens?: number }
          }

          inputTokens = chunk.usage?.prompt_tokens ?? inputTokens
          outputTokens = chunk.usage?.completion_tokens ?? outputTokens

          const delta = chunk.choices?.[0]?.delta?.content ?? ''
          const done = chunk.choices?.[0]?.finish_reason != null

          yield {
            model,
            provider: 'betterclaw',
            delta,
            done,
            usage: done ? { inputTokens, outputTokens } : undefined,
          }
        } catch {
          // Skip malformed SSE lines
        }
      }
    }
  } finally {
    reader.releaseLock()
  }
}
