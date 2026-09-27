// Public: the approved testimonials shown on the landing page. Returns only
// published rows and only the public-safe fields (display name, quote, rating).
// Graceful: if the testimonials table is not set up yet, returns an empty list so
// the landing simply renders nothing (never a fabricated testimonial).

import { getServiceSupabase, isSupabaseConfigured } from '@/lib/supabase'

export const runtime = 'nodejs'
export const revalidate = 300 // cache for 5 minutes

export async function GET() {
  if (!isSupabaseConfigured) return Response.json({ testimonials: [] })
  try {
    const sb = getServiceSupabase()
    const { data, error } = await sb
      .from('testimonials')
      .select('id, display_name, quote, rating, created_at')
      .eq('published', true)
      .order('created_at', { ascending: false })
      .limit(12)
    if (error || !Array.isArray(data)) return Response.json({ testimonials: [] })
    return Response.json({ testimonials: data })
  } catch {
    return Response.json({ testimonials: [] })
  }
}
