import LandingNav from '@/components/landing/LandingNav'
import Hero from '@/components/landing/Hero'
import Metrics from '@/components/landing/Metrics'
import FeatureSection, { type Feature } from '@/components/landing/FeatureSection'
import { HowItWorks, TrustSection, CTASection, Footer, Toolkit } from '@/components/landing/sections'
import Testimonials from '@/components/landing/Testimonials'

const FEATURES: Feature[] = [
  {
    eyebrow: 'Analytics Dashboard',
    title: 'Your search,',
    accent: 'at a glance',
    body: 'A live analytics dashboard for the whole search: response rate, interviews, offers and pipeline in one view, with a ranked next-move queue that surfaces follow-ups due, roles to assess, and interviews to prep.',
    bullets: [
      'KPIs and charts: pipeline, activity, status mix and fit',
      'A ranked Do Next queue across outreach and applications',
      'Auto follow-up flags the moment a thread goes quiet',
    ],
    shot: '/shots/dashboard.png',
    alt: 'TraceOp analytics dashboard',
  },
  {
    eyebrow: 'Jobs Intelligence',
    title: 'Live roles,',
    accent: 'fresh & fit-scored',
    body: 'Openings pulled from public ATS boards, categorized by role and company tier, and re-checked every 12 hours so a closed posting never wastes your time.',
    bullets: [
      'Filter by location, freshness, role and company tier',
      'A fit score, and the why, against your verified profile',
      'Save straight into your co-op board to assess',
    ],
    shot: '/shots/jobs.png',
    alt: 'TraceOp Jobs discovery feed',
    reverse: true,
  },
  {
    eyebrow: 'Faculty',
    title: 'The whole faculty,',
    accent: 'fit-scored',
    body: 'A searchable directory of 2,649 Northeastern faculty plus live OpenAlex discovery by research area, each match scored to you with the exact keywords behind the score.',
    bullets: [
      '2,649 faculty across 7 colleges, filter by college, department and campus',
      'See the matched terms and gaps behind every fit',
      'Track one and it flows into your outreach pipeline',
    ],
    shot: '/shots/faculty.png',
    alt: 'TraceOp Faculty directory',
  },
  {
    eyebrow: 'Research Papers',
    title: 'Any paper,',
    accent: 'decoded',
    body: 'Paste an arXiv link and get a builder’s brief: the problem, the method, the real results, and exactly how to build on it, plus a grounded chat that admits what the paper does not cover.',
    bullets: [
      'Problem, solution, tech stack, results and limitations',
      'For your project: how to reproduce, extend, and the skills needed',
      'Connects each paper to your tracked professors',
    ],
    shot: '/shots/papers.png',
    alt: 'TraceOp Papers research brief',
    reverse: true,
  },
  {
    eyebrow: 'Co-op Copilot',
    title: 'Assess, pitch, tailor,',
    accent: 'honestly',
    body: 'Paste a job and get an honest fit read, a targeted pitch, and a tailored resume where every bullet is traceable, with gaps surfaced instead of invented.',
    bullets: [
      'Eligibility-aware assessment and odds',
      'Provenance-tagged resume bullets',
      'Gaps you answer, never fabricate',
    ],
    shot: '/shots/coop.png',
    alt: 'TraceOp Co-op copilot board',
  },
]

const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'TraceOp',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  url: 'https://v0-traceop.vercel.app',
  description:
    'An honest AI workspace for Northeastern grad students to land RA/TA and co-op positions: fit-scored roles, a searchable faculty directory, arXiv paper briefs, grounded outreach, and resume tailoring.',
}

export default function Landing() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
      <LandingNav />
      <main>
        <Hero />
        <Metrics />
        <div id="features">
          {FEATURES.map(f => <FeatureSection key={f.eyebrow} {...f} />)}
        </div>
        <Toolkit />
        <HowItWorks />
        <TrustSection />
        <Testimonials />
        <CTASection />
      </main>
      <Footer />
    </>
  )
}
