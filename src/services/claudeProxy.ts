import type { StreamChunk, ModelInfo, ChatParams } from '../types'
import { ProviderUnreachableError } from '../lib/errors'

const DEFAULT_BASE_URL = 'http://127.0.0.1:17870'

// ─── Discovery ────────────────────────────────────────────────────────────────

export async function discoverModels(baseUrl = DEFAULT_BASE_URL): Promise<ModelInfo[]> {
  try {
    // Claude-Proxy doesn't have a dedicated /models endpoint, so we probe
    // the root which returns available shortcuts
    const res = await fetch(`${baseUrl}/`, {
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as {
      providers?: string[]
      shortcuts?: Record<string, string>
    }

    const models: ModelInfo[] = []

    // Build a flat list from the shortcuts map
    if (data.shortcuts) {
      for (const [shortcut, fullId] of Object.entries(data.shortcuts)) {
        // Format: "provider:model-name"
        const modelName = fullId.slice(fullId.indexOf(':') + 1)
        if (!modelName || modelName === fullId) continue

        models.push({
          id: `${baseUrl}|claude-proxy|${shortcut}`,
          name: shortcut,
          provider: 'claude-proxy',
          label: `${shortcut} → ${modelName}`,
          reachable: true,
        })
      }
    }

    return models
  } catch {
    throw new ProviderUnreachableError('claude-proxy', baseUrl)
  }
}

// ─── Streaming Chat ───────────────────────────────────────────────────────────

/**
 * Claude-Proxy accepts Anthropic-compatible /v1/messages requests.
 * Model is passed as a header: x-provider-model
 */
export async function* streamChat(
  params: ChatParams
): AsyncGenerator<StreamChunk, void, unknown> {
  const { baseUrl = DEFAULT_BASE_URL, model, messages, temperature, maxTokens } = params

  // Build Anthropic message format
  const userMessages = messages.filter((m) => m.role === 'user')
  const systemMessages = [
    ...(params.systemPrompt ? [{ role: 'system' as const, content: params.systemPrompt }] : []),
    ...messages.filter((m) => m.role === 'system'),
  ]

  const body = {
    model,
    messages: [...systemMessages, ...userMessages],
    stream: true,
    ...(temperature !== undefined && { temperature }),
    ...(maxTokens !== undefined && { max_tokens: maxTokens }),
  }

  const res = await fetch(`${baseUrl}/v1/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-provider-model': model,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Claude-Proxy returned HTTP ${res.status}: ${text}`)
  }

  if (!res.body) throw new Error('Claude-Proxy response has no body')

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
            provider: 'claude-proxy',
            delta: '',
            done: true,
            usage: { inputTokens, outputTokens },
          }
          return
        }

        try {
          const chunk = JSON.parse(data) as {
            type?: string
            delta?: { text?: string; type?: string }
            usage?: { input_tokens?: number; output_tokens?: number }
          }

          if (chunk.type === 'message_delta') {
            inputTokens = chunk.usage?.input_tokens ?? inputTokens
            outputTokens = chunk.usage?.output_tokens ?? outputTokens
          }

          if (chunk.type === 'content_block_delta' && chunk.delta?.text) {
            yield {
              model,
              provider: 'claude-proxy',
              delta: chunk.delta.text,
              done: false,
            }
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
