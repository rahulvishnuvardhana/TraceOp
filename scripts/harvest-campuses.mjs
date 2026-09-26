// Regenerate the campus classification data in src/lib/facultyCampus.ts.
//
//   node scripts/harvest-campuses.mjs        # prints the add(...) block + a summary
//
// Source: the Khoury people directory's public per-campus listings, which are the
// only NEU directory that exposes a campus/location facet. Each campus is a facet
// term id used in the URL ?filters[0]=locations|<id>; results are server-rendered
// and paginated at /people/page/<N>/. We harvest EVERY page of EVERY campus (the
// original map only captured page 1, so satellite faculty beyond page 1 wrongly
// defaulted to Boston). Output: only people with a satellite appointment are kept;
// genuine Boston+satellite duals carry Boston too. Paste the printed block over the
// add(...) lines in src/lib/facultyCampus.ts. Respectful: rate-limited, descriptive UA.

const UA = 'TraceOp faculty-directory seed (one-time; personal academic outreach)'
const sleep = ms => new Promise(r => setTimeout(r, ms))

// campus label -> Khoury directory location facet term id
const CAMPUS_IDS = {
  Boston: 1072, Seattle: 1079, 'Silicon Valley': 1080, Vancouver: 1082,
  Oakland: 41338, Arlington: 39645, Portland: 26564, Miami: 42119,
  London: 1078, 'New York City': 60604,
}
const CAMPUS_ORDER = Object.keys(CAMPUS_IDS)

const pageUrl = (id, page) => {
  const base = 'https://www.khoury.northeastern.edu/people'
  const qs = `?filters%5B0%5D=locations%7C${id}`
  return page === 1 ? `${base}/${qs}` : `${base}/page/${page}/${qs}`
}

// Extract person slug -> display name from a directory page's HTML.
function extractPeople(html) {
  const map = new Map()
  const re = /<a\b[^>]*href="https:\/\/www\.khoury\.northeastern\.edu\/people\/([^\/?"#]+)\/?"[^>]*>([\s\S]*?)<\/a>/g
  let m
  while ((m = re.exec(html))) {
    const slug = m[1]
    if (!slug || slug === 'page') continue
    const text = m[2].replace(/<[^>]+>/g, '')
      .replace(/&#8217;|&#039;|&#39;/g, "'").replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ').trim()
    if (!text || /^read bio$/i.test(text) || !/[a-z]/i.test(text)) continue
    if (!map.has(slug) || map.get(slug).length < text.length) map.set(slug, text)
  }
  return map
}

async function harvest() {
  const bySlug = new Map() // slug -> { name, campuses:Set }
  for (const [campus, id] of Object.entries(CAMPUS_IDS)) {
    let total = 0
    for (let page = 1; page <= 30; page++) {
      let html
      try {
        const res = await fetch(pageUrl(id, page), { headers: { 'User-Agent': UA } })
        if (res.status === 404) break
        html = await res.text()
      } catch (e) { console.warn(`  ${campus} p${page} fetch error ${e.message}`); break }
      const people = extractPeople(html)
      if (!people.size) break
      let added = 0
      for (const [slug, name] of people) {
        const rec = bySlug.get(slug) || { name, campuses: new Set() }
        if (!rec.campuses.has(campus)) added++
        rec.campuses.add(campus)
        if (name.length > rec.name.length) rec.name = name
        bySlug.set(slug, rec)
      }
      total += people.size
      if (added === 0 && page > 1) break // out-of-range pages clamp to the last page
      await sleep(250)
    }
    console.error(`${campus.padEnd(16)} ~${total} person-rows`)
  }
  return bySlug
}

function toBlock(bySlug) {
  // name -> union of campuses (dedup people who share a display name)
  const byName = {}
  for (const { name, campuses } of bySlug.values()) {
    ;(byName[name] ??= new Set())
    for (const c of campuses) byName[name].add(c)
  }
  const byCampus = Object.fromEntries(CAMPUS_ORDER.map(c => [c, []]))
  let kept = 0
  for (const [name, set] of Object.entries(byName)) {
    if (![...set].some(c => c !== 'Boston')) continue // Boston-only -> rely on the default
    kept++
    for (const c of set) byCampus[c].push(name)
  }
  for (const c of CAMPUS_ORDER) byCampus[c].sort((a, b) => a.localeCompare(b))
  const esc = s => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
  const lines = []
  for (const c of CAMPUS_ORDER) {
    if (!byCampus[c].length) continue
    lines.push(`add('${c}', [${byCampus[c].map(n => `'${esc(n)}'`).join(', ')}])`)
  }
  return { block: lines.join('\n'), kept, byCampus }
}

const bySlug = await harvest()
const { block, kept, byCampus } = toBlock(bySlug)
console.error(`\nKept ${kept} satellite-tagged people:`)
for (const c of CAMPUS_ORDER) if (byCampus[c].length) console.error(`  ${c.padEnd(16)} ${byCampus[c].length}`)
console.error('\n--- paste the block below over the add(...) lines in src/lib/facultyCampus.ts ---\n')
console.log(block)
