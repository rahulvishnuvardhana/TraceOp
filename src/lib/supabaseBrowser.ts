import { createBrowserClient } from '@supabase/ssr'

// Browser (client component) Supabase client. Cookie-backed so the session is
// shared with the server via @supabase/ssr. Use only in client components.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}
