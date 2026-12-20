import { Play, Square, RotateCcw } from 'lucide-react'
import { useState, useCallback, useRef } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { useBenchmarkStore } from '../stores/benchmarkStore'
import { useSettingsStore } from '../stores/settingsStore'
import type { StreamChunk, ModelResponse, BenchmarkSession } from '../types'

export function PromptPanel() {
  const {
    selectedModelIds,
    availableModels,
    startSession,
    updateOutput,
    setOutputError,
    finalizeOutput,
    decrementRunning,
    finalizeSession,
    activeSession,
  } = useBenchmarkStore()

  const { defaultTemperature, defaultMaxTokens } = useSettingsStore()

  const [systemPrompt, setSystemPrompt] = useState('')
  const [userPrompt, setUserPrompt] = useState('')
  const [running, setRunning] = useState(false)

  // Map: modelId → requestId
  const requestIdMap = useRef<Map<string, string>>(new Map())
  // Map: requestId → startTime
  const startTimes = useRef<Map<string, number>>(new Map())
  const abortRef = useRef(false)
  // Shared mutable counter for in-flight requests (avoids stale-closure race on local `pending`)
  const pendingRef = useRef(0)

  // Persists the session to DB once all in-flight requests complete
  const persistSession = useCallback(async (aborted: boolean) => {
    const state = useBenchmarkStore.getState()
    const session = state.activeSession
    if (!session) return

    const status: BenchmarkSession['status'] = aborted ? 'aborted' : 'complete'
    finalizeSession(status)

    const responses: ModelResponse[] = Array.from(state.outputs.entries()).map(
      ([, out]) => ({
        id: uuidv4(),
        sessionId: session.id,
        model: out.modelId,
        provider: out.modelId.split('|')[1] as ModelResponse['provider'],
        output: out.output,
        latencyMs: out.latencyMs,
        inputTokens: out.inputTokens,
        outputTokens: out.outputTokens,
        error: out.error,
        createdAt: Date.now(),
      })
    )

    // Write updated status to session before saving
    const finalSession: BenchmarkSession = { ...session, status }
    await window.gridbench.saveSession(finalSession, responses).catch((err: unknown) => {
      console.error('[PromptPanel] Failed to save session:', err)
    })
  }, [finalizeSession])

  const runBenchmark = useCallback(async () => {
    const selected = Array.from(selectedModelIds)
    if (!userPrompt.trim() || selected.length === 0) return

    abortRef.current = false
    pendingRef.current = selected.length
    setRunning(true)
    requestIdMap.current.clear()
    startTimes.current.clear()

    // Initialize session — this pre-populates outputs map with request IDs
    startSession(userPrompt.trim(), systemPrompt.trim())

    // Now get the request IDs from the store
    const outputs = useBenchmarkStore.getState().outputs
    const messages = [{ role: 'user' as const, content: userPrompt.trim() }]

    // Build modelId → requestId map
    for (const [requestId, out] of outputs.entries()) {
      requestIdMap.current.set(out.modelId, requestId)
      startTimes.current.set(requestId, Date.now())
    }

    for (const modelId of selected) {
      if (abortRef.current) break
      runModel(modelId, messages).catch(() => {
        pendingRef.current--
        decrementRunning()
        if (pendingRef.current <= 0) {
          setRunning(false)
          persistSession(abortRef.current)
        }
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedModelIds, availableModels, userPrompt, systemPrompt, defaultTemperature, defaultMaxTokens, persistSession])

  const runModel = useCallback(
    async (
      modelId: string,
      messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>
    ) => {
      if (abortRef.current) {
        pendingRef.current--
        decrementRunning()
        if (pendingRef.current <= 0) setRunning(false)
        return
      }

      const requestId = requestIdMap.current.get(modelId)
      if (!requestId) return

      const model = availableModels.find((m) => m.id === modelId)
      if (!model) return

      const [baseUrl, provider, ...rest] = modelId.split('|')
      const resolvedModel = rest.join('|')

      try {
        await window.gridbench.chatStream(
          {
            requestId,
            provider: provider as import('../types').Provider,
            baseUrl,
            model: resolvedModel || model.name,
            systemPrompt: systemPrompt.trim() || undefined,
            messages,
            temperature: defaultTemperature,
            maxTokens: defaultMaxTokens,
          },
          (chunk: StreamChunk) => {
            if (chunk.done) {
              const latencyMs = Date.now() - (startTimes.current.get(requestId) ?? Date.now())
              finalizeOutput(requestId, modelId, latencyMs)
              pendingRef.current--
              decrementRunning()
              if (pendingRef.current <= 0) {
                setRunning(false)
                persistSession(abortRef.current)
              }
            } else if (chunk.delta) {
              updateOutput(requestId, modelId, chunk)
            }
          }
        )
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        setOutputError(requestId, modelId, msg)
        pendingRef.current--
        decrementRunning()
        if (pendingRef.current <= 0) {
          setRunning(false)
          persistSession(abortRef.current)
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [availableModels, defaultTemperature, defaultMaxTokens, systemPrompt, persistSession]
  )

  const abortAll = useCallback(() => {
    abortRef.current = true
    for (const requestId of requestIdMap.current.values()) {
      window.gridbench.abortChat(requestId)
    }
    // pendingRef may still be > 0 here; the individual stream callbacks will
    // decrement and persist when they drain. Force-close only if nothing is left.
    if (pendingRef.current <= 0) {
      setRunning(false)
      persistSession(true)
    } else {
      // Running(false) will be called by the last callback to complete
      setRunning(false)
    }
  }, [persistSession])

  const resetSession = useCallback(() => {
    setUserPrompt('')
    setSystemPrompt('')
    setRunning(false)
    requestIdMap.current.clear()
    useBenchmarkStore.getState().reset()
  }, [])

  const canRun = userPrompt.trim().length > 0 && selectedModelIds.size > 0 && !running

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
      {/* System prompt */}
      <div>
        <label style={{ display: 'block', fontSize: 11, color: 'var(--color-muted)', marginBottom: 4, fontWeight: 500 }}>
          System Prompt
          <span style={{ marginLeft: 6, fontWeight: 400 }}>(optional)</span>
        </label>
        <textarea
          className="input mono-input"
          rows={2}
          placeholder="You are a helpful AI assistant..."
          value={systemPrompt}
          onChange={(e) => setSystemPrompt(e.target.value)}
          disabled={running}
        />
      </div>

      {/* User prompt */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <label style={{ display: 'block', fontSize: 11, color: 'var(--color-muted)', marginBottom: 4, fontWeight: 500 }}>
          Prompt <span style={{ color: 'var(--color-danger)' }}>*</span>
        </label>
        <textarea
          className="input mono-input"
          rows={5}
          placeholder="Enter your prompt here..."
          value={userPrompt}
          onChange={(e) => setUserPrompt(e.target.value)}
          disabled={running}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
              e.preventDefault()
              if (canRun) runBenchmark()
            }
          }}
          style={{ flex: 1 }}
        />
      </div>

      {/* Action bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <button
          className="btn btn-primary"
          onClick={runBenchmark}
          disabled={!canRun}
        >
          {running ? (
            <>
              <Square size={13} />
              Running...
            </>
          ) : (
            <>
              <Play size={13} />
              Run Benchmark
            </>
          )}
        </button>

        {running && (
          <button className="btn btn-ghost" onClick={abortAll}>
            <Square size={13} />
            Abort
          </button>
        )}

        {!running && activeSession && (
          <button className="btn btn-ghost" onClick={resetSession}>
            <RotateCcw size={13} />
            New Session
          </button>
        )}

        <div style={{ flex: 1 }} />

        <span style={{ fontSize: 11, color: 'var(--color-muted)' }}>
          {selectedModelIds.size > 0
            ? `${selectedModelIds.size} model${selectedModelIds.size === 1 ? '' : 's'} selected`
            : 'No models selected'}
        </span>

        <span className="badge badge-muted" style={{ fontSize: 10 }}>Ctrl+Enter</span>
      </div>
    </div>
  )
}
