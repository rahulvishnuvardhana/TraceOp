import type { ReactNode } from 'react'

const grotesk = 'var(--font-space-grotesk)'
const mono = 'var(--font-ibm-plex-mono)'

/** Presentational, no hooks. Safe to render from server (not-found) and client (error) boundaries. */
export default function ErrorScreen({ code, title, message, actions }: { code: string; title: string; message: string; actions?: ReactNode }) {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--ink)', display: 'grid', placeItems: 'center', padding: 24 }}>
      <div style={{ textAlign: 'center', maxWidth: 480 }}>
        <div style={{ fontFamily: 'var(--font-condensed)', fontWeight: 800, fontSize: 'clamp(40px, 6.5vw, 72px)', lineHeight: 1, color: 'var(--accent-bright)', letterSpacing: '-0.005em', textTransform: 'uppercase' }}>{code}</div>
        <h1 style={{ fontFamily: grotesk, fontWeight: 700, fontSize: 22, margin: '10px 0 0', color: 'var(--ink)' }}>{title}</h1>
        <p style={{ fontFamily: mono, fontSize: 13.5, lineHeight: 1.7, color: 'var(--ink-soft)', margin: '12px 0 22px' }}>{message}</p>
        {actions && <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>{actions}</div>}
      </div>
    </div>
  )
}

export const primaryBtn: React.CSSProperties = {
  padding: '9px 18px', borderRadius: 9, background: 'var(--accent)', color: '#04120B',
  border: '1px solid var(--accent)', fontFamily: grotesk, fontSize: 13, fontWeight: 600,
  cursor: 'pointer', textDecoration: 'none',
}
export const ghostBtn: React.CSSProperties = {
  padding: '9px 18px', borderRadius: 9, background: 'transparent', color: 'var(--ink-soft)',
  border: '1px solid var(--line)', fontFamily: grotesk, fontSize: 13, fontWeight: 500,
  cursor: 'pointer', textDecoration: 'none',
}
