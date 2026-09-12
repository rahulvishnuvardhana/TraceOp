import Link from 'next/link'
import type { ReactNode } from 'react'

const grotesk = 'var(--font-space-grotesk)'

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--ink)', display: 'grid', placeItems: 'center', padding: 24, position: 'relative' }}>
      <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse at 50% 0%, rgba(47,224,138,0.10) 0%, transparent 55%)' }} />
      <div style={{ position: 'relative', width: 'min(400px, 100%)' }}>
        <Link href="/" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, textDecoration: 'none', marginBottom: 22 }}>
          <span style={{ width: 30, height: 30, borderRadius: 8, background: 'var(--accent)', color: '#04120B', display: 'grid', placeItems: 'center', fontFamily: grotesk, fontWeight: 800, fontSize: 16 }}>T</span>
          <span style={{ fontFamily: grotesk, fontWeight: 700, fontSize: 19, color: 'var(--ink)' }}>Trace<span style={{ color: 'var(--accent-bright)' }}>Op</span></span>
        </Link>
        {children}
      </div>
    </div>
  )
}
