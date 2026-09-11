import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'TraceOp: RA/TA and co-op copilot',
    short_name: 'TraceOp',
    description: 'An analytics dashboard for the RA/TA and co-op search. Fit scored roles, a Northeastern faculty directory, and honest AI.',
    start_url: '/dashboard',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#06090A',
    theme_color: '#06090A',
    categories: ['productivity', 'education'],
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
