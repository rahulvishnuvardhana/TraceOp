import type { Metadata } from 'next'
import LegalShell, { H2, P, UL, LI } from '@/components/legal/LegalShell'

export const metadata: Metadata = {
  title: 'Privacy Policy | TraceOp',
  description: 'How TraceOp handles your data. Your search data stays in your browser. No accounts, no selling of data, and no advertising cookies.',
}

const note: React.CSSProperties = {
  background: 'color-mix(in srgb, var(--gold) 10%, transparent)',
  border: '1px solid color-mix(in srgb, var(--gold) 35%, transparent)',
  borderRadius: 12, padding: '14px 16px', margin: '0 0 20px',
  fontFamily: 'var(--font-inter)', fontSize: 14, lineHeight: 1.6, color: 'var(--ink-soft)',
}

export default function PrivacyPage() {
  return (
    <LegalShell title="Privacy Policy" updated="September 2026">
      <div style={note}>
        This page is a plain summary written for a student project. It is not legal advice.
        Please review it with a qualified person before you rely on it. Placeholder contact
        details are marked with square brackets.
      </div>

      <P>TraceOp is a student project. It is a tool that helps students run a research assistant, teaching assistant, and co-op search. This policy explains what information TraceOp handles and how.</P>

      <H2>The short version</H2>
      <UL>
        <LI>Your search data lives in your own browser, not on our servers.</LI>
        <LI>There are no accounts and no login.</LI>
        <LI>We never sell your data and we do not run advertising.</LI>
        <LI>We use privacy friendly analytics that count visits without tracking you across other sites.</LI>
      </UL>

      <H2>Information stored in your browser</H2>
      <P>Your profile, the professors you track, the jobs you save, your activity log, and the companies you follow are all saved in your browser using local storage. This information stays on your device. It does not reach our servers unless you choose to use an AI feature that needs it.</P>

      <H2>Information stored on our servers</H2>
      <P>We use Supabase to store a small set of shared, non personal data:</P>
      <UL>
        <LI>A knowledge base of general outreach guidance.</LI>
        <LI>A cache of public job postings that we refresh on a schedule.</LI>
        <LI>A directory of public Northeastern faculty information.</LI>
        <LI>Feedback that you choose to send us through the feedback form.</LI>
      </UL>
      <P>We do not create user accounts and we do not store your profile or your saved items on our servers.</P>

      <H2>When you use AI features</H2>
      <P>When you ask TraceOp to draft an email, write a pitch, assess a job, or help with your resume, the text needed for that task is sent to Anthropic, the company that provides the AI model. The request uses your own Anthropic API key when you add one, or the app key when one is set. Anthropic processes that text under its own terms. Do not enter information that you do not want sent for processing.</P>

      <H2>Where the data comes from</H2>
      <P>TraceOp uses public and sanctioned sources only. Job postings come from public applicant tracking boards such as Greenhouse, Lever, and Ashby. Faculty and research information comes from OpenAlex, NSF, NIH, and public university directory pages. Faculty directory entries are public information published by the university and the faculty pages themselves.</P>

      <H2>Cookies and analytics</H2>
      <P>We do not use advertising cookies and we do not track you across other websites. We use a cookieless analytics tool that counts page views and basic usage so we can improve the app. Local storage is used to run the app on your device, not to profile you. A short consent notice appears on your first visit.</P>

      <H2>How we protect data</H2>
      <P>The site is served over HTTPS and sends common security headers. Server side keys and secrets are never exposed in the browser. Access to the server database is limited to the app functions that need it.</P>

      <H2>Your choices</H2>
      <UL>
        <LI>You can clear your local data at any time from your browser settings or the reset action in the app.</LI>
        <LI>You can ask us to remove feedback that you sent. Use the contact below.</LI>
        <LI>If you are a faculty member and want your public directory entry removed from TraceOp, contact us and we will remove it.</LI>
      </UL>

      <H2>Children</H2>
      <P>TraceOp is built for university students and is not directed at children under 13.</P>

      <H2>Changes to this policy</H2>
      <P>We may update this policy as the app changes. The date at the top shows the last update. Please check back from time to time.</P>

      <H2>Contact</H2>
      <P>Questions about privacy can go to [contact email]. See also our <a href="/terms">Terms and Conditions</a>.</P>
    </LegalShell>
  )
}
