'use client'

import type { CoopJob, CoopStatus } from '@/lib/types'
import { Card } from '@/components/ui'

const mono = 'var(--font-ibm-plex-mono)'
const STATUSES: CoopStatus[] = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected']

export function CoopBoardColumns({ jobs, onOpen }: { jobs: CoopJob[]; onOpen: (id: string) => void }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(150px, 1fr))', gap: 10, overflowX: 'auto' }}>
      {STATUSES.map(s => {
        const col = jobs.filter(j => j.status === s)
        return (
          <div key={s} style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 12, padding: 10, minHeight: 120 }}>
            <div style={{ fontFamily: mono, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--ink-soft)', marginBottom: 8, display: 'flex', justifyContent: 'space-between' }}>
              <span>{s}</span><span style={{ color: 'var(--ink-muted)' }}>{col.length}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {col.map(j => (
                <button key={j.id} onClick={() => onOpen(j.id)} style={{ textAlign: 'left', width: '100%', background: 'var(--surface-alt)', border: '1px solid var(--line)', borderRadius: 8, padding: '8px 10px', cursor: 'pointer' }}>
                  <div style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>{j.title || 'Untitled'}</div>
                  <div style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-soft)' }}>{j.company || '—'}</div>
                </button>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function CoopCalendar({ jobs }: { jobs: CoopJob[] }) {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()
  const first = new Date(year, month, 1)
  const startDay = first.getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const byDay = new Map<number, CoopJob[]>()
  for (const j of jobs) {
    const d = new Date(j.createdAt)
    if (d.getFullYear() === year && d.getMonth() === month) {
      const day = d.getDate()
      byDay.set(day, [...(byDay.get(day) || []), j])
    }
  }

  const cells: (number | null)[] = []
  for (let i = 0; i < startDay; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)

  return (
    <Card>
      <div style={{ fontFamily: 'var(--font-space-grotesk)', fontWeight: 600, color: 'var(--ink)', marginBottom: 10 }}>
        {first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
          <div key={d} style={{ fontFamily: mono, fontSize: 10, color: 'var(--ink-muted)', textAlign: 'center' }}>{d}</div>
        ))}
        {cells.map((d, i) => (
          <div key={i} style={{ minHeight: 66, borderRadius: 8, border: '1px solid ' + (d ? 'var(--line)' : 'transparent'), background: d ? 'var(--surface-alt)' : 'transparent', padding: 6 }}>
            {d && <div style={{ fontFamily: mono, fontSize: 10, color: 'var(--ink-muted)' }}>{d}</div>}
            {(byDay.get(d ?? 0) || []).slice(0, 3).map(j => (
              <div key={j.id} title={j.title} style={{ marginTop: 3, fontFamily: mono, fontSize: 9, color: 'var(--accent-bright)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>• {j.title || 'job'}</div>
            ))}
          </div>
        ))}
      </div>
      <div style={{ fontFamily: mono, fontSize: 10, color: 'var(--ink-muted)', marginTop: 8 }}>Jobs plotted on the day you added them.</div>
    </Card>
  )
}
