import { expect, test, type Page } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

/**
 * Rendered proof for lane L6 (spec 18, PLN-131 and PLN-132): the /study-session/timer page idle
 * with no sessions, idle with sessions and a corrected figure, the running timer, and a failed
 * list read, each in EN and AR, light and dark. Only the API is stubbed.
 * Shots land in ui-screenshots/l6-study-timer-<state>-<light|dark>[-rtl].png.
 */

const SESSIONS = [
  {
    id: 'ses_1',
    startedAt: '2026-12-01T08:00:00.000Z',
    endedAt: '2026-12-01T08:25:00.000Z',
    minutes: 25,
    corrected: false,
  },
  {
    id: 'ses_2',
    startedAt: '2026-12-01T09:00:00.000Z',
    endedAt: '2026-12-01T09:40:00.000Z',
    minutes: 40,
    corrected: true,
  },
]

type State = 'empty' | 'loaded' | 'error' | 'running'

async function open(page: Page, look: (typeof LOOKS)[number], state: State) {
  // The most recently registered route wins, so the catch-all goes first.
  await page.route('**/api/**', (route) => route.fulfill({ json: {} }))
  await prepare(page, look)
  await page.addInitScript(() => window.localStorage.setItem('lh-onboarding-dismissed', '1'))
  await page.route('**/api/study-sessions**', (route) => {
    const method = route.request().method()
    if (method === 'POST')
      return route.fulfill({ status: 201, json: { session: { id: 'ses_new' } } })
    if (state === 'error') return route.fulfill({ status: 500, json: { error: 'Fixture' } })
    const rows = state === 'loaded' ? SESSIONS : []
    return route.fulfill({
      json: {
        sessions: rows,
        totalMinutes: rows.reduce((n, s) => n + s.minutes, 0),
        correctedMinutes: rows.filter((s) => s.corrected).reduce((n, s) => n + s.minutes, 0),
      },
    })
  })
  await page.goto('/study-session/timer')
  await applyLook(page, look)
}

const shot = async (page: Page, path: string) => {
  await page.waitForTimeout(400)
  await page.screenshot({ path, fullPage: true })
}

for (const look of LOOKS) {
  const suffix = look.theme + (look.rtl ? '-rtl' : '')

  test(`study timer, no sessions: ${suffix}`, async ({ page }) => {
    await open(page, look, 'empty')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 45000 })
    await expect(page.getByTestId('sessions-today')).toHaveCount(0)
    expect(await fitsViewport(page)).toBe(true)
    await shot(page, shotPath('l6-study-timer', 'empty', look))
  })

  test(`study timer, sessions with a correction: ${suffix}`, async ({ page }) => {
    await open(page, look, 'loaded')
    await expect(page.getByTestId('sessions-today').getByRole('listitem')).toHaveCount(2, {
      timeout: 45000,
    })
    expect(await fitsViewport(page)).toBe(true)
    await shot(page, shotPath('l6-study-timer', 'loaded', look))
  })

  test(`study timer, running: ${suffix}`, async ({ page }) => {
    await open(page, look, 'running')
    await page.locator('form').getByRole('button').click()
    await expect(page.getByTestId('timer-bar')).toBeVisible({ timeout: 45000 })
    expect(await fitsViewport(page)).toBe(true)
    await shot(page, shotPath('l6-study-timer', 'running', look))
  })

  test(`study timer, list failed to load: ${suffix}`, async ({ page }) => {
    await open(page, look, 'error')
    await expect(page.getByRole('button', { name: /Try again|حاول مجددًا/ })).toBeVisible({
      timeout: 45000,
    })
    await expect(page.getByTestId('sessions-today')).toHaveCount(0)
    expect(await fitsViewport(page)).toBe(true)
    await shot(page, shotPath('l6-study-timer', 'error', look))
  })
}
