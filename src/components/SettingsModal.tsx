import { X, Save, RotateCcw } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useSettingsStore } from '../stores/settingsStore'

export function SettingsModal() {
  const [open, setOpen] = useState(false)

  const [ollamaUrl, setOllamaUrl] = useState('http://localhost:11434')
  const [betterclawUrl, setBetterclawUrl] = useState('http://localhost:18789')
  const [claudeProxyUrl, setClaudeProxyUrl] = useState('http://127.0.0.1:17870')
  const [temperature, setTemperature] = useState('0.7')
  const [maxTokens, setMaxTokens] = useState('4096')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const handler = () => setOpen(true)
    document.addEventListener('open-settings', handler)
    return () => document.removeEventListener('open-settings', handler)
  }, [])

  const { loaded, load } = useSettingsStore()

  useEffect(() => {
    if (open && !loaded) {
      load().then(() => {
        setOllamaUrl(useSettingsStore.getState().ollamaBaseUrl)
        setBetterclawUrl(useSettingsStore.getState().betterclawBaseUrl)
        setClaudeProxyUrl(useSettingsStore.getState().claudeProxyBaseUrl)
        setTemperature(String(useSettingsStore.getState().defaultTemperature))
        setMaxTokens(String(useSettingsStore.getState().defaultMaxTokens))
      })
    }
  }, [open, loaded, load])

  const handleSave = async () => {
    setSaving(true)
    const store = useSettingsStore.getState()
    await Promise.all([
      store.save('ollamaBaseUrl', ollamaUrl),
      store.save('betterclawBaseUrl', betterclawUrl),
      store.save('claudeProxyBaseUrl', claudeProxyUrl),
      store.save('defaultTemperature', parseFloat(temperature)),
      store.save('defaultMaxTokens', parseInt(maxTokens)),
    ])
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleReset = () => {
    setOllamaUrl('http://localhost:11434')
    setBetterclawUrl('http://localhost:18789')
    setClaudeProxyUrl('http://127.0.0.1:17870')
    setTemperature('0.7')
    setMaxTokens('4096')
  }

  if (!open) return null

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false)
      }}
    >
      <div className="modal" style={{ minWidth: 440 }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--color-text)' }}>Settings</h2>
          <button className="btn btn-ghost btn-icon" onClick={() => setOpen(false)}>
            <X size={16} />
          </button>
        </div>

        {/* Provider URLs */}
        <div style={{ marginBottom: 20 }}>
          <h3 style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-muted)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Provider Endpoints
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 4 }}>
                Ollama
                <span style={{ marginLeft: 4, color: 'var(--color-muted)', fontWeight: 400 }}>http://localhost:11434</span>
              </label>
              <input
                className="input mono-input"
                value={ollamaUrl}
                onChange={(e) => setOllamaUrl(e.target.value)}
                placeholder="http://localhost:11434"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 4 }}>
                BetterClaw
                <span style={{ marginLeft: 4, color: 'var(--color-muted)', fontWeight: 400 }}>http://localhost:18789</span>
              </label>
              <input
                className="input mono-input"
                value={betterclawUrl}
                onChange={(e) => setBetterclawUrl(e.target.value)}
                placeholder="http://localhost:18789"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 4 }}>
                Claude-Proxy
                <span style={{ marginLeft: 4, color: 'var(--color-muted)', fontWeight: 400 }}>http://127.0.0.1:17870</span>
              </label>
              <input
                className="input mono-input"
                value={claudeProxyUrl}
                onChange={(e) => setClaudeProxyUrl(e.target.value)}
                placeholder="http://127.0.0.1:17870"
              />
            </div>
          </div>
        </div>

        {/* Model defaults */}
        <div style={{ marginBottom: 24 }}>
          <h3 style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-muted)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Model Defaults
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 4 }}>Temperature</label>
              <input
                className="input"
                type="number"
                min="0"
                max="2"
                step="0.1"
                value={temperature}
                onChange={(e) => setTemperature(e.target.value)}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 4 }}>Max Tokens</label>
              <input
                className="input"
                type="number"
                min="1"
                max="100000"
                value={maxTokens}
                onChange={(e) => setMaxTokens(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button className="btn btn-ghost" onClick={handleReset}>
            <RotateCcw size={13} />
            Reset
          </button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saved ? (
              <>Saved</>
            ) : saving ? (
              <>Saving...</>
            ) : (
              <>
                <Save size={13} />
                Save
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
