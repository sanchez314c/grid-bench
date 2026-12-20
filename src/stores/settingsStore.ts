import { create } from 'zustand'

interface SettingsState {
  ollamaBaseUrl: string
  betterclawBaseUrl: string
  claudeProxyBaseUrl: string
  defaultTemperature: number
  defaultMaxTokens: number
  loaded: boolean

  load(): Promise<void>
  set(key: keyof Omit<SettingsState, 'load' | 'loaded'>, value: string | number): void
  save(key: keyof Omit<SettingsState, 'load' | 'loaded'>, value: string | number): Promise<void>
}

const DEFAULTS: Pick<SettingsState, 'ollamaBaseUrl' | 'betterclawBaseUrl' | 'claudeProxyBaseUrl' | 'defaultTemperature' | 'defaultMaxTokens'> = {
  ollamaBaseUrl: 'http://localhost:11434',
  betterclawBaseUrl: 'http://localhost:18789',
  claudeProxyBaseUrl: 'http://127.0.0.1:17870',
  defaultTemperature: 0.7,
  defaultMaxTokens: 4096,
}

export const useSettingsStore = create<SettingsState>((set, _get) => ({
  ...DEFAULTS,
  loaded: false,

  async load() {
    const keys = [
      'ollama.baseUrl',
      'betterclaw.baseUrl',
      'claudeProxy.baseUrl',
      'temperature',
      'maxTokens',
    ] as const

    const results = await Promise.all(keys.map((k) => window.gridbench.getSetting(k)))
    const [ollamaBaseUrl, betterclawBaseUrl, claudeProxyBaseUrl, temperature, maxTokens] = results

    set({
      ollamaBaseUrl: ollamaBaseUrl ?? DEFAULTS.ollamaBaseUrl,
      betterclawBaseUrl: betterclawBaseUrl ?? DEFAULTS.betterclawBaseUrl,
      claudeProxyBaseUrl: claudeProxyBaseUrl ?? DEFAULTS.claudeProxyBaseUrl,
      defaultTemperature: temperature ? parseFloat(temperature) : DEFAULTS.defaultTemperature,
      defaultMaxTokens: maxTokens ? parseInt(maxTokens, 10) : DEFAULTS.defaultMaxTokens,
      loaded: true,
    })
  },

  set(key, value) {
    set({ [key]: value })
  },

  async save(key, value) {
    const settingKeyMap: Record<string, string> = {
      ollamaBaseUrl: 'ollama.baseUrl',
      betterclawBaseUrl: 'betterclaw.baseUrl',
      claudeProxyBaseUrl: 'claudeProxy.baseUrl',
      defaultTemperature: 'temperature',
      defaultMaxTokens: 'maxTokens',
    }
    const settingKey = settingKeyMap[key as string]
    if (!settingKey) {
      console.warn(`[settingsStore] No DB mapping for key: ${String(key)}`)
      return
    }
    await window.gridbench.setSetting(settingKey, String(value))
    set({ [key]: value })
  },
}))
