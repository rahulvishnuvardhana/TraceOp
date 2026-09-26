// The MASTER RESUME — the app's single most important artifact. One canonical,
// honest resume the user maintains once; every tailoring run derives from it and
// never invents beyond it. Kept in its own localStorage store (not on UserProfile)
// so a Supabase profile pull can't silently drop it.
//
// Seeded from the verified ground-truth profile so a first-run user already has a
// real, accurate master to edit rather than a blank box.

import { verifiedProfileText } from './verifiedProfile'

export const MASTER_RESUME_KEY = 'traceop-master-resume-v1'
export const MASTER_RESUME_MIN = 80 // chars — below this we treat it as "not set"

export interface MasterResume {
  text: string
  updatedAt: string
  source: 'seed' | 'edited' | 'upload'
}

const isBrowser = () => typeof window !== 'undefined'

/** A real, sectioned starting resume built from the verified ground truth. */
export function seedMasterResumeText(): string {
  return verifiedProfileText()
}

export function getMasterResume(): MasterResume | null {
  if (!isBrowser()) return null
  try {
    const raw = window.localStorage.getItem(MASTER_RESUME_KEY)
    if (!raw) return null
    const m = JSON.parse(raw)
    return m && typeof m.text === 'string' ? (m as MasterResume) : null
  } catch {
    return null
  }
}

export function getMasterResumeText(): string {
  return getMasterResume()?.text ?? ''
}

export function saveMasterResume(text: string, source: MasterResume['source'] = 'edited'): MasterResume {
  const m: MasterResume = { text: text.trim(), updatedAt: new Date().toISOString(), source }
  if (isBrowser()) {
    try { window.localStorage.setItem(MASTER_RESUME_KEY, JSON.stringify(m)) } catch { /* quota/disabled */ }
  }
  return m
}

/** Whether a usable master resume exists (gate for profile setup + tailoring). */
export function hasMasterResume(minLen = MASTER_RESUME_MIN): boolean {
  return getMasterResumeText().trim().length >= minLen
}

// ── Deterministic fit score: master resume vs a job description ───────────────
// Instant, honest keyword-coverage signal. The LLM assessment (api/resume-tailor)
// adds the requirement-by-requirement nuance; this gives a fast number + gap list.

const STOP = new Set([
  'and', 'or', 'the', 'a', 'an', 'of', 'for', 'in', 'on', 'with', 'to', 'is', 'are', 'be', 'as', 'at', 'by',
  'we', 'you', 'your', 'our', 'will', 'this', 'that', 'from', 'have', 'has', 'per', 'via', 'etc', 'able',
  'work', 'working', 'team', 'teams', 'role', 'roles', 'job', 'intern', 'internship', 'experience', 'years',
  'year', 'strong', 'ability', 'skills', 'knowledge', 'plus', 'preferred', 'required', 'requirements',
  'responsibilities', 'candidate', 'candidates', 'company', 'us', 'new', 'grad', 'summer', 'position',
  'including', 'across', 'using', 'used', 'help', 'build', 'building', 'develop', 'design', 'support',
])

// Multi-word tech phrases we want to catch as single keywords before tokenizing.
const PHRASES = [
  'machine learning', 'deep learning', 'reinforcement learning', 'natural language processing',
  'computer vision', 'data engineering', 'data science', 'data warehouse', 'time series',
  'large language models', 'distributed systems', 'rest api', 'rest apis', 'unit testing',
  'ci/cd', 'data structures', 'object oriented', 'version control',
]

const SYN: Record<string, string[]> = {
  ml: ['machine learning'], ai: ['artificial intelligence'], nlp: ['natural language processing'],
  cv: ['computer vision'], rl: ['reinforcement learning'], dl: ['deep learning'],
  llm: ['large language models', 'llms'], js: ['javascript'], py: ['python'],
  postgres: ['postgresql'], k8s: ['kubernetes'], tf: ['tensorflow'],
}

function normalize(s: string): string {
  return ` ${s.toLowerCase().replace(/[^a-z0-9+#./ ]+/g, ' ')} `
}

function keywordsOf(text: string): Set<string> {
  const norm = normalize(text)
  const found = new Set<string>()
  for (const p of PHRASES) if (norm.includes(` ${p} `)) found.add(p)
  for (const w of norm.split(/\s+/)) {
    const t = w.trim()
    if (t.length > 2 && !STOP.has(t)) found.add(t)
  }
  // expand synonyms both ways
  for (const t of [...found]) {
    if (SYN[t]) SYN[t].forEach(a => found.add(a))
    for (const [abbr, fulls] of Object.entries(SYN)) if (fulls.includes(t)) found.add(abbr)
  }
  return found
}

export interface ResumeScore {
  score: number // 0-100 keyword coverage
  level: 'strong' | 'moderate' | 'weak'
  matched: string[]
  missing: string[]
}

export function scoreResumeAgainstJob(resumeText: string, jd: string): ResumeScore {
  const jdKeys = keywordsOf(jd)
  const resumeKeys = keywordsOf(resumeText)
  if (!jdKeys.size || !resumeText.trim()) return { score: 0, level: 'weak', matched: [], missing: [] }

  const matched: string[] = []
  const missing: string[] = []
  for (const k of jdKeys) (resumeKeys.has(k) ? matched : missing).push(k)

  const score = Math.round((matched.length / jdKeys.size) * 100)
  const level: ResumeScore['level'] = score >= 65 ? 'strong' : score >= 40 ? 'moderate' : 'weak'
  // Prefer longer, more skill-like tokens in the surfaced lists.
  const rank = (a: string, b: string) => b.length - a.length
  return { score, level, matched: matched.sort(rank).slice(0, 24), missing: missing.sort(rank).slice(0, 24) }
}
