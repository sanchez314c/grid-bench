import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useBenchmarkStore } from '../stores/benchmarkStore'

// Mock window.gridbench for Node.js test environment
vi.stubGlobal('window', {
  gridbench: {
    getSessions: vi.fn().mockResolvedValue([]),
    deleteSession: vi.fn().mockResolvedValue(undefined),
    saveSession: vi.fn().mockResolvedValue(undefined),
  },
})

describe('benchmarkStore', () => {
  beforeEach(() => {
    // Reset store to initial state
    useBenchmarkStore.setState({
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
    })
  })

  describe('model selection', () => {
    it('starts with no models selected', () => {
      const { selectedModelIds } = useBenchmarkStore.getState()
      expect(selectedModelIds.size).toBe(0)
    })

    it('toggles model selection on and off', () => {
      const { toggleModel } = useBenchmarkStore.getState()
      toggleModel('ollama|qwen2.5:7b')
      expect(useBenchmarkStore.getState().selectedModelIds.has('ollama|qwen2.5:7b')).toBe(true)

      toggleModel('ollama|qwen2.5:7b')
      expect(useBenchmarkStore.getState().selectedModelIds.has('ollama|qwen2.5:7b')).toBe(false)
    })

    it('selectAllModels adds all specified IDs', () => {
      useBenchmarkStore.getState().selectAllModels(['a', 'b', 'c'])
      expect(useBenchmarkStore.getState().selectedModelIds.size).toBe(3)
    })

    it('deselectAll clears selection', () => {
      useBenchmarkStore.getState().selectAllModels(['a', 'b'])
      useBenchmarkStore.getState().deselectAll()
      expect(useBenchmarkStore.getState().selectedModelIds.size).toBe(0)
    })
  })

  describe('session management', () => {
    it('startSession creates a session with correct fields', () => {
      const store = useBenchmarkStore.getState()
      store.selectAllModels(['model-1', 'model-2'])
      const sessionId = store.startSession('test prompt', 'system prompt')

      const { activeSession, outputs, runningCount } = useBenchmarkStore.getState()
      expect(activeSession).not.toBeNull()
      expect(activeSession!.prompt).toBe('test prompt')
      expect(activeSession!.systemPrompt).toBe('system prompt')
      expect(activeSession!.status).toBe('running')
      expect(activeSession!.models).toEqual(['model-1', 'model-2'])
      expect(runningCount).toBe(2)
      expect(outputs.size).toBe(2)
    })

    it('startSession pre-initializes output slots for each model', () => {
      useBenchmarkStore.getState().selectAllModels(['model-a', 'model-b'])
      useBenchmarkStore.getState().startSession('prompt', '')

      const { outputs } = useBenchmarkStore.getState()
      expect(outputs.size).toBe(2)

      // Each output should be initialized with empty values
      for (const out of outputs.values()) {
        expect(out.output).toBe('')
        expect(out.done).toBe(false)
        expect(out.streaming).toBe(false)
        expect(out.latencyMs).toBe(0)
      }
    })

    it('updateOutput appends delta to existing output', () => {
      useBenchmarkStore.getState().selectAllModels(['model-1'])
      useBenchmarkStore.getState().startSession('prompt', '')

      const { outputs } = useBenchmarkStore.getState()
      const requestId = outputs.keys().next().value!

      useBenchmarkStore.getState().updateOutput(requestId, 'model-1', {
        model: 'model-1',
        provider: 'ollama',
        delta: 'Hello ',
        done: false,
      })

      expect(useBenchmarkStore.getState().outputs.get(requestId)?.output).toBe('Hello ')

      useBenchmarkStore.getState().updateOutput(requestId, 'model-1', {
        model: 'model-1',
        provider: 'ollama',
        delta: 'world!',
        done: false,
      })

      expect(useBenchmarkStore.getState().outputs.get(requestId)?.output).toBe('Hello world!')
    })

    it('setOutputError records the error and marks streaming done', () => {
      useBenchmarkStore.getState().selectAllModels(['model-1'])
      useBenchmarkStore.getState().startSession('prompt', '')

      const { outputs } = useBenchmarkStore.getState()
      const requestId = outputs.keys().next().value!

      useBenchmarkStore.getState().setOutputError(requestId, 'model-1', 'Connection failed')

      const out = useBenchmarkStore.getState().outputs.get(requestId)
      expect(out?.error).toBe('Connection failed')
      expect(out?.streaming).toBe(false)
      expect(out?.done).toBe(true)
    })

    it('finalizeOutput sets latency and marks done', () => {
      useBenchmarkStore.getState().selectAllModels(['model-1'])
      useBenchmarkStore.getState().startSession('prompt', '')

      const { outputs } = useBenchmarkStore.getState()
      const requestId = outputs.keys().next().value!

      useBenchmarkStore.getState().finalizeOutput(requestId, 'model-1', 1234)

      const out = useBenchmarkStore.getState().outputs.get(requestId)
      expect(out?.latencyMs).toBe(1234)
      expect(out?.done).toBe(true)
      expect(out?.streaming).toBe(false)
    })

    it('reset clears session state but not model selection', () => {
      useBenchmarkStore.getState().selectAllModels(['model-1'])
      useBenchmarkStore.getState().startSession('prompt', '')
      useBenchmarkStore.getState().reset()

      const state = useBenchmarkStore.getState()
      expect(state.activeSession).toBeNull()
      expect(state.outputs.size).toBe(0)
      expect(state.runningCount).toBe(0)
      // Model selection should persist
      expect(state.selectedModelIds.has('model-1')).toBe(true)
    })
  })

  describe('history', () => {
    it('setHistoryOpen false by default', () => {
      expect(useBenchmarkStore.getState().historyOpen).toBe(false)
    })

    it('setHistoryOpen toggles correctly', () => {
      useBenchmarkStore.getState().setHistoryOpen(true)
      expect(useBenchmarkStore.getState().historyOpen).toBe(true)
      useBenchmarkStore.getState().setHistoryOpen(false)
      expect(useBenchmarkStore.getState().historyOpen).toBe(false)
    })
  })
})
