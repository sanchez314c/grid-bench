import { useEffect, useState } from 'react'
import { useBenchmarkStore } from '../stores/benchmarkStore'
import { X, Copy, Check } from 'lucide-react'
import type { BenchmarkSession, ModelResponse } from '../types'

export function ComparisonView() {
  const { comparisonSessionId, setComparisonSession } = useBenchmarkStore()
  const [data, setData] = useState<{ session: BenchmarkSession; responses: ModelResponse[] } | null>(null)
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState(0)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  useEffect(() => {
    if (!comparisonSessionId) return
    setLoading(true)
    window.gridbench
      .getSession(comparisonSessionId)
      .then((d) => {
        setData(d)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [comparisonSessionId])

  if (!comparisonSessionId) return null

  const handleCopy = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) setComparisonSession(null)
      }}
    >
      <div
        className="modal"
        style={{ width: '90vw', maxWidth: 1200, maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--color-text)' }}>
              Session Comparison
            </h2>
            <p style={{ fontSize: 12, color: 'var(--color-muted)', marginTop: 2 }}>
              {data?.session.prompt.slice(0, 80)}{(data?.session.prompt.length ?? 0) > 80 ? '...' : ''}
            </p>
          </div>
          <button
            className="btn btn-ghost btn-icon"
            onClick={() => setComparisonSession(null)}
          >
            <X size={16} />
          </button>
        </div>

        {/* Prompt preview */}
        <div
          style={{
            padding: '10px 14px',
            background: 'rgba(0,212,170,0.05)',
            border: '1px solid rgba(0,212,170,0.15)',
            borderRadius: 'var(--radius-sm)',
            marginBottom: 16,
            fontFamily: 'var(--font-mono)',
            fontSize: 12,
            color: 'var(--color-text)',
            lineHeight: 1.6,
          }}
        >
          {data?.session.systemPrompt && (
            <div style={{ color: 'var(--color-muted)', marginBottom: 6 }}>
              <strong>System:</strong> {data.session.systemPrompt}
            </div>
          )}
          <strong>User:</strong> {data?.session.prompt}
        </div>

        {/* Tabs */}
        {data && data.responses.length > 0 && (
          <div className="tab-bar" style={{ marginBottom: 0 }}>
            {data.responses.map((r, i) => (
              <button
                key={r.id}
                className={`tab ${activeTab === i ? 'active' : ''}`}
                onClick={() => setActiveTab(i)}
              >
                {r.model}
                {r.error && <span style={{ color: 'var(--color-danger)' }}> ⚠</span>}
              </button>
            ))}
          </div>
        )}

        {/* Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 0' }}>
          {loading && (
            <div style={{ textAlign: 'center', color: 'var(--color-muted)', padding: 40 }}>
              Loading session...
            </div>
          )}

          {!loading && data && data.responses.length === 0 && (
            <div style={{ textAlign: 'center', color: 'var(--color-muted)', padding: 40 }}>
              No responses in this session.
            </div>
          )}

          {!loading && data && data.responses[activeTab] && (() => {
            const r = data.responses[activeTab]
            return (
              <div>
                {/* Metrics */}
                <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                  {r.latencyMs > 0 && (
                    <span className="badge badge-muted">
                      {r.latencyMs < 1000 ? `${r.latencyMs}ms` : `${(r.latencyMs / 1000).toFixed(1)}s`}
                    </span>
                  )}
                  {r.inputTokens > 0 && (
                    <span className="badge badge-muted">In: {r.inputTokens.toLocaleString()}</span>
                  )}
                  {r.outputTokens > 0 && (
                    <span className="badge badge-muted">Out: {r.outputTokens.toLocaleString()}</span>
                  )}
                  <span className={`badge ${r.error ? 'badge-err' : 'badge-accent'}`}>
                    {r.error ? 'Error' : 'OK'}
                  </span>
                </div>

                {/* Output */}
                <div
                  style={{
                    background: 'rgba(0,0,0,0.3)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius)',
                    padding: '14px',
                    display: 'flex',
                    gap: 12,
                    alignItems: 'flex-start',
                  }}
                >
                  <pre
                    className="output-text"
                    style={{ flex: 1, margin: 0, maxHeight: 500, overflowY: 'auto' }}
                  >
                    {r.error ?? r.output ?? ''}
                  </pre>
                  <button
                    className="btn btn-ghost btn-icon"
                    onClick={() => handleCopy(r.error ?? r.output ?? '', r.id)}
                    title="Copy output"
                    style={{ flexShrink: 0 }}
                  >
                    {copiedId === r.id ? (
                      <Check size={14} style={{ color: 'var(--color-accent)' }} />
                    ) : (
                      <Copy size={14} />
                    )}
                  </button>
                </div>
              </div>
            )
          })()}
        </div>
      </div>
    </div>
  )
}
