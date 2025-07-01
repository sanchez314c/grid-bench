// ─── Domain Types ────────────────────────────────────────────────────────────

export type Provider = 'ollama' | 'betterclaw' | 'claude-proxy'

export interface ModelInfo {
  id: string
  name: string
  provider: Provider
  /** Human-readable label shown in the UI */
  label: string
  /** Parameter count estimate, e.g. "8B", "70B" */
  size?: string
  /** Whether it was successfully reachable on startup */
  reachable: boolean
}

export interface BenchmarkSession {
  id: string
  createdAt: number
  prompt: string
  systemPrompt: string
  models: string[]
  status: 'running' | 'complete' | 'aborted'
}

export interface ModelResponse {
  id: string
  sessionId: string
  model: string
  provider: Provider
  output: string
  latencyMs: number
  inputTokens: number
  outputTokens: number
  error: string | null
  createdAt: number
}

export interface StreamChunk {
  model: string
  provider: Provider
  delta: string
  done: boolean
  /** Only populated when done=true */
  usage?: {
    inputTokens: number
    outputTokens: number
  }
}

// ─── IPC API Shape ───────────────────────────────────────────────────────────

export interface GridBenchAPI {
  // DB
  saveSession(session: BenchmarkSession, responses: ModelResponse[]): Promise<void>
  getSessions(search?: string): Promise<(BenchmarkSession & { responseCount: number })[]>
  getSession(id: string): Promise<{ session: BenchmarkSession; responses: ModelResponse[] } | null>
  deleteSession(id: string): Promise<void>

  // Settings
  getSetting(key: string): Promise<string | null>
  setSetting(key: string, value: string): Promise<void>

  // Providers
  discoverProviders(): Promise<ModelInfo[]>

  // Chat streaming — opens SSE connection and sends chunks via callback
  chatStream(params: ChatParams, onChunk: (chunk: StreamChunk) => void): Promise<void>
  abortChat(requestId: string): void

  // Window controls
  windowMinimize(): void
  windowMaximize(): void
  windowClose(): void
}

export interface ChatParams {
  requestId: string
  provider: Provider
  baseUrl: string
  model: string
  systemPrompt?: string
  messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>
  temperature?: number
  maxTokens?: number
}

// ─── API Client Types ────────────────────────────────────────────────────────

export interface OllamaModel {
  name: string
  model: string
  modified_at: string
  size: number
  digest: string
  details: {
    parent_model: string
    format: string
    family: string
    families: string[]
    parameter_size: string
    quantization_level: string
  }
}

export interface OllamaChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
  images?: string[]
}

export interface OllamaChatRequest {
  model: string
  messages: OllamaChatMessage[]
  stream?: boolean
  options?: {
    temperature?: number
    num_predict?: number
  }
}

// ─── Settings Keys ────────────────────────────────────────────────────────────

export interface AppSettings {
  'ollama.baseUrl': string
  'betterclaw.baseUrl': string
  'claudeProxy.baseUrl': string
  'defaultModel': string
  'temperature': string
  'maxTokens': string
}
