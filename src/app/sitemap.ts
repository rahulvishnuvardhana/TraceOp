import type { MetadataRoute } from 'next'

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://traceop.app'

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
    page('/dashboard', 0.8, 'weekly'),
    page('/jobs', 0.8, 'weekly'),
    page('/faculty', 0.7, 'weekly'),
    page('/research', 0.6, 'weekly'),
    page('/resume', 0.6, 'weekly'),
    page('/privacy', 0.3, 'yearly'),
    page('/terms', 0.3, 'yearly'),
  ]
}
