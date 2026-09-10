'use client'

import { useEffect, useRef, useState } from 'react'
import { useInView, useReducedMotion } from 'motion/react'
import { Reveal } from './Reveal'

const mono = 'var(--font-ibm-plex-mono)'
const condensed = 'var(--font-condensed)'

const STATS: { to: number; suffix?: string; label: string }[] = [
  { to: 732, label: 'Northeastern faculty indexed' },
  { to: 3450, suffix: '+', label: 'live roles tracked & refreshed' },
  { to: 100, suffix: '%', label: 'sanctioned public sources' },
  { to: 0, label: 'fabricated resume bullets' },
]

function CountUp({ to, suffix = '' }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-60px' })
  const reduce = useReducedMotion()
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!inView) return
    if (reduce || to === 0) { setN(to); return }
    let raf = 0
    const start = performance.now()
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 1400)
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, to, reduce])
  return <span ref={ref}>{n.toLocaleString()}{suffix}</span>
}

export default function Metrics() {
  return (
    <Reveal as="section" style={{ maxWidth: 1120, margin: '0 auto', padding: '8px 24px 40px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 1, background: 'var(--line)', border: '1px solid var(--line)', borderRadius: 16, overflow: 'hidden' }}>
        {STATS.map(s => (
          <div key={s.label} style={{ background: 'var(--surface)', padding: '26px 22px' }}>
            <div style={{ fontFamily: condensed, fontWeight: 800, fontSize: 'clamp(34px, 4vw, 52px)', lineHeight: 1, color: 'var(--accent-bright)' }}>
              <CountUp to={s.to} suffix={s.suffix} />
            </div>
            <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-soft)', marginTop: 8, lineHeight: 1.5 }}>{s.label}</div>
          </div>
        ))}
      </div>
    </Reveal>
  )
}
