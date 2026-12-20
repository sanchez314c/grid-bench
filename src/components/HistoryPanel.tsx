import { Search, Trash2, Clock, ChevronDown } from 'lucide-react'
import { useEffect, useCallback, useState } from 'react'
import type { MouseEvent } from 'react'
import { useBenchmarkStore } from '../stores/benchmarkStore'

function formatDate(timestamp: number): string {
  const d = new Date(timestamp)
  const now = Date.now()
  const diff = now - timestamp

  if (diff < 60_000) return 'Just now'
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`

  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function HistoryPanel() {
  const {
    historyOpen,
    historySessions,
    setHistoryOpen,
    loadHistory,
    setHistorySearch,
    deleteSession,
    setComparisonSession,
  } = useBenchmarkStore()

  const [localSearch, setLocalSearch] = useState('')
  const [historyLoading, setHistoryLoading] = useState(false)

  useEffect(() => {
    if (historyOpen) {
      setHistoryLoading(true)
      loadHistory().finally(() => setHistoryLoading(false))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historyOpen])

  const handleSearch = useCallback(async () => {
    setHistorySearch(localSearch)
    // getSessions is called directly with the current search string so we
    // don't race against store state being flushed before loadHistory reads it
    const sessions = await window.gridbench.getSessions(localSearch || undefined)
    useBenchmarkStore.setState({ historySessions: sessions })
  }, [localSearch, setHistorySearch])

  const handleDelete = useCallback(async (id: string, e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation()
    if (confirm('Delete this session?')) {
      await deleteSession(id)
    }
  }, [deleteSession])

  if (!historyOpen) {
    return (
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          background: 'rgba(8, 8, 14, 0.8)',
          borderTop: '1px solid var(--color-border)',
          padding: '6px 12px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          zIndex: 10,
        }}
      >
        <button
          className="btn btn-ghost"
          onClick={() => setHistoryOpen(true)}
          style={{ fontSize: 12, padding: '4px 10px' }}
        >
          <Clock size={12} />
          History
        </button>
        <span style={{ fontSize: 11, color: 'var(--color-muted)', flex: 1 }}>
          {historySessions.length > 0 ? `${historySessions.length} sessions` : ''}
        </span>
      </div>
    )
  }

  return (
    <div
      className="glass"
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 280,
        display: 'flex',
        flexDirection: 'column',
        zIndex: 20,
        borderTopLeftRadius: 12,
        borderTopRightRadius: 12,
        borderBottom: 'none',
      }}
    >
      {/* Drawer header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 12px',
          borderBottom: '1px solid var(--color-border)',
          flexShrink: 0,
        }}
      >
        <Clock size={13} style={{ color: 'var(--color-muted)' }} />
        <span style={{ fontSize: 12, fontWeight: 600, flex: 1 }}>Session History</span>

        {/* Search */}
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={12} style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-muted)' }} />
            <input
              className="input"
              style={{ paddingLeft: 28, width: 200, height: 28, fontSize: 12 }}
              placeholder="Search prompts..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
          </div>
          <button className="btn btn-ghost btn-icon" onClick={handleSearch} style={{ height: 28 }}>
            <Search size={12} />
          </button>
        </div>

        <button className="btn btn-ghost btn-icon" onClick={() => setHistoryOpen(false)} style={{ height: 28 }}>
          <ChevronDown size={14} />
        </button>
      </div>

      {/* Session list */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '4px 8px' }}>
        {historyLoading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '8px 2px' }}>
            {[100, 85, 92].map((w, i) => (
              <div key={i} className="skeleton" style={{ height: 48, width: `${w}%` }} />
            ))}
          </div>
        )}

        {!historyLoading && historySessions.length === 0 && (
          <div className="empty-state">
            <div className="empty-state-icon">
              <Clock size={28} />
            </div>
            <span style={{ color: 'var(--color-text)', fontSize: 12, fontWeight: 500 }}>No sessions yet</span>
            <span style={{ fontSize: 11 }}>Run a benchmark to get started.</span>
          </div>
        )}

        {!historyLoading && historySessions.map((session) => (
          <div
            key={session.id}
            className="history-item"
            onClick={() => setComparisonSession(session.id)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && setComparisonSession(session.id)}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: 12,
                  color: 'var(--color-text)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                {session.prompt}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 3 }}>
                <span style={{ fontSize: 10, color: 'var(--color-muted)' }}>
                  {formatDate(session.createdAt)}
                </span>
                <span className="badge badge-muted" style={{ fontSize: 10, padding: '0 4px' }}>
                  {session.models.length} models
                </span>
                <span
                  className={`badge ${session.status === 'complete' ? 'badge-accent' : 'badge-err'}`}
                  style={{ fontSize: 10, padding: '0 4px' }}
                >
                  {session.status}
                </span>
              </div>
            </div>

            <button
              className="btn btn-danger btn-icon"
              onClick={(e) => handleDelete(session.id, e as MouseEvent<HTMLButtonElement>)}
              title="Delete session"
              style={{ height: 24, padding: 4, flexShrink: 0 }}
            >
              <Trash2 size={11} />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
