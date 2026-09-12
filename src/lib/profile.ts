'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabaseBrowser'

export interface Profile {
  id: string
  email: string
  name: string
  program: string
  school: string
  skills: string
  research_interests: string
  coursework: string
  github_url: string
  resume_highlights: string
  extra_context: string
  eligibility: string
  follow_up_threshold_days: number
  onboarded: boolean
}

/** The signed-in user's account profile from Supabase. */
export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) { setLoading(false); return }
    const sb = createClient()
    sb.auth.getUser().then(async ({ data }) => {
      if (!data.user) { setLoading(false); return }
      const { data: row } = await sb.from('profiles').select('*').eq('id', data.user.id).single()
      setProfile((row as Profile) ?? null)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  const update = useCallback(async (patch: Partial<Profile>) => {
    const sb = createClient()
    const { data: { user } } = await sb.auth.getUser()
    if (!user) return
    const { data } = await sb.from('profiles').update(patch).eq('id', user.id).select().single()
    if (data) setProfile(data as Profile)
  }, [])

  return { profile, loading, update }
}
