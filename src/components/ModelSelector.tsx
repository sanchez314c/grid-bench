import { useBenchmarkStore } from '../stores/benchmarkStore'
import type { Provider, ModelInfo } from '../types'
import { CheckSquare, Square, ChevronDown, ChevronRight, Loader2 } from 'lucide-react'
import { useState } from 'react'

const PROVIDER_LABELS: Record<Provider, string> = {
  ollama: 'Ollama',
  betterclaw: 'BetterClaw',
  'claude-proxy': 'Claude-Proxy',
}

const PROVIDER_ICONS: Record<Provider, string> = {
  ollama: '⬡',
  betterclaw: '◈',
  'claude-proxy': '◎',
}

function groupByProvider(models: ModelInfo[]): Map<Provider, ModelInfo[]> {
  const groups = new Map<Provider, ModelInfo[]>()
  for (const m of models) {
    const list = groups.get(m.provider) ?? []
    list.push(m)
    groups.set(m.provider, list)
  }
  return groups
}

interface ProviderGroupProps {
  provider: Provider
  models: ModelInfo[]
  selected: Set<string>
  onToggle: (id: string) => void
  onSelectAll: (ids: string[]) => void
  onDeselectAll: (ids: string[]) => void
}

function ProviderGroup({ provider, models, selected, onToggle, onSelectAll, onDeselectAll }: ProviderGroupProps) {
  const [open, setOpen] = useState(true)
  const allSelected = models.length > 0 && models.every((m) => selected.has(m.id))
  const someSelected = models.some((m) => selected.has(m.id))

  const handleGroupToggle = () => {
    const ids = models.map((m) => m.id)
    if (allSelected) onDeselectAll(ids)
    else onSelectAll(ids)
  }

  return (
    <div style={{ marginBottom: 4 }}>
      {/* Group header */}
      <button
        className="provider-group-btn"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
        <span>{PROVIDER_ICONS[provider]}</span>
        <span>{PROVIDER_LABELS[provider]}</span>
        <span style={{ marginLeft: 'auto', fontSize: 10, opacity: 0.6 }}>
          {models.length}
        </span>
      </button>

      {/* Group header checkbox */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '2px 8px 2px 26px',
          marginBottom: 2,
        }}
      >
        <button
          onClick={handleGroupToggle}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: allSelected ? 'var(--color-accent)' : someSelected ? 'var(--color-warning)' : 'var(--color-muted)',
            padding: 0,
            display: 'flex',
          }}
          title={allSelected ? 'Deselect all' : 'Select all'}
        >
          {allSelected || someSelected ? <CheckSquare size={14} /> : <Square size={14} />}
        </button>
        <span style={{ fontSize: 11, color: 'var(--color-muted)' }}>
          {allSelected ? 'Deselect all' : 'Select all'}
        </span>
      </div>

      {/* Model list */}
      {open && (
        <div style={{ paddingLeft: 8 }}>
          {models.map((model) => {
            const isSelected = selected.has(model.id)
            return (
              <label key={model.id} className="checkbox-wrapper" style={{ padding: '3px 8px', borderRadius: 4 }}>
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={isSelected}
                  onChange={() => onToggle(model.id)}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: 12,
                    color: isSelected ? 'var(--color-text)' : 'var(--color-muted)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {model.label}
                  </div>
                  {model.size && (
                    <div style={{ fontSize: 10, color: 'var(--color-muted)', fontFamily: 'var(--font-mono)' }}>
                      {model.size}
                    </div>
                  )}
                </div>
                {!model.reachable && (
                  <span className="badge badge-err" style={{ fontSize: 9 }}>offline</span>
                )}
              </label>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function ModelSelector() {
  const {
    availableModels,
    selectedModelIds,
    modelsLoading,
    toggleModel,
    selectAllModels,
    deselectAll,
  } = useBenchmarkStore()

  const groups = groupByProvider(availableModels)

  return (
    <div
      className="sidebar"
      style={{ padding: '12px 0', overflow: 'auto' }}
    >
      <div
        style={{
          padding: '0 12px 8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid var(--color-border)',
          marginBottom: 8,
        }}
      >
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          Models
        </span>
        {modelsLoading && <Loader2 size={14} className="animate-spin" style={{ color: 'var(--color-accent)' }} />}
        {availableModels.length > 0 && (
          <span style={{ fontSize: 11, color: 'var(--color-muted)' }}>
            {availableModels.length} total
          </span>
        )}
      </div>

      {modelsLoading && availableModels.length === 0 && (
        <div className="loading-state" style={{ flexDirection: 'column', gap: 10 }}>
          <Loader2 size={18} className="animate-spin" style={{ color: 'var(--color-accent)' }} />
          <span>Discovering models...</span>
          <div style={{ width: '80%', display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
            {[90, 70, 80].map((w, i) => (
              <div key={i} className="skeleton" style={{ height: 28, width: `${w}%` }} />
            ))}
          </div>
        </div>
      )}

      {!modelsLoading && availableModels.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="12" cy="12" r="9"/>
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/>
              <circle cx="12" cy="17" r=".5" fill="currentColor"/>
            </svg>
          </div>
          <span style={{ color: 'var(--color-text)', fontSize: 12, fontWeight: 500 }}>No providers detected</span>
          <span style={{ fontSize: 11 }}>Check Settings to configure endpoints.</span>
        </div>
      )}

      {Array.from(groups.entries()).map(([provider, models]) => (
        <ProviderGroup
          key={provider}
          provider={provider}
          models={models}
          selected={selectedModelIds}
          onToggle={toggleModel}
          onSelectAll={selectAllModels}
          onDeselectAll={(ids) => deselectAll(ids)}
        />
      ))}
    </div>
  )
}
