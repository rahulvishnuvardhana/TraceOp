'use client'

import { useState, useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { useTrackerState } from '@/lib/storage'
import { needsFollowUp } from '@/lib/utils'
import { createClient } from '@/lib/supabaseBrowser'
import { signOut } from '@/app/(auth)/actions'

const mono = 'var(--font-ibm-plex-mono)'

const TITLES: Record<string, string> = {
  '/dashboard': 'Overview',
  '/jobs': 'Jobs',
  '/faculty': 'Faculty',
  '/research': 'Papers',
  '/professors': 'Outreach',
  '/coop': 'Co-op',
  '/resume': 'Resume',
}

export default function TopBar({ onOpenPalette, onOpenNav, showMenu }: { onOpenPalette: () => void; onOpenNav?: () => void; showMenu?: boolean }) {
  const pathname = usePathname() || '/dashboard'
  const { state } = useTrackerState()
  const title = TITLES[pathname] ?? 'TraceOp'
  const threshold = state?.profile?.followUpThresholdDays ?? 7
  const due = (state?.contacts ?? []).filter(c => needsFollowUp(c, threshold)).length
  const [email, setEmail] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const initial = (state?.profile?.name?.trim()?.[0] || email?.[0] || 'T').toUpperCase()

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return
    createClient().auth.getUser().then(({ data }) => setEmail(data.user?.email ?? '')).catch(() => {})
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const onDoc = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false) }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [menuOpen])

  return (
    <header
      style={{
        position: 'sticky', top: 0, zIndex: 40, height: 56, display: 'flex', alignItems: 'center',
        gap: 12, padding: '0 16px', borderBottom: '1px solid var(--line)',
        background: 'color-mix(in srgb, var(--bg) 78%, transparent)', backdropFilter: 'blur(12px)',
      }}
    >
      {showMenu && (
        <button
          onClick={onOpenNav}
          aria-label="Open menu"
          style={{ display: 'grid', placeItems: 'center', width: 36, height: 36, borderRadius: 9, border: '1px solid var(--line)', background: 'var(--surface-alt)', color: 'var(--ink-soft)', cursor: 'pointer', flexShrink: 0 }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
        </button>
      )}

      <div style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>{title}</div>

      <div style={{ flex: 1 }} />

      {/* Search → command palette (compact on mobile) */}
      <button
        onClick={onOpenPalette}
        aria-label="Open command palette"
        style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: showMenu ? 0 : 220, padding: showMenu ? 0 : '7px 10px 7px 12px', width: showMenu ? 36 : undefined, height: showMenu ? 36 : undefined, justifyContent: showMenu ? 'center' : undefined, borderRadius: 9, background: 'var(--surface-alt)', border: '1px solid var(--line)', color: 'var(--ink-muted)', cursor: 'pointer', flexShrink: 0 }}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></svg>
        {!showMenu && <span style={{ fontFamily: 'var(--font-inter)', fontSize: 13, flex: 1, textAlign: 'left' }}>Search or jump to…</span>}
        {!showMenu && <span style={{ fontFamily: mono, fontSize: 10, border: '1px solid var(--line-strong)', borderRadius: 5, padding: '2px 6px', color: 'var(--ink-soft)' }}>⌘K</span>}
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

      {/* Account menu */}
      <div ref={menuRef} style={{ position: 'relative' }}>
        <button onClick={() => setMenuOpen(o => !o)} aria-label="Account menu" style={{ display: 'grid', placeItems: 'center', width: 34, height: 34, borderRadius: 999, background: 'var(--accent)', color: '#04120B', fontFamily: 'var(--font-space-grotesk)', fontWeight: 800, fontSize: 14, border: 'none', cursor: 'pointer', boxShadow: 'var(--glow-accent)' }}>{initial}</button>
        {menuOpen && (
          <div style={{ position: 'absolute', right: 0, top: 42, minWidth: 200, background: 'var(--surface)', border: '1px solid var(--line-strong)', borderRadius: 12, boxShadow: 'var(--shadow-float)', padding: 6, zIndex: 60 }}>
            {email && <div style={{ padding: '8px 10px', fontFamily: mono, fontSize: 11, color: 'var(--ink-muted)', borderBottom: '1px solid var(--line)', marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{email}</div>}
            <a href="/onboarding?edit=1" onClick={() => setMenuOpen(false)} style={{ display: 'block', padding: '8px 10px', borderRadius: 8, fontFamily: mono, fontSize: 12.5, color: 'var(--ink-soft)', textDecoration: 'none' }}>Profile</a>
            <a href="/account" onClick={() => setMenuOpen(false)} style={{ display: 'block', padding: '8px 10px', borderRadius: 8, fontFamily: mono, fontSize: 12.5, color: 'var(--ink-soft)', textDecoration: 'none' }}>Account</a>
            <form action={signOut}>
              <button type="submit" style={{ width: '100%', textAlign: 'left', padding: '8px 10px', borderRadius: 8, background: 'transparent', border: 'none', fontFamily: mono, fontSize: 12.5, color: 'var(--danger)', cursor: 'pointer' }}>Log out</button>
            </form>
          </div>
        )}
      </div>
    </header>
  )
}
