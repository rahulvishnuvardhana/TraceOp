import { ImageResponse } from 'next/og'

export const alt = 'TraceOp: Your RA/TA + co-op position-hunt copilot'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center',
          background: '#06090A', padding: 80, color: '#E6EDEA', fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ width: 64, height: 64, borderRadius: 16, background: '#2FE08A', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#04120B', fontSize: 40, fontWeight: 800 }}>T</div>
          <div style={{ fontSize: 40, fontWeight: 700 }}>TraceOp</div>
        </div>
        <div style={{ fontSize: 66, fontWeight: 800, lineHeight: 1.1, marginTop: 44, display: 'flex', flexDirection: 'column' }}>
          <span>Every role. Every professor.</span>
          <span style={{ color: '#5CF0A8' }}>One next move.</span>
        </div>
        <div style={{ fontSize: 27, color: '#8FA39A', marginTop: 30, maxWidth: 900, display: 'flex' }}>
          An analytics dashboard for the RA/TA and co-op search. Fit-scored roles, a Northeastern faculty directory, and honest AI.
        </div>
      </div>
    ),
    { ...size },
  )
}
