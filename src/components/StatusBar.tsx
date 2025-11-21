import { useBenchmarkStore } from '../stores/benchmarkStore'

export function StatusBar() {
  const { availableModels, selectedModelIds, runningCount, activeSession } = useBenchmarkStore()

  const statusText = runningCount > 0
    ? `Running ${runningCount} request${runningCount === 1 ? '' : 's'}...`
    : activeSession?.status === 'complete'
    ? 'Complete'
    : 'Ready'

  const statusClass = runningCount > 0 ? 'warn' : activeSession?.status === 'complete' ? '' : ''

  return (
    <div className="statusbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span className={`status-dot${statusClass ? ` ${statusClass}` : ''}`} />
        <span>{statusText}</span>
      </div>

      <span style={{ color: 'var(--color-border-hi)' }}>|</span>

      <span>
        {selectedModelIds.size} / {availableModels.length} models selected
      </span>

      {activeSession && (
        <>
          <span style={{ color: 'var(--color-border-hi)' }}>|</span>
          <span>Session: {activeSession.id.slice(0, 8)}…</span>
        </>
      )}

      <div style={{ flex: 1 }} />

      <span style={{ color: 'var(--color-accent)', fontFamily: 'var(--font-mono)', fontSize: 11 }}>
        v1.0.0
      </span>
    </div>
  )
}
