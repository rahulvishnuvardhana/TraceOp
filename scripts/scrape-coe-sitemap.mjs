// Complete, clean re-scrape of the College of Engineering (COE) faculty.
//
//   node scripts/scrape-coe-sitemap.mjs            # scrape -> data/coe-faculty.json (no DB writes)
//   node scripts/scrape-coe-sitemap.mjs --upsert   # scrape + upsert to Supabase
//   node scripts/scrape-coe-sitemap.mjs --upsert --reconcile   # + delete stale/duplicate COE rows
//
// Why this exists: COE has no WP REST people endpoint, so the original harvest used
// Firecrawl page-scraping, which was lossy (346 of 857) and produced duplicates. The
// site DOES publish a complete faculty sitemap (faculty-sitemap.xml) of /people/ URLs,
// and each profile page carries the name, title, department, and a REAL email. We
// enumerate every URL, parse those fields, keep only faculty titles, dedupe by URL,
// and (with --reconcile) make the COE rows exactly match this fresh, complete set.

import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'
import { FACULTY_RE, abbrevDept, decode, guessEmail } from './facultyParse.mjs'

if (existsSync('.env.local')) for (const l of readFileSync('.env.local', 'utf8').split('\n')) {
  const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
}
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const UA = 'TraceOp faculty-directory seed (one-time; personal academic outreach)'
const SITEMAP = 'https://coe.northeastern.edu/faculty-sitemap.xml'
const CACHE = 'data/coe-faculty.json'
const args = process.argv.slice(2)
const has = f => args.includes(f)
const sleep = ms => new Promise(r => setTimeout(r, ms))

async function fetchText(url, tries = 3) {
  for (let i = 1; i <= tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA } })
      if (r.status === 404) return null
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return await r.text()
    } catch (e) { if (i === tries) return null; await sleep(600 * i) }
  }
  return null
}

function parseProfile(html, url) {
  if (!html) return null
  const name = decode((html.match(/<h1[^>]*class="h2"[^>]*>([^<]+)<\/h1>/i)?.[1]
    || html.match(/<title>([^<]+?)\s*-\s*Northeastern/i)?.[1] || '').trim())
  if (!name) return null

  // Text after the name, tags stripped, to non-empty lines.
  const afterH1 = html.split(/<h1[^>]*class="h2"[^>]*>/i)[1] || html
  const lines = afterH1
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/&nbsp;/g, ' ').replace(/<[^>]+>/g, '\n')
    .split('\n').map(s => decode(s).replace(/[,\s]+$/,'').trim()).filter(Boolean)

  // First role line that reads like a title; the following line is its unit/department.
  let title = '', dept = ''
  for (let i = 0; i < lines.length; i++) {
    if (/^contact$/i.test(lines[i])) break
    if (FACULTY_RE.test(lines[i]) && lines[i].length < 80) { title = lines[i]; dept = lines[i + 1] || ''; break }
  }
  if (!title) return null // not a faculty title -> skip (staff/admin)

  // Department: the line after the title, if it looks like a unit (not another role/contact).
  if (!dept || FACULTY_RE.test(dept) || /^(contact|social|360|boston|\+?\d)/i.test(dept)) dept = ''
  const email = (html.match(/mailto:([^"'\s]+@northeastern\.edu)/i)?.[1] || '').toLowerCase()

  return {
    name, title,
    dept: abbrevDept(dept) || 'COE',
    college: 'COE',
    email: email || guessEmail(name),
    emailVerified: !!email,
    facultyPage: url.replace(/\/$/, ''),
    source: 'coe-sitemap',
    scrapedAt: new Date().toISOString(),
  }
}

async function scrapeAll() {
  console.log('Fetching sitemap…')
  const xml = await fetchText(SITEMAP)
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/gi)].map(m => m[1]).filter(u => /\/people\//.test(u))
  console.log(`${urls.length} people URLs`)

  const out = [], seen = new Set()
  let done = 0, skipped = 0
  for (const url of urls) {
    const e = parseProfile(await fetchText(url), url)
    done++
    if (!e) { skipped++; }
    else if (!seen.has(e.facultyPage)) { seen.add(e.facultyPage); out.push(e) }
    if (done % 100 === 0) console.log(`  ${done}/${urls.length} (kept ${out.length}, skipped non-faculty ${skipped})`)
    await sleep(150)
  }
  const verified = out.filter(e => e.emailVerified).length
  console.log(`\nKept ${out.length} faculty (${verified} real emails, ${out.length - verified} guessed). Skipped ${skipped} non-faculty/blank.`)
  mkdirSync('data', { recursive: true })
  writeFileSync(CACHE, JSON.stringify(out, null, 2))
  console.log(`Cached -> ${CACHE}`)
  return out
}

async function main() {
  let out
  if (has('--from-cache') && existsSync(CACHE)) {
    out = JSON.parse(readFileSync(CACHE, 'utf8'))
    console.log(`Loaded ${out.length} faculty from ${CACHE}`)
  } else {
    out = await scrapeAll()
  }

  if (!has('--upsert')) { console.log('\n(dry run — pass --upsert to write to Supabase)'); return }
  if (!SB_URL || !SB_KEY) { console.error('Supabase not configured'); process.exit(1) }
  const sb = createClient(SB_URL, SB_KEY, { auth: { persistSession: false } })
  const rows = out.map(e => ({
    name: e.name, dept: e.dept, college: e.college, title: e.title, email: e.email || null,
    email_verified: e.emailVerified, faculty_page: e.facultyPage, source: e.source, scraped_at: e.scrapedAt,
  }))
  let ok = 0
  for (let i = 0; i < rows.length; i += 100) {
    const chunk = rows.slice(i, i + 100)
    for (let a = 1; a <= 4; a++) {
      try { const { error } = await sb.from('faculty_directory').upsert(chunk, { onConflict: 'faculty_page', ignoreDuplicates: false }); if (error) { console.error(`chunk ${i}: ${error.message}`); break } ok += chunk.length; break }
      catch (e) { console.warn(`chunk ${i} try ${a}: ${e.message}`); await sleep(1500 * a) }
    }
  }
  console.log(`✔ upserted ${ok} COE rows`)

  if (has('--reconcile')) {
    // Delete COE rows not in the fresh set (departed faculty + duplicate/stale URLs).
    const keep = new Set(out.map(e => e.facultyPage))
    const { data: existing } = await sb.from('faculty_directory').select('id, faculty_page').eq('college', 'COE')
    const stale = (existing || []).filter(r => !keep.has((r.faculty_page || '').replace(/\/$/, '')))
    console.log(`Reconcile: ${stale.length} stale/duplicate COE rows to delete`)
    for (let i = 0; i < stale.length; i += 100) {
      const ids = stale.slice(i, i + 100).map(r => r.id)
      const { error } = await sb.from('faculty_directory').delete().in('id', ids)
      if (error) console.error(`delete chunk ${i}: ${error.message}`)
    }
    console.log('✔ reconcile complete')
  }
}
main().catch(e => { console.error(e); process.exit(1) })
