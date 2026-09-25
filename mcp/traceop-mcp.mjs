#!/usr/bin/env node
// TraceOp MCP server — lets your own Claude agent drive the job search.
// Stateless tools (no DB): search_jobs (public ATS boards), assess_fit,
// draft_pitch, tailor_resume (Google Gemini Flash — same free model and
// anti-hallucination prompts as the app). Config: env
// GOOGLE_GENERATIVE_AI_API_KEY, or a traceop.config.json in cwd with
// { googleApiKey, profile, companies }.

import { readFileSync, existsSync } from 'node:fs'
import { generateText } from 'ai'
import { google } from '@ai-sdk/google'
import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { ListToolsRequestSchema, CallToolRequestSchema } from '@modelcontextprotocol/sdk/types.js'

let cfg = {}
if (existsSync('traceop.config.json')) { try { cfg = JSON.parse(readFileSync('traceop.config.json', 'utf8')) } catch {} }
// The @ai-sdk/google provider reads GOOGLE_GENERATIVE_AI_API_KEY from the env.
if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY && cfg.googleApiKey) process.env.GOOGLE_GENERATIVE_AI_API_KEY = cfg.googleApiKey
const API_KEY = process.env.GOOGLE_GENERATIVE_AI_API_KEY || ''
// "gemini-flash-latest" is an alias that always resolves to the current free
// flash model, so the server does not break when a pinned version is retired.
const AI_MODEL = 'gemini-flash-latest'
const DEFAULT_PROFILE = cfg.profile || {}
const DEFAULT_COMPANIES = cfg.companies || [
  { source: 'greenhouse', slug: 'stripe', label: 'Stripe' },
  { source: 'greenhouse', slug: 'databricks', label: 'Databricks' },
  { source: 'ashby', slug: 'ramp', label: 'Ramp' },
  { source: 'lever', slug: 'palantir', label: 'Palantir' },
]

