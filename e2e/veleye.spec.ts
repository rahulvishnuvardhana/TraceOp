import { test, expect, type Page } from '@playwright/test'

// End-to-end coverage of the real UI with sample data. State is seeded into
// localStorage (the app's source of truth) and /api/ai is mocked, so tests are
// deterministic and cost nothing. Requires the dev server on :3000 (Node 22).

const STORAGE_KEY = 'veleye-state-v1'

const SAMPLE_PROFILE = {
  name: 'Rahul',
  apiKey: 'sk-ant-test',
  program: 'MS Computer Science',
  skills: 'PyTorch, reinforcement learning, python',
  researchInterests: 'robot learning, deep learning',
  coursework: 'Deep Learning, Robotics',
  githubUrl: 'github.com/rahul',
  resumeHighlights: 'Built a PPO agent for quadruped locomotion in Isaac Gym',
  extraContext: '',
  followUpThresholdDays: 7,
}

function sampleContact(over: Record<string, unknown> = {}) {
  return {
    id: 'c1', name: 'Jane Smith', dept: 'ECE', area: 'reinforcement learning',
    email: 'js@northeastern.edu', githubUrl: '', linkedinUrl: '', googleScholar: '',
    facultyPage: '', labName: 'RL Lab', labWebsite: '',
    researchSummary: 'sim-to-real reinforcement learning for legged robots',
    recentPapers: [{ title: 'Sim2Real Transfer', year: '2025', url: '' }],
    isHiring: 'maybe', hiringNote: '', pitchAngle: '', collaborators: '', citationStats: '',
    topicKeywords: 'RL, robotics',
    grants: [{ title: 'RL Grant', agency: 'NSF', source: 'nsf.gov' }],
    status: 'Not contacted',
    ...over,
  }
}

function makeState(contacts: unknown[]) {
  return { startDate: '2026-08-01', viewDay: 1, days: {}, contacts, profile: SAMPLE_PROFILE, profileSetup: true }
}

const MOCK_DRAFT = [
  'Professor Smith,',
  '',
  "I'm Rahul, an MS CS student working on reinforcement learning for legged locomotion.",
  'Your sim-to-real work caught my attention. I recently built a PPO quadruped controller in Isaac Gym.',
  '',
  "Would you have 15 minutes to discuss whether you're taking RAs this term?",
].join('\n')

async function seedAndGoto(page: Page, state: unknown) {
  await page.addInitScript(
    ([key, s]) => window.localStorage.setItem(key as string, s as string),
    [STORAGE_KEY, JSON.stringify(state)],
  )
  await page.goto('/professors')
}

test.beforeEach(async ({ page }) => {
  // Pre-accept consent, and seed a master resume (now required to finish profile setup).
  await page.addInitScript(() => {
    window.localStorage.setItem('veleye-consent-v1', 'accepted')
    window.localStorage.setItem('traceop-master-resume-v1', JSON.stringify({
      text: 'Rahul Vishnuvardhana\nMS ECE, Northeastern University. Data engineering, machine learning, Python, SQL, PyTorch. SWE at Hexaware: 50+ batch pipelines, 50% faster incident resolution. Projects: LEO API Intelligence, TraceOp.',
      updatedAt: new Date().toISOString(), source: 'upload',
    }))
  })
  // Mock the streaming AI endpoint so drafts are deterministic and free.
  await page.route('**/api/ai', route =>
    route.fulfill({ status: 200, contentType: 'text/plain; charset=utf-8', body: MOCK_DRAFT }),
  )
})

test('onboarding: profile modal opens from the Profile button and saves', async ({ page }) => {
  await page.goto('/professors')
  // The app now seeds a default profile, so onboarding no longer auto-opens on a
  // fresh visit; open the profile modal from the header "Profile" button.
  await page.getByRole('button', { name: 'Profile', exact: true }).click()
  const save = page.getByRole('button', { name: /Save & Start Tracking/ })
  await expect(save).toBeVisible()
  await page.getByPlaceholder('e.g. Python, PyTorch, SQL, NLP').fill('PyTorch, RL')
  await page.getByPlaceholder('e.g. ML systems, distributed computing').fill('robot learning')
  await save.click()
  await expect(save).toBeHidden()
  await expect(page.getByText('No professors yet')).toBeVisible()
})

