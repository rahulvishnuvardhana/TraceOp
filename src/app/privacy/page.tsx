import type { Metadata } from 'next'
import LegalShell, { H2, P, UL, LI } from '@/components/legal/LegalShell'

export const metadata: Metadata = {
  title: 'Privacy Policy | TraceOp',
  description: 'How TraceOp handles your data. Your account data is private to you and isolated by row level security. We never sell your data and run no advertising cookies.',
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
        <LI>You sign in with an email and password. Your data is private to your account.</LI>
        <LI>Your profile and everything you track are stored securely in our database, isolated to your account.</LI>
        <LI>We never sell your data and we do not run advertising.</LI>
        <LI>You can delete your account and its data at any time.</LI>
      </UL>

      <H2>Your account</H2>
      <P>You create an account with your email and a password. Your password is handled by our authentication provider (Supabase) and is stored only as a secure hash. We never see your password in plain text. Your email is the identifier for your account and cannot be changed from inside the app.</P>

      <H2>Information stored in your account</H2>
      <P>Your profile, the professors you track, the jobs you save, your activity, and the companies you follow are stored in our database (Supabase). Row level security isolates this data to your account, so other users cannot read it and every request must carry your own sign in. We keep a copy in your browser as well so the app stays fast and works offline, but the database is the source of truth for your account.</P>
      <P>A separate, shared set of data is not personal and is the same for everyone: a knowledge base of general outreach guidance, a cache of public job postings that we refresh on a schedule, a directory of public Northeastern faculty information, and feedback you choose to send us.</P>

      <H2>When you use AI features</H2>
      <P>When you ask TraceOp to draft an email, write a pitch, assess a job, or help with your resume, the text needed for that task is sent to Google, which provides the Gemini model that generates the result. Google processes that text under its own terms. Do not enter information that you do not want sent for processing.</P>

      <H2>Where the data comes from</H2>
      <P>TraceOp uses public and sanctioned sources only. Job postings come from public applicant tracking boards such as Greenhouse, Lever, and Ashby. Faculty and research information comes from OpenAlex, NSF, NIH, and public university directory pages. Faculty directory entries are public information published by the university and the faculty pages themselves.</P>

      <H2>Cookies and analytics</H2>
      <P>We do not use advertising cookies and we do not track you across other websites. We use a cookieless analytics tool that counts page views and basic usage so we can improve the app. Local storage is used to run the app on your device, not to profile you. A short consent notice appears on your first visit.</P>

      <H2>How we protect data</H2>
      <P>The site is served over HTTPS and sends common security headers. Server side keys and secrets are never exposed in the browser. Your account data is isolated per user by row level security in the database, so one account can never read another account's data. Access to the server database is limited to the app functions that need it.</P>

      <H2>Your choices</H2>
      <UL>
        <LI>You can edit your profile at any time. Your email stays fixed as the account identifier.</LI>
        <LI>You can delete your account and all of its data from your profile settings, or by contacting us. Deletion is permanent.</LI>
        <LI>You can ask us to remove feedback that you sent. Use the contact below.</LI>
        <LI>If you are a faculty member and want your public directory entry removed from TraceOp, contact us and we will remove it.</LI>
      </UL>

      <H2>Children</H2>
      <P>TraceOp is built for university students and is not directed at children under 13.</P>

      <H2>Changes to this policy</H2>
      <P>We may update this policy as the app changes. The date at the top shows the last update. Please check back from time to time.</P>

      <H2>Contact</H2>
      <P>Questions about privacy can go to <a href="mailto:vishnuvardhana.r@northeastern.edu">vishnuvardhana.r@northeastern.edu</a>. See also our <a href="/terms">Terms and Conditions</a>.</P>
    </LegalShell>
  )
}
