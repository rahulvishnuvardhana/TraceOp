'use client'

import { motion, useMotionValue, useSpring, useScroll, useTransform, useReducedMotion } from 'motion/react'
import { RevealGroup, RevealItem } from './Reveal'

const mono = 'var(--font-ibm-plex-mono)'
const condensed = 'var(--font-condensed)'

export default function Hero() {
  const reduce = useReducedMotion()

  // Scroll parallax: the mockup drifts up slightly as you scroll past the hero.
  const { scrollY } = useScroll()
  const mockY = useTransform(scrollY, [0, 700], [0, -70])

  // Mouse tilt on the mockup.
  const rx = useSpring(useMotionValue(0), { stiffness: 120, damping: 18 })
  const ry = useSpring(useMotionValue(0), { stiffness: 120, damping: 18 })
  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    if (reduce) return
    const r = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width - 0.5
    const py = (e.clientY - r.top) / r.height - 0.5
    ry.set(px * 8)
    rx.set(-py * 6)
  }
  function onLeave() { rx.set(0); ry.set(0) }

  return (
    <section id="top" style={{ position: 'relative', overflow: 'hidden', paddingTop: 132, paddingBottom: 80 }}>
      {/* Ambient glow */}
      <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse 70% 50% at 50% 8%, rgba(47,224,138,0.16) 0%, transparent 60%)' }} />
      <div aria-hidden style={{ position: 'absolute', top: -120, left: '50%', width: 900, height: 900, transform: 'translateX(-50%)', pointerEvents: 'none', background: 'radial-gradient(circle, rgba(47,224,138,0.08) 0%, transparent 55%)' }} />

      <div style={{ position: 'relative', maxWidth: 1120, margin: '0 auto', padding: '0 24px', textAlign: 'center' }}>
        <RevealGroup>
          <RevealItem>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '5px 13px', borderRadius: 999, border: '1px solid var(--line-strong)', background: 'var(--accent-soft)', color: 'var(--accent-bright)', fontFamily: mono, fontSize: 11.5, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              <span style={{ width: 6, height: 6, borderRadius: 999, background: 'var(--accent)', boxShadow: 'var(--glow-accent)' }} />
              RA/TA + Co-op copilot · Northeastern
            </span>
          </RevealItem>

          <RevealItem>
            <h1 style={{ fontFamily: condensed, fontWeight: 800, textTransform: 'uppercase', color: 'var(--ink)', margin: '22px 0 0', fontSize: 'clamp(44px, 9vw, 108px)', lineHeight: 0.88, letterSpacing: '-0.01em' }}>
              <span style={{ display: 'block' }}>Every role.</span>
              <span style={{ display: 'block' }}>Every professor.</span>
              <span style={{ display: 'block', color: 'var(--accent-bright)' }}>One next move.</span>
            </h1>
          </RevealItem>

          <RevealItem>
            <p style={{ maxWidth: 680, margin: '24px auto 0', fontFamily: mono, fontSize: 15.5, lineHeight: 1.7, color: 'var(--ink-soft)' }}>
              TraceOp turns the RA/TA and co-op search into a calm control room. Fit-scored roles from public boards, a searchable Northeastern faculty directory, and honest AI that drafts your outreach without ever fabricating your resume.
            </p>
          </RevealItem>

          <RevealItem>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', marginTop: 30 }}>
              <a href="/dashboard" className="ui-btn" style={{ padding: '13px 24px', borderRadius: 11, background: 'var(--accent)', color: '#04120B', fontFamily: 'var(--font-space-grotesk)', fontWeight: 600, fontSize: 15, textDecoration: 'none', border: '1px solid var(--accent)', boxShadow: 'var(--glow-accent)' }}>
                Open the Dashboard →
              </a>
              <a href="#how" className="ui-btn" style={{ padding: '13px 24px', borderRadius: 11, background: 'transparent', color: 'var(--ink-soft)', fontFamily: 'var(--font-space-grotesk)', fontWeight: 500, fontSize: 15, textDecoration: 'none', border: '1px solid var(--line-strong)' }}>
                See how it works
              </a>
            </div>
          </RevealItem>
        </RevealGroup>

        {/* Product mockup — parallax + tilt */}
        <div style={{ perspective: 1400, marginTop: 64 }} onMouseMove={onMove} onMouseLeave={onLeave}>
          <motion.div
            style={{ y: reduce ? 0 : mockY, rotateX: rx, rotateY: ry, transformStyle: 'preserve-3d', willChange: 'transform' }}
            initial={reduce ? undefined : { opacity: 0, y: 60, scale: 0.98 }}
            animate={reduce ? undefined : { opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <div style={{ position: 'relative', borderRadius: 16, border: '1px solid var(--line-strong)', background: 'var(--surface)', boxShadow: 'var(--shadow-float), var(--glow-accent)', overflow: 'hidden' }}>
              {/* browser chrome */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '11px 16px', borderBottom: '1px solid var(--line)', background: 'var(--surface-alt)' }}>
                <span style={{ width: 10, height: 10, borderRadius: 999, background: '#F2555A' }} />
                <span style={{ width: 10, height: 10, borderRadius: 999, background: '#F5B34B' }} />
                <span style={{ width: 10, height: 10, borderRadius: 999, background: '#2FE08A' }} />
                <span style={{ marginLeft: 12, fontFamily: mono, fontSize: 11, color: 'var(--ink-muted)' }}>traceop.app / dashboard</span>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/shots/dashboard.png" alt="TraceOp analytics dashboard" width={1440} height={900} decoding="async" fetchPriority="high" style={{ display: 'block', width: '100%', height: 'auto' }} />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
