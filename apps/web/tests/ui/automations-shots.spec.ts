import { expect, test, type Page } from '@playwright/test'
import {
  LOOKS,
  PHONE_LOOKS,
  applyLook,
  applyViewport,
  fitsViewport,
  prepare,
  shotPath,
  type Look,
} from './studios-shots-helpers'

/**
 * The automations page (/automations) rendered: the overview with a failing rule and its notice, and
 * the rules tab that holds the rule rows, in English and in Arabic RTL, light and dark, at 1280 and
 * at 360.
 *
 * The page had no UI spec at all: `l6-capture-automation-shots.spec.ts` drives `/inbox/automation`,
 * which is a different screen. The API is stubbed in the browser, so these shots show the real
 * client UI over fixture data; the engine and quota rules behind the same data are covered by the
 * core and repo tests. What is checked here is that the page renders its real copy in both
 * directions, and that nothing pushes it wider than the viewport at either width.
 */

const WORKSPACE_ID = 'ws_studio'

const indexRules = [
  {
    id: 'rule_1',
    name: 'Daily review digest',
    enabled: true,
    pausedReason: null,
    state: 'failing',
    flags: [],
    consecutiveFailures: 3,
    runCount: 41,
    lastRunAt: Date.parse('2026-12-03T06:00:00.000Z'),
    lastRunStatus: 'failed',
    triggerKind: 'schedule',
    triggerEvent: 'daily',
    missedTriggers: 2,
    noticeOpen: true,
  },
  {
    id: 'rule_2',
    name: 'File finished sittings',
    enabled: true,
    pausedReason: null,
    state: 'active',
    flags: ['no_runs_yet'],
    consecutiveFailures: 0,
    runCount: 0,
    lastRunAt: null,
    lastRunStatus: null,
    triggerKind: 'event',
    triggerEvent: 'exam.attempt.submitted',
    missedTriggers: 0,
    noticeOpen: false,
  },
  {
    id: 'rule_3',
    name: 'Pause reminders over the break',
    enabled: false,
    pausedReason: null,
    state: 'disabled',
    flags: [],
    consecutiveFailures: 0,
    runCount: 12,
    lastRunAt: Date.parse('2026-11-28T06:00:00.000Z'),
    lastRunStatus: 'ok',
    triggerKind: 'schedule',
    triggerEvent: 'daily',
    missedTriggers: 0,
    noticeOpen: false,
  },
]

const rules = indexRules.map((rule) => ({
  id: rule.id,
  name: rule.name,
  enabled: rule.enabled,
  pausedReason: rule.pausedReason,
  triggerKind: rule.triggerKind,
  triggerEvent: rule.triggerEvent,
  conditions: [{ path: 'payload.workspaceId', operator: 'eq', value: WORKSPACE_ID }],
  actions: [{ type: 'notify', params: { title: 'Daily review' } }],
}))

async function mock(page: Page) {
  // Registered first so the specific routes below win: the last matching route answers.
  await page.route('**/api/**', (route) => route.fulfill({ json: {} }))
  await page.route('**/api/workspaces', (route) =>
    route.fulfill({ json: { workspaces: [{ id: WORKSPACE_ID, name: 'Studio' }] } }),
  )
  await page.route('**/api/automation-index**', (route) =>
    route.fulfill({ json: { rules: indexRules } }),
  )
  await page.route('**/api/automation-notices**', (route) => {
    if (route.request().method() !== 'GET') return route.fulfill({ json: { dismissed: true } })
    return route.fulfill({
      json: {
        notices: [
          {
            id: 'notice_1',
            ruleId: 'rule_1',
            kind: 'failing',
            failures: 3,
            errorClass: 'timeout',
            actionType: 'notify',
            openedAt: Date.parse('2026-12-03T06:00:00.000Z'),
          },
        ],
      },
    })
  })
  await page.route('**/api/automation-messages**', (route) => {
    if (route.request().method() !== 'GET') return route.fulfill({ json: { dismissed: true } })
    return route.fulfill({
      json: {
        messages: [
          {
            id: 'msg_1',
            ruleId: 'rule_1',
            title: 'Your daily review is ready',
            body: 'Three cards are due today.',
            createdAt: Date.parse('2026-12-03T06:01:00.000Z'),
          },
        ],
      },
    })
  })
  await page.route('**/api/automations/templates**', (route) =>
    route.fulfill({ json: { templates: [] } }),
  )
  await page.route('**/api/automations/date-sources**', (route) =>
    route.fulfill({ json: { sources: [] } }),
  )
  await page.route('**/api/automations**', (route) => route.fulfill({ json: { rules } }))
  // Registered after the catch-all above so it wins: the usage route has its own shape, and the
  // catch-all answers it with `{ rules }`, which has no `drops` or `perRule` to read.
  await page.route('**/api/automations/usage**', (route) =>
    route.fulfill({
      json: {
        limit: 100,
        unreadable: false,
        used: 100,
        periodStart: '2026-12-01',
        resetAt: '2027-01-01T00:00:00.000Z',
        drops: [
          {
            ruleId: 'rule_1',
            runKey: 'run_41',
            code: 'over_cap',
            at: Date.parse('2026-12-03T05:00:00.000Z'),
          },
        ],
        perRule: [
          { ruleId: 'rule_1', runs: 61 },
          { ruleId: 'rule_2', runs: 30 },
          { ruleId: 'rule_3', runs: 9 },
        ],
        enabled: { count: 3, cap: 5, unreadable: false },
      },
    }),
  )
  await page.route('**/api/webhooks/catalog**', (route) => route.fulfill({ json: { events: [] } }))
  await page.route('**/api/webhooks**', (route) => route.fulfill({ json: { endpoints: [] } }))
  await page.route('**/api/api-keys/scopes**', (route) => route.fulfill({ json: { scopes: [] } }))
  await page.route('**/api/api-keys**', (route) => route.fulfill({ json: { keys: [] } }))
}

