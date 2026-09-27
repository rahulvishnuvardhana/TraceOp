// Trace Opportunity / TraceOp brand mark: a swirling green tornado with a star
// sparkling off the top. Two green tones give the swirl its 3D depth. Scales from
// the viewBox; pass `size` for the width (height is derived from the 64x84 ratio).

export default function TornadoLogo({ size = 24, className, title = 'TraceOp' }: { size?: number; className?: string; title?: string }) {
  const height = Math.round((size * 84) / 64)
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 64 84"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={title}
      className={className}
    >
      <path fillRule="evenodd" fill="#5CF0A8" d="M8 15 A24 7 0 1 0 56 15 A24 7 0 1 0 8 15 Z M16 15 A16 3.5 0 1 0 48 15 A16 3.5 0 1 0 16 15 Z" />
      <path fill="#2FE08A" d="M9 25 C19.5 34 40.5 34 51 25 C38.4 28 21.6 28 9 25 Z" />
      <path fill="#16A34A" d="M17 34 C25.5 42 42.5 42 51 34 C40.8 36.5 27.2 36.5 17 34 Z" />
      <path fill="#2FE08A" d="M17 42.5 C23.5 49 36.5 49 43 42.5 C35.2 44 24.8 44 17 42.5 Z" />
      <path fill="#16A34A" d="M24 50 C28.5 55 37.5 55 42 50 C36.6 51 29.4 51 24 50 Z" />
      <path fill="#2FE08A" d="M26 56 C29 60 35 60 38 56 C34.4 56.5 29.6 56.5 26 56 Z" />
      <path fill="#2FE08A" d="M29.5 57 C32 63 32 71 29 77 C28.2 78.6 26.6 78.6 26 77 C28.5 71 27.5 64 26.8 57.5 Z" />
      <path fill="#5CF0A8" d="M52 5 c.5 3.6 1.9 5 5.5 5.5 -3.6 .5 -5 1.9 -5.5 5.5 -.5 -3.6 -1.9 -5 -5.5 -5.5 3.6 -.5 5 -1.9 5.5 -5.5 Z" />
    </svg>
  )
}