test('seeded sample renders the professor and skips onboarding', async ({ page }) => {
  await seedAndGoto(page, makeState([sampleContact()]))
  await expect(page.getByRole('button', { name: /Save & Start Tracking/ })).toHaveCount(0)
  // The professor name renders in an editable field now, so assert its value.
  await expect(page.getByPlaceholder('Prof. name').first()).toHaveValue('Jane Smith')
})

test('Fit & Readiness panel shows fit level, matched terms, and checklist', async ({ page }) => {
  await seedAndGoto(page, makeState([sampleContact()]))
  // Open the professor detail card via the row's Profile action. Scope to the row
  // (waits for it to render, and never matches the page-level "Profile" button).
  const row = page.getByRole('row', { name: /Jane Smith/ })
  await row.getByRole('button', { name: /Profile/ }).click()
  // Clicking Profile opens the professor detail card (its heading is the name).
  await expect(page.getByRole('heading', { name: 'Jane Smith' })).toBeVisible()
  await expect(page.getByText(/(Strong|Moderate) fit/)).toBeVisible()
  await expect(page.getByText(/Recent papers pulled/)).toBeVisible()
})

test('email draft generates and builds correct Outlook + mailto links', async ({ page }) => {
  await seedAndGoto(page, makeState([sampleContact()]))
  await page.getByTitle('Email').first().click()
  await page.getByRole('button', { name: /Draft Email/ }).click()
  await expect(page.locator('.ai-output')).toContainText('Professor Smith')

  const send = page.getByRole('link', { name: /Send via Outlook/ })
  await expect(send).toBeVisible()
  const href = await send.getAttribute('href')
  expect(href).toContain('https://outlook.office.com/mail/deeplink/compose')
  expect(href).toContain('to=js%40northeastern.edu')
  expect(href).toContain('subject=')

  const mail = page.getByRole('link', { name: 'Mail app' })
  expect(await mail.getAttribute('href')).toContain('mailto:js@northeastern.edu')
})

test('follow-up tab: reply input appears and the draft is sendable', async ({ page }) => {
  await seedAndGoto(page, makeState([sampleContact()]))
  await page.getByTitle('Email').first().click()
  await page.getByRole('button', { name: 'Follow-up', exact: true }).click()
  const reply = page.getByPlaceholder(/Paste their reply/)
  await expect(reply).toBeVisible()
  await reply.fill('Thanks, but I have no funding this term.')
  await page.getByRole('button', { name: /Draft Follow-up/ }).click()
  await expect(page.locator('.ai-output')).toContainText('Professor Smith')
  await expect(page.getByRole('link', { name: /Send via Outlook/ })).toBeVisible()
})

test('ask tab: question input appears and answer renders (no send link)', async ({ page }) => {
  await seedAndGoto(page, makeState([sampleContact()]))
  await page.getByTitle('Email').first().click()
  await page.getByRole('button', { name: 'Ask', exact: true }).first().click()
  const q = page.getByPlaceholder(/Is this professor likely hiring RAs/)
  await expect(q).toBeVisible()
  await q.fill('Are they likely hiring RAs?')
  await page.getByRole('button', { name: 'Ask', exact: true }).last().click()
  await expect(page.locator('.ai-output')).toContainText('Professor Smith')
  await expect(page.getByRole('link', { name: /Send via Outlook/ })).toHaveCount(0)
})

test('follow-up due: overdue banner surfaces once past the threshold', async ({ page }) => {
  const emailedAt = new Date(Date.now() - 10 * 86400000).toISOString()
  await seedAndGoto(page, makeState([sampleContact({ status: 'Emailed', emailedAt })]))
  await expect(page.getByRole('button', { name: /Draft follow-up/i })).toBeVisible()
})

// The 30-day plan/day-panel was retired from the Tracker; this scenario no longer applies.
test.skip('day plan: the 30-day campaign renders Day 1 task', async ({ page }) => {
  await seedAndGoto(page, makeState([sampleContact()]))
  await expect(page.getByText(/Build target list/)).toBeVisible()
})
