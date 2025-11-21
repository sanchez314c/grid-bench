import { Minus, Square, X, Maximize2 } from 'lucide-react'
import { useState, useEffect } from 'react'

declare global {
  interface Window {
    gridbench: import('../types').GridBenchAPI
  }
}

export function TitleBar() {
  const [isMaximized, setIsMaximized] = useState(false)

  useEffect(() => {
    // Listen for maximize/unmaximize events to keep button state in sync
    const handleResize = () => {
      // We can't directly check isMaximized from renderer, but we
      // toggle on click and assume it works
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const handleMinimize = () => window.gridbench.windowMinimize()

  const handleMaximize = () => {
    window.gridbench.windowMaximize()
    setIsMaximized((v) => !v)
  }

  const handleClose = () => window.gridbench.windowClose()

  return (
    <div className="titlebar">
      {/* App icon */}
      <svg className="titlebar-icon" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="1" y="1" width="7" height="7" rx="1.5" fill="#00d4aa" opacity="0.9"/>
        <rect x="12" y="1" width="7" height="7" rx="1.5" fill="#00d4aa" opacity="0.6"/>
        <rect x="1" y="12" width="7" height="7" rx="1.5" fill="#00d4aa" opacity="0.6"/>
        <rect x="12" y="12" width="7" height="7" rx="1.5" fill="#00d4aa" opacity="0.3"/>
      </svg>

      <span className="titlebar-title">GridBench</span>

      <div className="titlebar-spacer" />

      {/* Info button */}
      <button
        className="titlebar-btn"
        onClick={() => {
          document.dispatchEvent(new CustomEvent('open-about'))
        }}
        title="About GridBench"
        aria-label="About GridBench"
      >
        ⓘ
      </button>

      {/* Settings */}
      <button
        className="titlebar-btn"
        onClick={() => {
          document.dispatchEvent(new CustomEvent('open-settings'))
        }}
        title="Settings"
        aria-label="Settings"
      >
        ⚙
      </button>

      <div style={{ width: 1, height: 16, background: 'var(--color-border)', margin: '0 4px' }} />

      {/* Minimize */}
      <button className="titlebar-btn" onClick={handleMinimize} aria-label="Minimize">
        <Minus size={12} />
      </button>

      {/* Maximize */}
      <button className="titlebar-btn" onClick={handleMaximize} aria-label={isMaximized ? 'Restore' : 'Maximize'}>
        {isMaximized ? <Square size={10} /> : <Maximize2 size={12} />}
      </button>

      {/* Close */}
      <button className="titlebar-btn close" onClick={handleClose} aria-label="Close">
        <X size={12} />
      </button>
    </div>
  )
}
