'use client'

import { useState, useEffect, type ReactNode, type CSSProperties } from 'react'
import { usePathname } from 'next/navigation'
import TopBar from './TopBar'
import CommandPalette from './CommandPalette'
import FeedbackPrompt from '@/components/FeedbackPrompt'
import NeuVerify from '@/components/NeuVerify'

const NAV = [
  { href: '/dashboard', label: 'Overview', icon: 'dashboard' },
  { href: '/jobs', label: 'Jobs', icon: 'jobs' },
  { href: '/faculty', label: 'Faculty', icon: 'faculty' },
  { href: '/research', label: 'Papers', icon: 'research' },
  { href: '/professors', label: 'Outreach', icon: 'professors' },
  { href: '/coop', label: 'Co-op', icon: 'coop' },
  { href: '/resume', label: 'Resume', icon: 'resume' },
]

function NavIcon({ name }: { name: string }) {
  const paths: Record<string, ReactNode> = {
    dashboard: (<><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>),
    jobs: (<><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /><path d="M3 12h18" /></>),
    faculty: (<><path d="M22 10 12 5 2 10l10 5 10-5Z" /><path d="M6 12v5c0 1.2 2.7 3 6 3s6-1.8 6-3v-5" /></>),
    professors: (<><circle cx="12" cy="8" r="4" /><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" /></>),
    coop: (<><rect x="4" y="3" width="16" height="18" rx="1.5" /><path d="M9 8h.01M15 8h.01M9 12h.01M15 12h.01M9 16h6" /></>),
    research: (<><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6" /><path d="M9 13h6M9 17h4" /></>),
    resume: (<><rect x="4" y="3" width="16" height="18" rx="2" /><circle cx="9" cy="8.5" r="1.9" /><path d="M13.5 8h3.5M7 13h10M7 16.5h7" /></>),
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  )
}

const mono = 'var(--font-ibm-plex-mono)'

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() || '/'
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPaletteOpen(o => !o) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)')
    const update = () => setIsMobile(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  // Close the mobile drawer whenever the route changes.
  useEffect(() => { setDrawerOpen(false) }, [pathname])

  const asideStyle: CSSProperties = isMobile
    ? { width: 216, borderRight: '1px solid var(--line)', background: 'var(--surface)', display: 'flex', flexDirection: 'column', padding: '20px 14px', position: 'fixed', left: 0, top: 0, height: '100vh', zIndex: 60, transform: drawerOpen ? 'translateX(0)' : 'translateX(-100%)', transition: 'transform 0.22s ease', boxShadow: drawerOpen ? 'var(--shadow-float)' : 'none' }
    : { width: 216, flexShrink: 0, borderRight: '1px solid var(--line)', background: 'var(--surface)', position: 'sticky', top: 0, height: '100vh', display: 'flex', flexDirection: 'column', padding: '20px 14px' }

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <aside style={asideStyle}>
        <a href="/dashboard" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 9, padding: '0 8px 20px' }}>
          <span
            style={{
              width: 27, height: 27, borderRadius: 8, background: 'var(--accent)', display: 'grid', placeItems: 'center',
              color: '#04120B', fontFamily: 'var(--font-space-grotesk)', fontWeight: 800, fontSize: 15, boxShadow: 'var(--glow-accent)',
            }}
          >
            T
          </span>
          <span style={{ fontFamily: 'var(--font-space-grotesk)', fontWeight: 700, fontSize: 17, color: 'var(--ink)' }}>
            Trace<span style={{ color: 'var(--accent-bright)' }}>Op</span>
          </span>
        </a>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {NAV.map(item => {
            const active = pathname === item.href
            return (
              <a
                key={item.href}
                href={item.href}
                style={{
                  display: 'flex', alignItems: 'center', gap: 11, padding: '9px 12px', borderRadius: 9, textDecoration: 'none',
                  fontFamily: mono, fontSize: 13, letterSpacing: '0.02em',
                  color: active ? 'var(--accent-bright)' : 'var(--ink-soft)',
                  background: active ? 'var(--accent-soft)' : 'transparent',
                  border: '1px solid ' + (active ? 'var(--line-strong)' : 'transparent'),
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', width: 18, opacity: active ? 1 : 0.8 }}><NavIcon name={item.icon} /></span>
                {item.label}
              </a>
            )
          })}
        </nav>

        <div style={{ flex: 1 }} />
        <div style={{ fontFamily: mono, fontSize: 10, color: 'var(--ink-muted)', padding: '0 10px', lineHeight: 1.5 }}>
          RA/TA + Co-op copilot
        </div>
      </aside>

      {isMobile && drawerOpen && (
        <div onClick={() => setDrawerOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(3,6,7,0.6)', zIndex: 55 }} />
      )}

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <TopBar onOpenPalette={() => setPaletteOpen(true)} onOpenNav={() => setDrawerOpen(true)} showMenu={isMobile} />
        <main style={{ flex: 1, minWidth: 0 }}><NeuVerify />{children}</main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <FeedbackPrompt />
    </div>
  )
}
