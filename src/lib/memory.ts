// A persistent, retrievable "user memory" that feeds every AI feature, so drafts,
// chat, and advice use the user's REAL profile + history — not a one-shot prompt.
//
// Two tiers:
//  1. Derived memory — computed fresh from the user's own data (profile, tracked
//     professors + outcomes, saved papers, co-op applications). Never persisted.
//  2. Curated memory — explicit "remember this" facts the user adds. Persisted in
//     localStorage (MEMORY_KEY), private to the browser; only ever leaves the device
//     as grounding for the signed-in user's own AI calls.
//
// Retrieval is lexical (token overlap) for now — instant, no model load, and honest
// for a personal set of a few dozen items. Ranking is isolated in rankMemory() so a
// vector backend (the app already ships local embeddings in embed.ts) can drop in
// later without touching any caller.

import type { UserProfile, Contact, CoopJob } from './types'

export type MemoryKind =
  | 'fact' | 'preference' | 'skill' | 'project' | 'win' | 'outreach' | 'paper' | 'coop'
export type MemorySource = 'profile' | 'history' | 'paper' | 'user'

export interface MemoryItem {
  id: string
  kind: MemoryKind
  text: string
  source: MemorySource
  pinned?: boolean
  ts?: string
}

export const MEMORY_KEY = 'traceop-memory-v1'
// Existing stores this memory reads from (kept in sync with storage.ts / coopStorage.ts / researchBrief.ts).
const STATE_KEY = 'veleye-state-v1'
const COOP_KEY = 'veleye-coop-v1'
const PAPERS_KEY = 'traceop-papers-v1'

const isBrowser = () => typeof window !== 'undefined'

function clip(s: string, n: number): string {
  const t = (s || '').replace(/\s+/g, ' ').trim()
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t
}

// ── Curated memory (persisted, user-owned) ───────────────────────────────────

export function getCuratedMemory(): MemoryItem[] {
  if (!isBrowser()) return []
  try {
    const raw = window.localStorage.getItem(MEMORY_KEY)
    if (!raw) return []
    const arr = JSON.parse(raw)
    return Array.isArray(arr) ? arr.filter((x: unknown): x is MemoryItem => !!x && typeof (x as MemoryItem).text === 'string') : []
  } catch {
    return []
  }
}

export function saveCuratedMemory(items: MemoryItem[]): void {
  if (!isBrowser()) return
  try { window.localStorage.setItem(MEMORY_KEY, JSON.stringify(items)) } catch { /* quota / disabled — best effort */ }
}

