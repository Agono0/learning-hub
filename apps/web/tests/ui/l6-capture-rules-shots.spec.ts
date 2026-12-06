import { expect, test, type Page } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

/**
 * Rendered proof for lane L6 (spec 17.25 inbox rules, spec 18.70 reading idle handling): the
 * /inbox/rules page in its empty, loaded (conflict, a paused rule, a preview) and failed-to-load
 * states, and the idle question the reading studio raises after a long gap, each in EN and AR,
 * light and dark. Only the API is stubbed; the components, copy and gap maths are the real ones.
 * Shots land in ui-screenshots/l6-<feature>-<state>-<light|dark>[-rtl].png.
 */

const RULES = [
  {
    id: 'rule_1',
    condition: { type: 'contains', value: 'biology' },
    action: { type: 'file-to-course', value: 'BIO 101' },
    enabled: true,
    createdAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'rule_2',
    condition: { type: 'source', value: 'wikipedia' },
    action: { type: 'file-to-course', value: 'HIST 200' },
    enabled: true,
    createdAt: '2026-12-01T08:01:00.000Z',
  },
  {
    id: 'rule_3',
    condition: { type: 'has-tag', value: 'urgent' },
    action: { type: 'pin', value: '' },
    enabled: false,
    createdAt: '2026-12-01T08:02:00.000Z',
  },
]

type RulesState = 'empty' | 'loaded' | 'error'

async function openRules(page: Page, look: (typeof LOOKS)[number], state: RulesState) {
  // The most recently registered route wins, so the catch-all goes first.
  await page.route('**/api/**', (route) => route.fulfill({ json: {} }))
  await prepare(page, look)
  await page.addInitScript(() => window.localStorage.setItem('lh-onboarding-dismissed', '1'))
  await page.route('**/api/capture/rules/preview**', (route) =>
    route.fulfill({
      json: {
        preview: [{ ruleId: 'rule_1', captureIndexes: [0, 3] }],
        captures: [],
      },
    }),
  )
  await page.route('**/api/capture/rules', (route) => {
    if (route.request().method() !== 'GET') return route.fulfill({ json: { ok: true } })
    if (state === 'error') {
      return route.fulfill({ status: 500, json: { error: 'Fixture unavailable' } })
    }
    return route.fulfill({
      json:
        state === 'empty'
          ? { rules: [], conflicts: [] }
          : {
              rules: RULES,
              conflicts: [{ ruleIds: ['rule_1', 'rule_2'], reason: 'different-courses' }],
            },
    })
  })
  await page.goto('/inbox/rules')
  await applyLook(page, look)
}

const shot = async (page: Page, path: string) => {
  await page.waitForTimeout(400)
  await page.screenshot({ path, fullPage: true })
}

for (const look of LOOKS) {
  const suffix = look.theme + (look.rtl ? '-rtl' : '')

  test(`inbox rules, empty: ${suffix}`, async ({ page }) => {
    await openRules(page, look, 'empty')
    // Real empty state: the page header and the add form are there with no list.
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 45000 })
    await expect(page.getByTestId('rules-list')).toHaveCount(0)
    expect(await fitsViewport(page)).toBe(true)
    await shot(page, shotPath('l6-inbox-rules', 'empty', look))
  })

  test(`inbox rules, loaded with a conflict and a preview: ${suffix}`, async ({ page }) => {
    await openRules(page, look, 'loaded')
    await expect(page.getByTestId('rules-list').getByRole('listitem')).toHaveCount(3, {
      timeout: 45000,
    })
    // Run the preview so the shot also shows its result block (the stub returns one hit).
    await page.locator('form').getByRole('button').last().click()
    await expect(page.getByTestId('rules-preview')).toBeVisible()
    expect(await fitsViewport(page)).toBe(true)
    await shot(page, shotPath('l6-inbox-rules', 'loaded', look))
  })

  test(`inbox rules, failed to load: ${suffix}`, async ({ page }) => {
    await openRules(page, look, 'error')
    // A failed read says so and offers a retry; it never claims there are no rules.
    await expect(page.getByRole('button', { name: /Try again|حاول مجددًا/ })).toBeVisible({
      timeout: 45000,
    })
    await expect(page.getByTestId('rules-list')).toHaveCount(0)
    expect(await fitsViewport(page)).toBe(true)
    await shot(page, shotPath('l6-inbox-rules', 'error', look))
  })

  test(`reading studio idle question: ${suffix}`, async ({ page }) => {
    // A fake clock lets the test "leave" for 20 minutes without waiting.
    await page.clock.install({ time: new Date('2026-12-01T10:00:00Z') })
    await page.route('**/api/**', (route) => route.fulfill({ json: {} }))
    await prepare(page, look)
    await page.addInitScript(() => window.localStorage.setItem('lh-onboarding-dismissed', '1'))
    await page.route('**/api/reading?**', (route) =>
      route.fulfill({ json: { sources: [], hasMore: false, nextOffset: null } }),
    )
    // The trash panel reads `sources` from this route, so the catch-all `{}` crashed the page.
    await page.route('**/api/reading/trash', (route) => route.fulfill({ json: { sources: [] } }))
    await page.route('**/api/focus/max', (route) =>
      route.fulfill({ json: { ok: true, lock: null } }),
    )
    await page.goto('/reading')
    await applyLook(page, look)
    await expect(page.locator('main').first()).toBeVisible({ timeout: 45000 })
    await page.clock.fastForward('20:00')
    // Coming back: the first real interaction after the gap raises the question.
    await page.keyboard.press('Shift')
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 15000 })
    await shot(page, shotPath('l6-reading-idle', 'dialog', look))
  })
}
