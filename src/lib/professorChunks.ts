import type { Contact } from './types'

/**
 * Break a professor's gathered intel into self-contained retrieval chunks.
 * Only sanctioned, already-stored fields are used — no new scraping here.
 * Pure (no model deps) so it can be unit-tested and reused freely.
 */
export function buildProfessorChunks(c: Contact): string[] {
  const label = c.name || 'This professor'
  const chunks: string[] = []

  if (c.researchSummary?.trim()) {
    chunks.push(`${label} — research summary: ${c.researchSummary.trim()}`)
  }
  if (c.pitchAngle?.trim()) {
    chunks.push(`${label} — pitch angle / fit: ${c.pitchAngle.trim()}`)
  }
  if (c.labName?.trim() || c.area?.trim()) {
    chunks.push(`${label} — lab: ${c.labName || '—'}; area: ${c.area || '—'}; dept: ${c.dept || '—'}.`)
  }
  if (c.topicKeywords?.trim()) {
    chunks.push(`${label} — topic keywords: ${c.topicKeywords.trim()}`)
  }
  if (c.hiringNote?.trim()) {
    chunks.push(`${label} — hiring status (${c.isHiring}): ${c.hiringNote.trim()}`)
  }
  for (const p of c.recentPapers ?? []) {
    if (p.title?.trim()) chunks.push(`${label} — recent paper${p.year ? ` (${p.year})` : ''}: ${p.title.trim()}`)
  }
  for (const g of c.grants ?? []) {
    if (g.title?.trim()) chunks.push(`${label} — grant (${g.agency}): ${g.title.trim()}${g.amount ? `, ${g.amount}` : ''}`)
  }
  return chunks
}
