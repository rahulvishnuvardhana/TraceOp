'use client'

import type { ReactNode, CSSProperties } from 'react'

const mono = 'var(--font-ibm-plex-mono)'

export function Card({ children, style, className }: { children: ReactNode; style?: CSSProperties; className?: string }) {
  return (
    <div
      className={className}
      style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 14, padding: 18, ...style }}
    >
      {children}
    </div>
  )
}

export function SectionTitle({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div style={{ fontFamily: mono, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--ink-soft)', ...style }}>
      {children}
    </div>
  )
}

export function StatTile({ label, value, sub, accent }: { label: string; value: string | number; sub?: string; accent?: boolean }) {
  return (
    <Card style={{ padding: 16 }} className="card-lift">
      <div style={{ fontFamily: mono, fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--ink-soft)' }}>{label}</div>
      <div style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: 30, fontWeight: 700, lineHeight: 1, marginTop: 6, color: accent ? 'var(--accent-bright)' : 'var(--ink)' }}>
        {value}
      </div>
      {sub && <div style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-muted)', marginTop: 6 }}>{sub}</div>}
    </Card>
  )
}

export function Badge({ children, color }: { children: ReactNode; color?: string }) {
  const c = color ?? 'var(--accent)'
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '2px 9px', borderRadius: 999, fontFamily: mono, fontSize: 10.5, fontWeight: 600, color: c, background: 'color-mix(in srgb, ' + c + ' 14%, transparent)' }}>
      {children}
    </span>
  )
}

export function Button({ children, onClick, variant = 'primary', href, disabled, ariaLabel }: { children: ReactNode; onClick?: () => void; variant?: 'primary' | 'ghost'; href?: string; disabled?: boolean; ariaLabel?: string }) {
  const style: CSSProperties = {
    padding: '8px 16px', borderRadius: 9, fontFamily: 'var(--font-space-grotesk)', fontSize: 13, fontWeight: 500,
    cursor: 'pointer', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6,
    border: variant === 'primary' ? '1px solid var(--accent)' : '1px solid var(--line)',
    background: variant === 'primary' ? 'var(--accent)' : 'transparent',
    color: variant === 'primary' ? '#04120B' : 'var(--ink-soft)',
  }
  if (href) return <a className="ui-btn" href={href} style={style} aria-label={ariaLabel}>{children}</a>
  return <button type="button" className="ui-btn" onClick={onClick} disabled={disabled} aria-label={ariaLabel} style={style}>{children}</button>
}

/**
 * Handshake-style condensed hero band, shared across pages for one consistent
 * top treatment: gradient panel, oversized condensed uppercase title with a
 * bright-green accent word, mono subtitle, an optional right-side action slot,
 * and optional `children` (search / filters) rendered inside the band.
 */
export function PageHero({
  title, accent, subtitle, right, children, size = 'md',
}: {
  title: string
  accent?: string
  subtitle?: ReactNode
  right?: ReactNode
  children?: ReactNode
  size?: 'md' | 'lg'
}) {
  const fontSize = size === 'lg' ? 'clamp(40px, 6.5vw, 72px)' : 'clamp(30px, 4.6vw, 48px)'
  return (
    <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 18, border: '1px solid var(--line)', background: 'linear-gradient(120deg, #08130E 0%, #0C1A16 45%, #091512 100%)', padding: '28px 30px', marginBottom: 18 }}>
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse at 82% 20%, rgba(47,224,138,0.16) 0%, transparent 62%)' }} />
      <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0 }}>
          <h1 style={{ fontFamily: 'var(--font-condensed)', fontWeight: 800, fontSize, lineHeight: 0.92, letterSpacing: '-0.005em', textTransform: 'uppercase', color: 'var(--ink)', margin: 0 }}>
            {title}{accent ? <> <span style={{ color: 'var(--accent-bright)' }}>{accent}</span></> : null}
          </h1>
          {subtitle && <div style={{ fontFamily: mono, fontSize: 13, color: 'var(--ink-soft)', marginTop: 10, lineHeight: 1.6, maxWidth: 720 }}>{subtitle}</div>}
        </div>
        {right && <div style={{ flexShrink: 0 }}>{right}</div>}
      </div>
      {children && <div style={{ position: 'relative', marginTop: 18 }}>{children}</div>}
    </div>
  )
}

export function ChartCard({ title, subtitle, right, children }: { title: string; subtitle?: string; right?: ReactNode; children: ReactNode }) {
  return (
    <Card>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 14 }}>
        <div>
          <div style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>{title}</div>
          {subtitle && <div style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-soft)', marginTop: 2 }}>{subtitle}</div>}
        </div>
        {right}
      </div>
      {children}
    </Card>
  )
}
