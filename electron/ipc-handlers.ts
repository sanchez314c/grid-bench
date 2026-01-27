import { ipcMain, BrowserWindow } from 'electron'
import { saveSession, getSessions, getSession, deleteSession, getSetting, setSetting } from '../src/lib/db'
import { discoverModels as discoverOllama } from '../src/services/ollama'
import { discoverModels as discoverBetterClaw } from '../src/services/betterclaw'
import { discoverModels as discoverClaudeProxy } from '../src/services/claudeProxy'
import { streamChat as ollamaStream } from '../src/services/ollama'
import { streamChat as betterclawStream } from '../src/services/betterclaw'
import { streamChat as claudeProxyStream } from '../src/services/claudeProxy'
import type { ModelInfo, BenchmarkSession, ModelResponse, ChatParams, StreamChunk, Provider } from '../src/types'
import { v4 as uuidv4 } from 'uuid'

// Track active abort controllers per request
const abortControllers = new Map<string, AbortController>()

function getSettingOrDefault(key: string, fallback: string): string {
  try {
    const val = getSetting(key)
    return val ?? fallback
  } catch {
    return fallback
  }
}

function parseModelId(id: string): { baseUrl: string; provider: Provider; model: string } {
  const [baseUrl, provider, ...rest] = id.split('|')
  return { baseUrl, provider: provider as Provider, model: rest.join('|') }
}

export function registerIpcHandlers(): void {
  // ─── Window Controls ──────────────────────────────────────────────────────

  ipcMain.on('window:minimize', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    win?.minimize()
  })

  ipcMain.on('window:maximize', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (win?.isMaximized()) {
      win.unmaximize()
    } else {
      win?.maximize()
    }
  })

  ipcMain.on('window:close', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    win?.close()
  })

  // ─── DB ──────────────────────────────────────────────────────────────────

  ipcMain.handle('db:save-session', (_event, session: BenchmarkSession, responses: ModelResponse[]) => {
    saveSession(session, responses)
  })

  ipcMain.handle('db:get-sessions', (_event, search?: string) => {
    return getSessions(search)
  })

  ipcMain.handle('db:get-session', (_event, id: string) => {
    return getSession(id)
  })

  ipcMain.handle('db:delete-session', (_event, id: string) => {
    deleteSession(id)
  })

  // ─── Settings ─────────────────────────────────────────────────────────────

  ipcMain.handle('settings:get', (_event, key: string, fallback: string) => {
    return getSettingOrDefault(key, fallback)
  })

  ipcMain.handle('settings:set', (_event, key: string, value: string) => {
    setSetting(key, value)
  })

  // ─── Provider Discovery ────────────────────────────────────────────────────

  ipcMain.handle('provider:discover', async (): Promise<ModelInfo[]> => {
    const results = await Promise.allSettled([
      discoverOllama(getSettingOrDefault('ollama.baseUrl', 'http://localhost:11434')),
      discoverBetterClaw(getSettingOrDefault('betterclaw.baseUrl', 'http://localhost:18789')),
      discoverClaudeProxy(getSettingOrDefault('claudeProxy.baseUrl', 'http://127.0.0.1:17870')),
    ])

    const all: ModelInfo[] = []
    for (const result of results) {
      if (result.status === 'fulfilled') {
        all.push(...result.value)
      }
    }
    return all
  })

  // ─── Chat Streaming ────────────────────────────────────────────────────────

  ipcMain.handle(
    'provider:chat',
    async (event, params: ChatParams): Promise<void> => {
      const controller = new AbortController()
      abortControllers.set(params.requestId, controller)

      const { provider, baseUrl, model, systemPrompt, messages, temperature, maxTokens } = params
      const parsed = parseModelId(`${baseUrl}|${provider}|${model}`)
      const resolvedModel = parsed.model || model

      try {
        let generator: AsyncGenerator<StreamChunk, void, unknown>

        if (provider === 'ollama') {
          generator = ollamaStream({ ...params, model: resolvedModel })
        } else if (provider === 'betterclaw') {
          generator = betterclawStream({ ...params, model: resolvedModel })
        } else {
          generator = claudeProxyStream({ ...params, model: resolvedModel })
        }

        for await (const chunk of generator) {
          if (controller.signal.aborted) break
          // Forward chunk to renderer
          event.sender.send(`chat:chunk:${params.requestId}`, chunk)
        }

        // Send completion signal
        event.sender.send(`chat:done:${params.requestId}`, null)
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err)
        event.sender.send(`chat:error:${params.requestId}`, { message })
      } finally {
        abortControllers.delete(params.requestId)
      }
    }
  )

  ipcMain.on('provider:abort', (_event, requestId: string) => {
    const controller = abortControllers.get(requestId)
    if (controller) {
      controller.abort()
      abortControllers.delete(requestId)
    }
  })
}
