// Seed the shared outreach-norms corpus into Supabase `kb_chunks`.
//
// Run once after provisioning:  node scripts/seed-kb.mjs
// Requires env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// (reads .env.local automatically if present).

import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { createClient } from '@supabase/supabase-js'
import { pipeline } from '@huggingface/transformers'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')

// Minimal .env.local loader (no dotenv dependency).
const envPath = join(root, '.env.local')
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !serviceKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

const DOC = 'outreach-norms.md'
const md = readFileSync(join(root, 'supabase', 'seed', DOC), 'utf8')

// Split into `## Section` chunks.
const sections = []
for (const block of md.split(/\n(?=## )/)) {
  const m = block.match(/^##\s+(.+)\n([\s\S]*)/)
  if (!m) continue
  const section = m[1].trim()
  const content = m[2].trim()
  if (content) sections.push({ section, content: `${section}\n\n${content}` })
}
console.log(`Parsed ${sections.length} sections from ${DOC}`)

console.log('Loading embedding model (first run downloads ~90MB)…')
const pipe = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2')
const embed = async (t) => Array.from((await pipe(t, { pooling: 'mean', normalize: true })).data)

const supabase = createClient(url, serviceKey, { auth: { persistSession: false } })

// Idempotent: clear prior rows for this doc, then insert fresh.
await supabase.from('kb_chunks').delete().eq('doc', DOC)

const rows = []
for (const s of sections) {
  rows.push({ doc: DOC, section: s.section, content: s.content, embedding: await embed(s.content) })
  process.stdout.write('.')
}
process.stdout.write('\n')

const { error } = await supabase.from('kb_chunks').insert(rows)
if (error) {
  console.error('Insert failed:', error.message)
  process.exit(1)
}
console.log(`Seeded ${rows.length} kb_chunks. Done.`)
