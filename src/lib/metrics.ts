// Pure metric computations for the Overview dashboard, derived from the data the
// app already stores (contacts, co-op jobs, activity log). No side effects — unit-testable.

import type { Contact, ContactStatus, CoopJob, CoopStatus, LogEntry, UserProfile } from './types'
import { needsFollowUp, needsFollowUpJob, daysSinceEmailed, daysSinceApplied } from './utils'
import { computeFitScore } from './fitScore'
import { roleCategory } from './roleCategory'
import { companyTier } from './companyTier'

const OUTREACH: ContactStatus[] = ['Emailed', 'Followed up', 'Responded', 'Interview', 'Offer', 'Declined']
const ENGAGED: ContactStatus[] = ['Responded', 'Interview', 'Offer']

export interface Kpis {
  professors: number
  outreachSent: number
  responded: number
  responseRate: number // percent
  interviews: number
  offers: number
  coopApps: number
  followUpsDue: number
}

export function computeKpis(contacts: Contact[], coop: CoopJob[], threshold = 7): Kpis {
  const outreachSent = contacts.filter(c => OUTREACH.includes(c.status)).length
  const responded = contacts.filter(c => ENGAGED.includes(c.status)).length
  return {
    professors: contacts.length,
    outreachSent,
    responded,
    responseRate: outreachSent ? Math.round((responded / outreachSent) * 100) : 0,
    interviews: contacts.filter(c => c.status === 'Interview' || c.status === 'Offer').length,
    offers: contacts.filter(c => c.status === 'Offer').length,
    coopApps: coop.length,
    followUpsDue: contacts.filter(c => needsFollowUp(c, threshold)).length,
  }
}

/** Cumulative-reach funnel: each later stage is a subset of the earlier one. */
export function pipelineFunnel(contacts: Contact[]): { stage: string; count: number }[] {
  const stages: { stage: string; statuses: ContactStatus[] }[] = [
    { stage: 'Contacted', statuses: OUTREACH },
    { stage: 'Responded', statuses: ENGAGED },
    { stage: 'Interview', statuses: ['Interview', 'Offer'] },
    { stage: 'Offer', statuses: ['Offer'] },
  ]
  return stages.map(s => ({ stage: s.stage, count: contacts.filter(c => s.statuses.includes(c.status)).length }))
}

export function statusDistribution(contacts: Contact[]): { status: ContactStatus; count: number }[] {
  const order: ContactStatus[] = ['Not contacted', 'Emailed', 'Followed up', 'Responded', 'Interview', 'Offer', 'Declined']
  return order
    .map(s => ({ status: s, count: contacts.filter(c => c.status === s).length }))
    .filter(d => d.count > 0)
}

/** Daily activity counts from the log for the last `days` days (oldest → newest). */
export function activitySeries(logs: LogEntry[], days = 14): { date: string; label: string; count: number }[] {
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const byDay = new Map<string, number>()
  for (const l of logs) {
    const d = new Date(l.ts); d.setHours(0, 0, 0, 0)
    const key = d.toISOString().slice(0, 10)
    byDay.set(key, (byDay.get(key) ?? 0) + 1)
  }
  const out: { date: string; label: string; count: number }[] = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today); d.setDate(d.getDate() - i)
    const key = d.toISOString().slice(0, 10)
    out.push({ date: key, label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), count: byDay.get(key) ?? 0 })
  }
  return out
}

export function fitDistribution(contacts: Contact[], profile: UserProfile): { level: string; count: number }[] {
  const counts = { Strong: 0, Moderate: 0, Weak: 0 }
  for (const c of contacts) {
    const f = computeFitScore(c, profile)
    if (f.level === 'strong') counts.Strong++
    else if (f.level === 'moderate') counts.Moderate++
    else if (f.level === 'weak') counts.Weak++
  }
  return [
    { level: 'Strong', count: counts.Strong },
    { level: 'Moderate', count: counts.Moderate },
    { level: 'Weak', count: counts.Weak },
  ]
}

