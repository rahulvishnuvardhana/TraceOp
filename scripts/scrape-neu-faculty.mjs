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
import { FACULTY_RE, abbrevDept, decode, guessEmail, flipName, firstDeptName, hasFacultyRole, emptyEntry } from './facultyParse.mjs'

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
// Pure helpers (FACULTY_RE, abbrevDept, decode, guessEmail, flipName, firstDeptName,
// hasFacultyRole, emptyEntry) live in ./facultyParse.mjs so they can be unit-tested.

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

// ── Other colleges via public WP REST (free JSON enumeration; faculty-only) ──
async function wpGetAll(root, postType) {
  const out = []
  for (let page = 1; ; page++) {
    let res
    try { res = await fetch(`${root}/${postType}?per_page=100&page=${page}`, { headers: { 'User-Agent': UA } }) }
    catch { break }
    if (res.status === 400 || res.status === 404) break
    const batch = await res.json().catch(() => null)
    if (!Array.isArray(batch) || !batch.length) break
    out.push(...batch)
    if (batch.length < 100) break
    await sleep(300)
  }
  return out
}
async function wpTaxMap(root, tax) {
  try {
    const t = await (await fetch(`${root}/${tax}?per_page=100`, { headers: { 'User-Agent': UA } })).json()
    const m = {}
    if (Array.isArray(t)) for (const x of t) m[x.id] = decode(x.name || '')
    return m
  } catch { return {} }
}
const wpUrl = p => (p.link || '').replace(/\/$/, '')
const wpName = p => decode(p.title?.rendered || '')

