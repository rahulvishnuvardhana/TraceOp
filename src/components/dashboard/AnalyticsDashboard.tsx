'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ResponsiveContainer, BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts'
import { useTrackerState } from '@/lib/storage'
import { useCoopState } from '@/lib/coopStorage'
import { getLogs, mergeLogsFromDb, describeEvent, getEventIcon, getEventColor, fmtLogTime } from '@/lib/log'
import type { LogEntry } from '@/lib/types'
import {
  computeKpis, momentum, activitySeries, pipelineFunnel, statusDistribution,
  fitDistribution, buildDashItems, triageQueue,
} from '@/lib/metrics'
import { chart, greenRamp3, statusColor } from '@/lib/chartTheme'
import { Card } from '@/components/ui'

const mono = 'var(--font-ibm-plex-mono)'
const grotesk = 'var(--font-space-grotesk)'

const tooltipStyle = {
  contentStyle: { background: 'var(--surface-high)', border: '1px solid var(--line-strong)', borderRadius: 8, fontFamily: mono, fontSize: 12, color: 'var(--ink)' },
  labelStyle: { color: 'var(--ink-soft)', fontFamily: mono, fontSize: 11 },
  itemStyle: { color: 'var(--ink)' },
}

const ACTION_CFG: Record<string, { glyph: string; label: string; color: string; href: (k: string) => string }> = {
  'follow-up': { glyph: '▶', label: 'Follow up', color: 'var(--accent-bright)', href: k => (k === 'job' ? '/coop' : '/professors') },
  'assess': { glyph: '◆', label: 'Assess', color: 'var(--accent-bright)', href: () => '/coop' },
  'prep': { glyph: '◎', label: 'Prep', color: 'var(--gold)', href: () => '/professors' },
}