// ── ATS job sources (public JSON only — no scraping) ──
const stripHtml = (h) => (h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
const cap = (s, n = 4000) => (s && s.length > n ? s.slice(0, n) : s || '')
function endpointFor(c) {
  if (c.source === 'greenhouse') return `https://boards-api.greenhouse.io/v1/boards/${c.slug}/jobs?content=true`
  if (c.source === 'lever') return `https://api.lever.co/v0/postings/${c.slug}?mode=json`
  return `https://api.ashbyhq.com/posting-api/job-board/${c.slug}?includeCompensation=false`
}
function normalize(json, c) {
  if (c.source === 'greenhouse') return (json?.jobs || []).map(j => ({ title: j.title, company: c.label || c.slug, location: j.location?.name || '', url: j.absolute_url, postedAt: j.updated_at || '', description: cap(stripHtml(j.content)) }))
  if (c.source === 'lever') return (json || []).map(j => ({ title: j.text, company: c.label || c.slug, location: j.categories?.location || '', url: j.hostedUrl, postedAt: j.createdAt ? new Date(j.createdAt).toISOString() : '', description: cap(j.descriptionPlain || stripHtml(j.description)) }))
  return (json?.jobs || []).filter(j => j.isListed !== false).map(j => ({ title: j.title, company: c.label || c.slug, location: j.location || '', url: j.jobUrl || j.applyUrl, postedAt: j.publishedAt || '', description: cap(j.descriptionPlain || stripHtml(j.descriptionHtml)) }))
}
async function fetchJobs(companies) {
  const out = await Promise.all(companies.map(async c => {
    try { const r = await fetch(endpointFor(c), { headers: { Accept: 'application/json' } }); if (!r.ok) return []; return normalize(await r.json(), c).filter(j => j.title && j.url) } catch { return [] }
  }))
  const seen = new Set(); const jobs = []
  for (const j of out.flat()) { if (seen.has(j.url)) continue; seen.add(j.url); jobs.push(j) }
  return jobs.sort((a, b) => (b.postedAt || '').localeCompare(a.postedAt || ''))
}

// ── Prompts (same anti-hallucination stance as the app) ──
function profileBlock(p) {
  return `Program: ${p.program || 'n/a'}; Skills: ${p.skills || 'n/a'}; Interests: ${p.researchInterests || 'n/a'}; Highlights: ${p.resumeHighlights || 'n/a'}; GitHub: ${p.githubUrl || 'n/a'}.`
}
const PROMPTS = {
  assess_fit: (jd, p) => ({
    system: 'You are a co-op/internship strategist. Ground every claim in the JD + candidate profile. Never invent company facts, salaries, or a hiring manager. If unsure, say so. Use ## headers.',
    user: `Assess this candidate for the role.\n\nJOB DESCRIPTION:\n"""${jd}"""\n\nCANDIDATE: ${profileBlock(p)}\n\nSections: ## Fit Verdict (Strong/Moderate/Weak + why) · ## Skills They Want vs What You Have (table) · ## Increase Your Chances (3-5 concrete actions) · ## What The Work Involves · ## How To Reach The Hiring Manager (no invented names/emails) · ## Public Context (only verifiable; else say "not enough verified info").`,
  }),
  draft_pitch: (jd, p) => ({
    system: 'You write concise, specific cold outreach to hiring managers for a co-op/internship. Never fabricate names, emails, or connections.',
    user: `Write a <130-word outreach message.\n\nJOB DESCRIPTION:\n"""${jd}"""\n\nCANDIDATE: ${profileBlock(p)}\n\nReference one specific JD point tied to one concrete thing the candidate did; one low-friction ask; no "I hope this finds you well". End with a "How to reach them:" line of practical channels (no invented specifics).`,
  }),
  tailor_resume: (jd, p) => ({
    system: 'You give concrete resume-tailoring edits for a specific job. Only reframe real experience; never invent it. Tag each bullet with its source fact and surface gaps as questions.',
    user: `Tailor the resume for this role.\n\nJOB DESCRIPTION:\n"""${jd}"""\n\nCANDIDATE: ${profileBlock(p)}\n\nSections: ## Keywords To Add · ## Bullets To Reframe (each ending "— source: <profile fact>") · ## Summary Line · ## Gaps — answer, don't invent (JD requirements not supported, as questions) · ## What To Cut.`,
  }),
}
async function runPrompt(kind, jd, profile) {
  if (!API_KEY) return 'Error: no GOOGLE_GENERATIVE_AI_API_KEY (set env or googleApiKey in traceop.config.json). Get a free key at https://aistudio.google.com/apikey.'
  if (!jd || !jd.trim()) return 'Error: jobDescription is required.'
  const p = { ...DEFAULT_PROFILE, ...(profile || {}) }
  const { system, user } = PROMPTS[kind](jd, p)
  const { text } = await generateText({ model: google(AI_MODEL), system, prompt: user, maxOutputTokens: 1500 })
  return text
}

// ── MCP wiring ──
const TOOLS = [
  {
    name: 'search_jobs',
    description: 'Search open roles from public company ATS boards (Greenhouse/Lever/Ashby). No scraping.',
    inputSchema: { type: 'object', properties: {
      companies: { type: 'array', description: 'Boards to search; defaults to your configured list.', items: { type: 'object', properties: { source: { type: 'string', enum: ['greenhouse', 'lever', 'ashby'] }, slug: { type: 'string' }, label: { type: 'string' } }, required: ['source', 'slug'] } },
      query: { type: 'string', description: 'Filter by title/company substring.' },
      freshnessDays: { type: 'number', description: 'Only roles posted within N days.' },
    } },
  },
  { name: 'assess_fit', description: 'Honest fit assessment of a job description against your profile (grounded, no invented experience).', inputSchema: { type: 'object', properties: { jobDescription: { type: 'string' }, profile: { type: 'object' } }, required: ['jobDescription'] } },
  { name: 'draft_pitch', description: 'Draft a concise hiring-manager outreach message for a job.', inputSchema: { type: 'object', properties: { jobDescription: { type: 'string' }, profile: { type: 'object' } }, required: ['jobDescription'] } },
  { name: 'tailor_resume', description: 'Resume-tailoring advice with per-bullet provenance and gap questions.', inputSchema: { type: 'object', properties: { jobDescription: { type: 'string' }, profile: { type: 'object' } }, required: ['jobDescription'] } },
]

const server = new Server({ name: 'traceop', version: '1.0.0' }, { capabilities: { tools: {} } })
server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }))
server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args = {} } = req.params
  try {
    if (name === 'search_jobs') {
      const companies = Array.isArray(args.companies) && args.companies.length ? args.companies : DEFAULT_COMPANIES
      let jobs = await fetchJobs(companies)
      if (args.query) { const q = String(args.query).toLowerCase(); jobs = jobs.filter(j => `${j.title} ${j.company}`.toLowerCase().includes(q)) }
      if (args.freshnessDays) { const cutoff = Date.now() - Number(args.freshnessDays) * 864e5; jobs = jobs.filter(j => j.postedAt && new Date(j.postedAt).getTime() >= cutoff) }
      const top = jobs.slice(0, 30)
      const text = top.length
        ? `${jobs.length} roles found (showing ${top.length}):\n\n` + top.map(j => `• ${j.title} — ${j.company}${j.location ? ` · ${j.location}` : ''}\n  ${j.url}`).join('\n')
        : 'No roles found for those boards/filters.'
      return { content: [{ type: 'text', text }] }
    }
    if (name === 'assess_fit' || name === 'draft_pitch' || name === 'tailor_resume') {
      const text = await runPrompt(name, args.jobDescription, args.profile)
      return { content: [{ type: 'text', text }] }
    }
    return { content: [{ type: 'text', text: `Unknown tool: ${name}` }], isError: true }
  } catch (e) {
    return { content: [{ type: 'text', text: `Error: ${e?.message || e}` }], isError: true }
  }
})

await server.connect(new StdioServerTransport())
console.error('[traceop-mcp] ready on stdio')