export function coopByStatus(coop: CoopJob[]): { status: CoopStatus; count: number }[] {
  const order: CoopStatus[] = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected']
  return order
    .map(s => ({ status: s, count: coop.filter(j => j.status === s).length }))
    .filter(d => d.count > 0)
}

// ── Search Story metrics ─────────────────────────────────────

/** Momentum: tracked actions this week vs last week. */
export function momentum(logs: LogEntry[]): { thisWeek: number; lastWeek: number; trend: 'up' | 'down' | 'flat' } {
  const now = Date.now(); const wk = 7 * 86400000
  const thisWeek = logs.filter(l => now - new Date(l.ts).getTime() < wk).length
  const lastWeek = logs.filter(l => { const a = now - new Date(l.ts).getTime(); return a >= wk && a < 2 * wk }).length
  return { thisWeek, lastWeek, trend: thisWeek > lastWeek ? 'up' : thisWeek < lastWeek ? 'down' : 'flat' }
}

/** GitHub-style contribution grid: `weeks` columns aligned to weekday rows (Sun..Sat). */
export function activityHeatmap(logs: LogEntry[], weeks = 13): { weeks: { date: string; count: number }[][]; max: number } {
  const byDay = new Map<string, number>()
  for (const l of logs) { const d = new Date(l.ts); d.setHours(0, 0, 0, 0); const k = d.toISOString().slice(0, 10); byDay.set(k, (byDay.get(k) ?? 0) + 1) }
  const end = new Date(); end.setHours(0, 0, 0, 0)
  // Walk back to the Sunday that starts the window.
  const start = new Date(end); start.setDate(start.getDate() - (weeks * 7 - 1)); start.setDate(start.getDate() - start.getDay())
  const cols: { date: string; count: number }[][] = []
  let max = 0
  const cur = new Date(start)
  while (cur <= end) {
    const col: { date: string; count: number }[] = []
    for (let d = 0; d < 7; d++) {
      const k = cur.toISOString().slice(0, 10)
      const count = cur <= end ? (byDay.get(k) ?? 0) : -1 // -1 = future placeholder
      if (count > max) max = count
      col.push({ date: k, count })
      cur.setDate(cur.getDate() + 1)
    }
    cols.push(col)
  }
  return { weeks: cols, max }
}

/** Pipeline as a flow: nodes + weighted links (contacted splits into replied/silent/declined, etc.). */
export function pipelineFlow(contacts: Contact[]): { nodes: { name: string }[]; links: { source: number; target: number; value: number }[] } {
  const has = (arr: ContactStatus[]) => contacts.filter(c => arr.includes(c.status)).length
  const contacted = has(OUTREACH)
  const replied = has(ENGAGED)
  const silent = has(['Emailed', 'Followed up'])
  const declined = has(['Declined'])
  const interview = has(['Interview', 'Offer'])
  const offer = has(['Offer'])
  const nodes = [{ name: 'Contacted' }, { name: 'Replied' }, { name: 'Silent' }, { name: 'Declined' }, { name: 'Interview' }, { name: 'Offer' }]
  const links = [
    { source: 0, target: 1, value: replied },
    { source: 0, target: 2, value: silent },
    { source: 0, target: 3, value: declined },
    { source: 1, target: 4, value: interview },
    { source: 4, target: 5, value: offer },
  ].filter(l => l.value > 0)
  return { nodes, links, contacted } as { nodes: { name: string }[]; links: { source: number; target: number; value: number }[] } & { contacted: number }
}

// ── Command Center model ─────────────────────────────────────
// One unified "activity + status" view over professors AND co-op jobs, so the
// dashboard can show what you did and where it stands, with follow-ups auto-flagged.

export type DashLane = 'action' | 'flight' | 'closed'
export type DashAction = 'follow-up' | 'assess' | 'prep' | null

