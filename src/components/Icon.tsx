import type { CSSProperties, ReactNode } from 'react'

/**
 * One drawn icon system for the app: 24×24 viewBox, currentColor stroke, one
 * consistent 1.75 weight, round caps/joins. Replaces the unicode glyphs the
 * dashboard and activity feed used to stand in for icons (DESIGN.md: icons are
 * never unicode glyphs or emoji). Color comes from the parent via currentColor.
 */
export type IconName =
  | 'arrow-right' | 'trend-up' | 'trend-down' | 'trend-flat' | 'bolt'
  | 'send' | 'reply' | 'calendar-check' | 'award' | 'users' | 'bell'
  | 'target' | 'clipboard-check' | 'check' | 'circle' | 'user-plus'
  | 'user-minus' | 'user' | 'pencil' | 'sparkle' | 'refresh' | 'play'
  | 'merge' | 'briefcase'

const PATHS: Record<IconName, ReactNode> = {
  'arrow-right': <><path d="M5 12h13" /><path d="M13 6l6 6-6 6" /></>,
  'trend-up': <><path d="M3 17l6-6 4 4 7-7" /><path d="M15 8h5v5" /></>,
  'trend-down': <><path d="M3 7l6 6 4-4 7 7" /><path d="M15 16h5v-5" /></>,
  'trend-flat': <><path d="M4 12h14" /><path d="M15 8l5 4-5 4" /></>,
  'bolt': <path d="M13 2 5 13h6l-1 9 8-12h-6l1-8z" />,
  'send': <><path d="M22 2 11 13" /><path d="M22 2l-7 20-4-9-9-4 20-7z" /></>,
  'reply': <><path d="M9 17l-5-5 5-5" /><path d="M4 12h11a5 5 0 0 1 5 5v2" /></>,
  'calendar-check': <><rect x="4" y="5" width="16" height="16" rx="2" /><path d="M8 3v4M16 3v4M4 10h16" /><path d="M9.5 15.5l2 2 3.5-3.5" /></>,
  'award': <><circle cx="12" cy="9" r="5" /><path d="M8.5 13.5 7 22l5-3 5 3-1.5-8.5" /></>,
  'users': <><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19.5a5.5 5.5 0 0 1 11 0" /><path d="M16 5.2a3 3 0 0 1 0 5.6M17.5 19.5a5.5 5.5 0 0 0-3-4.9" /></>,
  'bell': <><path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7z" /><path d="M10.5 20a1.8 1.8 0 0 0 3 0" /></>,
  'target': <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3.5" /><circle cx="12" cy="12" r="0.7" fill="currentColor" stroke="none" /></>,
  'clipboard-check': <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4v-.5A1.5 1.5 0 0 1 10.5 2h3A1.5 1.5 0 0 1 15 3.5V4" /><path d="M9 13l2 2 4-4" /></>,
  'check': <path d="M20 6 9 17l-5-5" />,
  'circle': <circle cx="12" cy="12" r="7.5" />,
  'user-plus': <><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19.5a5.5 5.5 0 0 1 11 0" /><path d="M18 9v6M15 12h6" /></>,
  'user-minus': <><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19.5a5.5 5.5 0 0 1 11 0" /><path d="M15 12h6" /></>,
  'user': <><circle cx="12" cy="8" r="3.4" /><path d="M5 20a7 7 0 0 1 14 0" /></>,
  'pencil': <><path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17z" /><path d="M14 7l3 3" /></>,
  'sparkle': <path d="M12 3l1.9 5.6L19.5 10l-5.6 1.4L12 17l-1.9-5.6L4.5 10l5.6-1.4z" />,
  'refresh': <><path d="M20 12a8 8 0 1 1-2.3-5.6" /><path d="M20 4v5h-5" /></>,
  'play': <path d="M8 5.5v13l10.5-6.5z" />,
  'merge': <><path d="M7 21V9" /><path d="M7 9a4 4 0 0 0 4 4h6" /><path d="M14 10l3 3-3 3" /><path d="M4 6l3-3 3 3" /></>,
  'briefcase': <><rect x="3.5" y="7.5" width="17" height="12" rx="2" /><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5" /><path d="M3.5 12.5h17" /></>,
}

export function Icon({
  name, size = 16, strokeWidth = 1.75, style, className,
}: { name: IconName; size?: number; strokeWidth?: number; style?: CSSProperties; className?: string }) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      className={className} style={{ flexShrink: 0, display: 'block', ...style }} aria-hidden="true"
    >
      {PATHS[name] ?? PATHS.circle}
    </svg>
  )
}
