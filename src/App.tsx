import { useEffect, useCallback } from 'react'
import { TitleBar } from './components/TitleBar'
import { StatusBar } from './components/StatusBar'
import { ModelSelector } from './components/ModelSelector'
import { PromptPanel } from './components/PromptPanel'
import { OutputPanel } from './components/OutputPanel'
import { HistoryPanel } from './components/HistoryPanel'
import { ComparisonView } from './components/ComparisonView'
import { AboutModal } from './components/AboutModal'
import { SettingsModal } from './components/SettingsModal'
import { useBenchmarkStore } from './stores/benchmarkStore'
import { useSettingsStore } from './stores/settingsStore'

export default function App() {
  const { setAvailableModels, setModelsLoading } = useBenchmarkStore()
  const { load: loadSettings } = useSettingsStore()

  // ─── On mount: load settings + discover providers ──────────────────────────
  const discoverModels = useCallback(async () => {
    setModelsLoading(true)
    try {
      const models = await window.gridbench.discoverProviders()
      setAvailableModels(models)
    } catch (err) {
      console.error('Failed to discover models:', err)
    } finally {
      setModelsLoading(false)
    }
  }, [setAvailableModels, setModelsLoading])

  useEffect(() => {
    loadSettings().then(discoverModels)
  }, [loadSettings, discoverModels])

  // ─── Keyboard shortcuts ───────────────────────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+N → new session
      if (e.ctrlKey && e.key === 'n') {
        e.preventDefault()
        useBenchmarkStore.getState().reset()
      }
      // Escape → close comparison modal
      if (e.key === 'Escape') {
        const { comparisonSessionId } = useBenchmarkStore.getState()
        if (comparisonSessionId) {
          useBenchmarkStore.getState().setComparisonSession(null)
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        background: 'var(--color-bg)',
        overflow: 'hidden',
      }}
    >
      {/* Title bar */}
      <TitleBar />

      {/* Main content */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', position: 'relative' }}>
        {/* Left sidebar — model selector */}
        <ModelSelector />

        {/* Right content area */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {/* Top section — prompt + output split */}
          <div style={{ display: 'flex', flex: 1, overflow: 'hidden', gap: 0 }}>
            {/* Left: Prompt panel */}
            <div
              className="glass"
              style={{
                flex: '0 0 380px',
                display: 'flex',
                flexDirection: 'column',
                padding: 16,
                overflow: 'hidden',
                borderRadius: 0,
                borderTop: 'none',
                borderLeft: 'none',
                borderBottom: 'none',
              }}
            >
              <div style={{ marginBottom: 12 }}>
                <h3 style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text)' }}>
                  Prompt
                </h3>
                <p style={{ fontSize: 11, color: 'var(--color-muted)', marginTop: 2 }}>
                  Enter a prompt and run it against selected models
                </p>
              </div>
              <PromptPanel />
            </div>

            {/* Divider */}
            <div className="resize-handle" />

            {/* Right: Output panel */}
            <div
              style={{
                flex: 1,
                padding: 16,
                overflow: 'auto',
                borderLeft: 'none',
              }}
            >
              <div style={{ marginBottom: 12 }}>
                <h3 style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text)' }}>
                  Output
                </h3>
                <p style={{ fontSize: 11, color: 'var(--color-muted)', marginTop: 2 }}>
                  Responses appear here as models stream
                </p>
              </div>
              <OutputPanel />
            </div>
          </div>

          {/* History drawer */}
          <HistoryPanel />
        </div>
      </div>

      {/* Status bar */}
      <StatusBar />

      {/* Modals */}
      <ComparisonView />
      <AboutModal />
      <SettingsModal />
    </div>
  )
}
