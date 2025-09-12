import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useSettingsStore } from '../stores/settingsStore'

// Mock the gridbench API (benchmarkStore already declares the global type)
const mockGridbench = {
  getSetting: vi.fn(),
  setSetting: vi.fn(),
}


beforeEach(() => {
  vi.clearAllMocks()
  useSettingsStore.setState({
    ollamaBaseUrl: 'http://localhost:11434',
    betterclawBaseUrl: 'http://localhost:18789',
    claudeProxyBaseUrl: 'http://127.0.0.1:17870',
    defaultTemperature: 0.7,
    defaultMaxTokens: 4096,
    loaded: false,
  })
})

describe('settingsStore', () => {
  it('has correct default values', () => {
    const state = useSettingsStore.getState()
    expect(state.ollamaBaseUrl).toBe('http://localhost:11434')
    expect(state.betterclawBaseUrl).toBe('http://localhost:18789')
    expect(state.claudeProxyBaseUrl).toBe('http://127.0.0.1:17870')
    expect(state.defaultTemperature).toBe(0.7)
    expect(state.defaultMaxTokens).toBe(4096)
    expect(state.loaded).toBe(false)
  })

  it('set() updates a single field without affecting others', () => {
    const store = useSettingsStore.getState()
    store.set('ollamaBaseUrl', 'http://custom:11434')

    const state = useSettingsStore.getState()
    expect(state.ollamaBaseUrl).toBe('http://custom:11434')
    expect(state.betterclawBaseUrl).toBe('http://localhost:18789') // unchanged
  })
})
