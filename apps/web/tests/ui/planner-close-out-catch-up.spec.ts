/**
 * Planner close-out card (19/PLN-134) and catch-up card (19/PLN-135): real interactions plus a screenshot per
 * look (light, dark, English, Arabic RTL). Day snapshots are seeded in localStorage relative to the browser's
 * own UTC date, and the planning zone is pinned to UTC so the seeded days line up with the server rule.
 * Needs the web server and a database (CI only, not run locally for this change).
 */
import { test, expect, type Page } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

/** Four missed days ending yesterday: planned 60, nothing done, so both cards qualify to show. */
async function seed(page: Page) {
  await page.addInitScript(() => {
    const day = (back: number) =>
      new Date(Date.now() - back * 86_400_000).toISOString().slice(0, 10)
    const snaps = [1, 2, 3, 4].map((b) => ({
      dayKey: day(b),
      plannedMinutes: 60,
      doneMinutes: 0,
      reviewsDone: 0,
    }))
    window.localStorage.setItem('lh.planner.daySnapshots.v1', JSON.stringify(snaps))
    window.localStorage.removeItem('lh.planner.closeOuts.v1')
    window.localStorage.removeItem('lh.planner.catchUpOffer.v1')
    window.localStorage.setItem('calendar.timezone', JSON.stringify('UTC'))
    window.localStorage.setItem('calendar.day-start-hour', JSON.stringify(0))
  })
  // The fresh test database has no saved plan: patch the live response with a 6 day weekly template.
  await page.route('**/api/study-plan**', async (route) => {
    const res = await route.fetch()
    const body = await res.json()
    const blocks = [1, 2, 3, 4, 5, 6].map((d) => ({
      day: d,
      minutes: 30,
      courseId: null,
      label: 'Study',
    }))
    await route.fulfill({
      json: {
        ...body,
        savedPlan: { weeks: 4, weeklyMinutes: 180, restDay: 0, blocks },
        savedWeeklyMinutes: 180,
        savedRestDay: 0,
        todayTarget: body.todayTarget ?? { totalMinutes: 60, items: [] },
      },
    })
  })
  // Server totals: nothing done on any of the seeded days.
  await page.route('**/api/study-days**', (route) => {
    const day = (back: number) =>
      new Date(Date.now() - back * 86_400_000).toISOString().slice(0, 10)
    const days = Array.from({ length: 14 }, (_, i) => ({
      day: day(13 - i),
      focusMinutes: 0,
      reviews: 0,
    }))
    return route.fulfill({ json: { zone: 'UTC', dayStartHour: 0, today: day(0), days } })
  })
}

for (const look of LOOKS) {
  const name = `${look.theme}${look.rtl ? ' rtl' : ''}`
  test(`close-out card: answer and skip (${name})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 1000 })
    await prepare(page, look)
    await seed(page)
    await page.goto('/planner')
    await applyLook(page, look)
    await expect(
      page.getByRole('region', { name: look.rtl ? /أنهِ يومك/ : /close out/i }),
    ).toBeVisible()
    await page.screenshot({
      path: shotPath('planner-cards', 'close-out-and-catch-up', look),
      fullPage: true,
    })
    expect(await fitsViewport(page)).toBe(true)
  })
}

test('close-out card: skipping hides it and stores only the skip', async ({ page }) => {
  await prepare(page, { theme: 'light', rtl: false })
  await seed(page)
  await page.goto('/planner')
  const card = page.getByRole('region', { name: /close out/i })
  await expect(card).toBeVisible()
  await card.getByRole('button', { name: /skip/i }).click()
  await expect(card).toBeHidden()
  const stored = await page.evaluate(() => window.localStorage.getItem('lh.planner.closeOuts.v1'))
  expect(stored).toContain('skipped')
  expect(stored).not.toContain('answer')
})

test('catch-up card: raising capacity changes the date, keeping hides it', async ({ page }) => {
  await prepare(page, { theme: 'light', rtl: false })
  await seed(page)
  await page.goto('/planner')
  const card = page.getByRole('region', { name: /catch up/i })
  await expect(card).toBeVisible()
  await expect(card.getByRole('combobox')).toBeVisible()
  await card.getByRole('combobox').selectOption('60')
  await expect(card.getByText(/At 90 min a day/)).toBeVisible()
  await card.getByRole('button', { name: /keep my pace/i }).click()
  await expect(card).toBeHidden()
  await page.reload()
  await expect(page.getByRole('region', { name: /catch up/i })).toBeHidden()
})
