'use client'

import type { LogEntry, LogEventType } from './types'
import { pushLog, pushLogs, pullLogs, clearLogsRemote } from './sync'

const LOG_KEY = 'veleye-logs-v1'
const MAX_LOGS = 500

export function appendLog(entry: Omit<LogEntry, 'ts'>): void {
  const full: LogEntry = { ...entry, ts: new Date().toISOString() }
  try {
    const logs = getLogs(MAX_LOGS)
    logs.unshift(full)
    if (logs.length > MAX_LOGS) logs.splice(MAX_LOGS)
    localStorage.setItem(LOG_KEY, JSON.stringify(logs))
  } catch {}
  // Mirror to the account (no-op when signed out / unconfigured).
  void pushLog(full)
}

/**
 * Reconcile the browser log cache with the account log. Pulls the account's
 * entries, unions them with local (deduped by ts+type), writes the merged set
 * back to localStorage, and, if local had entries the account lacked, uploads
 * them once. Returns the merged list. No-op (returns local) when signed out.
 */
export async function mergeLogsFromDb(): Promise<LogEntry[]> {
  const local = getLogs(MAX_LOGS)
  const remote = await pullLogs(MAX_LOGS)
  if (!remote) return local
  const remoteKeys = new Set(remote.map(e => `${e.ts}|${e.type}`))
  const localOnly = local.filter(e => !remoteKeys.has(`${e.ts}|${e.type}`))
  if (localOnly.length) void pushLogs(localOnly)

  const seen = new Set<string>()
  const merged: LogEntry[] = []
  for (const e of [...remote, ...local]) {
    const key = `${e.ts}|${e.type}`
    if (seen.has(key)) continue
    seen.add(key)
    merged.push(e)
  }
  merged.sort((a, b) => (a.ts < b.ts ? 1 : -1))
  if (merged.length > MAX_LOGS) merged.splice(MAX_LOGS)
  try { localStorage.setItem(LOG_KEY, JSON.stringify(merged)) } catch {}
  return merged
}

export function getLogs(limit = 200): LogEntry[] {
  try {
    const raw = localStorage.getItem(LOG_KEY)
    if (!raw) return []
    return (JSON.parse(raw) as LogEntry[]).slice(0, limit)
  } catch {
    return []
  }
}

export function clearLogs(): void {
  try { localStorage.removeItem(LOG_KEY) } catch {}
  void clearLogsRemote()
}

const EVENT_ICONS: Record<LogEventType, string> = {
  task_done: '✓',
  task_undone: '○',
  contact_added: '+',
  contact_deleted: '−',
  contact_status_changed: '→',
  note_saved: '✎',
  ai_generated: '✦',
  profile_saved: '◉',
  tracker_reset: '↺',
  session_start: '▶',
  contact_merged: '⇄',
  coop_added: '＋',
  coop_status_changed: '→',
}

const EVENT_COLORS: Record<LogEventType, string> = {
  task_done: 'var(--done)',
  task_undone: 'var(--ink-soft)',
  contact_added: 'var(--accent)',
  contact_deleted: 'var(--danger)',
  contact_status_changed: 'var(--accent)',
  note_saved: 'var(--ink-soft)',
  ai_generated: 'var(--accent)',
  profile_saved: 'var(--ink-soft)',
  tracker_reset: 'var(--danger)',
  session_start: 'var(--done)',
  contact_merged: 'var(--accent)',
  coop_added: 'var(--accent)',
  coop_status_changed: 'var(--accent)',
}

export function describeEvent(entry: LogEntry): string {
  switch (entry.type) {
    case 'task_done':      return `Day ${entry.day} — Task completed: ${truncate(entry.task ?? '', 60)}`
    case 'task_undone':    return `Day ${entry.day} — Task unchecked: ${truncate(entry.task ?? '', 60)}`
    case 'contact_added':  return 'New professor added'
    case 'contact_deleted':return `Professor removed: ${entry.contact ?? 'unnamed'}`
    case 'contact_status_changed': return `${entry.contact ?? 'Contact'}: ${entry.from} → ${entry.to}`
    case 'note_saved':     return `Day ${entry.day} notes saved`
    case 'ai_generated':   return `${modeLabel(entry.mode)} generated${entry.contact ? ` — ${entry.contact}` : ''}`
    case 'profile_saved':  return 'Profile updated'
    case 'tracker_reset':  return 'Tracker reset — all data cleared'
    case 'session_start':  return 'Session started'
    case 'contact_merged': return `Merged duplicate: ${entry.contact ?? 'unnamed'}`
    case 'coop_added':      return `Co-op job added${entry.contact ? ` — ${entry.contact}` : ''}`
    case 'coop_status_changed': return `${entry.contact ?? 'Co-op job'}: ${entry.from} → ${entry.to}`
    default:               return entry.type
  }
}

export function getEventIcon(type: LogEventType) { return EVENT_ICONS[type] ?? '·' }
export function getEventColor(type: LogEventType) { return EVENT_COLORS[type] ?? 'var(--ink-soft)' }

/** Drawn-icon name (see components/Icon) for an event type — replaces the glyphs above in views that use the SVG icon system. */
const EVENT_ICON_NAMES: Record<LogEventType, string> = {
  task_done: 'check',
  task_undone: 'circle',
  contact_added: 'user-plus',
  contact_deleted: 'user-minus',
  contact_status_changed: 'arrow-right',
  note_saved: 'pencil',
  ai_generated: 'sparkle',
  profile_saved: 'user',
  tracker_reset: 'refresh',
  session_start: 'play',
  contact_merged: 'merge',
  coop_added: 'briefcase',
  coop_status_changed: 'arrow-right',
}
export function getEventIconName(type: LogEventType): string { return EVENT_ICON_NAMES[type] ?? 'circle' }

function truncate(s: string, len: number) {
  return s.length > len ? s.slice(0, len) + '…' : s
}

function modeLabel(mode?: string) {
  const map: Record<string, string> = {
    research: 'Research brief', email: 'Email draft', pitch: 'Pitch angle',
    interview: 'Interview prep', coach: 'Task coaching', resume: 'Resume advice',
    followup: 'Follow-up draft', ask: 'Professor Q&A',
  }
  return map[mode ?? ''] ?? 'AI response'
}

export function fmtLogTime(ts: string): string {
  return new Date(ts).toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}
