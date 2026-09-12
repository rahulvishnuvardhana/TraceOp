import type { ReactNode } from 'react'
import { redirect } from 'next/navigation'
import AppShell from '@/components/shell/AppShell'
import { createClient } from '@/lib/supabaseServer'

// The app surfaces (dashboard + the four workspaces) live under this route group
// so they get the sidebar shell. The marketing landing at `/` uses only the root
// layout. The middleware already requires a session here; this layout also nudges
// a signed-in user who has not finished onboarding to the setup page.
export default async function AppGroupLayout({ children }: { children: ReactNode }) {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) redirect('/login')
    // Only force onboarding when we can read a definitive profile row. If the
    // profiles table is not migrated yet, `error` is set and we let the app render.
    const { data: profile, error } = await supabase.from('profiles').select('onboarded').eq('id', user.id).single()
    if (!error && profile && !profile.onboarded) redirect('/onboarding')
  }
  return <AppShell>{children}</AppShell>
}
