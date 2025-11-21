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
  onDeselectAll: () => void
}

function ProviderGroup({ provider, models, selected, onToggle, onSelectAll, onDeselectAll }: ProviderGroupProps) {
  const [open, setOpen] = useState(true)
  const allSelected = models.length > 0 && models.every((m) => selected.has(m.id))
  const someSelected = models.some((m) => selected.has(m.id))

  const handleGroupToggle = () => {
    if (allSelected) onDeselectAll()
    else onSelectAll(models.map((m) => m.id))
  }

  return (
    <div style={{ marginBottom: 4 }}>
      {/* Group header */}
      <button
        onClick={() => setOpen((v) => !v)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          width: '100%',
          padding: '5px 8px',
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          color: 'var(--color-muted)',
          fontSize: 11,
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          borderRadius: 4,
        }}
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
        <div style={{ padding: '24px 12px', textAlign: 'center', color: 'var(--color-muted)', fontSize: 12 }}>
          Discovering models...
        </div>
      )}

      {!modelsLoading && availableModels.length === 0 && (
        <div style={{ padding: '24px 12px', textAlign: 'center', color: 'var(--color-muted)', fontSize: 12 }}>
          No providers detected.{' '}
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
          onDeselectAll={deselectAll}
        />
      ))}
    </div>
  )
}
