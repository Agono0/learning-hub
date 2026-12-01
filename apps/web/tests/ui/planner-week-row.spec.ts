/**
 * Planner "next 7 days" row: all seven day cards must share the row width at 1280
 * (the last card used to hard-clip with no overflow cue) and scroll with a visible
 * edge fade at 390. One screenshot per width in English and Arabic RTL. The tasks
 * planner and task tray responses are mocked around the browser's own UTC date;
 * the rest of /planner renders from the fresh test database.
 * Needs the web server and a database (CI only, not run locally for this change).
 */
import { expect, test, type Page } from '@playwright/test'
import { applyLook, fitsViewport, prepare, shotPath, type Look } from './studios-shots-helpers'

const WIDTHS = [
  { width: 1280, tag: '1280' },
  { width: 390, tag: '390' },
] as const

/** Seven days starting today, each with a task, plus two unscheduled tray tasks. */
async function seedPlanner(page: Page) {
  const day = (ahead: number) =>
    new Date(Date.now() + ahead * 86_400_000).toISOString().slice(0, 10)
  await page.route('**/api/tasks-planner**', (route) =>
    route.fulfill({
      json: {
        start: day(0),
        days: Array.from({ length: 7 }, (_, i) => ({
          day: day(i),
          estimatedMs: (i + 1) * 30 * 60_000,
          trackedMs: 0,
          tasks: [
            {
              id: 100 + i,
              title: `Review chapter ${i + 1} and summarise the key results`,
              estimateMs: 30 * 60_000,
              priority: 'medium',
              projectId: null,
              due: day(i),
            },
          ],
        })),
        overdue: [],
      },
    }),
  )
  await page.route('**/api/tasks?parentId=top**', (route) =>
    route.fulfill({
      json: {
        tasks: [
          { id: 200, title: 'Plan the finals revision week', due: null, estimateMs: 45 * 60_000 },
          { id: 201, title: 'Email the TA about office hours', due: null, estimateMs: null },
        ],
      },
    }),
  )
}

const LOOKS: Look[] = [
  { theme: 'light', rtl: false },
  { theme: 'light', rtl: true },
]

for (const look of LOOKS) {
  for (const { width, tag } of WIDTHS) {
    test(`planner week row fits (${tag}, ${look.rtl ? 'ar rtl' : 'en'})`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await prepare(page, look)
      await seedPlanner(page)
      await page.goto('/planner')
      await applyLook(page, look)
      const region = page.getByRole('region', { name: /planner days/i })
      await expect(region).toBeVisible()
      await region.scrollIntoViewIfNeeded()
      await page.screenshot({
        path: shotPath('planner-week-row', `fits-${tag}`, look),
        fullPage: true,
      })
      expect(await fitsViewport(page)).toBe(true)
      if (width >= 1280) {
        // All seven day cards fully inside the viewport: nothing clipped, nothing to scroll.
        const cards = region.locator(':scope > div')
        await expect(cards).toHaveCount(7)
        const last = await cards.last().boundingBox()
        expect(last).not.toBeNull()
        expect(Math.ceil((last?.x ?? 0) + (last?.width ?? 0))).toBeLessThanOrEqual(width)
      }
    })
  }
}
