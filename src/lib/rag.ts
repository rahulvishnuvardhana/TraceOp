// Server-side RAG retrieval over the shared outreach-norms corpus (kb_chunks).
//
// Uses the service-role Supabase client + the local embedder, so no auth/RLS is
// needed. Best-effort: returns [] and never throws if Supabase or the model is
// unavailable, so drafting keeps working un-grounded.

import { embed } from './embed'
import { getServiceSupabase } from './supabase'

export async function retrieveNorms(query: string, k = 3): Promise<string[]> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return []
  }
  try {
    const embedding = await embed(query)
    const supabase = getServiceSupabase()
    const { data, error } = await supabase.rpc('match_chunks', {
      query_embedding: embedding,
      match_professor_id: null,
      match_count: k,
    })
    if (error || !Array.isArray(data)) return []
    return (data as Array<{ content: string }>).map(r => r.content).filter(Boolean)
  } catch {
    return []
  }
}