export function addCuratedMemory(text: string, kind: MemoryKind = 'fact'): MemoryItem[] {
  const t = text.trim()
  const items = getCuratedMemory()
  if (!t) return items
  const item: MemoryItem = {
    id: `m_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    kind, text: t, source: 'user', ts: new Date().toISOString(),
  }
  const next = [item, ...items]
  saveCuratedMemory(next)
  return next
}

export function removeCuratedMemory(id: string): MemoryItem[] {
  const next = getCuratedMemory().filter(i => i.id !== id)
  saveCuratedMemory(next)
  return next
}

export function togglePinMemory(id: string): MemoryItem[] {
  const next = getCuratedMemory().map(i => (i.id === id ? { ...i, pinned: !i.pinned } : i))
  saveCuratedMemory(next)
  return next
}

// ── Derived memory (computed from the user's real data) ──────────────────────

interface PaperLike { title?: string; brief?: { tldr?: string } }

export interface MemorySources {
  profile?: UserProfile | null
  contacts?: Contact[]
  coop?: CoopJob[]
  papers?: PaperLike[]
}

export function deriveMemoryItems(src: MemorySources): MemoryItem[] {
  const items: MemoryItem[] = []
  const push = (kind: MemoryKind, text: string, source: MemorySource = 'profile') => {
    const t = clip(text, 320)
    if (t) items.push({ id: `d_${kind}_${items.length}`, kind, text: t, source })
  }

  const p = src.profile
  if (p) {
    if (p.program) push('fact', `Program: ${p.program}`)
    if (p.skills) push('skill', `Skills: ${p.skills}`)
    if (p.researchInterests) push('fact', `Research interests: ${p.researchInterests}`)
    if (p.coursework) push('fact', `Coursework: ${p.coursework}`)
    if (p.resumeHighlights) push('project', `Experience & projects: ${p.resumeHighlights}`)
    if (p.githubUrl) push('fact', `GitHub: ${p.githubUrl}`)
    if (p.extraContext) push('fact', `Context: ${p.extraContext}`) // eligibility, gaps, etc.
  }

  const contacts = src.contacts ?? []
  for (const c of contacts.filter(c => c.name && (c.status === 'Responded' || c.status === 'Interview' || c.status === 'Offer'))) {
    push('win', `Prof ${c.name}${c.area ? ` (${c.area})` : ''} — ${c.status.toLowerCase()}`, 'history')
  }
  for (const c of contacts.filter(c => c.name && (c.status === 'Emailed' || c.status === 'Followed up')).slice(0, 6)) {
    push('outreach', `Reached out to Prof ${c.name}${c.area ? ` (${c.area})` : ''} — awaiting reply`, 'history')
  }
  const areas = Array.from(new Set(contacts.map(c => (c.area || '').trim()).filter(Boolean))).slice(0, 6)
  if (areas.length) push('fact', `Tracking faculty in: ${areas.join(', ')}`, 'history')

  for (const pp of (src.papers ?? []).slice(0, 8)) {
    const title = (pp.title || '').trim()
    if (!title) continue
    const tldr = clip(pp.brief?.tldr || '', 120)
    push('paper', `Studied paper "${clip(title, 100)}"${tldr ? ` — ${tldr}` : ''}`, 'paper')
  }

  for (const j of (src.coop ?? []).filter(j => j.title && (j.status === 'Applied' || j.status === 'Interview' || j.status === 'Offer')).slice(0, 6)) {
    push('coop', `${j.status} to ${clip(j.title, 60)}${j.company ? ` at ${j.company}` : ''}`, 'history')
  }

  return items
}

// ── Retrieval (lexical; swap for vectors later without touching callers) ──────

const STOP = new Set(['the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'on', 'for', 'with', 'at', 'by', 'is', 'are', 'be', 'as', 'it', 'this', 'that', 'your', 'you', 'my', 'me', 'we', 'our', 'from', 'how', 'what', 'about'])

function tokens(s: string): string[] {
  return (s.toLowerCase().match(/[a-z0-9+#.]+/g) ?? []).filter(t => t.length > 2 && !STOP.has(t))
}

export function rankMemory(query: string, items: MemoryItem[], k = 8): MemoryItem[] {
  const q = new Set(tokens(query))
  const scored = items.map(it => {
    let score = 0
    if (q.size) {
      const uniq = new Set(tokens(it.text))
      let overlap = 0
      for (const t of uniq) if (q.has(t)) overlap++
      score = overlap / Math.sqrt(uniq.size || 1)
    }
    // Base salience: identity, skills, and wins are almost always worth carrying.
    if (it.kind === 'skill' || it.kind === 'win') score += 0.15
    if (it.source === 'profile' && /context|program|skills/i.test(it.text)) score += 0.1
    if (it.pinned) score += 100
    return { it, score }
  })
  scored.sort((a, b) => b.score - a.score)
  const picked = scored.filter(s => s.it.pinned || s.score > 0).slice(0, k).map(s => s.it)
  if (picked.length) return picked
  // Query matched nothing — fall back to the core identity facts + any wins.
  return items.filter(i => i.pinned || i.kind === 'skill' || i.kind === 'fact' || i.kind === 'win').slice(0, k)
}

// ── Prompt rendering ─────────────────────────────────────────────────────────

const KIND_LABEL: Record<MemoryKind, string> = {
  fact: 'you', preference: 'pref', skill: 'skills', project: 'work',
  win: 'win', outreach: 'outreach', paper: 'reading', coop: 'co-op',
}

export function renderMemoryBlock(items: MemoryItem[]): string {
  if (!items.length) return ''
  const lines = items.map(i => `- (${KIND_LABEL[i.kind] ?? 'you'}) ${i.text}`)
  return `PERSONAL MEMORY — real facts about this user, drawn from their profile, activity, and saved notes. Use them to personalize; do NOT fabricate anything beyond them:\n${lines.join('\n')}`
}

function readJson<T>(key: string): T | null {
  if (!isBrowser()) return null
  try { const raw = window.localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : null } catch { return null }
}

/** Client-only: read every store, build + rank memory for `query`, return a prompt block ('' if empty). */
export function loadUserMemoryBlock(query: string, k = 8): string {
  if (!isBrowser()) return ''
  const state = readJson<{ contacts?: Contact[]; profile?: UserProfile }>(STATE_KEY)
  const coop = readJson<CoopJob[]>(COOP_KEY) ?? []
  const papers = readJson<PaperLike[]>(PAPERS_KEY) ?? []
  const derived = deriveMemoryItems({ profile: state?.profile ?? null, contacts: state?.contacts ?? [], coop, papers })
  const ranked = rankMemory(query, [...getCuratedMemory(), ...derived], k)
  return renderMemoryBlock(ranked)
}

/** Client-only: derived + curated items for the management UI (unranked, grouped by caller). */
export function loadAllMemory(): { curated: MemoryItem[]; derived: MemoryItem[] } {
  if (!isBrowser()) return { curated: [], derived: [] }
  const state = readJson<{ contacts?: Contact[]; profile?: UserProfile }>(STATE_KEY)
  const coop = readJson<CoopJob[]>(COOP_KEY) ?? []
  const papers = readJson<PaperLike[]>(PAPERS_KEY) ?? []
  return {
    curated: getCuratedMemory(),
    derived: deriveMemoryItems({ profile: state?.profile ?? null, contacts: state?.contacts ?? [], coop, papers }),
  }
}
