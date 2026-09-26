export type ContactStatus =
  | 'Not contacted'
  | 'Emailed'
  | 'Followed up'
  | 'Responded'
  | 'Interview'
  | 'Offer'
  | 'Declined'

export interface Paper {
  title: string
  url: string
  year?: string
}

export interface Grant {
  title: string
  agency: string // 'NSF' or the NIH IC abbreviation, e.g. 'NIAID'
  amount?: string
  startDate?: string
  endDate?: string
  url?: string
  source: 'nsf.gov' | 'reporter.nih.gov'
}

export interface Contact {
  id: string
  name: string
  dept: string
  area: string
  email: string
  githubUrl: string
  // Professor intelligence profile
  linkedinUrl: string
  googleScholar: string
  facultyPage: string
  labName: string
  labWebsite: string
  researchSummary: string
  recentPapers: Paper[]
  isHiring: 'yes' | 'maybe' | 'no' | 'unknown'
  hiringNote: string
  pitchAngle: string
  // Research Discovery — pulled from OpenAlex (open, sanctioned academic data, not scraped)
  collaborators: string
  citationStats: string
  topicKeywords: string
  // Grants — pulled from NSF Award Search + NIH RePORTER (open, sanctioned government data)
  grants: Grant[]
  status: ContactStatus
  emailedAt?: string
  notes?: string
}

export type DuplicateMatchField = 'name' | 'email' | 'facultyPage'

export interface DuplicateMatch {
  contact: Contact
  matchedOn: DuplicateMatchField[]
}

export interface Task {
  text: string
  done: boolean
}

export interface DayData {
  tasks: Task[]
  notes: string
}

export interface UserProfile {
  name: string
  apiKey: string            // optional user-provided LLM API key — stored in localStorage, never server
  program: string
  skills: string
  researchInterests: string
  coursework: string
  githubUrl: string
  resumeHighlights: string
  extraContext: string
  followUpThresholdDays?: number
}

export interface TrackerState {
  startDate: string
  viewDay: number
  days: Record<number, DayData>
  contacts: Contact[]
  profile: UserProfile
  profileSetup: boolean
}

export type AIMode =
  | 'research' | 'email' | 'coach' | 'interview' | 'resume' | 'pitch' | 'followup' | 'ask'
  | 'coop' | 'coop_pitch' | 'coop_resume'

// ── Co-op job hunt (separate page) ───────────────────────────
export type CoopStatus = 'Saved' | 'Applied' | 'Interview' | 'Offer' | 'Rejected'

export interface CoopJob {
  id: string
  title: string
  company: string
  location: string
  url: string                 // job posting URL (user-provided; never LinkedIn-scraped)
  jobDescription: string      // pasted JD text
  requiredSkills: string      // extracted from the JD
  responsibilities: string    // extracted from the JD
  hiringManager: string       // only if named in the JD/provided source
  // Cached AI outputs
  assessment: string
  pitch: string
  resumeAdvice: string
  status: CoopStatus
  createdAt: string
  appliedAt?: string          // stamped when status first becomes 'Applied' (drives follow-up timing)
  notes: string
}

// ── Discovery feed (public ATS boards only — no scraping) ────
export type JobSource = 'greenhouse' | 'lever' | 'ashby' | 'workday'

export interface Company {
  source: JobSource
  slug: string
  label?: string
  host?: string   // Workday only: e.g. "micron.wd1.myworkdayjobs.com"
  site?: string   // Workday only: career-site path segment, e.g. "External"
}

export interface Job {
  id: string
  title: string
  company: string
  location: string
  url: string
  postedAt: string   // ISO
  remote: boolean
  description: string
  source: JobSource
}

// A Job as persisted in Supabase `job_postings` (cache maintained by the 12-hr
// refresh cron). Extends the live Job with derived + freshness fields.
export interface JobPosting extends Job {
  country: 'US' | 'Other' | 'Unknown'
  roleCategory: string
  companyTier: string
  firstSeenAt: string
  lastSeenAt: string
  lastCheckedAt: string
  postingStatus: 'open' | 'closed' | 'unknown'
  closedAt?: string | null
}

// ── Faculty discovery (OpenAlex — open, sanctioned; NOT scraped) ────
export interface FacultyMatch {
  name: string
  openAlexId: string
  worksCount: number
  citations: number
  sampleTitle: string
  topics: string[]
}

// ── Faculty master directory (one-time scrape of public NEU college pages) ────
// A row in the global `faculty_directory` table. `emailVerified=false` = the email
// is a convention guess; never bulk-email those.
export interface FacultyDirectoryEntry {
  id?: string
  name: string
  dept: string
  college: string
  title: string
  email: string
  emailVerified: boolean
  facultyPage: string
  researchSummary: string
  hiringStatus: 'yes' | 'maybe' | 'no' | 'unknown'
  hiringNote: string
  papers: Paper[]
  collaborators: string
  citations?: number
  topics: string
  grants: Grant[]
  linkedinUrl: string
  scholarUrl: string
  githubUrl: string
  labName: string
  labWebsite: string
  openAlexId: string
  source: string
  scrapedAt?: string
}

export interface AIContext {
  mode: AIMode
  contact?: Contact
  taskText?: string
  dayNumber?: number
}

export type LogEventType =
  | 'task_done'
  | 'task_undone'
  | 'contact_added'
  | 'contact_deleted'
  | 'contact_status_changed'
  | 'note_saved'
  | 'ai_generated'
  | 'profile_saved'
  | 'tracker_reset'
  | 'session_start'
  | 'contact_merged'
  | 'coop_added'
  | 'coop_status_changed'

export interface LogEntry {
  ts: string
  type: LogEventType
  day?: number
  task?: string
  contact?: string
  from?: string
  to?: string
  mode?: string
  detail?: string
}