/** The overview tab: the open notice, the message and every rule with its health. */
async function overview(page: Page, look: Look) {
  // The mock's `**/api/**` catch-all must be registered first: Playwright runs the last route that
  // matches, and prepare() answers /api/settings with the look's theme.
  await mock(page)
  await prepare(page, look)
  await page.goto('/automations')
  await applyLook(page, look)
  // The app's own direction, not the harness's: `applyLook` no longer writes `dir` (#7914).
  if (look.rtl) await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')

  // Real copy, never a bare catalog key.
  const title = page.getByRole('heading', {
    name: look.rtl ? 'الأتمتة وواجهة البرمجة' : 'Automations and API',
  })
  await expect(title).toBeVisible({ timeout: 60_000 })
  await expect(page.getByTestId('l7-notice')).toBeVisible()
  await expect(page.getByTestId('l7-messages')).toBeVisible()
  await expect(page.locator('body')).not.toContainText('l7.')
  expect(await fitsViewport(page)).toBe(true)
  await page.screenshot({ path: shotPath('automations', 'overview', look), fullPage: true })
}

/** The rules tab: one row per rule with its switch and its last run. */
async function rulesTab(page: Page, look: Look) {
  // The mock's `**/api/**` catch-all must be registered first: Playwright runs the last route that
  // matches, and prepare() answers /api/settings with the look's theme.
  await mock(page)
  await prepare(page, look)
  await page.goto('/automations')
  await applyLook(page, look)
  await expect(
    page.getByRole('heading', {
      name: look.rtl ? 'الأتمتة وواجهة البرمجة' : 'Automations and API',
    }),
  ).toBeVisible({ timeout: 60_000 })

  await page.getByRole('tab', { name: look.rtl ? 'القواعد' : 'Rules' }).click()
  await expect(page.getByTestId('l7-rule').first()).toBeVisible()
  await expect(page.getByTestId('l7-rule')).toHaveCount(3)
  expect(await fitsViewport(page)).toBe(true)
  await page.screenshot({ path: shotPath('automations', 'rules', look), fullPage: true })
}

for (const look of LOOKS) {
  const label = `${look.rtl ? 'ar' : 'en'}, ${look.theme}`

  test(`automations overview (${label})`, async ({ page }) => {
    await applyViewport(page, look)
    await overview(page, look)
  })

  test(`automations rules (${label})`, async ({ page }) => {
    await applyViewport(page, look)
    await rulesTab(page, look)
  })
}

for (const look of PHONE_LOOKS) {
  const label = `${look.rtl ? 'ar' : 'en'}, ${look.theme}, ${look.width}px`

  test(`automations overview at phone width (${label})`, async ({ page }) => {
    await applyViewport(page, look)
    await overview(page, look)
  })

  test(`automations rules at phone width (${label})`, async ({ page }) => {
    await applyViewport(page, look)
    await rulesTab(page, look)
  })
}
