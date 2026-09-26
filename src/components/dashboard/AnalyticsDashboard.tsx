'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ResponsiveContainer, BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts'
import { useTrackerState } from '@/lib/storage'
import { useCoopState } from '@/lib/coopStorage'
import { getLogs, mergeLogsFromDb, describeEvent, getEventIconName, getEventColor, fmtLogTime } from '@/lib/log'
import type { LogEntry } from '@/lib/types'
import {
  computeKpis, momentum, activitySeries, pipelineFunnel, statusDistribution,
  fitDistribution, buildDashItems, triageQueue,
} from '@/lib/metrics'
import { chart, greenRamp3, statusColor } from '@/lib/chartTheme'
import { Card, ChartCard } from '@/components/ui'
import { Icon, type IconName } from '@/components/Icon'

const mono = 'var(--font-ibm-plex-mono)'
const grotesk = 'var(--font-space-grotesk)'
const condensed = 'var(--font-condensed)'

const tooltipStyle = {
  contentStyle: { background: 'var(--surface-high)', border: '1px solid var(--line-strong)', borderRadius: 8, fontFamily: mono, fontSize: 12, color: 'var(--ink)' },
  labelStyle: { color: 'var(--ink-soft)', fontFamily: mono, fontSize: 11 },
  itemStyle: { color: 'var(--ink)' },
}

const ACTION_CFG: Record<string, { icon: IconName; label: string; color: string; href: (k: string) => string }> = {
  'follow-up': { icon: 'arrow-right', label: 'Follow up', color: 'var(--accent-bright)', href: k => (k === 'job' ? '/coop' : '/professors') },
  'assess': { icon: 'target', label: 'Assess', color: 'var(--accent-bright)', href: () => '/coop' },
  'prep': { icon: 'clipboard-check', label: 'Prep', color: 'var(--gold)', href: () => '/professors' },
}

