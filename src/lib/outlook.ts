// Helpers to hand a drafted email off to the student's own Outlook/mail client.
// No OAuth — sending stays fully in the user's hands (they review + hit send).

/** Subject following the outreach-norms convention: "Prospective RA — <area> — <name>". */
export function defaultSubject(area: string | undefined, studentName: string | undefined): string {
  const who = studentName?.trim() || 'Prospective student'
  const a = area?.trim()
  return a ? `Prospective RA — ${a} — ${who}` : `Prospective RA/TA — ${who}`
}

/**
 * Outlook-on-the-web compose deep link (Microsoft 365 / Outlook.com — i.e. a
 * @northeastern.edu mailbox). Opens a prefilled compose window in the browser.
 */
export function outlookWebComposeUrl(to: string, subject: string, body: string): string {
  return (
    'https://outlook.office.com/mail/deeplink/compose' +
    `?to=${encodeURIComponent(to)}` +
    `&subject=${encodeURIComponent(subject)}` +
    `&body=${encodeURIComponent(body)}`
  )
}

/** Fallback for the OS default mail app. Uses %20 encoding (mailto-safe). */
export function mailtoUrl(to: string, subject: string, body: string): string {
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
