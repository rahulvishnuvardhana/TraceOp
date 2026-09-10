'use client'

// Last resort boundary: replaces the root layout, so it cannot rely on globals.css
// tokens or the font variables. Everything here is self contained.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: '100vh', background: '#06090A', color: '#E6EDEA', display: 'grid', placeItems: 'center', fontFamily: 'system-ui, sans-serif' }}>
        <div style={{ textAlign: 'center', maxWidth: 480, padding: 24 }}>
          <div style={{ fontSize: 64, fontWeight: 800, color: '#5CF0A8', lineHeight: 1 }}>500</div>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: '10px 0 0' }}>Something went wrong</h1>
          <p style={{ fontSize: 14, lineHeight: 1.7, color: '#8FA39A', margin: '12px 0 22px' }}>
            A critical error stopped the app from loading. Please try again.
            {error?.digest ? ` Reference code: ${error.digest}.` : ''}
          </p>
          <button onClick={reset} style={{ padding: '9px 18px', borderRadius: 9, background: '#2FE08A', color: '#04120B', border: 'none', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Try again</button>
        </div>
      </body>
    </html>
  )
}
