import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { makeContact, makeProfile } from './fixtures'

// These exercise the real embedder, live Supabase, and the AI route. They are
// slow / require network + .env.local, so they're OFF by default. Enable with:
//   RUN_LIVE=1 npm test
const LIVE = !!process.env.RUN_LIVE

function loadEnvLocal() {
  if (!existsSync('.env.local')) return
  for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}

const cos = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0)

describe.skipIf(!LIVE)('live integration (RUN_LIVE=1)', () => {
  it('embed() returns a 384-dim unit vector', async () => {
    const { embed } = await import('@/lib/embed')
    const v = await embed('reinforcement learning for robotics')
    expect(v).toHaveLength(384)
    expect(Math.sqrt(cos(v, v))).toBeCloseTo(1, 3)
  }, 120000)

  it('embed() places related text closer than unrelated text', async () => {
    const { embed } = await import('@/lib/embed')
    const a = await embed('reinforcement learning')
    const b = await embed('RL for legged robots')
    const c = await embed('best pizza in Naples')
    expect(cos(a, b)).toBeGreaterThan(cos(a, c))
  }, 120000)

  it('retrieveNorms() returns a relevant corpus chunk', async () => {
    loadEnvLocal()
    const { retrieveNorms } = await import('@/lib/rag')
    const hits = await retrieveNorms('how soon should I follow up if a professor has not replied?', 3)
    expect(hits.length).toBeGreaterThan(0)
    expect(hits.join(' ').toLowerCase()).toMatch(/follow|cadence|timing|silent/)
  }, 120000)

  it('/api/ai returns 400 on invalid JSON', async () => {
    const { POST } = await import('@/app/api/ai/route')
    const res = await POST(new Request('http://localhost/api/ai', { method: 'POST', body: 'not json' }))
    expect(res.status).toBe(400)
  })

  it('/api/ai returns 400 when a contact-requiring mode has no contact', async () => {
    const { POST } = await import('@/app/api/ai/route')
    const res = await POST(
      new Request('http://localhost/api/ai', {
        method: 'POST',
        body: JSON.stringify({ mode: 'email', profile: makeProfile({ apiKey: 'sk-ant-test' }) }),
      }),
    )
    expect(res.status).toBe(400)
  })

  it('/api/ai returns 401 when no API key is available', async () => {
    const saved = process.env.ANTHROPIC_API_KEY
    delete process.env.ANTHROPIC_API_KEY
    const { POST } = await import('@/app/api/ai/route')
    const res = await POST(
      new Request('http://localhost/api/ai', {
        method: 'POST',
        body: JSON.stringify({ mode: 'email', contact: makeContact(), profile: makeProfile({ apiKey: '' }) }),
      }),
    )
    expect(res.status).toBe(401)
    if (saved) process.env.ANTHROPIC_API_KEY = saved
  })
})