export interface DashItem {
  id: string
  kind: 'faculty' | 'job'
  name: string
  subtitle: string
  chips: string[]
  status: string
  statusColor: string
  lane: DashLane
  action: DashAction
  reason: string
  ageDays: number | null
  urgency: number
}

const STATUS_COLOR: Record<string, string> = {
  'Not contacted': 'var(--ink-muted)',
  'Emailed': '#38BDF8',
  'Followed up': '#FBBF24',
  'Responded': '#A78BFA',
  'Interview': '#2DD4BF',
  'Offer': '#4ADE80',
  'Declined': '#F87171',
  'Saved': 'var(--ink-soft)',
  'Applied': '#38BDF8',
  'Rejected': '#F87171',
}

function firstKeyword(...vals: string[]): string {
  for (const v of vals) {
    const t = (v || '').split(/[,;]/)[0]?.trim()
    if (t) return t
  }
  return 'General'
}

/** Build the unified dashboard item list from professors + co-op jobs. */
export function buildDashItems(contacts: Contact[], coop: CoopJob[], threshold = 7): DashItem[] {
  const items: DashItem[] = []

  for (const c of contacts) {
    const fu = needsFollowUp(c, threshold)
    const age = daysSinceEmailed(c)
    let lane: DashLane = 'flight'
    let action: DashAction = null
    let reason = ''
    let urgency = 0
    if (c.status === 'Offer' || c.status === 'Declined') {
      lane = 'closed'
    } else if (fu) {
      lane = 'action'; action = 'follow-up'; reason = age != null ? `silent ${age}d` : 'follow up'; urgency = 1000 + (age ?? 0)
    } else if (c.status === 'Interview') {
      lane = 'action'; action = 'prep'; reason = 'prep interview'; urgency = 500
    }
    items.push({
      id: c.id, kind: 'faculty', name: c.name || 'Unnamed professor',
      subtitle: [c.dept, c.area].filter(Boolean).join(' · '),
      chips: [firstKeyword(c.topicKeywords, c.area), 'Faculty'],
      status: c.status, statusColor: STATUS_COLOR[c.status] ?? 'var(--ink-soft)',
      lane, action, reason, ageDays: age, urgency,
    })
  }

  for (const j of coop) {
    const fu = needsFollowUpJob(j, threshold)
    const unassessed = !j.assessment && !!j.jobDescription
    const age = daysSinceApplied(j)
    let lane: DashLane = 'flight'
    let action: DashAction = null
    let reason = ''
    let urgency = 0
    if (j.status === 'Offer' || j.status === 'Rejected') {
      lane = 'closed'
    } else if (fu) {
      lane = 'action'; action = 'follow-up'; reason = age != null ? `quiet ${age}d` : 'follow up'; urgency = 1000 + (age ?? 0)
    } else if (unassessed) {
      lane = 'action'; action = 'assess'; reason = 'no assessment'; urgency = 400
    }
    items.push({
      id: j.id, kind: 'job', name: j.title || 'Untitled role',
      subtitle: j.company || '',
      chips: [roleCategory(j.title, j.requiredSkills), companyTier(j.company)],
      status: j.status, statusColor: STATUS_COLOR[j.status] ?? 'var(--ink-soft)',
      lane, action, reason, ageDays: age, urgency,
    })
  }

  return items
}

/** The ranked "Do Next" queue: only items needing action, most urgent first. */
export function triageQueue(items: DashItem[]): DashItem[] {
  return items.filter(i => i.lane === 'action').sort((a, b) => b.urgency - a.urgency)
}

/** Group items into the three Command Center lanes. */
export function groupLanes(items: DashItem[]): Record<DashLane, DashItem[]> {
  return {
    action: items.filter(i => i.lane === 'action'),
    flight: items.filter(i => i.lane === 'flight'),
    closed: items.filter(i => i.lane === 'closed'),
  }
}
