'use server'

import { redirect } from 'next/navigation'
import { createClient, getSessionUser } from '@/lib/supabaseServer'
import { getServiceSupabase } from '@/lib/supabase'

// Permanently delete the signed-in user's account and every row that belongs to
// it. The auth.users row is removed with the service-role key; the profiles,
// professors, coop_jobs, and activity_log foreign keys cascade from there, so a
// single delete clears the whole account. We then drop the session cookies and
// send the person back to the landing page.
export async function deleteAccount() {
  const user = await getSessionUser()
  if (!user) redirect('/login')

  const service = getServiceSupabase()
  const { error } = await service.auth.admin.deleteUser(user.id)
  if (error) throw new Error('Could not delete your account. Please try again or contact us.')

  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/?deleted=1')
}
