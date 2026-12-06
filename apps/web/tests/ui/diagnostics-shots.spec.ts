/**
 * Diagnostics surfaces (spec 22.10 and 22.22): the entry point and the two screens behind it, in EN
 * and AR, light and dark, desktop 1280 and phone 390, with a measurement and with none.
 *
 * The two API answers are stubbed, so the screens render the shapes a real measurement produces:
 * counts with their lists, and a build that has the counts but not the generated lists. Everything
 * else is the real page: the catalog copy, the navigation model, the layout.
 *
 * Screenshots land in ui-screenshots/ and CI uploads them with the other UI shots.
 */
import { expect, test } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'
import { SPEC_HONESTY_BASELINE } from '../../../../packages/core/src/observability/spec-honesty.baseline'

// The counts, the commit and the instant come from the baseline the ratchet itself reads, so a
// screenshot of this screen cannot show numbers the tree no longer has. Restating them here made the
// fixture agree with the baseline on the day it was written and drift on the next landing, and these
// screenshots are presented as evidence.
const COUNTS = SPEC_HONESTY_BASELINE.counts

const HONESTY = {
  ok: true,
  measuredAt: SPEC_HONESTY_BASELINE.measuredAt,
  commit: SPEC_HONESTY_BASELINE.commit,
  counts: COUNTS,
  listsAvailable: true,
  dangling: [
    {
      id: 'REL-9999',
      path: '22-observability-testing-release/01-observability-and-diagnostics.md',
      line: 12,
    },
    { id: 'CAT-9999', path: '07-capture/02-cards.md', line: 40 },
  ],
  duplicates: [],
  unpinned: [{ path: '22-observability-testing-release/25-health-checks.md' }],
}

// Capacity has no baseline: it is read from database statistics at request time, so there is no
// recorded commit to derive. The field says so rather than carrying a plausible-looking sha that a
// reader would take for a measurement of this tree.
const CAPACITY = {
  ok: true,
  measuredAt: '2026-12-02T02:20:00.000Z',
  commit: 'read-at-runtime, no baseline',
  source: 'database-statistics',
  measurements: [
    { table: 'cards', rowEstimate: 412_000, sizeBytes: 190 * 1024 * 1024 },
    { table: 'reviews', rowEstimate: 1_200_000, sizeBytes: 320 * 1024 * 1024 },
    { table: 'sessions', rowEstimate: 88_000, sizeBytes: 40 * 1024 * 1024 },
  ],
  missing: ['card_embeddings'],
  flags: [{ table: 'reviews', share: 0.34, detail: 'reviews grew 34 percent week over week' }],
  budgets: { courseBytes: 500 * 1024 * 1024, accountBytes: 2 * 1024 * 1024 * 1024 },
  jobLimits: [
    { kind: 'retention', concurrency: 1, batchSize: 500, timeoutMs: 30_000 },
    { kind: 'rollup', concurrency: 2, batchSize: 1000, timeoutMs: 60_000 },
  ],
  retentionDays: 90,
  backlogAlertDepth: 1000,
}

const TEXT = {
  en: {
    hub: 'Diagnostics',
    spec: 'Spec honesty',
    capacity: 'Capacity',
    dangling: 'Dangling citations',
    limits: 'Limits and budgets',
    unmeasured: 'No measurement has been written yet. Run the capacity check to write one.',
  },
  ar: {
    hub: 'التشخيص',
    spec: 'صدق المواصفة',
    capacity: 'السعة',
    dangling: 'الإحالات المعلقة',
    limits: 'الحدود والميزانيات',
    unmeasured: 'لا يوجد قياس مكتوب بعد. شغّل فحص السعة ليكتب واحدا.',
  },
} as const

const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'phone', width: 390, height: 844 },
] as const

async function stubMeasured(page: Parameters<typeof prepare>[0]): Promise<void> {
  await page.route('**/api/diagnostics/spec-honesty', (route) => route.fulfill({ json: HONESTY }))
  await page.route('**/api/diagnostics/capacity', (route) => route.fulfill({ json: CAPACITY }))
}

async function stubUnmeasured(page: Parameters<typeof prepare>[0]): Promise<void> {
  await page.route('**/api/diagnostics/spec-honesty', (route) =>
    route.fulfill({ status: 404, json: { ok: false } }),
  )
  await page.route('**/api/diagnostics/capacity', (route) =>
    route.fulfill({ status: 404, json: { ok: false } }),
  )
}

for (const look of LOOKS) {
  for (const viewport of VIEWPORTS) {
    const lang = look.rtl ? 'ar' : 'en'
    const words = TEXT[lang]

    test(`diagnostics hub with a measurement, ${look.theme}, ${viewport.name}, ${lang}`, async ({
      page,
    }) => {
      await prepare(page, look)
      await stubMeasured(page)
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      await page.goto('/diagnostics')

      await expect(page.getByRole('heading', { name: words.hub, level: 1 })).toBeVisible()
      await expect(
        page.getByRole('link', { name: new RegExp(words.spec) }).first(),
      ).toHaveAttribute('href', '/diagnostics/spec-honesty')
      await expect(
        page.getByRole('link', { name: new RegExp(words.capacity) }).first(),
      ).toHaveAttribute('href', '/diagnostics/capacity')
      // The cards carry the measurement, so the page is not blank while a reader waits.
      await expect(page.getByText(String(COUNTS.dangling), { exact: false }).first()).toBeVisible()

      await applyLook(page, look)
      expect(await fitsViewport(page)).toBe(true)
      await page.screenshot({ path: shotPath('diagnostics-hub', 'measured', look), fullPage: true })
    })

    test(`spec honesty with its lists, ${look.theme}, ${viewport.name}, ${lang}`, async ({
      page,
    }) => {
      await prepare(page, look)
      await stubMeasured(page)
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      await page.goto('/diagnostics/spec-honesty')

      await expect(page.getByRole('heading', { name: words.spec, level: 1 })).toBeVisible()
      await expect(page.getByText(words.dangling).first()).toBeVisible()
      await applyLook(page, look)
      expect(await fitsViewport(page)).toBe(true)
      await page.screenshot({
        path: shotPath('diagnostics-spec', 'measured', look),
        fullPage: true,
      })
    })

    test(`capacity with its tables, ${look.theme}, ${viewport.name}, ${lang}`, async ({ page }) => {
      await prepare(page, look)
      await stubMeasured(page)
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      await page.goto('/diagnostics/capacity')

      await expect(page.getByRole('heading', { name: words.capacity, level: 1 })).toBeVisible()
      await expect(page.getByText(words.limits).first()).toBeVisible()
      await applyLook(page, look)
      expect(await fitsViewport(page)).toBe(true)
      await page.screenshot({
        path: shotPath('diagnostics-capacity', 'measured', look),
        fullPage: true,
      })
    })
  }
}

test('capacity says it has no measurement instead of showing an empty one', async ({ page }) => {
  await prepare(page, LOOKS[0]!)
  await stubUnmeasured(page)
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/diagnostics/capacity')
  await expect(page.getByText(TEXT.en.unmeasured)).toBeVisible({ timeout: 20_000 })
  await applyLook(page, LOOKS[0]!)
  await page.screenshot({ path: shotPath('diagnostics-capacity', 'unmeasured', LOOKS[0]!) })
})
