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
            className="rounded-xl px-3 py-3 flex flex-col gap-1"
            style={{
              background: s.bg,
              border: `1px solid ${s.bg === 'var(--surface-alt)' ? 'var(--line)' : 'transparent'}`,
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div className="flex items-center gap-1.5">
              <span
                className="rounded-full shrink-0"
                style={{ width: 7, height: 7, background: s.dot, display: 'inline-block' }}
              />
              <span
                className="text-xs truncate"
                style={{ color: s.color, fontFamily: 'var(--font-ibm-plex-mono)', fontSize: '10px', letterSpacing: '0.04em', opacity: 0.85 }}
              >
                {s.label}
              </span>
            </div>
            <div
              className="text-2xl font-bold leading-none"
              style={{ color: s.color, fontFamily: 'var(--font-space-grotesk)' }}
            >
              {s.value}
            </div>
            {s.hint && (
              <div style={{ fontSize: '9px', color: s.color, fontFamily: 'var(--font-ibm-plex-mono)', opacity: 0.75 }}>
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
          style={{ height: 6, background: 'var(--surface-alt)', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.06)' }}
        >
          <div
            className="h-full rounded-full"
            style={{
              width: `${taskPct}%`,
              background: 'linear-gradient(90deg, var(--done) 0%, #2D9E6B 100%)',
              transition: 'width 0.4s ease',
            }}
          />
        </div>
        <span
          className="text-xs whitespace-nowrap tabular-nums"
          style={{ color: 'var(--ink-soft)', fontFamily: 'var(--font-ibm-plex-mono)', fontSize: '11px' }}
        >
          {doneTasks}/{totalTasks} tasks · {taskPct}%
        </span>
      </div>
    </div>
  )
}
