import { X, Github } from 'lucide-react'
import { useState, useEffect } from 'react'

export function AboutModal() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const handler = () => setOpen(true)
    document.addEventListener('open-about', handler)
    return () => document.removeEventListener('open-about', handler)
  }, [])

  if (!open) return null

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false)
      }}
    >
      <div className="modal" style={{ minWidth: 360 }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20 }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            {/* App icon */}
            <svg width="48" height="48" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="1" y="1" width="7" height="7" rx="1.5" fill="#00d4aa" opacity="0.9"/>
              <rect x="12" y="1" width="7" height="7" rx="1.5" fill="#00d4aa" opacity="0.6"/>
              <rect x="1" y="12" width="7" height="7" rx="1.5" fill="#00d4aa" opacity="0.6"/>
              <rect x="12" y="12" width="7" height="7" rx="1.5" fill="#00d4aa" opacity="0.3"/>
            </svg>
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--color-text)' }}>GridBench</h2>
              <p style={{ fontSize: 12, color: 'var(--color-muted)', marginTop: 2 }}>
                AI Benchmarking Workbench
              </p>
            </div>
          </div>
          <button className="btn btn-ghost btn-icon" onClick={() => setOpen(false)}>
            <X size={16} />
          </button>
        </div>

        {/* Version */}
        <div style={{ marginBottom: 16 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '3px 10px',
              background: 'rgba(0,212,170,0.1)',
              border: '1px solid rgba(0,212,170,0.2)',
              borderRadius: 999,
              fontSize: 12,
              fontFamily: 'var(--font-mono)',
              color: 'var(--color-accent)',
            }}
          >
            v1.0.0
          </span>
        </div>

        <p style={{ fontSize: 13, color: 'var(--color-muted)', lineHeight: 1.6, marginBottom: 20 }}>
          GridBench is a desktop tool for testing and comparing AI models side-by-side.
          Run the same prompt across multiple models simultaneously, stream real-time outputs,
          and track benchmark history over time.
        </p>

        {/* Features */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 20 }}>
          {[
            ['Ollama', 'Local models'],
            ['BetterClaw', 'AI gateway'],
            ['Claude-Proxy', 'Multi-provider'],
            ['SQLite', 'History storage'],
          ].map(([label, desc]) => (
            <div
              key={label}
              style={{
                padding: '8px 10px',
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text)' }}>{label}</div>
              <div style={{ fontSize: 11, color: 'var(--color-muted)' }}>{desc}</div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div
          style={{
            borderTop: '1px solid var(--color-border)',
            paddingTop: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ fontSize: 11, color: 'var(--color-muted)' }}>
            Built by Master Control · MIT License
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-ghost" style={{ fontSize: 12, padding: '5px 12px' }}>
              <Github size={13} />
              GitHub
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
