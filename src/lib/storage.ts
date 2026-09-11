'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import type { TrackerState, UserProfile, DayData, Paper } from './types'
import { TOTAL_DAYS, DEFAULT_TASKS, generateId } from './utils'
import { toUserProfile } from './verifiedProfile'

// Older saves stored recentPapers as a single "• Title (Year)" string — convert to Paper[]
function coercePapers(val: unknown): Paper[] {
  if (Array.isArray(val)) {
    return val.filter((p): p is Paper => !!p && typeof p === 'object' && typeof (p as Paper).title === 'string')
  }
  if (typeof val === 'string' && val.trim()) {
    return val
      .split('\n')
      .map(line => line.replace(/^[•\-*]\s*/, '').trim())
      .filter(Boolean)
      .map(title => ({ title, url: '' }))
  }
  return []
}

const STORAGE_KEY = 'veleye-state-v1'

// Older keys from before the rename — check these as fallback
const LEGACY_KEYS = ['ta-tracker-state', 'tracker-v1', 'tracker-state', 'veleye-state']

export type SaveStatus = 'idle' | 'saving' | 'saved'

function emptyProfile(): UserProfile {
  return {
    name: '',
    apiKey: '',
    program: '',
    skills: '',
    researchInterests: '',
    coursework: '',
    githubUrl: '',
    resumeHighlights: '',
    extraContext: '',
    followUpThresholdDays: 7,
  }
}

function defaultDays(): Record<number, DayData> {
  const days: Record<number, DayData> = {}
  for (let i = 1; i <= TOTAL_DAYS; i++) {
    days[i] = { tasks: [{ text: DEFAULT_TASKS[i - 1], done: false }], notes: '' }
  }
  return days
}

export function defaultState(): TrackerState {
  return {
    startDate: new Date().toISOString().slice(0, 10),
    viewDay: 1,
    days: defaultDays(),
    contacts: [],
    // Seed the verified profile so the copilot uses real facts from first run.
    profile: toUserProfile(),
    profileSetup: true,
  }
}

function saveLocal(state: TrackerState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch (err) {
    console.error('[TraceOp] Failed to save state to localStorage:', err)
  }
}

function loadState(): TrackerState | null {
  // Try current key first, then any legacy keys
  const keys = [STORAGE_KEY, ...LEGACY_KEYS]
  let raw: string | null = null

  for (const key of keys) {
    try {
      raw = localStorage.getItem(key)
      if (raw) {
        // Migrate to current key if we found data under a legacy key
        if (key !== STORAGE_KEY) {
          console.info(`[TraceOp] Migrating state from "${key}" to "${STORAGE_KEY}"`)
          localStorage.setItem(STORAGE_KEY, raw)
          localStorage.removeItem(key)
        }
        break
      }
    } catch {}
  }

  if (!raw) return null

  try {
    const parsed = JSON.parse(raw) as Partial<TrackerState>

    // Defensive merge — every field gets a safe default
    const days = { ...defaultDays(), ...(parsed.days ?? {}) }

    // Profile: spread emptyProfile first so all keys always exist
    const savedProfile =
      parsed.profile && typeof parsed.profile === 'object'
        ? (parsed.profile as Partial<UserProfile>)
        : {}

    const profile: UserProfile = {
      ...emptyProfile(),
      ...savedProfile,
    }

    const contacts = (Array.isArray(parsed.contacts) ? parsed.contacts : []).map((c: unknown) => {
      const merged = {
        linkedinUrl: '', googleScholar: '', facultyPage: '',
        labName: '', labWebsite: '', researchSummary: '',
        isHiring: 'unknown' as const, hiringNote: '', pitchAngle: '',
        collaborators: '', citationStats: '', topicKeywords: '',
        grants: [] as import('./types').Grant[],
        ...(c as object),
      } as import('./types').Contact
      merged.recentPapers = coercePapers((c as { recentPapers?: unknown })?.recentPapers)
      merged.grants = Array.isArray((c as { grants?: unknown })?.grants) ? (c as { grants: import('./types').Grant[] }).grants : []
      return merged
    })

    return {
      startDate: parsed.startDate ?? new Date().toISOString().slice(0, 10),
      viewDay: typeof parsed.viewDay === 'number' ? parsed.viewDay : 1,
      days,
      contacts,
      profile,
      // profileSetup is true only if explicitly saved as true
      profileSetup: parsed.profileSetup === true,
    }
  } catch (err) {
    console.error('[TraceOp] Corrupted state in localStorage, starting fresh:', err)
    return null
  }
}

export function useTrackerState() {
  const [state, setState] = useState<TrackerState | null>(null)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const idleRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Load from localStorage on mount
  useEffect(() => {
    const loaded = loadState()
    setState(loaded ?? defaultState())
  }, [])

  const update = useCallback(
    (updater: (prev: TrackerState) => TrackerState) => {
      setState(prev => {
        if (!prev) return prev
        const next = updater(prev)
        saveLocal(next)
        setSaveStatus('saving')
        if (idleRef.current) clearTimeout(idleRef.current)
        idleRef.current = setTimeout(() => {
          setSaveStatus('saved')
          idleRef.current = setTimeout(() => setSaveStatus('idle'), 1800)
        }, 300)
        return next
      })
    },
    [],
  )

  const reset = useCallback(() => {
    const fresh = defaultState()
    saveLocal(fresh)
    setState(fresh)
    setSaveStatus('idle')
  }, [])

  const addContact = useCallback((): string => {
    const id = generateId()
    update(s => ({
      ...s,
      contacts: [
        ...s.contacts,
        {
          id, name: '', dept: '', area: '', email: '', githubUrl: '',
          linkedinUrl: '', googleScholar: '', facultyPage: '',
          labName: '', labWebsite: '', researchSummary: '', recentPapers: [],
          isHiring: 'unknown' as const, hiringNote: '', pitchAngle: '',
          collaborators: '', citationStats: '', topicKeywords: '', grants: [],
          status: 'Not contacted',
        },
      ],
    }))
    return id
  }, [update])

  return { state, update, reset, addContact, saveStatus }
}
