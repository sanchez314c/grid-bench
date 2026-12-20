import { create } from 'zustand'
import { v4 as uuidv4 } from 'uuid'
import type { ModelInfo, BenchmarkSession, StreamChunk } from '../types'

declare global {
  interface Window {
    gridbench: import('../types').GridBenchAPI
  }
}

// ─── State Shape ───────────────────────────────────────────────────────────────

interface OutputState {
  modelId: string
  modelLabel: string
  output: string
  done: boolean
  latencyMs: number
  inputTokens: number
  outputTokens: number
  error: string | null
  streaming: boolean
}

interface BenchmarkState {
  // Models
  availableModels: ModelInfo[]
  selectedModelIds: Set<string>
  modelsLoading: boolean

  // Active session
  activeSession: BenchmarkSession | null
  outputs: Map<string, OutputState> // keyed by requestId
  runningCount: number

  // History drawer
  historyOpen: boolean
  historySessions: (BenchmarkSession & { responseCount: number })[]
  historySearch: string

  // Comparison
  comparisonSessionId: string | null

  // Actions
  setAvailableModels(models: ModelInfo[]): void
  setModelsLoading(loading: boolean): void
  toggleModel(id: string): void
  selectAllModels(ids: string[]): void
  deselectAll(ids?: string[]): void

  startSession(prompt: string, systemPrompt: string): string
  updateOutput(requestId: string, modelId: string, chunk: StreamChunk): void
  setOutputError(requestId: string, modelId: string, error: string): void
  finalizeOutput(requestId: string, modelId: string, latencyMs: number): void
  decrementRunning(): void
  finalizeSession(status: BenchmarkSession['status']): void

  setHistoryOpen(open: boolean): void
  loadHistory(): Promise<void>
  setHistorySearch(search: string): void
  deleteSession(id: string): Promise<void>

  setComparisonSession(id: string | null): void
  reset(): void
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useBenchmarkStore = create<BenchmarkState>((set, get) => ({
  availableModels: [],
  selectedModelIds: new Set(),
  modelsLoading: false,

  activeSession: null,
  outputs: new Map(),
  runningCount: 0,

  historyOpen: false,
  historySessions: [],
  historySearch: '',

  comparisonSessionId: null,

  // ─── Models ────────────────────────────────────────────────────────────────

  setAvailableModels(models) {
    set({ availableModels: models })
  },

  setModelsLoading(loading) {
    set({ modelsLoading: loading })
  },

  toggleModel(id) {
    const next = new Set(get().selectedModelIds)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    set({ selectedModelIds: next })
  },

  selectAllModels(ids) {
    const next = new Set(get().selectedModelIds)
    for (const id of ids) next.add(id)
    set({ selectedModelIds: next })
  },

  deselectAll(ids?: string[]) {
    if (!ids) {
      set({ selectedModelIds: new Set() })
      return
    }
    const next = new Set(get().selectedModelIds)
    for (const id of ids) next.delete(id)
    set({ selectedModelIds: next })
  },

  // ─── Session ────────────────────────────────────────────────────────────────

  startSession(prompt, systemPrompt) {
    const selected = Array.from(get().selectedModelIds)
    const available = get().availableModels
    const session: BenchmarkSession = {
      id: uuidv4(),
      createdAt: Date.now(),
      prompt,
      systemPrompt,
      models: selected,
      status: 'running',
    }

    // Pre-initialize output slots for each selected model
    const outputs = new Map<string, OutputState>()
    for (const modelId of selected) {
      const model = available.find((m) => m.id === modelId)
      const requestId = uuidv4()
      outputs.set(requestId, {
        modelId,
        modelLabel: model?.label ?? modelId,
        output: '',
        done: false,
        latencyMs: 0,
        inputTokens: 0,
        outputTokens: 0,
        error: null,
        streaming: false,
      })
    }

    set({ activeSession: session, outputs, runningCount: selected.length })
    return session.id
  },

  updateOutput(requestId, modelId, chunk) {
    const outputs = new Map(get().outputs)
    const existing = outputs.get(requestId)
    if (!existing) return

    outputs.set(requestId, {
      ...existing,
      output: existing.output + chunk.delta,
      done: chunk.done,
      inputTokens: chunk.usage?.inputTokens ?? existing.inputTokens,
      outputTokens: chunk.usage?.outputTokens ?? existing.outputTokens,
      streaming: !chunk.done,
    })

    set({ outputs })
  },

  setOutputError(requestId, _modelId, error) {
    const outputs = new Map(get().outputs)
    const existing = outputs.get(requestId)
    if (!existing) return
    outputs.set(requestId, { ...existing, error, streaming: false, done: true })
    set({ outputs })
  },

  finalizeOutput(requestId, _modelId, latencyMs) {
    const outputs = new Map(get().outputs)
    const existing = outputs.get(requestId)
    if (!existing) return
    outputs.set(requestId, { ...existing, latencyMs, done: true, streaming: false })
    set({ outputs })
  },

  decrementRunning() {
    set((s) => ({ runningCount: Math.max(0, s.runningCount - 1) }))
  },

  finalizeSession(status) {
    const session = get().activeSession
    if (!session) return
    set({ activeSession: { ...session, status } })
  },

  // ─── History ───────────────────────────────────────────────────────────────

  setHistoryOpen(open) {
    set({ historyOpen: open })
    if (open) get().loadHistory()
  },

  async loadHistory() {
    const { historySearch } = get()
    const sessions = await window.gridbench.getSessions(historySearch || undefined)
    set({ historySessions: sessions })
  },

  setHistorySearch(search) {
    set({ historySearch: search })
  },

  async deleteSession(id) {
    await window.gridbench.deleteSession(id)
    await get().loadHistory()
  },

  setComparisonSession(id) {
    set({ comparisonSessionId: id })
  },

  reset() {
    set({
      activeSession: null,
      outputs: new Map(),
      runningCount: 0,
    })
  },
}))
