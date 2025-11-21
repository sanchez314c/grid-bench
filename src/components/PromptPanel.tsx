import { Play, Square, RotateCcw } from 'lucide-react'
import { useState, useCallback, useRef } from 'react'
import { useBenchmarkStore } from '../stores/benchmarkStore'
import { useSettingsStore } from '../stores/settingsStore'
import type { StreamChunk } from '../types'

export function PromptPanel() {
  const {
    selectedModelIds,
    availableModels,
    startSession,
    updateOutput,
    setOutputError,
    finalizeOutput,
    decrementRunning,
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

  const runBenchmark = useCallback(async () => {
    const selected = Array.from(selectedModelIds)
    if (!userPrompt.trim() || selected.length === 0) return

    abortRef.current = false
    setRunning(true)
    requestIdMap.current.clear()
    startTimes.current.clear()

    // Initialize session — this pre-populates outputs map with request IDs
    startSession(userPrompt.trim(), systemPrompt.trim())

    // Now get the request IDs from the store
    const outputs = useBenchmarkStore.getState().outputs
    const messages = [{ role: 'user' as const, content: userPrompt.trim() }]
    let pending = selected.length

    // Build modelId → requestId map
    for (const [requestId, out] of outputs.entries()) {
      requestIdMap.current.set(out.modelId, requestId)
      startTimes.current.set(requestId, Date.now())
    }

    for (const modelId of selected) {
      if (abortRef.current) break
      runModel(modelId, messages, pending).catch(() => {
        pending--
        decrementRunning()
        if (pending <= 0) setRunning(false)
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedModelIds, availableModels, userPrompt, systemPrompt, defaultTemperature, defaultMaxTokens])

  const runModel = useCallback(
    async (
      modelId: string,
      messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>,
      pending: number
    ) => {
      if (abortRef.current) {
        decrementRunning()
        return
      }

      const requestId = requestIdMap.current.get(modelId)!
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
              pending--
              decrementRunning()
              if (pending <= 0) setRunning(false)
            } else if (chunk.delta) {
              updateOutput(requestId, modelId, chunk)
            }
          }
        )
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        setOutputError(requestId, modelId, msg)
        pending--
        decrementRunning()
        if (pending <= 0) setRunning(false)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [availableModels, defaultTemperature, defaultMaxTokens, systemPrompt]
  )

  const abortAll = useCallback(() => {
    abortRef.current = true
    for (const requestId of requestIdMap.current.values()) {
      window.gridbench.abortChat(requestId)
    }
    setRunning(false)
  }, [])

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
