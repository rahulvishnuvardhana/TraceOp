import type { Metadata, Viewport } from 'next'
import { Inter, Space_Grotesk, IBM_Plex_Mono, Big_Shoulders } from 'next/font/google'
import './globals.css'
import ConsentGate from '@/components/ConsentGate'
import PWARegister from '@/components/PWARegister'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-space-grotesk' })
const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-plex-mono',
})
// Condensed display face for oversized hero headlines (Handshake-style)
const bigShoulders = Big_Shoulders({ subsets: ['latin'], weight: ['700', '800'], variable: '--font-condensed' })

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://v0-traceop.vercel.app'),
  title: {
    default: 'TraceOp: Your RA/TA + co-op position-hunt copilot',
    template: '%s · TraceOp',
  },
  description: 'TraceOp turns the research-assistant and co-op search into one calm control room: an analytics dashboard that tells you the next move, live fit-scored roles, a searchable Northeastern faculty directory, and honest AI that never fabricates your resume.',
  applicationName: 'TraceOp',
  keywords: ['RA', 'TA', 'co-op', 'Northeastern', 'research assistant', 'job search', 'faculty directory', 'resume tailoring', 'arXiv paper summary', 'internship', 'PhD advisor'],
  alternates: { canonical: '/' },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  openGraph: {
    title: 'TraceOp: Your RA/TA + co-op position-hunt copilot',
    description: 'An analytics dashboard for your RA/TA + co-op search: fit-scored roles, a Northeastern faculty directory, and honest AI that never fabricates.',
    type: 'website',
    siteName: 'TraceOp',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TraceOp: Your RA/TA + co-op position-hunt copilot',
    description: 'An analytics dashboard for your RA/TA + co-op search: fit-scored roles, a Northeastern faculty directory, and honest AI that never fabricates.',
  },
  appleWebApp: { capable: true, title: 'TraceOp', statusBarStyle: 'black-translucent' },
  icons: { apple: '/apple-icon.png' },
}

export const viewport: Viewport = {
  themeColor: '#06090A',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} ${ibmPlexMono.variable} ${bigShoulders.variable} h-full`}
    >
      <body className="min-h-full bg-bg text-ink">
        {children}
        <ConsentGate />
        <PWARegister />
      </body>
    </html>
  )
}
