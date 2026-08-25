import type { Contact, UserProfile } from './types'
import { splitCsv } from './utils'

export type FitLevel = 'strong' | 'moderate' | 'weak' | 'unknown'

export interface FitResult {
  level: FitLevel
  score: number
  matchedTerms: string[]
  gapTerms: string[]   // topics the professor lists that the student profile doesn't cover
}

// Common CS/ML/bio abbreviation <-> full-term aliases, so "ML" and "machine learning"
// (or "NLP" / "natural language processing") count as the same token when overlapping.
const SYNONYMS: Record<string, string[]> = {
  ml: ['machine learning'],
  ai: ['artificial intelligence'],
  nlp: ['natural language processing'],
  cv: ['computer vision'],
  rl: ['reinforcement learning'],
  dl: ['deep learning'],
  hci: ['human computer interaction', 'human-computer interaction'],
  iot: ['internet of things'],
  bme: ['biomedical engineering'],
  robotics: ['robot', 'robots'],
  security: ['cybersecurity', 'infosec'],
  privacy: ['differential privacy'],
  networking: ['networks', 'network'],
  bioinformatics: ['computational biology'],
}

const STOPWORDS = new Set([
  'and', 'or', 'the', 'a', 'an', 'of', 'for', 'in', 'on', 'with', 'to', 'is', 'are',
  'research', 'interests', 'interest', 'skills', 'coursework', 'work', 'general',
])

function tokenize(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/i)
    .map(w => w.trim())
    .filter(w => w.length > 1 && !STOPWORDS.has(w))
  return new Set(words)
}

function expandWithSynonyms(tokens: Set<string>): Set<string> {
  const expanded = new Set(tokens)
  for (const t of tokens) {
    const aliases = SYNONYMS[t]
    if (aliases) aliases.forEach(a => expanded.add(a))
    // reverse lookup: full term -> abbreviation
    for (const [abbr, fulls] of Object.entries(SYNONYMS)) {
      if (fulls.includes(t)) expanded.add(abbr)
    }
  }
  return expanded
}

function overlap(a: Set<string>, b: Set<string>): string[] {
  const matches: string[] = []
  for (const t of a) {
    if (b.has(t)) matches.push(t)
  }
  return matches
}

export function computeFitScore(contact: Contact, profile: UserProfile): FitResult {
  const studentText = [profile.skills, profile.researchInterests, profile.coursework].filter(Boolean).join(', ')
  const profTextParts = [contact.area, contact.researchSummary, ...splitCsv(contact.topicKeywords)].filter(Boolean)
  const profText = profTextParts.join(', ')

  if (!studentText.trim() || !profText.trim()) {
    return { level: 'unknown', score: 0, matchedTerms: [], gapTerms: [] }
  }

  const studentTokens = expandWithSynonyms(tokenize(studentText))
  const profTokens = expandWithSynonyms(tokenize(profText))
  const matchedTerms = overlap(studentTokens, profTokens)
  const score = matchedTerms.length

  // Gaps: the professor's stated areas/topic keywords the student profile doesn't cover.
  const keyText = [contact.area, ...splitCsv(contact.topicKeywords)].filter(Boolean).join(', ')
  const gapTerms = [...tokenize(keyText)].filter(t => !studentTokens.has(t)).slice(0, 8)

  const level: FitLevel = score >= 3 ? 'strong' : score >= 1 ? 'moderate' : 'weak'
  return { level, score, matchedTerms, gapTerms }
}
