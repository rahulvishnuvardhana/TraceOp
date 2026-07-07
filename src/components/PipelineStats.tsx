'use client'

import type { Contact } from '@/lib/types'
import { needsFollowUp } from '@/lib/utils'

interface Props {
  contacts: Contact[]
  doneTasks: number
  totalTasks: number
}

interface StatCard {
  label: string
  value: number
  bg: string
  color: string
  dot: string
  hint?: string
}

export default function PipelineStats({ contacts, doneTasks, totalTasks }: Props) {
  const total = contacts.length
  const emailed = contacts.filter(c =>
    ['Emailed', 'Followed up', 'Responded', 'Interview', 'Offer'].includes(c.status)
  ).length
  const active = contacts.filter(c => ['Responded', 'Followed up'].includes(c.status)).length
  const interview = contacts.filter(c => c.status === 'Interview').length
  const offers = contacts.filter(c => c.status === 'Offer').length
  const followUpNeeded = contacts.filter(needsFollowUp).length
  const taskPct = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0

  const stats: StatCard[] = [
    {
      label: 'Professors',
      value: total,
      bg: 'var(--surface-alt)',
      color: 'var(--ink)',
      dot: 'var(--ink-muted)',
    },
    {
      label: 'Contacted',
      value: emailed,
      bg: 'var(--s-emailed-bg)',
      color: 'var(--s-emailed)',
      dot: 'var(--s-emailed)',
      hint: total ? `${Math.round((emailed / total) * 100)}% outreach rate` : undefined,
    },
    {
      label: 'Engaged',
      value: active,
      bg: 'var(--s-responded-bg)',
      color: 'var(--s-responded)',
      dot: 'var(--s-responded)',
    },
    {
      label: 'Interview',
      value: interview,
      bg: 'var(--s-interview-bg)',
      color: 'var(--s-interview)',
      dot: 'var(--s-interview)',
    },
    {
      label: 'Offers',
      value: offers,
      bg: 'var(--s-offer-bg)',
      color: 'var(--s-offer)',
      dot: 'var(--s-offer)',
    },
    {
      label: 'Follow-up Due',
      value: followUpNeeded,
      bg: followUpNeeded > 0 ? 'var(--s-followed-bg)' : 'var(--surface-alt)',
      color: followUpNeeded > 0 ? 'var(--s-followed)' : 'var(--ink-muted)',
      dot: followUpNeeded > 0 ? 'var(--s-followed)' : 'var(--ink-muted)',
      hint: followUpNeeded > 0 ? 'Silent 7+ days' : undefined,
    },
  ]

  return (
    <div className="flex flex-col gap-3">
      {/* Stat cards */}
      <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(6, 1fr)' }}>
        {stats.map(s => (
          <div
            key={s.label}
            className="card-lift rounded-xl px-3 py-3 flex flex-col gap-1 relative overflow-hidden"
            style={{
              background: 'var(--surface)',
              border: `1px solid ${s.value > 0 ? s.bg : 'var(--line)'}`,
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            {/* Subtle colored top bar */}
            {s.value > 0 && (
              <div
                className="absolute top-0 left-0 right-0"
                style={{ height: 2, background: s.dot, opacity: 0.7, borderRadius: '12px 12px 0 0' }}
              />
            )}
            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                className="rounded-full shrink-0"
                style={{
                  width: 6, height: 6,
                  background: s.dot,
                  display: 'inline-block',
                  boxShadow: s.value > 0 ? `0 0 6px ${s.dot}` : 'none',
                }}
              />
              <span
                className="truncate"
                style={{ color: 'var(--ink-muted)', fontFamily: 'var(--font-ibm-plex-mono)', fontSize: '10px', letterSpacing: '0.04em' }}
              >
                {s.label}
              </span>
            </div>
            <div
              className="text-2xl font-bold leading-none tabular-nums"
              style={{
                fontFamily: 'var(--font-space-grotesk)',
                color: s.value > 0 ? s.color : 'var(--ink-muted)',
              }}
            >
              {s.value}
            </div>
            {s.hint && (
              <div style={{ fontSize: '9px', color: s.color, fontFamily: 'var(--font-ibm-plex-mono)', opacity: 0.7 }}>
                {s.hint}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Task progress bar */}
      <div className="flex items-center gap-3">
        <div
          className="flex-1 rounded-full overflow-hidden"
          style={{ height: 5, background: 'var(--surface-alt)', border: '1px solid var(--line)' }}
        >
          <div
            className="h-full rounded-full"
            style={{
              width: `${taskPct}%`,
              background: taskPct === 100
                ? 'linear-gradient(90deg, #10B981 0%, #34D399 100%)'
                : 'linear-gradient(90deg, var(--accent-dim) 0%, var(--accent) 60%, var(--gold) 100%)',
              transition: 'width 0.5s ease',
              boxShadow: taskPct > 0 ? '0 0 8px rgba(139,92,246,0.4)' : 'none',
            }}
          />
        </div>
        <span
          className="whitespace-nowrap tabular-nums"
          style={{ color: 'var(--ink-muted)', fontFamily: 'var(--font-ibm-plex-mono)', fontSize: '11px' }}
        >
          {doneTasks}/{totalTasks} tasks ·{' '}
          <span style={{ color: taskPct > 0 ? 'var(--accent-bright)' : 'var(--ink-muted)' }}>
            {taskPct}%
          </span>
        </span>
      </div>
    </div>
  )
}
