import type {
  OllamaModel,
  OllamaChatRequest,
  StreamChunk,
  ModelInfo,
  ChatParams,
  Provider,
} from '../types'
import { ProviderUnreachableError } from '../lib/errors'

const DEFAULT_BASE_URL = 'http://localhost:11434'

// ─── Discovery ────────────────────────────────────────────────────────────────

export async function discoverModels(baseUrl = DEFAULT_BASE_URL): Promise<ModelInfo[]> {
  try {
    const res = await fetch(`${baseUrl}/api/tags`, {
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as { models: OllamaModel[] }
    return data.models.map((m) => ({
      id: `${baseUrl}|ollama|${m.name}`,
      name: m.name,
      provider: 'ollama' as Provider,
      label: m.name,
      size: m.details.parameter_size,
      reachable: true,
    }))
  } catch {
    throw new ProviderUnreachableError('ollama', baseUrl)
  }
}

// ─── Streaming Chat ───────────────────────────────────────────────────────────

export async function* streamChat(
  params: ChatParams
): AsyncGenerator<StreamChunk, void, unknown> {
  const { baseUrl = DEFAULT_BASE_URL, model, messages, temperature, maxTokens } = params

  const systemMsg = params.systemPrompt
    ? { role: 'system' as const, content: params.systemPrompt }
    : null

  const body: OllamaChatRequest = {
    model,
    messages: systemMsg ? [systemMsg, ...messages] : messages,
    stream: true,
    options: {
      temperature: temperature ?? 0.7,
      num_predict: maxTokens ?? 4096,
    },
  }

  const res = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  })

  if (!res.ok) {
    throw new Error(`Ollama returned HTTP ${res.status}`)
  }

  if (!res.body) throw new Error('Ollama response has no body')

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        if (!line.trim()) continue
        try {
          const chunk = JSON.parse(line) as {
            message?: { content?: string }
            done?: boolean
            prompt_eval_count?: number
            eval_count?: number
          }

          yield {
            model,
            provider: 'ollama',
            delta: chunk.message?.content ?? '',
            done: chunk.done ?? false,
            usage:
              chunk.done === true
                ? {
                    inputTokens: chunk.prompt_eval_count ?? 0,
                    outputTokens: chunk.eval_count ?? 0,
                  }
                : undefined,
          }
        } catch {
          // Skip malformed JSON lines
        }
      }
    }
  } finally {
    reader.releaseLock()
  }
}
