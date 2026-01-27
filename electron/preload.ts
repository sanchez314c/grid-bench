import { contextBridge, ipcRenderer } from 'electron'
import type { GridBenchAPI, BenchmarkSession, ModelResponse, ChatParams, StreamChunk } from '../src/types'

const api: GridBenchAPI = {
  // ─── DB ───────────────────────────────────────────────────────────────────
  async saveSession(session: BenchmarkSession, responses: ModelResponse[]): Promise<void> {
    await ipcRenderer.invoke('db:save-session', session, responses)
  },

  async getSessions(
    search?: string
  ): Promise<(BenchmarkSession & { responseCount: number })[]> {
    return ipcRenderer.invoke('db:get-sessions', search)
  },

  async getSession(id: string): Promise<{ session: BenchmarkSession; responses: ModelResponse[] } | null> {
    return ipcRenderer.invoke('db:get-session', id)
  },

  async deleteSession(id: string): Promise<void> {
    await ipcRenderer.invoke('db:delete-session', id)
  },

  // ─── Settings ──────────────────────────────────────────────────────────────
  async getSetting(key: string): Promise<string | null> {
    return ipcRenderer.invoke('settings:get', key, '')
  },

  async setSetting(key: string, value: string): Promise<void> {
    await ipcRenderer.invoke('settings:set', key, value)
  },

  // ─── Provider Discovery ────────────────────────────────────────────────────
  async discoverProviders() {
    return ipcRenderer.invoke('provider:discover')
  },

  // ─── Chat Streaming ────────────────────────────────────────────────────────
  async chatStream(
    params: ChatParams,
    onChunk: (chunk: StreamChunk) => void
  ): Promise<void> {
    const requestId = params.requestId

    const handleChunk = (_event: Electron.IpcRendererEvent, chunk: StreamChunk) => {
      onChunk(chunk)
    }
    const handleError = (_event: Electron.IpcRendererEvent, error: { message: string }) => {
      onChunk({
        model: params.model,
        provider: params.provider,
        delta: `\n[Error: ${error.message}]`,
        done: true,
      })
    }
    const handleDone = () => {
      onChunk({
        model: params.model,
        provider: params.provider,
        delta: '',
        done: true,
      })
    }

    ipcRenderer.on(`chat:chunk:${requestId}`, handleChunk)
    ipcRenderer.on(`chat:error:${requestId}`, handleError)
    ipcRenderer.on(`chat:done:${requestId}`, handleDone)

    try {
      await ipcRenderer.invoke('provider:chat', params)
    } finally {
      ipcRenderer.removeListener(`chat:chunk:${requestId}`, handleChunk)
      ipcRenderer.removeListener(`chat:error:${requestId}`, handleError)
      ipcRenderer.removeListener(`chat:done:${requestId}`, handleDone)
    }
  },

  abortChat(requestId: string): void {
    ipcRenderer.send('provider:abort', requestId)
  },

  // ─── Window Controls ───────────────────────────────────────────────────────
  windowMinimize(): void {
    ipcRenderer.send('window:minimize')
  },

  windowMaximize(): void {
    ipcRenderer.send('window:maximize')
  },

  windowClose(): void {
    ipcRenderer.send('window:close')
  },
}

contextBridge.exposeInMainWorld('gridbench', api)
