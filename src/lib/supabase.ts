// Supabase clients for TraceOp.
//
// The app degrades gracefully: if the Supabase env vars are absent, the browser
// client is null and callers fall back to localStorage (current behaviour). This
// lets the app keep running before the Supabase project is provisioned.

import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

/** True when the public Supabase env vars are present. */
export const isSupabaseConfigured = Boolean(url && anonKey)

let browserClient: SupabaseClient | null = null

/**
 * Memoized browser client (anon key, RLS-scoped to the signed-in user).
 * Returns null when Supabase is not configured — callers must handle this and
 * fall back to localStorage.
 */
export function getBrowserSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null
  if (!browserClient) {
    browserClient = createClient(url!, anonKey!, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  }
  return browserClient
}

/**
 * Service-role client — SERVER ONLY (cron routes, reply polling, follow-up
 * drafting). Bypasses RLS, so never import this into a client component.
 * Throws if the service-role env var is missing so misconfig fails loudly.
 */
export function getServiceSupabase(): SupabaseClient {
  if (typeof window !== 'undefined') {
    throw new Error('getServiceSupabase() must never run in the browser')
  }
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceKey) {
    throw new Error('Supabase service-role env vars are not configured')
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
