import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

// Server (RSC / route handler / server action) Supabase client. Reads and writes
// the session cookies. In Next 16 `cookies()` is async.
export async function createClient() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          // In a Server Component cookies are read-only; the middleware refreshes
          // the session, so ignore the write there.
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
          } catch { /* read-only context */ }
        },
      },
    },
  )
}

/** The signed-in user (or null) for a route handler / server action. */
export async function getSessionUser() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return null
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user
}
