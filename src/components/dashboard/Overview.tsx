'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTrackerState } from '@/lib/storage'
import { useCoopState } from '@/lib/coopStorage'
import { computeKpis, buildDashItems, triageQueue, groupLanes, type DashItem } from '@/lib/metrics'
import { Card, PageHero } from '@/components/ui'

const mono = 'var(--font-ibm-plex-mono)'

const ACTION_CFG: Record<string, { glyph: string; label: string; color: string; href: (kind: string) => string }> = {
  'follow-up': { glyph: '▶', label: 'Follow up', color: 'var(--accent-bright)', href: k => (k === 'job' ? '/coop' : '/professors') },
  'assess': { glyph: '◆', label: 'Assess', color: 'var(--accent-bright)', href: () => '/coop' },
  'prep': { glyph: '◎', label: 'Prep', color: 'var(--gold)', href: () => '/professors' },
}

function Chip({ children }: { children: React.ReactNode }) {
  return <span style={{ padding: '1px 8px', borderRadius: 999, background: 'var(--surface-alt)', border: '1px solid var(--line)', color: 'var(--ink-soft)', fontFamily: mono, fontSize: 10.5, whiteSpace: 'nowrap' }}>{children}</span>
}

export default function Overview() {
  const { state } = useTrackerState()
  const { jobs } = useCoopState()
  const router = useRouter()
  const [ready, setReady] = useState(false)
  useEffect(() => { setReady(true) }, [])

  if (!state || !ready) return <div style={{ padding: 40, fontFamily: mono, color: 'var(--ink-soft)' }}>Loading…</div>

  const contacts = state.contacts ?? []
  const coop = jobs ?? []
  const threshold = state.profile?.followUpThresholdDays ?? 7

  const k = computeKpis(contacts, coop, threshold)
  const items = buildDashItems(contacts, coop, threshold)
  const lanes = groupLanes(items)
  const doNext = triageQueue(items)
  const applied = coop.filter(j => j.status === 'Applied').length
  const dueCount = items.filter(i => i.action === 'follow-up').length
  const hasData = items.length > 0

  const goTo = (kind: string, action: string) => router.push(ACTION_CFG[action]?.href(kind) ?? '/dashboard')

  // A compact status-only row for the IN FLIGHT / CLOSED lanes.
  const StatusRow = (i: DashItem) => (
    <div key={i.kind + i.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderTop: '1px solid var(--line)' }}>
      <span style={{ fontFamily: mono, fontSize: 10, color: 'var(--ink-muted)', width: 46, flexShrink: 0 }}>{i.kind === 'job' ? 'JOB' : 'FAC'}</span>
      <span style={{ color: 'var(--ink)', fontSize: 13, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {i.name}{i.subtitle ? <span style={{ color: 'var(--ink-muted)' }}> · {i.subtitle}</span> : null}
      </span>
      <span style={{ display: 'flex', gap: 5, flexShrink: 0 }}>{i.chips.map((c, n) => <Chip key={n}>{c}</Chip>)}</span>
      <span style={{ fontFamily: mono, fontSize: 11, fontWeight: 600, color: i.statusColor, width: 96, textAlign: 'right', flexShrink: 0 }}>{i.status}</span>
    </div>
  )

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto', padding: '26px 26px 80px' }}>
      <PageHero
        title="Command"
        accent="Center"
        subtitle="Everything you've done, and what needs you next."
      />

      {/* Status rail — keyword counts, not boxes */}
      <div style={{ fontFamily: mono, fontSize: 13, color: 'var(--ink-soft)', margin: '2px 2px 18px', display: 'flex', flexWrap: 'wrap', gap: '4px 14px' }}>
        <span>reached <b style={{ color: 'var(--ink)' }}>{k.outreachSent}</b></span><span style={{ color: 'var(--ink-muted)' }}>·</span>
        <span>replied <b style={{ color: 'var(--ink)' }}>{k.responded}</b>{k.outreachSent > 0 && <span style={{ color: 'var(--ink-muted)' }}> ({k.responseRate}%)</span>}</span><span style={{ color: 'var(--ink-muted)' }}>·</span>
        <span>interview <b style={{ color: 'var(--ink)' }}>{k.interviews}</b></span><span style={{ color: 'var(--ink-muted)' }}>·</span>
        <span>offer <b style={{ color: 'var(--accent-bright)' }}>{k.offers}</b></span><span style={{ color: 'var(--ink-muted)' }}>·</span>
        <span>applied <b style={{ color: 'var(--ink)' }}>{applied}</b></span><span style={{ color: 'var(--ink-muted)' }}>·</span>
        <span style={{ color: dueCount > 0 ? 'var(--gold)' : 'var(--ink-soft)' }}>{dueCount} follow-up{dueCount === 1 ? '' : 's'} due</span>
      </div>

      {!hasData && (
        <Card style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ fontFamily: mono, fontSize: 13, color: 'var(--ink-soft)' }}>Nothing tracked yet — reach out to a professor or save a co-op job to see it here.</div>
        </Card>
      )}

      {/* DO NEXT — the ranked triage queue (this is the "needs action" content) */}
      {hasData && (
        <Card style={{ marginBottom: 16, padding: 0, overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', padding: '14px 18px 10px' }}>
            <div style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: 15, fontWeight: 700, color: 'var(--ink)', letterSpacing: '0.02em' }}>DO NEXT</div>
            <div style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-soft)' }}>{doNext.length} item{doNext.length === 1 ? '' : 's'}</div>
          </div>
          {doNext.length === 0 && (
            <div style={{ padding: '0 18px 16px', fontFamily: mono, fontSize: 12.5, color: 'var(--ink-muted)' }}>All clear — nothing needs you right now. Reach out to someone new.</div>
          )}
          {doNext.map((i, idx) => {
            const cfg = ACTION_CFG[i.action ?? '']
            return (
              <button
                key={i.kind + i.id}
                onClick={() => goTo(i.kind, i.action ?? '')}
                style={{ width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 12, padding: '11px 18px', background: 'transparent', border: 'none', borderTop: '1px solid var(--line)', cursor: 'pointer' }}
              >
                <span style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-muted)', width: 18, flexShrink: 0 }}>{idx + 1}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: cfg?.color, fontFamily: mono, fontSize: 11, fontWeight: 600, width: 96, flexShrink: 0 }}>
                  {cfg?.glyph} {cfg?.label}
                </span>
                <span style={{ color: 'var(--ink)', fontSize: 13.5, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {i.name}{i.subtitle ? <span style={{ color: 'var(--ink-muted)' }}> · {i.subtitle}</span> : null}
                </span>
                <span style={{ display: 'flex', gap: 5, flexShrink: 0 }}>{i.chips.map((c, n) => <Chip key={n}>{c}</Chip>)}</span>
                <span style={{ fontFamily: mono, fontSize: 11, color: 'var(--gold)', width: 92, textAlign: 'right', flexShrink: 0 }}>{i.reason}</span>
              </button>
            )
          })}
        </Card>
      )}

      {/* Lanes: IN FLIGHT + CLOSED */}
      {hasData && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
          <Card>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 4 }}>
              <div style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: 14, fontWeight: 700, color: 'var(--ink)' }}>IN FLIGHT</div>
              <div style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-soft)' }}>{lanes.flight.length}</div>
            </div>
            {lanes.flight.length === 0
              ? <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-muted)', padding: '12px 0' }}>Nothing in progress.</div>
              : lanes.flight.map(StatusRow)}
          </Card>
          <Card>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 4 }}>
              <div style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: 14, fontWeight: 700, color: 'var(--ink)' }}>CLOSED</div>
              <div style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-soft)' }}>{lanes.closed.length}</div>
            </div>
            {lanes.closed.length === 0
              ? <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-muted)', padding: '12px 0' }}>No outcomes yet.</div>
              : lanes.closed.map(StatusRow)}
          </Card>
        </div>
      )}
    </div>
  )
}
