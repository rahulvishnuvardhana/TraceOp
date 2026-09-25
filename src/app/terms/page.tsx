import type { Metadata } from 'next'
import LegalShell, { H2, P, UL, LI } from '@/components/legal/LegalShell'

export const metadata: Metadata = {
  title: 'Terms and Conditions | TraceOp',
  description: 'The terms for using TraceOp, a student built tool for the research assistant, teaching assistant, and co-op search.',
}

const note: React.CSSProperties = {
  background: 'color-mix(in srgb, var(--gold) 10%, transparent)',
  border: '1px solid color-mix(in srgb, var(--gold) 35%, transparent)',
  borderRadius: 12, padding: '14px 16px', margin: '0 0 20px',
  fontFamily: 'var(--font-inter)', fontSize: 14, lineHeight: 1.6, color: 'var(--ink-soft)',
}

export default function TermsPage() {
  return (
    <LegalShell title="Terms and Conditions" updated="September 2026">
      <div style={note}>
        This page is a plain summary written for a student project. It is not legal advice.
        Please review it with a qualified person before you rely on it. Placeholder details
        are marked with square brackets.
      </div>

      <P>These terms cover your use of TraceOp. TraceOp is a student project that helps students run a research assistant, teaching assistant, and co-op search. By using the app you agree to these terms. If you do not agree, please do not use the app.</P>

      <H2>What TraceOp is</H2>
      <P>TraceOp helps you find fit scored roles from public job boards, browse a directory of public Northeastern faculty, and draft honest outreach with AI. It is a helper. It does not apply to jobs for you and it does not guarantee any result.</P>

      <H2>Who can use it</H2>
      <P>TraceOp is built for university students. You should be old enough to form a binding agreement in your location. The app is not directed at children under 13.</P>

      <H2>Your responsibilities</H2>
      <UL>
        <LI>Keep your profile accurate. The quality of the help depends on the truth of what you enter.</LI>
        <LI>Keep your account credentials secret. AI features run on the app's own model access, so you do not need to bring your own API key.</LI>
        <LI>Send outreach that is honest and respectful. Follow your university rules and anti spam rules.</LI>
        <LI>Do not use the app to harass anyone, to send bulk unsolicited email, or to break any law.</LI>
        <LI>Review every draft before you send it. You are responsible for what you send.</LI>
      </UL>

      <H2>About the AI output</H2>
      <P>TraceOp is built to never invent facts about you and to ask you a question instead of guessing. Even so, AI output can be wrong or incomplete. Always read a draft, check it against your real resume and eligibility, and edit it before you send it. TraceOp is not responsible for messages that you choose to send.</P>

      <H2>Data sources and third parties</H2>
      <P>TraceOp uses public and sanctioned data sources only, such as OpenAlex, NSF, NIH, and public job boards. It also relies on third party services including Supabase for storage, Google (Gemini) for AI, Firecrawl for reading public pages, and Vercel for hosting. Your use of those features is also subject to the terms of those services.</P>

      <H2>No affiliation with Northeastern</H2>
      <P>TraceOp is an independent student project. It is not affiliated with, endorsed by, or sponsored by Northeastern University.</P>

      <H2>Intellectual property</H2>
      <P>You keep ownership of the content you enter, such as your profile and your notes. The TraceOp name, design, and code belong to the project author. Public data shown in the app belongs to its original sources.</P>

      <H2>Availability and changes</H2>
      <P>This is a project that may change, pause, or stop at any time. We may update these terms as the app changes. The date at the top shows the last update. If you keep using the app after a change, you accept the new terms.</P>

      <H2>No warranty</H2>
      <P>TraceOp is provided as is, without warranties of any kind. We do not promise that it will be accurate, available, or free of errors.</P>

      <H2>Limitation of liability</H2>
      <P>To the extent allowed by law, TraceOp and its author are not liable for any loss that results from using the app, including missed opportunities, messages you send, or decisions you make based on AI output.</P>

      <H2>Governing law</H2>
      <P>These terms are governed by the laws of the Commonwealth of Massachusetts, USA, without regard to conflict of law rules.</P>

      <H2>Contact</H2>
      <P>Questions about these terms can go to <a href="mailto:vishnuvardhana.r@northeastern.edu">vishnuvardhana.r@northeastern.edu</a>. See also our <a href="/privacy">Privacy Policy</a>.</P>
    </LegalShell>
  )
}
