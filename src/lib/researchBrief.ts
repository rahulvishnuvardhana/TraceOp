// The "Builder's Brief" — a paper decoded for a master's student deciding whether
// to read it and how to use it for their own project. Shared by the API (prompt)
// and the UI (types).

export type TechItem = { name: string; why: string }
export type ReadingMapItem = { section: string; read: 'read' | 'skim' | 'skip'; why: string }
export type JargonItem = { term: string; plain: string }
export type HowObtainedItem = { result: string; method: string }

export interface ForYourProject {
  howToUse: string
  extensionIdeas: string[]
  difficulty: string
  computeNeeds: string
  skillsNeeded: string[]
}

export interface ResearchBrief {
  tldr: string
  problem: string
  whyItMatters: string
  priorLimitations: string
  solution: string
  howItWorks: string[]
  techStack: TechItem[]
  data: string
  results: string[]
  howObtained: HowObtainedItem[]
  limitations: string[]
  futureWork: string[]
  improvements: string[]
  whenContext: string
  forYourProject: ForYourProject
  readingMap: ReadingMapItem[]
  jargon: JargonItem[]
}

// A saved library entry (localStorage).
export interface SavedPaper {
  id: string            // arXiv id
  title: string
  authors: string[]
  published: string
  categories: string[]
  absUrl: string
  pdfUrl: string
  brief: ResearchBrief
  confidence: 'high' | 'low'
  context?: string      // paper text used for grounding (for "Ask this paper")
  savedAt: string       // ISO
}

export const PAPERS_KEY = 'traceop-papers-v1'

export const BRIEF_PROMPT = `You are decoding a research paper for a master's engineering student who must quickly decide whether to read it and how to use it for their OWN project. Be precise, plain-spoken, and HONEST.

Rules:
- Use ONLY what the paper text supports. Never invent results, numbers, datasets, methods, or claims.
- If something is not stated in the provided text, write "not stated" for string fields, or leave arrays empty. Do not guess.
- When you report results/metrics, quote the paper's REAL numbers.
- For "howObtained", tie each headline result to the specific method, experiment, tech, and settings the paper used to obtain it (empty array if the paper doesn't say).
- "futureWork" must be the paper's OWN stated next steps (empty if none). "improvements" are YOUR reasoned suggestions to push the method further — never present them as claims the paper makes.
- Explain in plain English a smart non-expert can follow; expand jargon rather than repeating it.

Return ONLY this JSON object (no prose, no code fences):
{
  "tldr": "2-3 sentences a busy student can read in ~60 seconds",
  "problem": "the gap or pain this paper addresses",
  "whyItMatters": "why this problem is worth solving",
  "priorLimitations": "what earlier approaches did and where they fell short (or 'not stated')",
  "solution": "the core idea/contribution, in plain terms",
  "howItWorks": ["plain, step-by-step points describing the method"],
  "techStack": [{"name":"tool/framework/model/architecture used","why":"what it was used for"}],
  "data": "datasets: name, size, source (or 'not stated')",
  "results": ["key results with the paper's REAL numbers, versus baselines where the paper gives them"],
  "howObtained": [{"result":"a specific headline result/number","method":"the exact technique, experimental setup, dataset, metric, and settings the paper used to obtain THAT result"}],
  "limitations": ["limitations or open questions the paper itself states"],
  "futureWork": ["future directions the PAPER itself proposes (empty array if it states none)"],
  "improvements": ["concrete ways to improve or strengthen the method further — your reasoned suggestions grounded in the paper's approach (NOT claims the paper makes)"],
  "whenContext": "date/venue/lineage context (or 'not stated')",
  "forYourProject": {
    "howToUse": "how a master's student could realistically use or build on this in their own project",
    "extensionIdeas": ["concrete project or extension ideas"],
    "difficulty": "Beginner | Intermediate | Advanced (to reproduce)",
    "computeNeeds": "hardware/compute needed to reproduce (or 'not stated')",
    "skillsNeeded": ["skills, libraries, or math you'd need"]
  },
  "readingMap": [{"section":"section name","read":"read | skim | skip","why":"one short reason"}],
  "jargon": [{"term":"technical term used in the paper","plain":"one-line plain-English explanation"}]
}`
