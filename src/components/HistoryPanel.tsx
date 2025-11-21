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

  useEffect(() => {
    if (historyOpen) {
      loadHistory()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historyOpen])

  const handleSearch = useCallback(() => {
    setHistorySearch(localSearch)
    setTimeout(() => loadHistory(), 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localSearch])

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
        {historySessions.length === 0 && (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--color-muted)', fontSize: 12 }}>
            No sessions yet. Run a benchmark to get started.
          </div>
        )}

        {historySessions.map((session) => (
          <div
            key={session.id}
            onClick={() => setComparisonSession(session.id)}
            style={{
              padding: '8px 10px',
              borderRadius: 6,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 8,
              marginBottom: 2,
              transition: 'background 0.12s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.04)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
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
              onClick={(e) => handleDelete(session.id, e)}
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
