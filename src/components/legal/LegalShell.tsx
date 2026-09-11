import Link from 'next/link'
import type { ReactNode } from 'react'

const mono = 'var(--font-ibm-plex-mono)'
const grotesk = 'var(--font-space-grotesk)'

export function H2({ children }: { children: ReactNode }) {
  return <h2 style={{ fontFamily: grotesk, fontSize: 18, fontWeight: 600, color: 'var(--ink)', margin: '32px 0 10px' }}>{children}</h2>
}
export function P({ children }: { children: ReactNode }) {
  return <p style={{ fontFamily: 'var(--font-inter)', fontSize: 15, lineHeight: 1.7, color: 'var(--ink-soft)', margin: '0 0 12px' }}>{children}</p>
}
export function UL({ children }: { children: ReactNode }) {
  return <ul style={{ margin: '0 0 12px 20px', padding: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>{children}</ul>
}
export function LI({ children }: { children: ReactNode }) {
  return <li style={{ fontFamily: 'var(--font-inter)', fontSize: 15, lineHeight: 1.6, color: 'var(--ink-soft)' }}>{children}</li>
}

export default function LegalShell({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--ink)' }}>
      <header style={{ borderBottom: '1px solid var(--line)', position: 'sticky', top: 0, background: 'color-mix(in srgb, var(--bg) 85%, transparent)', backdropFilter: 'blur(10px)', zIndex: 10 }}>
        <div style={{ maxWidth: 820, margin: '0 auto', padding: '14px 22px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 9, textDecoration: 'none' }}>
            <span style={{ width: 26, height: 26, borderRadius: 7, background: 'var(--accent)', color: '#04120B', display: 'grid', placeItems: 'center', fontFamily: grotesk, fontWeight: 800, fontSize: 14 }}>T</span>
            <span style={{ fontFamily: grotesk, fontWeight: 700, fontSize: 15, color: 'var(--ink)' }}>TraceOp</span>
          </Link>
          <nav style={{ display: 'flex', gap: 16, fontFamily: mono, fontSize: 12.5 }}>
            <Link href="/" style={{ color: 'var(--ink-soft)', textDecoration: 'none' }}>Home</Link>
            <Link href="/privacy" style={{ color: 'var(--ink-soft)', textDecoration: 'none' }}>Privacy</Link>
            <Link href="/terms" style={{ color: 'var(--ink-soft)', textDecoration: 'none' }}>Terms</Link>
          </nav>
        </div>
      </header>

      <main style={{ maxWidth: 820, margin: '0 auto', padding: '44px 22px 72px' }}>
        <h1 style={{ fontFamily: grotesk, fontWeight: 700, fontSize: 'clamp(26px, 4vw, 34px)', letterSpacing: '-0.02em', margin: 0, color: 'var(--ink)' }}>{title}</h1>
        <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-muted)', marginTop: 8 }}>Last updated: {updated}</div>
        <div style={{ marginTop: 24 }}>{children}</div>
      </main>

      <footer style={{ borderTop: '1px solid var(--line)' }}>
        <div style={{ maxWidth: 820, margin: '0 auto', padding: '20px 22px', fontFamily: mono, fontSize: 11.5, color: 'var(--ink-muted)', display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'space-between' }}>
          <span>TraceOp. A student project. Not affiliated with Northeastern University.</span>
          <span style={{ display: 'flex', gap: 14 }}>
            <Link href="/privacy" style={{ color: 'var(--ink-soft)', textDecoration: 'none' }}>Privacy</Link>
            <Link href="/terms" style={{ color: 'var(--ink-soft)', textDecoration: 'none' }}>Terms</Link>
          </span>
        </div>
      </footer>
    </div>
  )
}
