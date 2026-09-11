'use client'

import { useState, useEffect, useCallback } from 'react'
import type { CoopJob } from './types'
import { generateId } from './utils'
import { appendLog } from './log'

const KEY = 'veleye-coop-v1'

function load(): CoopJob[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function save(jobs: CoopJob[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(jobs))
  } catch (err) {
    console.error('[TraceOp] Failed to save co-op jobs:', err)
  }
}

export function emptyJob(): CoopJob {
  return {
    id: generateId(),
    title: '', company: '', location: '', url: '', jobDescription: '',
    requiredSkills: '', responsibilities: '', hiringManager: '',
    assessment: '', pitch: '', resumeAdvice: '',
    status: 'Saved', createdAt: new Date().toISOString(), notes: '',
  }
}

export function useCoopState() {
  const [jobs, setJobs] = useState<CoopJob[] | null>(null)

  useEffect(() => { setJobs(load()) }, [])

  const persist = useCallback((updater: (prev: CoopJob[]) => CoopJob[]) => {
    setJobs(prev => {
      const next = updater(prev ?? [])
      save(next)
      return next
    })
  }, [])

  const addJob = useCallback((patch: Partial<CoopJob> = {}): string => {
    const job = { ...emptyJob(), ...patch }
    if (job.status === 'Applied' && !job.appliedAt) job.appliedAt = new Date().toISOString()
    appendLog({ type: 'coop_added', contact: job.title || job.company || 'Co-op job' })
    persist(prev => [job, ...prev])
    return job.id
  }, [persist])

  const updateJob = useCallback((id: string, patch: Partial<CoopJob>) => {
    const old = (jobs ?? []).find(j => j.id === id)
    let finalPatch = patch
    // Stamp appliedAt on the first transition into 'Applied' (drives follow-up timing).
    if (patch.status === 'Applied' && old && old.status !== 'Applied' && !old.appliedAt) {
      finalPatch = { ...patch, appliedAt: new Date().toISOString() }
    }
    // Log real status transitions so co-op activity shows up alongside professor activity.
    if (old && patch.status && patch.status !== old.status) {
      appendLog({ type: 'coop_status_changed', contact: (finalPatch.title ?? old.title) || old.company || 'Co-op job', from: old.status, to: patch.status })
    }
    persist(prev => prev.map(j => (j.id === id ? { ...j, ...finalPatch } : j)))
  }, [persist, jobs])

  const deleteJob = useCallback((id: string) => {
    persist(prev => prev.filter(j => j.id !== id))
  }, [persist])

  return { jobs, addJob, updateJob, deleteJob }
}
