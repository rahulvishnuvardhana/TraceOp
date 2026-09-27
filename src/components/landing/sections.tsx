'use client'

import { Reveal } from './Reveal'
import TornadoLogo from '@/components/TornadoLogo'

const inter = 'var(--font-inter), Inter, sans-serif'
const mono = 'var(--font-ibm-plex-mono), monospace'

function SectionHead({ eyebrow, title, accent, sub }: { eyebrow: string; title: string; accent?: string; sub?: string }) {
  return (
    <Reveal style={{ textAlign: 'center', maxWidth: 620, margin: '0 auto 44px' }}>
      <div className="t-eyebrow">{eyebrow}</div>
      <h2 className="t-h2" style={{ margin: '12px 0 0' }}>
        {title}{accent ? <> <span className="t-accent">{accent}</span></> : null}
      </h2>
      {sub && <p className="t-body" style={{ margin: '14px auto 0', maxWidth: 520 }}>{sub}</p>}
    </Reveal>
  )
}

const STEPS = [
  { n: '01', t: 'Set your verified profile', b: 'Upload your resume once. TraceOp locks in your real skills, gaps, and eligibility as the ground truth every draft must obey.' },
  { n: '02', t: 'Discover fit-scored roles & faculty', b: 'Live co-op roles from public boards and 2,649 Northeastern faculty, each scored to your profile with the matched keywords shown.' },
  { n: '03', t: 'Act on your next move', b: 'The dashboard ranks what needs you now. Draft honest outreach, track every reply, and never let a follow-up go cold.' },
]

export function HowItWorks() {
  return (
    <section id="how" style={{ maxWidth: 1120, margin: '0 auto', padding: '72px 24px 40px' }}>
      <SectionHead eyebrow="How it works" title="From resume to" accent="offer" sub="Three moves. No spreadsheets, no guesswork, no fabrication." />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(268px, 1fr))', gap: 18 }}>
        {STEPS.map((s, i) => (
          <Reveal key={s.n} delay={i * 0.08}>
            <div style={{ height: '100%', background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 16, padding: '28px 26px' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: 40, height: 40, padding: '0 12px', borderRadius: 10, background: 'var(--accent-soft)', border: '1px solid var(--line-strong)', fontFamily: inter, fontWeight: 700, fontSize: 17, color: 'var(--accent-bright)' }}>{s.n}</div>
              <div className="t-h3" style={{ marginTop: 16 }}>{s.t}</div>
              <p className="t-body" style={{ margin: '9px 0 0', fontSize: 15 }}>{s.b}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

const TRUST = [
  { t: 'Never fabricates', b: 'Every resume bullet traces to a fact you control. Missing evidence becomes a gap to answer, not an invention.' },
  { t: 'Sanctioned sources only', b: 'OpenAlex, public ATS boards, NSF and NIH. No scraping of gated data, no LinkedIn harvesting, no grey-area feeds.' },
  { t: 'Eligibility first', b: 'Drafts respect your real status (visa, CPT/OPT, graduation) so you never pitch a role you cannot take.' },
  { t: 'Private to your account', b: 'Your profile and pipeline live in your own account, isolated by row level security. One account can never read another.' },
]

export function TrustSection() {
  return (
    <section id="trust" style={{ position: 'relative', padding: '72px 24px' }}>
      <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse 60% 50% at 50% 50%, rgba(47,224,138,0.07) 0%, transparent 60%)' }} />
      <div style={{ position: 'relative', maxWidth: 1120, margin: '0 auto' }}>
        <SectionHead eyebrow="Honest by design" title="Trust you can" accent="verify" sub="An operator that tells you the truth, even when the truth is a gap." />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(252px, 1fr))', gap: 18 }}>
          {TRUST.map((c, i) => (
            <Reveal key={c.t} delay={i * 0.07}>
              <div style={{ height: '100%', background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 16, padding: '24px 24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ color: 'var(--accent)', display: 'inline-flex', flexShrink: 0 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg></span>
                  <span className="t-h3" style={{ fontSize: 17 }}>{c.t}</span>
                </div>
                <p className="t-body" style={{ margin: '11px 0 0', fontSize: 15 }}>{c.b}</p>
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
        <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 22, border: '1px solid var(--line-strong)', background: 'linear-gradient(120deg, #08130E 0%, #0C1A16 50%, #091512 100%)', padding: 'clamp(40px, 6vw, 68px) 32px', textAlign: 'center' }}>
          <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse at 50% 0%, rgba(47,224,138,0.22) 0%, transparent 60%)' }} />
          <div style={{ position: 'relative' }}>
            <h2 className="t-h2" style={{ margin: 0 }}>
              Run your search like an <span className="t-accent">operator</span>
            </h2>
            <p className="t-lead" style={{ margin: '16px auto 0', maxWidth: 500, fontSize: 17 }}>
              Create your free account and see your next move in seconds. Your data stays private to you.
            </p>
            <a href="/signup" className="ui-btn" style={{ display: 'inline-block', marginTop: 28, padding: '14px 28px', borderRadius: 12, background: 'var(--accent)', color: '#04120B', fontFamily: inter, fontWeight: 600, fontSize: 15.5, textDecoration: 'none', border: '1px solid var(--accent)', boxShadow: 'var(--glow-accent)' }}>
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <TornadoLogo size={20} />
          <span style={{ fontFamily: inter, fontWeight: 700, fontSize: 15, letterSpacing: '-0.02em', color: 'var(--ink)' }}>Trace<span style={{ color: 'var(--accent-bright)' }}>Op</span></span>
          <span style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-muted)', marginLeft: 8 }}>Opportunity, in one place</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
          <div style={{ display: 'flex', gap: 16, fontFamily: inter, fontSize: 13 }}>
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