/** Inline sparkline — real trend content, not decoration (craft-floor). */
function Sparkline({ data, w = 78, h = 24 }: { data: number[]; w?: number; h?: number }) {
  if (!data.length) return null
  const max = Math.max(...data, 1)
  const step = data.length > 1 ? w / (data.length - 1) : w
  const pts = data.map((v, i) => `${(i * step).toFixed(1)},${(h - (v / max) * (h - 3) - 1.5).toFixed(1)}`).join(' ')
  return (
    <svg width={w} height={h} style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <polygon points={`0,${h} ${pts} ${w},${h}`} fill="var(--accent-soft)" />
      <polyline points={pts} fill="none" stroke="var(--accent)" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function EmptyChart({ label, cta, href }: { label: string; cta?: string; href?: string }) {
  return (
    <div style={{ height: 200, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, textAlign: 'center' }}>
      <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-muted)', maxWidth: 240, lineHeight: 1.6 }}>{label}</div>
      {cta && href && (
        <a href={href} className="ui-btn" style={{ fontFamily: mono, fontSize: 11.5, color: 'var(--accent-bright)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', border: '1px solid var(--line-strong)', borderRadius: 999 }}>
          {cta} <Icon name="arrow-right" size={13} />
        </a>
      )}
    </div>
  )
}

type KpiCell = { icon: IconName; label: string; value: string | number; sub: string; accent?: boolean; gold?: boolean; spark?: boolean; trend?: 'up' | 'down' | 'flat' }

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

  const hasContacts = contacts.length > 0
  const hasActivity = series.some(s => s.count > 0)
  const trendIcon: IconName = m.trend === 'up' ? 'trend-up' : m.trend === 'down' ? 'trend-down' : 'trend-flat'
  const trendColor = m.trend === 'up' ? 'var(--accent-bright)' : m.trend === 'down' ? 'var(--danger)' : 'var(--ink-soft)'

  const cells: KpiCell[] = [
    { icon: 'send', label: 'Applied', value: applied, sub: 'co-op applications' },
    { icon: 'reply', label: 'Response rate', value: `${k.responseRate}%`, sub: `${k.responded}/${k.outreachSent} reached` },
    { icon: 'calendar-check', label: 'Interviews', value: k.interviews, sub: 'professors + jobs' },
    { icon: 'award', label: 'Offers', value: k.offers, sub: 'secured', accent: k.offers > 0 },
    { icon: 'users', label: 'Faculty', value: k.professors, sub: 'tracked' },
    { icon: 'bell', label: 'Follow-ups due', value: k.followUpsDue, sub: `silent ${threshold}+ days`, gold: k.followUpsDue > 0 },
  ]

  return (
    <div className="fade-in" style={{ maxWidth: 1240, margin: '0 auto', padding: '22px 26px 80px' }}>
      {/* Command header */}
      <header style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, marginBottom: 18, flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0 }}>
          <h1 style={{ fontFamily: condensed, fontWeight: 800, fontSize: 'clamp(30px, 4.4vw, 46px)', lineHeight: 0.92, letterSpacing: '-0.005em', textTransform: 'uppercase', color: 'var(--ink)', margin: 0 }}>
            Command <span style={{ color: 'var(--accent-bright)' }}>Center</span>
          </h1>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontFamily: mono, fontSize: 12.5, marginTop: 9 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: trendColor }}><Icon name={trendIcon} size={14} /> {m.thisWeek} move{m.thisWeek === 1 ? '' : 's'} this week</span>
            <span style={{ color: 'var(--ink-muted)' }}>· vs {m.lastWeek} last week</span>
            {hasActivity && <span style={{ marginLeft: 2, opacity: 0.9 }}><Sparkline data={series.map(s => s.count)} w={92} h={20} /></span>}
          </div>
        </div>
        <a href="#next" className="ui-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '9px 15px', borderRadius: 999, background: doNext.length > 0 ? 'var(--accent-soft)' : 'var(--surface-alt)', border: '1px solid ' + (doNext.length > 0 ? 'var(--line-strong)' : 'var(--line)'), color: doNext.length > 0 ? 'var(--accent-bright)' : 'var(--ink-soft)', fontFamily: mono, fontSize: 12, textDecoration: 'none' }}>
          <Icon name="bolt" size={14} />
          Needs action: {doNext.length}
        </a>
      </header>

      {/* KPI instrument panel — hairline-divided cells on one surface */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(168px, 1fr))', gap: 1, background: 'var(--line)', border: '1px solid var(--line)', borderRadius: 14, overflow: 'hidden', marginBottom: 16 }}>
        {cells.map(c => (
          <div key={c.label} style={{ background: 'var(--surface)', padding: '15px 16px', display: 'flex', flexDirection: 'column', gap: 7, minHeight: 104 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ color: c.accent ? 'var(--accent)' : c.gold ? 'var(--gold)' : 'var(--ink-muted)' }}><Icon name={c.icon} size={15} /></span>
              {c.trend && <span style={{ color: trendColor }}><Icon name={trendIcon} size={13} /></span>}
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 }}>
              <div className="tabular-nums" style={{ fontFamily: grotesk, fontSize: 28, fontWeight: 700, lineHeight: 1, color: c.accent ? 'var(--accent-bright)' : c.gold ? 'var(--gold)' : 'var(--ink)' }}>{c.value}</div>
              {c.spark && hasActivity && <Sparkline data={series.map(s => s.count)} />}
            </div>
            <div style={{ fontFamily: mono, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--ink-soft)' }}>{c.label}</div>
            <div style={{ fontFamily: mono, fontSize: 10.5, color: 'var(--ink-muted)' }}>{c.sub}</div>
          </div>
        ))}
      </div>

      {/* Charts 2×2 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 16 }}>
        <ChartCard title="Outreach pipeline" subtitle="Cumulative reach by stage">
          {hasContacts ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={funnel} layout="vertical" margin={{ left: 0, right: 18, top: 4, bottom: 4 }}>
                <CartesianGrid horizontal={false} stroke={chart.grid} />
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="stage" width={82} tick={{ fill: chart.inkSoft, fontFamily: mono, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: 'rgba(47,224,138,0.06)' }} {...tooltipStyle} />
                <Bar dataKey="count" fill={chart.green} radius={[0, 4, 4, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          ) : <EmptyChart label="No professors yet. Add one from Faculty Radar to start building your outreach pipeline." cta="Find faculty" href="/faculty" />}
        </ChartCard>

        <ChartCard title="Activity" subtitle="Tracked actions, last 21 days">
          {hasActivity ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={series} margin={{ left: 0, right: 8, top: 6, bottom: 0 }}>
                <defs>
                  <linearGradient id="actFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={chart.green} stopOpacity={0.35} />
                    <stop offset="100%" stopColor={chart.green} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke={chart.grid} />
                <XAxis dataKey="label" tick={{ fill: chart.axis, fontFamily: mono, fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={28} />
                <YAxis hide />
                <Tooltip cursor={{ stroke: chart.green, strokeOpacity: 0.3 }} {...tooltipStyle} />
                <Area dataKey="count" stroke={chart.green} strokeWidth={2} fill="url(#actFill)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : <EmptyChart label="No activity in the last 21 days. Every move you make — outreach, follow-ups, notes — shows up here." />}
        </ChartCard>

        <ChartCard title="Status mix" subtitle="Where professors stand" right={hasContacts ? <span className="tabular-nums" style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-soft)' }}>{contacts.length} total</span> : undefined}>
          {statusMix.length > 0 ? (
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
                {statusMix.map(d => (
                  <div key={d.status} style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: mono, fontSize: 11.5, color: 'var(--ink-soft)' }}>
                    <span style={{ width: 9, height: 9, borderRadius: 3, background: statusColor[d.status] ?? chart.green, flexShrink: 0 }} />
                    <span style={{ flex: 1 }}>{d.status}</span>
                    <span className="tabular-nums" style={{ color: 'var(--ink)' }}>{d.count}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : <EmptyChart label="Track a professor and set their status to see how your pipeline is distributed." cta="Find faculty" href="/faculty" />}
        </ChartCard>

        <ChartCard title="Fit distribution" subtitle="Professors by fit to your profile">
          {hasContacts ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={fit} margin={{ left: 0, right: 8, top: 6, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={chart.grid} />
                <XAxis dataKey="level" tick={{ fill: chart.inkSoft, fontFamily: mono, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis hide />
                <Tooltip cursor={{ fill: 'rgba(47,224,138,0.06)' }} {...tooltipStyle} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} barSize={46}>
                  {fit.map((d, i) => <Cell key={d.level} fill={greenRamp3[i] ?? chart.green} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <EmptyChart label="Fit scoring compares your profile against each professor's research once you add one." cta="Find faculty" href="/faculty" />}
        </ChartCard>
      </div>

      {/* Needs action + recent activity */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
        <div id="next">
          <Card style={{ padding: 0 }}>
            <div style={{ padding: '16px 18px 10px' }}>
              <div style={{ fontFamily: grotesk, fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>Needs action</div>
              <div style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-soft)', marginTop: 2 }}>Ranked by urgency</div>
            </div>
            {doNext.length === 0 && <div style={{ padding: '8px 18px 18px', fontFamily: mono, fontSize: 12.5, color: 'var(--ink-muted)' }}>All clear — nothing needs you right now.</div>}
            {doNext.map((i, idx) => {
              const cfg = ACTION_CFG[i.action ?? '']
              return (
                <button key={i.kind + i.id} onClick={() => router.push(cfg?.href(i.kind) ?? '/dashboard')} style={{ width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 12, padding: '11px 18px', background: 'transparent', border: 'none', borderTop: '1px solid var(--line)', cursor: 'pointer' }}>
                  <span style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-muted)', width: 14 }}>{idx + 1}</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: cfg?.color, fontFamily: mono, fontSize: 11, fontWeight: 600, width: 96, flexShrink: 0 }}>{cfg && <Icon name={cfg.icon} size={13} />} {cfg?.label}</span>
                  <span style={{ color: 'var(--ink)', fontSize: 13, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{i.name}{i.subtitle ? <span style={{ color: 'var(--ink-muted)' }}> · {i.subtitle}</span> : null}</span>
                  <span style={{ fontFamily: mono, fontSize: 11, color: 'var(--gold)', flexShrink: 0 }}>{i.reason}</span>
                </button>
              )
            })}
          </Card>
        </div>

        <Card style={{ padding: 0 }}>
          <div style={{ padding: '16px 18px 10px' }}>
            <div style={{ fontFamily: grotesk, fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>Recent activity</div>
            <div style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-soft)', marginTop: 2 }}>Your latest moves</div>
          </div>
          {recent.length === 0 && <div style={{ padding: '8px 18px 18px', fontFamily: mono, fontSize: 12.5, color: 'var(--ink-muted)' }}>No activity logged yet.</div>}
          {recent.map((e, idx) => (
            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '9px 18px', borderTop: '1px solid var(--line)' }}>
              <span style={{ color: getEventColor(e.type), display: 'inline-flex', width: 16, justifyContent: 'center', flexShrink: 0 }}><Icon name={getEventIconName(e.type) as IconName} size={14} /></span>
              <span style={{ color: 'var(--ink)', fontSize: 12.5, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{describeEvent(e)}</span>
              <span style={{ fontFamily: mono, fontSize: 10.5, color: 'var(--ink-muted)', flexShrink: 0 }}>{fmtLogTime(e.ts)}</span>
            </div>
          ))}
        </Card>
      </div>
    </div>
  )
}