function Kpi({ label, value, sub, accent }: { label: string; value: string | number; sub?: string; accent?: boolean }) {
  return (
    <Card className="card-lift" style={{ padding: 16 }}>
      <div style={{ fontFamily: mono, fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--ink-soft)' }}>{label}</div>
      <div className="tabular-nums" style={{ fontFamily: grotesk, fontSize: 30, fontWeight: 700, lineHeight: 1, marginTop: 8, color: accent ? 'var(--accent-bright)' : 'var(--ink)' }}>{value}</div>
      {sub && <div style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-muted)', marginTop: 7 }}>{sub}</div>}
    </Card>
  )
}

function Panel({ title, sub, right, children, pad = true }: { title: string; sub?: string; right?: React.ReactNode; children: React.ReactNode; pad?: boolean }) {
  return (
    <Card style={{ padding: pad ? 18 : 0 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, padding: pad ? 0 : '16px 18px 10px', marginBottom: pad ? 14 : 0 }}>
        <div>
          <div style={{ fontFamily: grotesk, fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>{title}</div>
          {sub && <div style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-soft)', marginTop: 2 }}>{sub}</div>}
        </div>
        {right}
      </div>
      {children}
    </Card>
  )
}

export default function AnalyticsDashboard() {
  const { state } = useTrackerState()
  const { jobs } = useCoopState()
  const router = useRouter()
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [ready, setReady] = useState(false)
  useEffect(() => {
    setLogs(getLogs(500)); setReady(true)
    // Pull the account's activity and re-render with the merged set.
    mergeLogsFromDb().then(m => setLogs(m.slice(0, 500))).catch(() => {})
  }, [])

  if (!state || !ready) return <div style={{ padding: 40, fontFamily: mono, color: 'var(--ink-soft)' }}>Loading…</div>

  const contacts = state.contacts ?? []
  const profile = state.profile
  const coop = jobs ?? []
  const threshold = profile?.followUpThresholdDays ?? 7

  const k = computeKpis(contacts, coop, threshold)
  const m = momentum(logs)
  const applied = coop.filter(j => j.status === 'Applied').length
  const funnel = pipelineFunnel(contacts)
  const series = activitySeries(logs, 21)
  const statusMix = statusDistribution(contacts)
  const fit = fitDistribution(contacts, profile)
  const items = buildDashItems(contacts, coop, threshold)
  const doNext = triageQueue(items).slice(0, 6)
  const recent = logs.slice(0, 10)
  const trendArrow = m.trend === 'up' ? '▲' : m.trend === 'down' ? '▼' : '—'
  const trendColor = m.trend === 'up' ? 'var(--accent-bright)' : m.trend === 'down' ? 'var(--danger)' : 'var(--ink-soft)'

  return (
    <div style={{ maxWidth: 1240, margin: '0 auto', padding: '22px 26px 80px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, marginBottom: 20, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontFamily: grotesk, fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--ink)', margin: 0 }}>Dashboard</h1>
          <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-soft)', marginTop: 3 }}>
            <span style={{ color: trendColor }}>{trendArrow} {m.thisWeek} move{m.thisWeek === 1 ? '' : 's'} this week</span>
            <span style={{ color: 'var(--ink-muted)' }}> · vs {m.lastWeek} last week</span>
          </div>
        </div>
        <a href="#next" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '7px 13px', borderRadius: 999, background: k.followUpsDue > 0 ? 'var(--accent-soft)' : 'var(--surface-alt)', border: '1px solid ' + (k.followUpsDue > 0 ? 'var(--line-strong)' : 'var(--line)'), color: k.followUpsDue > 0 ? 'var(--accent-bright)' : 'var(--ink-soft)', fontFamily: mono, fontSize: 12, textDecoration: 'none' }}>
          <span style={{ width: 6, height: 6, borderRadius: 999, background: 'currentColor' }} />
          Needs action: {doNext.length}
        </a>
      </div>

      {/* KPI row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 16 }}>
        <Kpi label="Applied" value={applied} sub="co-op applications" />
        <Kpi label="Response rate" value={`${k.responseRate}%`} sub={`${k.responded} of ${k.outreachSent} reached`} />
        <Kpi label="Interviews" value={k.interviews} sub="professors + jobs" />
        <Kpi label="Offers" value={k.offers} sub="secured" accent={k.offers > 0} />
        <Kpi label="Faculty tracked" value={k.professors} sub="in your pipeline" />
        <Kpi label="Follow-ups due" value={k.followUpsDue} sub={`silent ${threshold}+ days`} accent={k.followUpsDue > 0} />
      </div>

      {/* Charts 2x2 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 16 }}>
        <Panel title="Outreach pipeline" sub="Cumulative reach by stage">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={funnel} layout="vertical" margin={{ left: 0, right: 18, top: 4, bottom: 4 }}>
              <CartesianGrid horizontal={false} stroke={chart.grid} />
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="stage" width={82} tick={{ fill: chart.inkSoft, fontFamily: 'var(--font-ibm-plex-mono)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: 'rgba(47,224,138,0.06)' }} {...tooltipStyle} />
              <Bar dataKey="count" fill={chart.green} radius={[0, 4, 4, 0]} barSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>

        <Panel title="Activity" sub="Tracked actions, last 21 days">
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={series} margin={{ left: 0, right: 8, top: 6, bottom: 0 }}>
              <defs>
                <linearGradient id="actFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={chart.green} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={chart.green} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke={chart.grid} />
              <XAxis dataKey="label" tick={{ fill: chart.axis, fontFamily: 'var(--font-ibm-plex-mono)', fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={28} />
              <YAxis hide />
              <Tooltip cursor={{ stroke: chart.green, strokeOpacity: 0.3 }} {...tooltipStyle} />
              <Area dataKey="count" stroke={chart.green} strokeWidth={2} fill="url(#actFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </Panel>

        <Panel title="Status mix" sub="Where professors stand">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ResponsiveContainer width="55%" height={200}>
              <PieChart>
                <Pie data={statusMix} dataKey="count" nameKey="status" innerRadius={46} outerRadius={72} paddingAngle={2} stroke="var(--surface)" strokeWidth={2}>
                  {statusMix.map(d => <Cell key={d.status} fill={statusColor[d.status] ?? chart.green} />)}
                </Pie>
                <Tooltip {...tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {statusMix.length === 0 && <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-muted)' }}>No contacts yet.</div>}
              {statusMix.map(d => (
                <div key={d.status} style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: mono, fontSize: 11.5, color: 'var(--ink-soft)' }}>
                  <span style={{ width: 9, height: 9, borderRadius: 3, background: statusColor[d.status] ?? chart.green, flexShrink: 0 }} />
                  <span style={{ flex: 1 }}>{d.status}</span>
                  <span className="tabular-nums" style={{ color: 'var(--ink)' }}>{d.count}</span>
                </div>
              ))}
            </div>
          </div>
        </Panel>

        <Panel title="Fit distribution" sub="Professors by fit to your profile">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={fit} margin={{ left: 0, right: 8, top: 6, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={chart.grid} />
              <XAxis dataKey="level" tick={{ fill: chart.inkSoft, fontFamily: 'var(--font-ibm-plex-mono)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis hide />
              <Tooltip cursor={{ fill: 'rgba(47,224,138,0.06)' }} {...tooltipStyle} />
              <Bar dataKey="count" radius={[4, 4, 0, 0]} barSize={46}>
                {fit.map((d, i) => <Cell key={d.level} fill={greenRamp3[i] ?? chart.green} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Panel>
      </div>

      {/* Needs action + recent activity */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
        <div id="next">
          <Panel title="Needs action" sub="Ranked by urgency" pad={false}>
            {doNext.length === 0 && <div style={{ padding: '8px 18px 18px', fontFamily: mono, fontSize: 12.5, color: 'var(--ink-muted)' }}>All clear — nothing needs you right now.</div>}
            {doNext.map((i, idx) => {
              const cfg = ACTION_CFG[i.action ?? '']
              return (
                <button key={i.kind + i.id} onClick={() => router.push(cfg?.href(i.kind) ?? '/dashboard')} style={{ width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 12, padding: '11px 18px', background: 'transparent', border: 'none', borderTop: '1px solid var(--line)', cursor: 'pointer' }}>
                  <span style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-muted)', width: 14 }}>{idx + 1}</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: cfg?.color, fontFamily: mono, fontSize: 11, fontWeight: 600, width: 92, flexShrink: 0 }}>{cfg?.glyph} {cfg?.label}</span>
                  <span style={{ color: 'var(--ink)', fontSize: 13, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{i.name}{i.subtitle ? <span style={{ color: 'var(--ink-muted)' }}> · {i.subtitle}</span> : null}</span>
                  <span style={{ fontFamily: mono, fontSize: 11, color: 'var(--gold)', flexShrink: 0 }}>{i.reason}</span>
                </button>
              )
            })}
          </Panel>
        </div>

        <Panel title="Recent activity" sub="Your latest moves" pad={false}>
          {recent.length === 0 && <div style={{ padding: '8px 18px 18px', fontFamily: mono, fontSize: 12.5, color: 'var(--ink-muted)' }}>No activity logged yet.</div>}
          {recent.map((e, idx) => (
            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '9px 18px', borderTop: '1px solid var(--line)' }}>
              <span style={{ color: getEventColor(e.type), fontFamily: mono, fontSize: 13, width: 16, textAlign: 'center', flexShrink: 0 }}>{getEventIcon(e.type)}</span>
              <span style={{ color: 'var(--ink)', fontSize: 12.5, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{describeEvent(e)}</span>
              <span style={{ fontFamily: mono, fontSize: 10.5, color: 'var(--ink-muted)', flexShrink: 0 }}>{fmtLogTime(e.ts)}</span>
            </div>
          ))}
        </Panel>
      </div>
    </div>
  )
}
