// Verification status for the signed-in user. Auto-verifies when the account's own
// email is already a Northeastern address (no code needed). Graceful before the
// migration/email are configured.

import { getSessionUser } from '@/lib/supabaseServer'
import { getServiceSupabase, isSupabaseConfigured } from '@/lib/supabase'
import { isNortheasternEmail } from '@/lib/authDomain'
import { isEmailConfigured } from '@/lib/email'

export const runtime = 'nodejs'

export async function GET() {
  const user = await getSessionUser()
  if (!user) return Response.json({ signedIn: false, verified: false, emailConfigured: false })
  const emailConfigured = isEmailConfigured()
  if (!isSupabaseConfigured) return Response.json({ signedIn: true, verified: false, emailConfigured })
  try {
    const sb = getServiceSupabase()
    if (user.email && isNortheasternEmail(user.email)) {
      await sb.from('profiles').update({ neu_verified: true, neu_email: user.email }).eq('id', user.id)
      return Response.json({ signedIn: true, verified: true, neuEmail: user.email, auto: true, emailConfigured })
    }
    const { data } = await sb.from('profiles').select('neu_verified, neu_email').eq('id', user.id).single()
    return Response.json({ signedIn: true, verified: !!data?.neu_verified, neuEmail: data?.neu_email ?? null, emailConfigured })
  } catch {
    return Response.json({ signedIn: true, verified: false, emailConfigured })
  }
}
