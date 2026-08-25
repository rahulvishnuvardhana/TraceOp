import type { Contact, ContactStatus, CoopJob, DuplicateMatch, DuplicateMatchField } from './types'

export const TOTAL_DAYS = 30

export const DEFAULT_TASKS: string[] = [
  'Build target list: search COE, ECE, MIE faculty directories for ML/data/AI keywords — Name, Dept, Area, Email',
  "Find each professor's lab website; note any 'seeking students' postings",
  'Cross-check names against Google Scholar for publications in the last 12 months',
  'Draft your outreach email template (keep it under 150 words)',
  'Update resume for a research audience: skills, TA/tutoring history, projects, GitHub links',
  'Check Workday > Jobs and Career Hub > Student Employment for TA/RA postings; apply to any fit',
  'Buffer day: catch up, expand target list to CS-adjacent COE labs (robotics, cybersecurity, data-driven health)',
  'Send 2–3 personalized outreach emails; log each in the tracker',
  'Send 2–3 personalized outreach emails; check Workday for new postings',
  'Send 2–3 personalized outreach emails; check Workday for new postings',
  'Send 2–3 personalized outreach emails; check Workday for new postings',
  'Send 2–3 personalized outreach emails; check Workday for new postings',
  'Send 2–3 personalized outreach emails; check Workday for new postings',
  "Send 2–3 personalized outreach emails; review this week's responses",
  'Follow up (once, politely) with anyone silent for 7+ days',
  'Identify postdocs/PhD students in target labs; send brief intro messages',
  "Email your department's graduate program coordinator about a TA waitlist or reassignment process",
  'Attend or find a recording of a COE research seminar or faculty office hours',
  'Follow up with any new contacts from the last two days',
  'Check Workday postings; apply to any new fit',
  'Review week 3: update tracker, note which departments actually responded',
  'Prep for any interviews scheduled; research the lab or course in depth',
  'Sign up for the NU Student Temps talent pool',
  'Look into the international grad student Talent Pool resume upload process',
  'Contact OGS about compliant on-campus work options for your visa status',
  'Send a second round of outreach to 5 faculty not yet contacted',
  'Follow up on interviews or pending responses',
  'Check Workday postings; apply to any new fit',
  'Reassess: double down on the departments/professors that responded',
  'Full review: update resume and outreach approach based on what worked; plan next steps',
]

export function daysSinceStart(startDate: string): number {
  const start = new Date(startDate + 'T00:00:00')
  const now = new Date()
  const diff = Math.floor((now.getTime() - start.getTime()) / 86400000)
  return Math.min(TOTAL_DAYS, Math.max(1, diff + 1))
}

export function fmtDate(startDate: string, offsetDays: number): string {
  const start = new Date(startDate + 'T00:00:00')
  const d = new Date(start)
  d.setDate(d.getDate() + offsetDays)
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function daysSinceEmailed(contact: Contact): number | null {
  if (!contact.emailedAt) return null
  const emailed = new Date(contact.emailedAt)
  const now = new Date()
  return Math.floor((now.getTime() - emailed.getTime()) / 86400000)
}

export function needsFollowUp(contact: Contact, thresholdDays = 7): boolean {
  if (contact.status !== 'Emailed' && contact.status !== 'Followed up') return false
  const days = daysSinceEmailed(contact)
  return days !== null && days >= thresholdDays
}

/** Whole days since a co-op job was applied to (falls back to createdAt). */
export function daysSinceApplied(job: CoopJob): number | null {
  const stamp = job.appliedAt || job.createdAt
  if (!stamp) return null
  const t = new Date(stamp).getTime()
  if (Number.isNaN(t)) return null
  return Math.floor((Date.now() - t) / 86400000)
}

/** A co-op job needs a nudge when it's been 'Applied' and quiet past the threshold. */
export function needsFollowUpJob(job: CoopJob, thresholdDays = 7): boolean {
  if (job.status !== 'Applied') return false
  const days = daysSinceApplied(job)
  return days !== null && days >= thresholdDays
}

export function splitCsv(s: string): string[] {
  return s
    .split(',')
    .map(t => t.trim())
    .filter(Boolean)
}

function normalizeName(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/^(dr|prof|professor)\.?\s+/i, '')
}

function normalizeUrl(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\/(www\.)?/, '')
    .replace(/\/$/, '')
}

export function findDuplicateContact(
  candidate: Pick<Contact, 'name' | 'email' | 'facultyPage'>,
  existing: Contact[],
  excludeId?: string,
): DuplicateMatch | null {
  for (const c of existing) {
    if (c.id === excludeId) continue
    const matchedOn: DuplicateMatchField[] = []
    if (candidate.name?.trim() && c.name?.trim() && normalizeName(candidate.name) === normalizeName(c.name)) {
      matchedOn.push('name')
    }
    if (candidate.email?.trim() && c.email?.trim() && candidate.email.trim().toLowerCase() === c.email.trim().toLowerCase()) {
      matchedOn.push('email')
    }
    if (candidate.facultyPage?.trim() && c.facultyPage?.trim() && normalizeUrl(candidate.facultyPage) === normalizeUrl(c.facultyPage)) {
      matchedOn.push('facultyPage')
    }
    if (matchedOn.length > 0) return { contact: c, matchedOn }
  }
  return null
}

export function statusClass(status: ContactStatus): string {
  const map: Record<ContactStatus, string> = {
    'Not contacted': 'bg-surface-alt text-ink-soft',
    Emailed: 'bg-accent-soft text-accent',
    'Followed up': 'bg-accent-soft text-accent',
    Responded: 'bg-done-soft text-done',
    Interview: 'bg-done-soft text-done',
    Offer: 'bg-done text-white',
    Declined: 'bg-[#EBD3D3] text-danger',
  }
  return map[status] ?? 'bg-surface-alt text-ink-soft'
}

export function generateId(): string {
  return Math.random().toString(36).slice(2, 10)
}
