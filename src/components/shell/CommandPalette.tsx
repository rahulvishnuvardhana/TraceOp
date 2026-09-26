'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTrackerState } from '@/lib/storage'
import { useCoopState } from '@/lib/coopStorage'

const mono = 'var(--font-ibm-plex-mono)'

interface Cmd { id: string; group: string; label: string; hint?: string; href: string }

export default function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter()
  const { state } = useTrackerState()
  const { jobs } = useCoopState()
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const all: Cmd[] = useMemo(() => {
    const contacts = state?.contacts ?? []
    const coop = jobs ?? []
    const nav: Cmd[] = [
      { id: 'nav-dash', group: 'Go to', label: 'Overview', hint: '/dashboard', href: '/dashboard' },
      { id: 'nav-jobs', group: 'Go to', label: 'Jobs', hint: '/jobs', href: '/jobs' },
      { id: 'nav-fac', group: 'Go to', label: 'Faculty', hint: '/faculty', href: '/faculty' },
      { id: 'nav-papers', group: 'Go to', label: 'Papers', hint: '/research', href: '/research' },
      { id: 'nav-trk', group: 'Go to', label: 'Outreach', hint: '/professors', href: '/professors' },
      { id: 'nav-coop', group: 'Go to', label: 'Co-op', hint: '/coop', href: '/coop' },
      { id: 'nav-resume', group: 'Go to', label: 'Resume', hint: '/resume', href: '/resume' },
    ]
    const actions: Cmd[] = [
      { id: 'act-addprof', group: 'Actions', label: 'Add a professor', hint: 'Tracker', href: '/professors' },
      { id: 'act-newcoop', group: 'Actions', label: 'Add a co-op job', hint: 'Co-op', href: '/coop' },
      { id: 'act-profile', group: 'Actions', label: 'Open your profile', hint: 'Tracker', href: '/professors' },
      { id: 'act-jobs', group: 'Actions', label: 'Browse fresh roles', hint: 'Jobs', href: '/jobs' },
      { id: 'act-tailor', group: 'Actions', label: 'Tailor my resume to a job', hint: 'Resume', href: '/resume' },
    ]
    const profs: Cmd[] = contacts.filter(c => c.name?.trim()).slice(0, 40).map(c => ({ id: 'p-' + c.id, group: 'Professors', label: c.name, hint: [c.dept, c.area].filter(Boolean).join(' · ') || 'professor', href: '/professors' }))
    const cjobs: Cmd[] = coop.filter(j => j.title?.trim()).slice(0, 40).map(j => ({ id: 'j-' + j.id, group: 'Co-op jobs', label: j.title, hint: j.company || 'job', href: '/coop' }))
    return [...nav, ...actions, ...profs, ...cjobs]
  }, [state?.contacts, jobs])

  const results = useMemo(() => {
    const s = q.trim().toLowerCase()
    const list = s ? all.filter(c => (c.label + ' ' + (c.hint ?? '')).toLowerCase().includes(s)) : all
    return list.slice(0, 40)
  }, [all, q])

  useEffect(() => { if (open) { setQ(''); setActive(0); setTimeout(() => inputRef.current?.focus(), 0) } }, [open])
  useEffect(() => { setActive(0) }, [q])

  if (!open) return null

  const run = (c?: Cmd) => { if (!c) return; onClose(); router.push(c.href) }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(results.length - 1, a + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(0, a - 1)) }
    else if (e.key === 'Enter') { e.preventDefault(); run(results[active]) }
    else if (e.key === 'Escape') { e.preventDefault(); onClose() }
  }

  // group the (already flat, ranked) results for rendering while keeping a global index for keyboard nav
  let idx = -1
  const groups: { name: string; items: { c: Cmd; i: number }[] }[] = []
  for (const c of results) {
    idx++
    const g = groups.find(x => x.name === c.group) ?? (groups.push({ name: c.group, items: [] }), groups[groups.length - 1])
    g.items.push({ c, i: idx })
  }

  return (
    <div
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(3,6,7,0.66)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: '12vh' }}
    >
      <div
        onClick={e => e.stopPropagation()}
        onKeyDown={onKey}
        style={{ width: 'min(620px, 92vw)', maxHeight: '68vh', display: 'flex', flexDirection: 'column', background: 'var(--surface)', border: '1px solid var(--line-strong)', borderRadius: 14, boxShadow: 'var(--shadow-float)', overflow: 'hidden' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '13px 16px', borderBottom: '1px solid var(--line)' }}>
          <span style={{ color: 'var(--ink-muted)', fontFamily: mono, fontSize: 14 }}>⌕</span>
          <input
            ref={inputRef}
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder="Search or jump to…"
            style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: 'var(--ink)', fontFamily: 'var(--font-inter)', fontSize: 15 }}
          />
          <span style={{ fontFamily: mono, fontSize: 10, color: 'var(--ink-muted)', border: '1px solid var(--line)', borderRadius: 5, padding: '2px 6px' }}>ESC</span>
        </div>

        <div style={{ overflowY: 'auto', padding: 6 }}>
          {results.length === 0 && <div style={{ padding: '22px 16px', fontFamily: mono, fontSize: 13, color: 'var(--ink-muted)', textAlign: 'center' }}>No matches.</div>}
          {groups.map(g => (
            <div key={g.name} style={{ marginBottom: 4 }}>
              <div style={{ fontFamily: mono, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--ink-muted)', padding: '8px 12px 4px' }}>{g.name}</div>
              {g.items.map(({ c, i }) => (
                <button
                  key={c.id}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => run(c)}
                  style={{ width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', background: i === active ? 'var(--accent-soft)' : 'transparent' }}
                >
                  <span style={{ color: i === active ? 'var(--accent-bright)' : 'var(--ink)', fontSize: 13.5, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.label}</span>
                  {c.hint && <span style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-muted)', flexShrink: 0 }}>{c.hint}</span>}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
