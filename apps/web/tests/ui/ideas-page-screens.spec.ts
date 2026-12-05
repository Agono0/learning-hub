import { expect, test, type Page } from '@playwright/test'

/**
 * Rendered proof for the ideas board (spec folder 32): stage columns, tag
 * chips, the incubator strip, and the card actions, in every state the board
 * can be in, light and dark, and in Arabic RTL. Each test writes
 * ui-screenshots/ideas-<state>-<light|dark>[-rtl].png.
 */

const idea = (id: number, title: string, stage: string, tags: string[]) => ({
  id,
  title,
  content: `${title} — fixture content for the card.`,
  stage,
  tags,
  resurfaceEveryDays: 14,
  lastResurfacedAt: null,
  decayScore: 0.5,
  projectId: null,
  createdAt: '2026-11-01T09:00:00.000Z',
  updatedAt: '2026-11-20T09:00:00.000Z',
})

// The idea title also shows in the incubator panel, so take the first match (the board card).
const firstIdea = (page: Page) =>
  page.getByText('A spaced-repetition deck for Arabic verbs', { exact: true }).first()

const IDEAS = [
  idea(1, 'A spaced-repetition deck for Arabic verbs', 'seed', ['arabic', 'memory']),
  idea(2, 'Weekly review ritual with a paper notebook', 'growing', ['habits']),
  idea(3, 'Turn the reading log into a study plan', 'validated', ['reading']),
]

type Mode = 'populated' | 'empty' | 'loading' | 'error'

async function open(page: Page, mode: Mode) {
  await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
  await page.route('**/api/**', (route) => route.fulfill({ json: {} }))
  await page.route('**/api/ai/transport', (route) => route.fulfill({ json: { configured: false } }))
  let release = () => {}
  const gate = new Promise<void>((resolve) => (release = resolve))
  let failing = mode === 'error'
  await page.route('**/api/ideas**', async (route) => {
    if (route.request().method() !== 'GET') return route.fulfill({ json: { ok: true } })
    if (mode === 'loading') await gate
    if (failing) return route.fulfill({ status: 500, json: { error: 'Fixture unavailable' } })
    const ideas = mode === 'empty' ? [] : IDEAS
    return route.fulfill({
      json: { ideas, links: [], total: ideas.length, limit: 200, offset: 0, hasMore: false },
    })
  })
  await page.goto('/ideas')
  return {
    release,
    // The next read succeeds, so the Retry button has something to prove.
    recover: () => {
      failing = false
    },
  }
}

const shot = async (page: Page, name: string) => {
  await page.waitForTimeout(400)
  await page.screenshot({ path: `ui-screenshots/${name}.png` })
}

const theme = (page: Page, value: 'light' | 'dark') =>
  page.evaluate((dark) => document.documentElement.classList.toggle('dark', dark), value === 'dark')

const rtl = (page: Page) =>
  page.evaluate(() => {
    document.documentElement.dir = 'rtl'
    document.documentElement.lang = 'ar'
  })

test('populated: stage columns, tags and card actions, light and dark', async ({ page }) => {
  await open(page, 'populated')
  await expect(firstIdea(page)).toBeVisible({
    timeout: 30000,
  })
  await expect(page.getByText('Seeds', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'arabic', exact: true }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Delete', exact: true }).first()).toBeVisible()
  await theme(page, 'light')
  await shot(page, 'ideas-populated-light')
  await theme(page, 'dark')
  await shot(page, 'ideas-populated-dark')
})

test('populated: a tag chip filters the board', async ({ page }) => {
  await open(page, 'populated')
  const chip = page.getByRole('button', { name: 'arabic', exact: true }).first()
  await expect(chip).toBeVisible({ timeout: 30000 })
  await chip.click()
  await expect(page.getByRole('button', { name: 'Clear', exact: true })).toBeVisible()
  await shot(page, 'ideas-tag-filter-light')
  await theme(page, 'dark')
  await shot(page, 'ideas-tag-filter-dark')
})

test('populated: Arabic RTL', async ({ page }) => {
  await open(page, 'populated')
  await expect(firstIdea(page)).toBeVisible({
    timeout: 30000,
  })
  await rtl(page)
  await shot(page, 'ideas-populated-light-rtl')
  await theme(page, 'dark')
  await shot(page, 'ideas-populated-dark-rtl')
})

test('populated: reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, 'populated')
  await expect(firstIdea(page)).toBeVisible({
    timeout: 30000,
  })
  await shot(page, 'ideas-populated-light-reduced-motion')
  await theme(page, 'dark')
  await shot(page, 'ideas-populated-dark-reduced-motion')
})

test('empty: the board invites a first capture', async ({ page }) => {
  await open(page, 'empty')
  await expect(page.getByText('No ideas yet', { exact: true })).toBeVisible({ timeout: 30000 })
  await shot(page, 'ideas-empty-light')
  await theme(page, 'dark')
  await shot(page, 'ideas-empty-dark')
})

test('error: the board says the read failed, retries, and recovers', async ({ page }) => {
  const fixture = await open(page, 'error')
  const alert = page.locator('[role="alert"]').filter({ hasText: 'Could not load the idea board.' })
  await expect(alert).toBeVisible({ timeout: 30000 })
  await expect(alert.getByRole('button', { name: 'Try again' })).toBeVisible()
  await expect(page.getByText('No ideas yet', { exact: true })).toHaveCount(0)
  await theme(page, 'light')
  await shot(page, 'ideas-error-light')
  await theme(page, 'dark')
  await shot(page, 'ideas-error-dark')

  // Arabic RTL: the copy comes from the lane catalog, not from a literal.
  await page.evaluate(() => {
    localStorage.setItem('language.locale', JSON.stringify('ar'))
    window.dispatchEvent(
      new CustomEvent('lh-settings-changed', { detail: { id: 'language.locale' } }),
    )
    document.documentElement.dir = 'rtl'
    document.documentElement.lang = 'ar'
  })
  const arabicAlert = page.locator('[role="alert"]').filter({ hasText: 'تعذّر تحميل لوحة الأفكار.' })
  await expect(arabicAlert).toBeVisible({ timeout: 15000 })
  await theme(page, 'light')
  await shot(page, 'ideas-error-light-rtl')

  // Retry really refetches: the second read succeeds and the cards appear.
  fixture.recover()
  await arabicAlert.getByRole('button', { name: 'حاول مرة أخرى' }).click()
  await expect(firstIdea(page)).toBeVisible({
    timeout: 30000,
  })
  // The app shell keeps its own live-region alerts, so only the board alerts are counted.
  await expect(arabicAlert).toHaveCount(0)
  await expect(alert).toHaveCount(0)
})

test('loading: skeletons, then the cards', async ({ page }) => {
  const fixture = await open(page, 'loading')
  await expect(page.getByText('No ideas yet', { exact: true })).toHaveCount(0)
  await expect(page.getByText('A spaced-repetition deck for Arabic verbs')).toHaveCount(0)
  await shot(page, 'ideas-loading-light')
  await theme(page, 'dark')
  await shot(page, 'ideas-loading-dark')
  fixture.release()
  await expect(firstIdea(page)).toBeVisible({
    timeout: 30000,
  })
})
