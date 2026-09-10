'use client'

import { usePathname } from 'next/navigation'
import { useTrackerState } from '@/lib/storage'
import { needsFollowUp } from '@/lib/utils'

const mono = 'var(--font-ibm-plex-mono)'

const TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/jobs': 'Jobs',
  '/faculty': 'Faculty Radar',
  '/professors': 'Tracker',
  '/coop': 'Co-op',
}

export default function TopBar({ onOpenPalette }: { onOpenPalette: () => void }) {
  const pathname = usePathname() || '/dashboard'
  const { state } = useTrackerState()
  const title = TITLES[pathname] ?? 'VelEye'
  const threshold = state?.profile?.followUpThresholdDays ?? 7
  const due = (state?.contacts ?? []).filter(c => needsFollowUp(c, threshold)).length
  const initial = (state?.profile?.name?.trim()?.[0] ?? 'Y').toUpperCase()

  return (
    <header
      style={{
        position: 'sticky', top: 0, zIndex: 40, height: 56, display: 'flex', alignItems: 'center',
        gap: 14, padding: '0 20px', borderBottom: '1px solid var(--line)',
        background: 'color-mix(in srgb, var(--bg) 78%, transparent)', backdropFilter: 'blur(12px)',
      }}
    >
      <div style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>{title}</div>

      <div style={{ flex: 1 }} />

      {/* Search → command palette */}
      <button
        onClick={onOpenPalette}
        aria-label="Open command palette"
        style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 220, padding: '7px 10px 7px 12px', borderRadius: 9, background: 'var(--surface-alt)', border: '1px solid var(--line)', color: 'var(--ink-muted)', cursor: 'pointer' }}
      >
        <span style={{ fontSize: 13 }}>⌕</span>
        <span style={{ fontFamily: 'var(--font-inter)', fontSize: 13, flex: 1, textAlign: 'left' }}>Search or jump to…</span>
        <span style={{ fontFamily: mono, fontSize: 10, border: '1px solid var(--line-strong)', borderRadius: 5, padding: '2px 6px', color: 'var(--ink-soft)' }}>⌘K</span>
      </button>

      {/* Notifications */}
      <a href="/dashboard#next" aria-label="Follow-ups due" title={`${due} follow-up${due === 1 ? '' : 's'} due`} style={{ position: 'relative', display: 'grid', placeItems: 'center', width: 34, height: 34, borderRadius: 9, border: '1px solid var(--line)', background: 'var(--surface-alt)', color: 'var(--ink-soft)', textDecoration: 'none' }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {due > 0 && (
          <span className="tabular-nums" style={{ position: 'absolute', top: -5, right: -5, minWidth: 16, height: 16, padding: '0 4px', borderRadius: 999, background: 'var(--gold)', color: '#04120B', fontFamily: mono, fontSize: 10, fontWeight: 700, display: 'grid', placeItems: 'center' }}>{due}</span>
        )}
      </a>

      {/* Profile */}
      <a href="/professors" aria-label="Your profile" title="Your profile" style={{ display: 'grid', placeItems: 'center', width: 34, height: 34, borderRadius: 999, background: 'var(--accent)', color: '#04120B', fontFamily: 'var(--font-space-grotesk)', fontWeight: 800, fontSize: 14, textDecoration: 'none', boxShadow: 'var(--glow-accent)' }}>{initial}</a>
    </header>
  )
}
