// One-time offline harvest of the Northeastern faculty master directory.
//
//   node scripts/scrape-neu-faculty.mjs            # scrape (Firecrawl COE + Khoury WP) -> cache + upsert
//   node scripts/scrape-neu-faculty.mjs --upsert-only   # skip scraping, upsert the cache to Supabase
//   node scripts/scrape-neu-faculty.mjs --coe-only|--khoury-only
//
// Sources are PUBLIC college directories only. COE uses the sanctioned Firecrawl
// path (structured JSON extraction of the faculty-staff-directory listing pages).
// Khoury uses its public WP REST API for enumeration; Khoury does not publish emails
// in a feed, so those emails are convention guesses flagged emailVerified:false and
// must never be bulk-emailed. Every row is stamped with source + scrapedAt.
// Respectful: rate-limited, descriptive User-Agent, robots-disallowed paths avoided.

import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

// ── env ──
if (existsSync('.env.local')) for (const l of readFileSync('.env.local', 'utf8').split('\n')) {
  const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
}
const FIRECRAWL_KEY = process.env.FIRECRAWL_API_KEY
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const UA = 'TraceOp faculty-directory seed (one-time; personal academic outreach)'
const CACHE = 'data/neu-faculty.json'
const args = process.argv.slice(2)
const has = f => args.includes(f)
const sleep = ms => new Promise(r => setTimeout(r, ms))
const FACULTY_RE = /\b(professor|faculty|lecturer|chair)\b/i

