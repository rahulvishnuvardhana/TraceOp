'use client'

// Background sync between the browser (localStorage, the fast synchronous cache)
// and Supabase (the per-user source of truth). Everything here is defensive and
// fully gated: when Supabase is not configured or nobody is signed in, every
// function is a no-op that returns null/undefined, so the app behaves exactly as
// the local-only version did. A network failure never breaks the local session.

import { createClient } from './supabaseBrowser'
import type { Contact, CoopJob, LogEntry, UserProfile } from './types'

const configured = !!process.env.NEXT_PUBLIC_SUPABASE_URL

function sb() { return createClient() }

async function userId(): Promise<string | null> {
  if (!configured) return null
  try {
    const { data } = await sb().auth.getUser()
    return data.user?.id ?? null
  } catch { return null }
}

/** Whether a signed-in, Supabase-backed session is available right now. */
export async function syncUserId(): Promise<string | null> {
  return userId()
}

// ── Contacts ⇄ professors ─────────────────────────────────────────
export async function pullContacts(): Promise<Contact[] | null> {
  const uid = await userId(); if (!uid) return null
  try {
    const { data, error } = await sb().from('professors').select('data').eq('user_id', uid)
    if (error || !data) return null
    return data.map(r => (r as { data: Contact }).data).filter(c => c && typeof c === 'object')
  } catch { return null }
}

export async function pushContacts(contacts: Contact[]): Promise<void> {
  const uid = await userId(); if (!uid) return
  const client = sb()
  try {
    if (contacts.length) {
      const rows = contacts.map(c => ({
        user_id: uid, client_id: c.id,
        name: c.name || null, email: c.email || null, dept: c.dept || null, area: c.area || null,
        status: c.status || 'Not contacted', emailed_at: c.emailedAt || null, data: c,
      }))
      await client.from('professors').upsert(rows, { onConflict: 'user_id,client_id' })
    }
    // Delete rows the browser no longer has (compute the diff, then delete by id).
    const { data: existing } = await client.from('professors').select('client_id').eq('user_id', uid)
    const local = new Set(contacts.map(c => c.id))
    const stale = (existing ?? []).map(r => (r as { client_id: string }).client_id).filter(id => id && !local.has(id))
    if (stale.length) await client.from('professors').delete().eq('user_id', uid).in('client_id', stale)
  } catch { /* keep local; retry on next write */ }
}

// ── Co-op jobs ⇄ coop_jobs ────────────────────────────────────────
export async function pullCoop(): Promise<CoopJob[] | null> {
  const uid = await userId(); if (!uid) return null
  try {
    const { data, error } = await sb().from('coop_jobs').select('data').eq('user_id', uid).order('created_at', { ascending: false })
    if (error || !data) return null
    return data.map(r => (r as { data: CoopJob }).data).filter(j => j && typeof j === 'object')
  } catch { return null }
}

export async function pushCoop(jobs: CoopJob[]): Promise<void> {
  const uid = await userId(); if (!uid) return
  const client = sb()
  try {
    if (jobs.length) {
      const rows = jobs.map(j => ({
        user_id: uid, client_id: j.id,
        title: j.title || null, company: j.company || null, status: j.status || 'Saved',
        url: j.url || null, applied_at: j.appliedAt || null, data: j,
      }))
      await client.from('coop_jobs').upsert(rows, { onConflict: 'user_id,client_id' })
    }
    const { data: existing } = await client.from('coop_jobs').select('client_id').eq('user_id', uid)
    const local = new Set(jobs.map(j => j.id))
    const stale = (existing ?? []).map(r => (r as { client_id: string }).client_id).filter(id => id && !local.has(id))
    if (stale.length) await client.from('coop_jobs').delete().eq('user_id', uid).in('client_id', stale)
  } catch { /* keep local */ }
}

// ── Activity log ⇄ activity_log ───────────────────────────────────
export async function pullLogs(limit = 500): Promise<LogEntry[] | null> {
  const uid = await userId(); if (!uid) return null
  try {
    const { data, error } = await sb().from('activity_log').select('data').eq('user_id', uid).order('client_ts', { ascending: false }).limit(limit)
    if (error || !data) return null
    return data.map(r => (r as { data: LogEntry }).data).filter(e => e && typeof e === 'object')
  } catch { return null }
}

/** Insert one log entry. Deduped by (user_id, client_ts, type) so re-syncs are safe. */
export async function pushLog(entry: LogEntry): Promise<void> {
  const uid = await userId(); if (!uid) return
  try {
    await sb().from('activity_log').upsert(
      { user_id: uid, client_ts: entry.ts, type: entry.type, data: entry },
      { onConflict: 'user_id,client_ts,type', ignoreDuplicates: true },
    )
  } catch { /* keep local */ }
}

/** Bulk upload of local logs (one-time migration when the DB has none). */
export async function pushLogs(entries: LogEntry[]): Promise<void> {
  const uid = await userId(); if (!uid || !entries.length) return
  try {
    const rows = entries.map(e => ({ user_id: uid, client_ts: e.ts, type: e.type, data: e }))
    await sb().from('activity_log').upsert(rows, { onConflict: 'user_id,client_ts,type', ignoreDuplicates: true })
  } catch { /* keep local */ }
}

/** Delete every activity_log row for the signed-in user. */
export async function clearLogsRemote(): Promise<void> {
  const uid = await userId(); if (!uid) return
  try { await sb().from('activity_log').delete().eq('user_id', uid) } catch { /* keep local */ }
}

// ── Profile ⇄ profiles ────────────────────────────────────────────
interface ProfileRow {
  name: string | null; program: string | null; skills: string | null
  research_interests: string | null; coursework: string | null; github_url: string | null
  resume_highlights: string | null; extra_context: string | null; follow_up_threshold_days: number | null
}

function rowToProfile(row: ProfileRow, prev: UserProfile): UserProfile {
  return {
    ...prev,
    name: row.name ?? prev.name,
    program: row.program ?? prev.program,
    skills: row.skills ?? prev.skills,
    researchInterests: row.research_interests ?? prev.researchInterests,
    coursework: row.coursework ?? prev.coursework,
    githubUrl: row.github_url ?? prev.githubUrl,
    resumeHighlights: row.resume_highlights ?? prev.resumeHighlights,
    extraContext: row.extra_context ?? prev.extraContext,
    followUpThresholdDays: row.follow_up_threshold_days ?? prev.followUpThresholdDays,
  }
}

/** Pull the account profile and merge it onto the given local profile. */
export async function pullProfile(prev: UserProfile): Promise<UserProfile | null> {
  const uid = await userId(); if (!uid) return null
  try {
    const { data, error } = await sb().from('profiles')
      .select('name, program, skills, research_interests, coursework, github_url, resume_highlights, extra_context, follow_up_threshold_days')
      .eq('id', uid).single()
    if (error || !data) return null
    return rowToProfile(data as ProfileRow, prev)
  } catch { return null }
}

export async function pushProfile(p: UserProfile): Promise<void> {
  const uid = await userId(); if (!uid) return
  try {
    await sb().from('profiles').update({
      name: p.name || null,
      program: p.program || null,
      skills: p.skills || null,
      research_interests: p.researchInterests || null,
      coursework: p.coursework || null,
      github_url: p.githubUrl || null,
      resume_highlights: p.resumeHighlights || null,
      extra_context: p.extraContext || null,
      follow_up_threshold_days: p.followUpThresholdDays ?? 7,
    }).eq('id', uid)
  } catch { /* keep local */ }
}
