'use client'

import type { CSSProperties, ReactNode } from 'react'

const mono = 'var(--font-ibm-plex-mono)'
const grotesk = 'var(--font-space-grotesk)'

export function Card({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 16, padding: 24, boxShadow: 'var(--shadow-float)' }}>
      <h1 style={{ fontFamily: grotesk, fontSize: 22, fontWeight: 700, margin: 0, color: 'var(--ink)' }}>{title}</h1>
      {sub && <p style={{ fontFamily: mono, fontSize: 12.5, color: 'var(--ink-soft)', margin: '6px 0 0', lineHeight: 1.6 }}>{sub}</p>}
      <div style={{ marginTop: 20 }}>{children}</div>
    </div>
  )
}

export function Field({ label, name, type = 'text', required, autoComplete, defaultValue, placeholder }: {
  label: string; name: string; type?: string; required?: boolean; autoComplete?: string; defaultValue?: string; placeholder?: string
}) {
  return (
    <label style={{ display: 'block', marginBottom: 14 }}>
      <span style={{ fontFamily: mono, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--ink-soft)' }}>{label}</span>
      <input
        name={name} type={type} required={required} autoComplete={autoComplete} defaultValue={defaultValue} placeholder={placeholder}
        style={{ width: '100%', marginTop: 5, padding: '9px 12px', borderRadius: 9, background: 'var(--surface-alt)', border: '1px solid var(--line)', color: 'var(--ink)', fontFamily: 'var(--font-inter)', fontSize: 14 }}
      />
    </label>
  )
}

export function Submit({ pending, children }: { pending?: boolean; children: ReactNode }) {
  return (
    <button type="submit" disabled={pending} style={{ width: '100%', padding: '10px 16px', borderRadius: 9, background: 'var(--accent)', color: '#04120B', border: 'none', fontFamily: grotesk, fontWeight: 600, fontSize: 14, cursor: pending ? 'default' : 'pointer', opacity: pending ? 0.65 : 1 }}>
      {children}
    </button>
  )
}

export function Alert({ kind, children }: { kind: 'error' | 'info'; children: ReactNode }) {
  const danger = kind === 'error'
  return (
    <div style={{ margin: '0 0 14px', padding: '9px 12px', borderRadius: 9, fontFamily: mono, fontSize: 12.5, lineHeight: 1.5, background: danger ? 'color-mix(in srgb, var(--danger) 12%, transparent)' : 'var(--accent-soft)', border: '1px solid ' + (danger ? 'color-mix(in srgb, var(--danger) 40%, transparent)' : 'var(--line-strong)'), color: danger ? 'var(--danger)' : 'var(--accent-bright)' }}>
      {children}
    </div>
  )
}

export const footNote: CSSProperties = { fontFamily: mono, fontSize: 12, color: 'var(--ink-soft)', textAlign: 'center', marginTop: 16 }
