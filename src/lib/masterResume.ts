// The MASTER RESUME — the app's single most important artifact. The user uploads
// their real resume file once; it is extracted into structured sections (for
// regenerating a tailored document) plus a flat text form (for scoring and the
// honest tailoring brief). Every tailoring run derives from this and never invents
// beyond it. Kept in its own localStorage store so a Supabase profile pull can't
// drop it.

export const MASTER_RESUME_KEY = 'traceop-master-resume-v1'
export const MASTER_RESUME_MIN = 80 // chars of extracted text below which we treat it as "not set"

export interface ResumeSections {
  personal?: { name?: string; email?: string; phone?: string; location?: string; linkedin?: string; github?: string }
  summary?: string
  education?: string
  experience?: string
  projects?: string
  skills?: string
  additional?: string
}

export interface MasterResume {
  text: string
  sections?: ResumeSections
  fileName?: string
  updatedAt: string
  source: 'upload' | 'edited'
}

const isBrowser = () => typeof window !== 'undefined'

/** Flatten extracted sections into a readable resume text for scoring + the brief. */
export function sectionsToText(s: ResumeSections): string {
  const p = s.personal
  const head = p
    ? [p.name, [p.email, p.phone, p.location, p.linkedin, p.github].filter(Boolean).join(' | ')].filter(Boolean).join('\n')
    : ''
  return [
    head,
    s.summary && `SUMMARY\n${s.summary}`,
    s.education && `EDUCATION\n${s.education}`,
    s.experience && `EXPERIENCE\n${s.experience}`,
    s.projects && `PROJECTS\n${s.projects}`,
    s.skills && `SKILLS\n${s.skills}`,
    s.additional && `ADDITIONAL\n${s.additional}`,
  ].filter(Boolean).join('\n\n').trim()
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

export function getMasterResumeSections(): ResumeSections | null {
  return getMasterResume()?.sections ?? null
}

export function saveMasterResume(
  text: string,
  opts: { sections?: ResumeSections; fileName?: string; source?: MasterResume['source'] } = {},
): MasterResume {
  const m: MasterResume = {
    text: text.trim(),
    sections: opts.sections,
    fileName: opts.fileName,
    updatedAt: new Date().toISOString(),
    source: opts.source ?? 'upload',
  }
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
// Instant, honest keyword-coverage signal. The LLM tailoring adds the real
// requirement-by-requirement nuance; this gives a fast number + gap list.

const STOP = new Set([
  'and', 'or', 'the', 'a', 'an', 'of', 'for', 'in', 'on', 'with', 'to', 'is', 'are', 'be', 'as', 'at', 'by',
  'we', 'you', 'your', 'our', 'will', 'this', 'that', 'from', 'have', 'has', 'per', 'via', 'etc', 'able',
  'work', 'working', 'team', 'teams', 'role', 'roles', 'job', 'intern', 'internship', 'experience', 'years',
  'year', 'strong', 'ability', 'skills', 'knowledge', 'plus', 'preferred', 'required', 'requirements',
  'responsibilities', 'candidate', 'candidates', 'company', 'us', 'new', 'grad', 'summer', 'position',
  'including', 'across', 'using', 'used', 'help', 'build', 'building', 'develop', 'design', 'support',
])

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

  // Cap the "missing" penalty so a long, noisy JD (which has ~200 tokens, most of them
  // boilerplate) doesn't crush the score into single digits when the candidate genuinely
  // covers the core skills. Keeps this fast estimate believable next to the honest LLM brief.
  const cappedMissing = Math.min(missing.length, 15)
  const score = Math.round((matched.length / Math.max(1, matched.length + cappedMissing)) * 100)
  const level: ResumeScore['level'] = score >= 65 ? 'strong' : score >= 40 ? 'moderate' : 'weak'
  const rank = (a: string, b: string) => b.length - a.length
  return { score, level, matched: matched.sort(rank).slice(0, 24), missing: missing.sort(rank).slice(0, 24) }
}
