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
  status: ContactStatus
  emailedAt?: string
  notes?: string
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
  apiKey: string            // Anthropic API key — stored in localStorage, never server
  program: string
  skills: string
  researchInterests: string
  coursework: string
  githubUrl: string
  resumeHighlights: string
  extraContext: string
}

export interface TrackerState {
  startDate: string
  viewDay: number
  days: Record<number, DayData>
  contacts: Contact[]
  profile: UserProfile
  profileSetup: boolean
}

export type AIMode = 'research' | 'email' | 'coach' | 'interview' | 'resume' | 'pitch'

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
