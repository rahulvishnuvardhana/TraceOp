'use client'

import { Reveal } from './Reveal'

const mono = 'var(--font-ibm-plex-mono)'
const condensed = 'var(--font-condensed)'

function SectionHead({ eyebrow, title, accent, sub }: { eyebrow: string; title: string; accent?: string; sub?: string }) {
  return (
    <Reveal style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 44px' }}>
      <div style={{ fontFamily: mono, fontSize: 11.5, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--accent-bright)' }}>{eyebrow}</div>
      <h2 style={{ fontFamily: condensed, fontWeight: 800, textTransform: 'uppercase', fontSize: 'clamp(30px, 4vw, 46px)', lineHeight: 0.95, color: 'var(--ink)', margin: '12px 0 0' }}>
        {title}{accent ? <> <span style={{ color: 'var(--accent-bright)' }}>{accent}</span></> : null}
      </h2>
      {sub && <p style={{ fontFamily: mono, fontSize: 14, lineHeight: 1.7, color: 'var(--ink-soft)', margin: '14px 0 0' }}>{sub}</p>}
    </Reveal>
  )
}

const STEPS = [
  { n: '01', t: 'Set your verified profile', b: 'Paste your resume once. TraceOp locks in your real skills, gaps, and eligibility. That is the ground truth every draft must obey.' },
  { n: '02', t: 'Discover fit-scored roles & faculty', b: 'Live co-op roles from public ATS boards and 732 Northeastern faculty, each scored against your profile with the matched keywords shown.' },
  { n: '03', t: 'Act on your next move', b: 'The dashboard ranks what needs you now — draft honest outreach, track every reply, and never let a follow-up go cold.' },
]

export function HowItWorks() {
  return (
    <section id="how" style={{ maxWidth: 1120, margin: '0 auto', padding: '72px 24px 40px' }}>
      <SectionHead eyebrow="How it works" title="From resume to" accent="offer" sub="Three moves. No spreadsheets, no guesswork, no fabrication." />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 18 }}>
        {STEPS.map((s, i) => (
          <Reveal key={s.n} delay={i * 0.08}>
            <div style={{ height: '100%', background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 16, padding: '26px 24px' }}>
              <div style={{ fontFamily: condensed, fontWeight: 800, fontSize: 'clamp(34px, 4vw, 52px)', lineHeight: 1, color: 'var(--accent-soft)', WebkitTextStroke: '1px var(--accent)' }}>{s.n}</div>
              <div style={{ fontFamily: 'var(--font-space-grotesk)', fontWeight: 700, fontSize: 17, color: 'var(--ink)', marginTop: 14 }}>{s.t}</div>
              <p style={{ fontFamily: mono, fontSize: 13, lineHeight: 1.65, color: 'var(--ink-soft)', margin: '10px 0 0' }}>{s.b}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

const TRUST = [
  { t: 'Never fabricates', b: 'Every resume bullet traces to a fact you control. Missing evidence becomes a [gap] to answer, not an invention.' },
  { t: 'Sanctioned sources only', b: 'OpenAlex, public ATS boards, NSF & NIH. No scraping of gated data, no LinkedIn harvesting, no grey-area feeds.' },
  { t: 'Eligibility-first', b: 'Drafts respect your real status — visa, CPT/OPT, graduation — so you never pitch a role you can’t take.' },
  { t: 'Private to your account', b: 'Your profile and pipeline live in your own account, isolated by row level security. One account can never read another.' },
]

export function TrustSection() {
  return (
    <section id="trust" style={{ position: 'relative', padding: '72px 24px' }}>
      <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse 60% 50% at 50% 50%, rgba(47,224,138,0.07) 0%, transparent 60%)' }} />
      <div style={{ position: 'relative', maxWidth: 1120, margin: '0 auto' }}>
        <SectionHead eyebrow="Honest by design" title="Trust you can" accent="verify" sub="An operator that tells you the truth — even when the truth is a gap." />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 18 }}>
          {TRUST.map((c, i) => (
            <Reveal key={c.t} delay={i * 0.07}>
              <div style={{ height: '100%', background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 16, padding: '22px 22px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <span style={{ color: 'var(--accent)', display: 'inline-flex', flexShrink: 0 }}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg></span>
                  <span style={{ fontFamily: 'var(--font-space-grotesk)', fontWeight: 700, fontSize: 15.5, color: 'var(--ink)' }}>{c.t}</span>
                </div>
                <p style={{ fontFamily: mono, fontSize: 13, lineHeight: 1.65, color: 'var(--ink-soft)', margin: '11px 0 0' }}>{c.b}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

export function CTASection() {
  return (
    <section style={{ padding: '40px 24px 96px' }}>
      <Reveal style={{ maxWidth: 900, margin: '0 auto' }}>
        <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 22, border: '1px solid var(--line-strong)', background: 'linear-gradient(120deg, #08130E 0%, #0C1A16 50%, #091512 100%)', padding: 'clamp(40px, 6vw, 72px) 32px', textAlign: 'center' }}>
          <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse at 50% 0%, rgba(47,224,138,0.22) 0%, transparent 60%)' }} />
          <div style={{ position: 'relative' }}>
            <h2 style={{ fontFamily: condensed, fontWeight: 800, textTransform: 'uppercase', fontSize: 'clamp(30px, 4vw, 46px)', lineHeight: 0.95, color: 'var(--ink)', margin: 0 }}>
              Run your search like an <span style={{ color: 'var(--accent-bright)' }}>operator</span>
            </h2>
            <p style={{ fontFamily: mono, fontSize: 15, lineHeight: 1.7, color: 'var(--ink-soft)', margin: '16px auto 0', maxWidth: 520 }}>
              Create your free account and see your next move in seconds. Your data stays private to you.
            </p>
            <a href="/signup" className="ui-btn" style={{ display: 'inline-block', marginTop: 28, padding: '14px 28px', borderRadius: 12, background: 'var(--accent)', color: '#04120B', fontFamily: 'var(--font-space-grotesk)', fontWeight: 600, fontSize: 15, textDecoration: 'none', border: '1px solid var(--accent)', boxShadow: 'var(--glow-accent)' }}>
              Create your account →
            </a>
          </div>
        </div>
      </Reveal>
    </section>
  )
}

export function Footer() {
  return (
    <footer style={{ borderTop: '1px solid var(--line)', padding: '32px 24px' }}>
      <div style={{ maxWidth: 1120, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <span style={{ width: 24, height: 24, borderRadius: 7, background: 'var(--accent)', display: 'grid', placeItems: 'center', color: '#04120B', fontFamily: 'var(--font-space-grotesk)', fontWeight: 800, fontSize: 13 }}>T</span>
          <span style={{ fontFamily: 'var(--font-space-grotesk)', fontWeight: 700, fontSize: 15, color: 'var(--ink)' }}>Trace<span style={{ color: 'var(--accent-bright)' }}>Op</span></span>
          <span style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-muted)', marginLeft: 8 }}>RA/TA + co-op copilot</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
          <div style={{ display: 'flex', gap: 16, fontFamily: mono, fontSize: 11.5 }}>
            <a href="/privacy" style={{ color: 'var(--ink-soft)', textDecoration: 'none' }}>Privacy</a>
            <a href="/terms" style={{ color: 'var(--ink-soft)', textDecoration: 'none' }}>Terms</a>
          </div>
          <div style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-muted)', textAlign: 'right', lineHeight: 1.6 }}>
            Built for Northeastern students · Public, sanctioned data only<br />Not affiliated with or endorsed by Northeastern University.
          </div>
        </div>
      </div>
    </footer>
  )
}
