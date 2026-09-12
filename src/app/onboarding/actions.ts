'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabaseServer'

export async function saveOnboarding(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const g = (k: string) => String(formData.get(k) || '').trim()
  await supabase.from('profiles').update({
    name: g('name'),
    program: g('program'),
    school: g('school'),
    skills: g('skills'),
    research_interests: g('research_interests'),
    coursework: g('coursework'),
    github_url: g('github_url'),
    resume_highlights: g('resume_highlights'),
    extra_context: g('extra_context'),
    eligibility: g('eligibility'),
    onboarded: true,
  }).eq('id', user!.id)
  redirect('/dashboard')
}
