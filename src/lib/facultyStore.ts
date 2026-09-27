// Server-only helpers for the global faculty_directory cache (Supabase), built by
// scripts/scrape-neu-faculty.mjs and read by /api/faculty/list. Never import into a
// client component — getServiceSupabase() throws in the browser.

import type { FacultyDirectoryEntry } from './types'
import { getServiceSupabase } from './supabase'

export function isFacultyDbConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function entryToRow(e: FacultyDirectoryEntry): Record<string, any> {
  return {
    name: e.name, dept: e.dept, college: e.college, title: e.title,
    email: e.email || null, email_verified: !!e.emailVerified, faculty_page: e.facultyPage,
    research_summary: e.researchSummary || null, hiring_status: e.hiringStatus || 'unknown', hiring_note: e.hiringNote || null,
    papers: e.papers ?? [], collaborators: e.collaborators || null, citations: e.citations ?? null,
    topics: e.topics || null, grants: e.grants ?? [], linkedin_url: e.linkedinUrl || null,
    scholar_url: e.scholarUrl || null, github_url: e.githubUrl || null, lab_name: e.labName || null,
    lab_website: e.labWebsite || null, openalex_id: e.openAlexId || null, source: e.source || null,
    scraped_at: e.scrapedAt || new Date().toISOString(),
  }
}

// Some scraped source fields (notably Bouvé/Law person_role and person_email) arrive
// wrapped in HTML (e.g. a <a href="mailto:…"> anchor). Strip tags + common entities
// so cards never render raw markup and tracked emails stay clean for outreach.
function stripHtml(s: string): string {
  return (s || '')
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&#8217;|&#039;|&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function rowToEntry(r: any): FacultyDirectoryEntry {
  return {
    id: r.id, name: r.name, dept: r.dept ?? '', college: r.college ?? '', title: stripHtml(r.title ?? ''),
    email: stripHtml(r.email ?? ''), emailVerified: !!r.email_verified, facultyPage: r.faculty_page,
    researchSummary: r.research_summary ?? '', hiringStatus: r.hiring_status ?? 'unknown', hiringNote: r.hiring_note ?? '',
    papers: r.papers ?? [], collaborators: r.collaborators ?? '', citations: r.citations ?? undefined,
    topics: r.topics ?? '', grants: r.grants ?? [], linkedinUrl: r.linkedin_url ?? '',
    scholarUrl: r.scholar_url ?? '', githubUrl: r.github_url ?? '', labName: r.lab_name ?? '',
    labWebsite: r.lab_website ?? '', openAlexId: r.openalex_id ?? '', source: r.source ?? '', scrapedAt: r.scraped_at,
  }
}

/** Upsert directory rows (conflict on faculty_page). */
export async function upsertFaculty(entries: FacultyDirectoryEntry[]): Promise<{ upserted: number; error: string | null }> {
  if (!entries.length) return { upserted: 0, error: null }
  const sb = getServiceSupabase()
  const rows = entries.map(entryToRow)
  const { error } = await sb.from('faculty_directory').upsert(rows, { onConflict: 'faculty_page', ignoreDuplicates: false })
  return { upserted: error ? 0 : rows.length, error: error?.message ?? null }
}

export interface FacultyQuery { college?: string; dept?: string; q?: string; limit?: number }

/** Read the directory, alphabetical by name. Paginates past PostgREST's 1000-row
 *  cap so the full multi-college directory (2600+ faculty) loads. */
export async function queryFaculty(q: FacultyQuery = {}): Promise<FacultyDirectoryEntry[]> {
  const sb = getServiceSupabase()
  const cap = q.limit ?? 4000
  const pageSize = 1000
  const out: FacultyDirectoryEntry[] = []
  for (let from = 0; from < cap; from += pageSize) {
    let sel = sb.from('faculty_directory').select('*').order('name', { ascending: true })
      .range(from, Math.min(from + pageSize, cap) - 1)
    if (q.college && q.college !== 'any') sel = sel.eq('college', q.college)
    if (q.dept) sel = sel.ilike('dept', `%${q.dept}%`)
    if (q.q) sel = sel.or(`name.ilike.%${q.q}%,dept.ilike.%${q.q}%,title.ilike.%${q.q}%`)
    const { data, error } = await sel
    if (error) throw new Error(error.message)
    const rows = data ?? []
    out.push(...rows.map(rowToEntry))
    if (rows.length < pageSize) break
  }
  return out
}
