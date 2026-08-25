import type { Metadata } from 'next'
import { Inter, Space_Grotesk, IBM_Plex_Mono, Big_Shoulders } from 'next/font/google'
import './globals.css'
import AppShell from '@/components/shell/AppShell'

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
  title: 'Vel Eye — RA/TA Position-Hunt Copilot',
  description: 'Vel Eye: your AI copilot for landing an RA/TA position — knowledge-grounded professor intel, drafted outreach you send from your own Outlook, and follow-ups that keep you moving.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} ${ibmPlexMono.variable} ${bigShoulders.variable} h-full`}
    >
      <body className="min-h-full bg-bg text-ink">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  )
}