const DEPT_ABBR = {
  'Electrical and Computer Engineering': 'ECE',
  'Mechanical and Industrial Engineering': 'MIE',
  'Civil and Environmental Engineering': 'CEE',
  'Chemical Engineering': 'ChE',
  'Bioengineering': 'BioE',
  'Software Engineering and Information Systems': 'SES',
}
function abbrevDept(d = '') {
  for (const [full, ab] of Object.entries(DEPT_ABBR)) if (d.includes(full)) return ab
  return d
}
function decode(s = '') {
  return s.replace(/&#8217;|&#039;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/&#8211;/g, '–').replace(/&quot;/g, '"').replace(/<[^>]+>/g, '').trim()
}
function guessEmail(name) {
  const parts = name.toLowerCase().replace(/[^a-z\s.-]/g, '').split(/\s+/).filter(Boolean)
  if (parts.length < 2) return ''
  const first = parts[0][0]
  const last = parts[parts.length - 1].replace(/[.-]/g, '')
  return `${first}.${last}@northeastern.edu`
}
function emptyEntry(o) {
  return {
    name: '', dept: '', college: '', title: '', email: '', emailVerified: false, facultyPage: '',
    researchSummary: '', hiringStatus: 'unknown', hiringNote: '', papers: [], collaborators: '',
    citations: null, topics: '', grants: [], linkedinUrl: '', scholarUrl: '', githubUrl: '',
    labName: '', labWebsite: '', openAlexId: '', source: '', scrapedAt: new Date().toISOString(), ...o,
  }
}

// ── COE via Firecrawl (structured directory listing) ──
async function firecrawlScrape(url) {
  const res = await fetch('https://api.firecrawl.dev/v1/scrape', {
    method: 'POST',
    headers: { Authorization: `Bearer ${FIRECRAWL_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      url, formats: ['json'], onlyMainContent: true,
      jsonOptions: {
        prompt: 'This is a paginated university faculty & staff directory page. Extract EVERY person listed on THIS page. For each: name, title, department, email (only if actually shown, else empty), and profileUrl (their profile link). Also report the highest page number in the pagination as totalPages.',
        schema: { type: 'object', properties: { totalPages: { type: 'number' }, people: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, title: { type: 'string' }, department: { type: 'string' }, email: { type: 'string' }, profileUrl: { type: 'string' } } } } } },
      },
    }),
  })
  if (!res.ok) throw new Error(`Firecrawl ${res.status}: ${(await res.text()).slice(0, 200)}`)
  const j = await res.json()
  return j.data?.json ?? { people: [] }
}
async function scrapeCOE() {
  if (!FIRECRAWL_KEY) { console.warn('⚠ No FIRECRAWL_API_KEY — skipping COE'); return [] }
  const base = 'https://coe.northeastern.edu/faculty-staff-directory'
  const first = await firecrawlScrape(`${base}/`)
  const totalPages = Math.min(first.totalPages || 22, 40)
  console.log(`COE: ${totalPages} directory pages`)
  const seen = new Set(); const out = []
  const take = (people, page) => {
    for (const p of people ?? []) {
      if (!p?.name || !p?.profileUrl) continue
      if (!FACULTY_RE.test(p.title || '')) continue            // faculty only, drop staff
      const url = p.profileUrl.replace(/\/$/, '')
      if (seen.has(url)) continue; seen.add(url)
      out.push(emptyEntry({
        name: decode(p.name), title: (p.title || '').trim(), dept: abbrevDept(p.department || ''),
        college: 'COE', email: (p.email || '').trim(), emailVerified: !!(p.email || '').trim(),
        facultyPage: url, source: 'coe-firecrawl',
      }))
    }
    console.log(`  page ${page}: kept ${out.length} faculty so far`)
  }
  take(first.people, 1)
  for (let page = 2; page <= totalPages; page++) {
    await sleep(1200)
    try { take((await firecrawlScrape(`${base}/page/${page}/`)).people, page) }
    catch (e) { console.warn(`  page ${page} failed: ${e.message}`) }
  }
  return out
}

// ── Khoury via public WP REST (enumeration; emails are convention guesses) ──
async function scrapeKhoury() {
  const root = 'https://www.khoury.northeastern.edu/wp-json/wp/v2'
  let facultyRoleIds = null
  try {
    const roles = await (await fetch(`${root}/people_roles?per_page=100`, { headers: { 'User-Agent': UA } })).json()
    if (Array.isArray(roles)) facultyRoleIds = new Set(roles.filter(r => FACULTY_RE.test(r.name || '')).map(r => r.id))
    console.log(`Khoury: ${facultyRoleIds?.size ?? 0} faculty role terms`)
  } catch { /* roles unavailable */ }
  if (!facultyRoleIds || !facultyRoleIds.size) { console.warn('⚠ Khoury faculty roles unresolved — skipping to avoid importing students/staff'); return [] }

  const out = []; const seen = new Set()
  for (let page = 1; ; page++) {
    const res = await fetch(`${root}/people?per_page=100&page=${page}`, { headers: { 'User-Agent': UA } })
    if (res.status === 400) break
    const batch = await res.json()
    if (!Array.isArray(batch) || !batch.length) break
    for (const p of batch) {
      const roleIds = p.people_roles || []
      if (!roleIds.some(id => facultyRoleIds.has(id))) continue   // faculty only
      const url = (p.link || '').replace(/\/$/, '')
      if (!url || seen.has(url)) continue; seen.add(url)
      const name = decode(p.title?.rendered || '')
      if (!name) continue
      out.push(emptyEntry({
        name, title: 'Faculty', dept: 'Computer Sciences', college: 'Khoury',
        email: guessEmail(name), emailVerified: false,   // guessed — flagged, never bulk-email
        facultyPage: url, source: 'khoury-wp',
      }))
    }
    console.log(`  Khoury page ${page}: kept ${out.length} faculty so far`)
    await sleep(400)
  }
  return out
}

async function upsert(entries) {
  if (!SB_URL || !SB_KEY) { console.warn('⚠ Supabase not configured — cached only, no DB upsert'); return }
  const sb = createClient(SB_URL, SB_KEY, { auth: { persistSession: false } })
  const rows = entries.map(e => ({
    name: e.name, dept: e.dept, college: e.college, title: e.title, email: e.email || null,
    email_verified: !!e.emailVerified, faculty_page: e.facultyPage, research_summary: e.researchSummary || null,
    hiring_status: e.hiringStatus || 'unknown', hiring_note: e.hiringNote || null, papers: e.papers ?? [],
    collaborators: e.collaborators || null, citations: e.citations ?? null, topics: e.topics || null,
    grants: e.grants ?? [], linkedin_url: e.linkedinUrl || null, scholar_url: e.scholarUrl || null,
    github_url: e.githubUrl || null, lab_name: e.labName || null, lab_website: e.labWebsite || null,
    openalex_id: e.openAlexId || null, source: e.source || null, scraped_at: e.scrapedAt,
  }))
  // upsert in chunks
  let ok = 0
  for (let i = 0; i < rows.length; i += 200) {
    const chunk = rows.slice(i, i + 200)
    const { error } = await sb.from('faculty_directory').upsert(chunk, { onConflict: 'faculty_page', ignoreDuplicates: false })
    if (error) { console.error('  upsert error:', error.message); return }
    ok += chunk.length
  }
  console.log(`✔ upserted ${ok} rows to faculty_directory`)
}

async function main() {
  let entries
  if (has('--upsert-only')) {
    entries = JSON.parse(readFileSync(CACHE, 'utf8'))
    console.log(`Loaded ${entries.length} cached entries`)
  } else {
    const coe = has('--khoury-only') ? [] : await scrapeCOE()
    const khoury = has('--coe-only') ? [] : await scrapeKhoury()
    entries = [...coe, ...khoury]
    const verified = entries.filter(e => e.emailVerified).length
    console.log(`\nHarvested ${entries.length} faculty (COE ${coe.length}, Khoury ${khoury.length}); ${verified} verified emails, ${entries.length - verified} guessed`)
    mkdirSync('data', { recursive: true })
    writeFileSync(CACHE, JSON.stringify(entries, null, 2))
    console.log(`Cached -> ${CACHE}`)
  }
  await upsert(entries)
}
main().catch(e => { console.error(e); process.exit(1) })
