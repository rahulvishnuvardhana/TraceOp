'use client'

import type { Contact, AIContext } from '@/lib/types'
import { needsFollowUp, daysSinceEmailed } from '@/lib/utils'

interface Props {
  contacts: Contact[]
  followUpThreshold?: number
  onJumpToContact?: (contact: Contact) => void
  onOpenAI?: (ctx: AIContext) => void
}

interface StatCard {
  label: string
  value: number
  bg: string
  color: string
  dot: string
  hint?: string
}

export default function PipelineStats({ contacts, followUpThreshold = 7, onJumpToContact, onOpenAI }: Props) {
  const total = contacts.length
  const emailed = contacts.filter(c =>
    ['Emailed', 'Followed up', 'Responded', 'Interview', 'Offer'].includes(c.status)
  ).length
  const active = contacts.filter(c => ['Responded', 'Followed up'].includes(c.status)).length
  const interview = contacts.filter(c => c.status === 'Interview').length
  const offers = contacts.filter(c => c.status === 'Offer').length
  const overdueContacts = contacts
    .filter(c => needsFollowUp(c, followUpThreshold))
    .sort((a, b) => (daysSinceEmailed(b) ?? 0) - (daysSinceEmailed(a) ?? 0))
  const followUpNeeded = overdueContacts.length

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
      hint: followUpNeeded > 0 ? `Silent ${followUpThreshold}+ days` : undefined,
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
              <div style={{ fontSize: '10px', color: s.color, fontFamily: 'var(--font-ibm-plex-mono)', opacity: 0.7 }}>
                {s.hint}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Overdue follow-up banner */}
      {followUpNeeded > 0 && (
        <div
          className="rounded-xl px-3 py-2.5 flex flex-col gap-2"
          style={{ background: 'var(--s-followed-bg)', border: '1px solid var(--s-followed)' }}
        >
          <div
            className="flex items-center gap-1.5"
            style={{ color: 'var(--s-followed)', fontFamily: 'var(--font-ibm-plex-mono)', fontSize: '11px', fontWeight: 600 }}
          >
            <span>⏰</span>
            {followUpNeeded} contact{followUpNeeded !== 1 ? 's' : ''} overdue for follow-up
          </div>
          <div className="flex flex-col gap-1.5">
            {overdueContacts.slice(0, 5).map(c => {
              const days = daysSinceEmailed(c)
              return (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5"
                  style={{ background: 'var(--surface)', border: '1px solid var(--line)' }}
                >
                  <div className="min-w-0 flex items-center gap-2">
                    <span
                      className="truncate"
                      style={{ color: 'var(--ink)', fontFamily: 'var(--font-space-grotesk)', fontSize: '11px', fontWeight: 600 }}
                    >
                      {c.name || 'Unnamed'}
                    </span>
                    <span style={{ color: 'var(--ink-muted)', fontFamily: 'var(--font-ibm-plex-mono)', fontSize: '10px' }}>
                      {days !== null ? `silent ${days}d` : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {onJumpToContact && (
                      <button
                        onClick={() => onJumpToContact(c)}
                        className="rounded-md px-2 py-1"
                        style={{ background: 'var(--surface-alt)', color: 'var(--ink-soft)', fontFamily: 'var(--font-ibm-plex-mono)', fontSize: '10px' }}
                      >
                        Jump
                      </button>
                    )}
                    {onOpenAI && (
                      <button
                        onClick={() => onOpenAI({ mode: 'email', contact: c })}
                        className="rounded-md px-2 py-1"
                        style={{ background: 'var(--line)', color: 'var(--accent-bright)', fontFamily: 'var(--font-ibm-plex-mono)', fontSize: '10px' }}
                      >
                        Draft follow-up
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
