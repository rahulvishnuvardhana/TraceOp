// Diagnostic: verify the Supabase project is reachable and the schema from
// supabase/migrations/0001_init.sql was applied. Run: node scripts/check-supabase.mjs

import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { createClient } from '@supabase/supabase-js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const envPath = join(root, '.env.local')
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('❌ Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local')
  process.exit(1)
}
console.log('Project:', url)

const supabase = createClient(url, key, { auth: { persistSession: false } })

const tables = ['professors', 'professor_chunks', 'kb_chunks', 'email_threads',
  'email_messages', 'follow_ups', 'alerts', 'push_subscriptions', 'graph_tokens']

let ok = true
for (const t of tables) {
  const { count, error } = await supabase.from(t).select('*', { count: 'exact', head: true })
  if (error) { console.log(`❌ ${t.padEnd(20)} ${error.message}`); ok = false }
  else console.log(`✅ ${t.padEnd(20)} rows: ${count ?? 0}`)
}

// match_chunks RPC + pgvector: call with a constant 384-dim vector (existence check).
const probe = Array(384).fill(0.05)
const { error: rpcErr } = await supabase.rpc('match_chunks', {
  query_embedding: probe, match_professor_id: null, match_count: 1,
})
if (rpcErr) { console.log(`❌ match_chunks() RPC   ${rpcErr.message}`); ok = false }
else console.log('✅ match_chunks() RPC   ok (pgvector operational)')

const { count: kbCount } = await supabase.from('kb_chunks').select('*', { count: 'exact', head: true })
console.log(kbCount ? `\nCorpus seeded: ${kbCount} kb_chunks.` : '\n⚠  kb_chunks empty — run: node scripts/seed-kb.mjs')

process.exit(ok ? 0 : 1)
