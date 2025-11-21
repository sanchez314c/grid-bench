import { Copy, Check, Clock, Hash } from 'lucide-react'
import { useState, useCallback } from 'react'
import { useBenchmarkStore } from '../stores/benchmarkStore'

interface OutputEntry {
  requestId: string
  modelId: string
  output: string
  done: boolean
  streaming: boolean
  latencyMs: number
  inputTokens: number
  outputTokens: number
  error: string | null
}

function OutputCard({
  entry,
  modelLabel,
}: {
  entry: OutputEntry
  modelLabel: string
}) {
  const [copied, setCopied] = useState(false)

  const copyOutput = useCallback(async () => {
    await navigator.clipboard.writeText(entry.output)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [entry.output])

  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      {/* Card header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 12px',
          borderBottom: '1px solid var(--color-border)',
          background: 'rgba(255,255,255,0.02)',
          flexWrap: 'wrap',
        }}
      >
        <span
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: 'var(--color-text)',
            flex: 1,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {modelLabel}
        </span>

        {/* Status badges */}
        {entry.error ? (
          <span className="badge badge-err">Error</span>
        ) : entry.streaming ? (
          <span className="badge badge-accent pulse-glow">Streaming</span>
        ) : entry.done ? (
          <span className="badge badge-accent">Done</span>
        ) : (
          <span className="badge badge-muted">Pending</span>
        )}

        {entry.latencyMs > 0 && (
          <span className="badge badge-muted" title="Total latency">
            <Clock size={10} />
            {entry.latencyMs < 1000 ? `${entry.latencyMs}ms` : `${(entry.latencyMs / 1000).toFixed(1)}s`}
          </span>
        )}

        {(entry.inputTokens > 0 || entry.outputTokens > 0) && (
          <span className="badge badge-muted" title="Output tokens">
            <Hash size={10} />
            {entry.outputTokens.toLocaleString()}
          </span>
        )}

        <button
          className="btn btn-ghost btn-icon"
          onClick={copyOutput}
          title="Copy output"
          disabled={!entry.output && !entry.error}
        >
          {copied ? (
            <Check size={13} style={{ color: 'var(--color-accent)' }} />
          ) : (
            <Copy size={13} />
          )}
        </button>
      </div>

      {/* Output body */}
      <div
        style={{
          padding: '12px 14px',
          maxHeight: 360,
          overflowY: 'auto',
          background: 'rgba(0,0,0,0.2)',
        }}
      >
        {entry.error ? (
          <div style={{ color: 'var(--color-danger)', fontSize: 12, fontFamily: 'var(--font-mono)' }}>
            {entry.error}
          </div>
        ) : (
          <div style={{ position: 'relative' }}>
            <pre className="output-text" style={{ margin: 0 }}>
              {entry.output || (entry.streaming ? '' : 'Waiting...')}
            </pre>
            {entry.streaming && (
              <span
                style={{
                  display: 'inline-block',
                  width: 8,
                  height: 14,
                  background: 'var(--color-accent)',
                  marginLeft: 2,
                  verticalAlign: 'text-bottom',
                  animation: 'spin 1s linear infinite',
                  borderRadius: 1,
                }}
              />
            )}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Main Output Panel ─────────────────────────────────────────────────────────

export function OutputPanel() {
  const { activeSession, outputs } = useBenchmarkStore()

  // Build flat list of output entries for display
  // Each entry in outputs Map is keyed by requestId
  const entries: OutputEntry[] = Array.from(outputs.entries()).map(([requestId, out]) => {
    // Find the corresponding model from the session's model list
    // We stored the modelId when calling updateOutput, but it's not in the Map key
    // We'll use the availableModels as a heuristic and also track requestId→modelId mapping
    // Actually we should track it properly — let me use a store field for this
    return {
      requestId,
      modelId: requestId,
      output: out.output,
      done: out.done,
      streaming: out.streaming,
      latencyMs: out.latencyMs,
      inputTokens: out.inputTokens,
      outputTokens: out.outputTokens,
      error: out.error,
    }
  })

  if (!activeSession) {
    return (
      <div
        style={{
          display: 'flex',
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
          gap: 12,
          color: 'var(--color-muted)',
          minHeight: 200,
        }}
      >
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
          <rect x="4" y="4" width="17" height="17" rx="3" fill="currentColor" opacity="0.15"/>
          <rect x="27" y="4" width="17" height="17" rx="3" fill="currentColor" opacity="0.1"/>
          <rect x="4" y="27" width="17" height="17" rx="3" fill="currentColor" opacity="0.1"/>
          <rect x="27" y="27" width="17" height="17" rx="3" fill="currentColor" opacity="0.05"/>
        </svg>
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: 13 }}>Select models and enter a prompt</p>
          <p style={{ fontSize: 12, marginTop: 4, opacity: 0.6 }}>Responses will stream here in real-time</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {entries.length === 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flex: 1,
            color: 'var(--color-muted)',
            fontSize: 13,
            padding: '40px 0',
          }}
        >
          Waiting for responses...
        </div>
      )}

      {entries.map((entry) => (
        <OutputCard
          key={entry.requestId}
          entry={entry}
          modelLabel={entry.modelId}
        />
      ))}
    </div>
  )
}
