import { ipcMain, BrowserWindow } from 'electron'
import { saveSession, getSessions, getSession, deleteSession, getSetting, setSetting } from '../src/lib/db'
import { discoverModels as discoverOllama } from '../src/services/ollama'
import { discoverModels as discoverBetterClaw } from '../src/services/betterclaw'
import { discoverModels as discoverClaudeProxy } from '../src/services/claudeProxy'
import { streamChat as ollamaStream } from '../src/services/ollama'
import { streamChat as betterclawStream } from '../src/services/betterclaw'
import { streamChat as claudeProxyStream } from '../src/services/claudeProxy'
import type { ModelInfo, BenchmarkSession, ModelResponse, ChatParams, StreamChunk } from '../src/types'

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

/** Validate that a requestId is safe to use as an IPC channel name suffix */
function isValidRequestId(id: unknown): id is string {
  return typeof id === 'string' && /^[0-9a-f-]{36}$/.test(id)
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
      // Validate requestId before using it as an IPC channel key to prevent injection
      if (!isValidRequestId(params.requestId)) {
        throw new Error('Invalid requestId')
      }

      const controller = new AbortController()
      abortControllers.set(params.requestId, controller)

      const { provider, model } = params

      const safeSend = (channel: string, payload?: unknown): void => {
        if (!event.sender.isDestroyed()) {
          event.sender.send(channel, payload)
        }
      }

      try {
        let generator: AsyncGenerator<StreamChunk, void, unknown>

        if (provider === 'ollama') {
          generator = ollamaStream({ ...params, model })
        } else if (provider === 'betterclaw') {
          generator = betterclawStream({ ...params, model })
        } else {
          generator = claudeProxyStream({ ...params, model })
        }

        for await (const chunk of generator) {
          if (controller.signal.aborted) break
          safeSend(`chat:chunk:${params.requestId}`, chunk)
        }

        // Send completion signal
        safeSend(`chat:done:${params.requestId}`, null)
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err)
        safeSend(`chat:error:${params.requestId}`, { message })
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
