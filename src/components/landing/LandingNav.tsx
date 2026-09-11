'use client'

import { useEffect, useState } from 'react'

const mono = 'var(--font-ibm-plex-mono)'
const LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#how', label: 'How it works' },
  { href: '#trust', label: 'Honest by design' },
]

export default function LandingNav() {
  const [solid, setSolid] = useState(false)
  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50,
        transition: 'background 0.3s ease, border-color 0.3s ease, backdrop-filter 0.3s ease',
        background: solid ? 'color-mix(in srgb, var(--bg) 82%, transparent)' : 'transparent',
        backdropFilter: solid ? 'blur(12px)' : 'none',
        borderBottom: '1px solid ' + (solid ? 'var(--line)' : 'transparent'),
      }}
    >
      <nav style={{ maxWidth: 1200, margin: '0 auto', padding: '14px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <a href="#top" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 9 }}>
          <span style={{ width: 27, height: 27, borderRadius: 8, background: 'var(--accent)', display: 'grid', placeItems: 'center', color: '#04120B', fontFamily: 'var(--font-space-grotesk)', fontWeight: 800, fontSize: 15, boxShadow: 'var(--glow-accent)' }}>T</span>
          <span style={{ fontFamily: 'var(--font-space-grotesk)', fontWeight: 700, fontSize: 17, color: 'var(--ink)' }}>Trace<span style={{ color: 'var(--accent-bright)' }}>Op</span></span>
        </a>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div className="landing-nav-links" style={{ display: 'flex', gap: 4 }}>
            {LINKS.map(l => (
              <a key={l.href} href={l.href} style={{ padding: '7px 12px', borderRadius: 8, fontFamily: mono, fontSize: 12.5, color: 'var(--ink-soft)', textDecoration: 'none' }}>{l.label}</a>
            ))}
          </div>
          <a
            href="/dashboard"
            className="ui-btn"
            style={{ marginLeft: 6, padding: '8px 16px', borderRadius: 9, background: 'var(--accent)', color: '#04120B', fontFamily: 'var(--font-space-grotesk)', fontWeight: 600, fontSize: 13, textDecoration: 'none', border: '1px solid var(--accent)' }}
          >
            Open app →
          </a>
        </div>
      </nav>
    </header>
  )
}
