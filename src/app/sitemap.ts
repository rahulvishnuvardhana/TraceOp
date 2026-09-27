import type { MetadataRoute } from 'next'

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://v0-traceop.vercel.app'

// Only public, directly-indexable pages. The app surfaces (/dashboard, /jobs,
// /faculty, /research, /resume, /coop, /professors) sit behind auth and redirect
// to /login, so listing them would only create redirect noise in Search Console.
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  const page = (path: string, priority: number, changeFrequency: 'weekly' | 'monthly' | 'yearly') => ({
    url: `${SITE}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  })
  return [
    page('/', 1, 'weekly'),
    page('/login', 0.5, 'monthly'),
    page('/signup', 0.5, 'monthly'),
    page('/privacy', 0.3, 'yearly'),
    page('/terms', 0.3, 'yearly'),
  ]
}
