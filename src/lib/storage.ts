'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import type { TrackerState, UserProfile, DayData } from './types'
import { TOTAL_DAYS, DEFAULT_TASKS, generateId } from './utils'

const STORAGE_KEY = 'veleye-state-v1'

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
    profile: emptyProfile(),
    profileSetup: false,
  }
}

function saveLocal(state: TrackerState) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch {}
}

export function useTrackerState() {
  const [state, setState] = useState<TrackerState | null>(null)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const idleRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as TrackerState
        const days = { ...defaultDays(), ...parsed.days }
        // Ensure apiKey field exists (migrating old state without it)
        const profile: typeof parsed.profile = parsed.profile.apiKey !== undefined
          ? parsed.profile
          : { ...parsed.profile, apiKey: '' }
        setState({ ...parsed, days, profile })
        return
      }
    } catch {}
    setState(defaultState())
  }, [])

  const update = useCallback(
    (updater: (prev: TrackerState) => TrackerState) => {
      setState(prev => {
        if (!prev) return prev
        const next = updater(prev)
        saveLocal(next)
        // Flash save indicator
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
        { id, name: '', dept: '', area: '', email: '', githubUrl: '', status: 'Not contacted' },
      ],
    }))
    return id
  }, [update])

  return { state, update, reset, addContact, saveStatus }
}
