import { expect, test, type Page } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

/**
 * Rendered proof for lane L6 (spec 17.25, RLS-003 to RLS-005): the /inbox/automation page with
 * empty lists and a quiet meter, filled lists with a warning meter, and a failed usage read, each
 * in EN and AR, light and dark. Only the API is stubbed; the components and copy are real.
 * Shots land in ui-screenshots/l6-inbox-automation-<state>-<light|dark>[-rtl].png.
 */

const PATTERNS = [
  { id: 'pat_1', tag: 'CS101', matches: ['cs101', 101, 'algorithms'], enabled: true },
  { id: 'pat_2', tag: 'بيولوجيا', matches: ['خلية', 'bio'], enabled: false },
]

const meter = (used: number, limit: number) => {
  const fraction = Math.min(1, used / limit)
  return {
    used,
    limit,
    fraction,
    level: used >= limit ? 'limit' : fraction >= 0.8 ? 'warning' : 'ok',
  }
}

type State = 'empty' | 'loaded' | 'error'

async function open(page: Page, look: (typeof LOOKS)[number], state: State) {
  // The most recently registered route wins, so the catch-all goes first.
  await page.route('**/api/**', (route) => route.fulfill({ json: {} }))
  await prepare(page, look)
  await page.addInitScript(() => window.localStorage.setItem('lh-onboarding-dismissed', '1'))
  await page.route('**/api/capture/auto-tags', (route) => {
    if (route.request().method() !== 'GET') return route.fulfill({ json: { ok: true } })
    return route.fulfill({ json: { patterns: state === 'loaded' ? PATTERNS : [] } })
  })
  await page.route('**/api/capture/usage**', (route) => {
    if (state === 'error') return route.fulfill({ status: 500, json: { error: 'Fixture' } })
    const items = state === 'loaded' ? meter(172, 200) : meter(3, 200)
    const bytes = meter(state === 'loaded' ? 40 * 1048576 : 1048576, 100 * 1048576)
    return route.fulfill({
      json: {
        usage: { itemsToday: items.used, totalBytes: bytes.used },
        limits: { itemsPerDay: 200, totalBytes: 100 * 1048576 },
        status: {
          items,
          bytes,
          level: items.level,
          limitedBy: items.level === 'ok' ? null : 'items',
        },
      },
    })
  })
  await page.route('**/api/capture/review', (route) =>
    route.fulfill({
      json: {
        prompt:
          state === 'loaded'
            ? {
                items: [
                  {
                    id: 1,
                    text: 'Check chapter 4 proof of the master theorem',
                    createdAt: '2026-11-20T08:00:00Z',
                    filed: false,
                  },
                  {
                    id: 2,
                    text: 'ملاحظة عن الانقسام المتساوي في الخلية',
                    createdAt: '2026-11-21T08:00:00Z',
                    filed: false,
                  },
                ],
                totalUnfiled: 2,
              }
            : null,
      },
    }),
  )
  await page.goto('/inbox/automation')
  await applyLook(page, look)
}

const shot = async (page: Page, path: string) => {
  await page.waitForTimeout(400)
  await page.screenshot({ path, fullPage: true })
}

for (const look of LOOKS) {
  const suffix = look.theme + (look.rtl ? '-rtl' : '')

  test(`inbox automation, empty: ${suffix}`, async ({ page }) => {
    await open(page, look, 'empty')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 45000 })
    await expect(page.getByTestId('usage-meters')).toBeVisible({ timeout: 45000 })
    await expect(page.getByTestId('auto-tag-list')).toHaveCount(0)
    await expect(page.getByTestId('review-list')).toHaveCount(0)
    expect(await fitsViewport(page)).toBe(true)
    await shot(page, shotPath('l6-inbox-automation', 'empty', look))
  })

  test(`inbox automation, loaded with a warning: ${suffix}`, async ({ page }) => {
    await open(page, look, 'loaded')
    await expect(page.getByTestId('auto-tag-list').getByRole('listitem')).toHaveCount(2, {
      timeout: 45000,
    })
    await expect(page.getByTestId('review-list')).toBeVisible()
    await expect(page.getByTestId('usage-meters').getByRole('progressbar')).toHaveCount(2)
    expect(await fitsViewport(page)).toBe(true)
    await shot(page, shotPath('l6-inbox-automation', 'loaded', look))
  })

  test(`inbox automation, usage failed to load: ${suffix}`, async ({ page }) => {
    await open(page, look, 'error')
    // A failed read says so and offers a retry; it never shows a meter of zero.
    await expect(page.getByRole('button', { name: /Try again|حاول مجددًا/ })).toBeVisible({
      timeout: 45000,
    })
    await expect(page.getByTestId('usage-meters')).toHaveCount(0)
    expect(await fitsViewport(page)).toBe(true)
    await shot(page, shotPath('l6-inbox-automation', 'error', look))
  })
}