async function scrapeCOS() {
  const root = 'https://cos.northeastern.edu/wp-json/wp/v2'
  const deptMap = await wpTaxMap(root, 'nucos-department-categories')
  const FAC = new Set([1846, 1848, 1849, 1850, 1858]) // Faculty / Tenure / Non-TT / Affiliated / Co-op Faculty
  const out = [], seen = new Set()
  for (const p of await wpGetAll(root, 'nucos-faculty')) {
    if (!hasFacultyRole(p['nucos-people-role'] || [], FAC)) continue
    const url = wpUrl(p); if (!url || seen.has(url)) continue; seen.add(url)
    const name = wpName(p); if (!name) continue
    const dept = firstDeptName(p['nucos-department-categories'] || [], deptMap, [2, 3531]) || 'College of Science'
    out.push(emptyEntry({ name, title: 'Faculty', dept, college: 'COS', email: guessEmail(name), emailVerified: false, facultyPage: url, source: 'cos-wp' }))
  }
  console.log(`COS: ${out.length} faculty`); return out
}
async function scrapeCSSH() {
  const root = 'https://cssh.northeastern.edu/wp-json/wp/v2'
  const deptMap = await wpTaxMap(root, 'department')
  const out = [], seen = new Set()
  for (const p of await wpGetAll(root, 'faculty')) { // the "faculty" post type is faculty-only
    const url = wpUrl(p); if (!url || seen.has(url)) continue; seen.add(url)
    const name = wpName(p); if (!name) continue
    const dept = firstDeptName(p.department || [], deptMap, [6877]) || 'CSSH'
    out.push(emptyEntry({ name, title: 'Faculty', dept, college: 'CSSH', email: guessEmail(name), emailVerified: false, facultyPage: url, source: 'cssh-wp' }))
  }
  console.log(`CSSH: ${out.length} faculty`); return out
}
async function scrapeBouve() {
  const root = 'https://bouve.northeastern.edu/wp-json/wp/v2'
  const deptMap = await wpTaxMap(root, 'bouve_department')
  const out = [], seen = new Set()
  for (const p of await wpGetAll(root, 'bouve_person')) {
    if (!FACULTY_RE.test(p.person_role || '')) continue // faculty only (person_role names the title)
    const url = wpUrl(p); if (!url || seen.has(url)) continue; seen.add(url)
    const name = wpName(p) || decode(`${p.person_first_name || ''} ${p.person_last_name || ''}`); if (!name.trim()) continue
    const dept = firstDeptName(p.bouve_department || [], deptMap) || 'Bouvé'
    const email = (p.person_email || '').trim()
    out.push(emptyEntry({ name, title: decode(p.person_role || '') || 'Faculty', dept, college: 'Bouvé', email, emailVerified: !!email, facultyPage: url, source: 'bouve-wp' }))
  }
  console.log(`Bouvé: ${out.length} faculty`); return out
}
async function scrapeDMSB() {
  const root = 'https://damore-mckim.northeastern.edu/wp-json/wp/v2'
  const FAC = new Set([87, 431, 432, 433, 434, 191, 245, 244]) // Faculty / Professor tiers / Teaching / PT Lecturer
  const out = [], seen = new Set()
  for (const p of await wpGetAll(root, 'dmsb_person')) {
    if (!hasFacultyRole(p.dmsb_person_type || [], FAC)) continue
    const url = wpUrl(p); if (!url || seen.has(url)) continue; seen.add(url)
    const name = wpName(p); if (!name) continue
    out.push(emptyEntry({ name, title: 'Faculty', dept: 'Business', college: 'DMSB', email: guessEmail(name), emailVerified: false, facultyPage: url, source: 'dmsb-wp' }))
  }
  console.log(`DMSB: ${out.length} faculty`); return out
}
async function scrapeLaw() {
  const root = 'https://law.northeastern.edu/wp-json/wp/v2'
  const out = [], seen = new Set()
  for (const p of await wpGetAll(root, 'faculty')) { // the "faculty" post type is faculty-only
    const url = wpUrl(p); if (!url || seen.has(url)) continue; seen.add(url)
    const acf = p.acf || {}
    const name = decode(`${acf.first_name || ''} ${acf.middle_initial || ''} ${acf.last_name || ''}`.replace(/\s+/g, ' ').trim()) || flipName(p.title?.rendered || '')
    if (!name) continue
    const email = (acf.email || '').trim()
    out.push(emptyEntry({ name, title: decode(acf.title || '') || 'Faculty', dept: 'Law', college: 'Law', email, emailVerified: !!email, facultyPage: url, source: 'law-wp' }))
  }
  console.log(`Law: ${out.length} faculty`); return out
}
async function scrapeOtherColleges() {
  const r = await Promise.all([scrapeCOS(), scrapeCSSH(), scrapeBouve(), scrapeDMSB(), scrapeLaw()])
  return r.flat()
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
  // upsert in chunks, with retry on transient network failures ("fetch failed")
  let ok = 0
  for (let i = 0; i < rows.length; i += 100) {
    const chunk = rows.slice(i, i + 100)
    let done = false
    for (let attempt = 1; attempt <= 4 && !done; attempt++) {
      try {
        const { error } = await sb.from('faculty_directory').upsert(chunk, { onConflict: 'faculty_page', ignoreDuplicates: false })
        if (error) { console.error(`  chunk ${i}-${i + chunk.length} error: ${error.message}`); done = true; break }
        ok += chunk.length; done = true
      } catch (e) {
        console.warn(`  chunk ${i} attempt ${attempt} failed (${e.message}); retrying…`)
        await sleep(1500 * attempt)
      }
    }
    if (!done) console.error(`  chunk ${i}-${i + chunk.length} gave up after retries`)
  }
  console.log(`✔ upserted ${ok} rows to faculty_directory`)
}

async function main() {
  // Expansion mode: harvest only the newer colleges (all via free WP REST) and upsert.
  if (has('--new-only')) {
    const entries = await scrapeOtherColleges()
    const verified = entries.filter(e => e.emailVerified).length
    console.log(`\nHarvested ${entries.length} faculty from COS/CSSH/Bouvé/DMSB/Law; ${verified} verified emails, ${entries.length - verified} guessed`)
    await upsert(entries)
    return
  }
  let entries
  if (has('--upsert-only')) {
    entries = JSON.parse(readFileSync(CACHE, 'utf8'))
    console.log(`Loaded ${entries.length} cached entries`)
  } else {
    const coe = has('--khoury-only') ? [] : await scrapeCOE()
    const khoury = has('--coe-only') ? [] : await scrapeKhoury()
    const others = (has('--coe-only') || has('--khoury-only')) ? [] : await scrapeOtherColleges()
    entries = [...coe, ...khoury, ...others]
    const verified = entries.filter(e => e.emailVerified).length
    console.log(`\nHarvested ${entries.length} faculty (COE ${coe.length}, Khoury ${khoury.length}, others ${others.length}); ${verified} verified emails, ${entries.length - verified} guessed`)
    mkdirSync('data', { recursive: true })
    writeFileSync(CACHE, JSON.stringify(entries, null, 2))
    console.log(`Cached -> ${CACHE}`)
  }
  await upsert(entries)
}
main().catch(e => { console.error(e); process.exit(1) })
