/**
 * Planner close-out card (19/PLN-134) and catch-up card (19/PLN-135): real interactions plus a screenshot per
 * look (light, dark, English, Arabic RTL). The study day ledger and the study plan responses are mocked relative to the
 * browser's own UTC date, and the planning zone is pinned to UTC so the days line up with the server rule.
 * Needs the web server and a database (CI only, not run locally for this change).
 */
import { test, expect, type Page } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

/** Four missed days ending yesterday: planned 60, nothing done, so both cards qualify to show. */
async function seed(page: Page, posts: Record<string, unknown>[] = []) {
  await page.addInitScript(() => {
    // Clear the offer once per tab only: an init script runs again on reload and must not undo "keep my pace".
    if (!window.sessionStorage.getItem('catch-up-spec-seeded')) {
      window.sessionStorage.setItem('catch-up-spec-seeded', '1')
      window.localStorage.removeItem('lh.planner.catchUpOffer.v1')
    }
    window.localStorage.setItem('calendar.timezone', JSON.stringify('UTC'))
    window.localStorage.setItem('calendar.day-start-hour', JSON.stringify(0))
  })
  // The fresh test database has no saved plan: patch the live response with a 6 day weekly template.
  await page.route('**/api/study-plan**', async (route) => {
    // A refetch can still be in flight when a test ends (screenshot specs finish right after the card shows);
    // route.fetch then throws "Test ended" inside this handler and fails an otherwise passing test.
    try {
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
        },
      })
    } catch {
      // The page or the test is already closed: nothing left to answer.
    }
  })
  // Server ledger: four finished days planned 60 with nothing done, no close-out yet. POSTs are recorded.
  const closedDays: string[] = []
  await page.route('**/api/study-days**', (route) => {
    const req = route.request()
    if (req.method() === 'POST') {
      const body = req.postDataJSON() as Record<string, unknown>
      posts.push(body)
      if (body.status) closedDays.push(String(body.day))
      return route.fulfill({ json: { ok: true, closed: !!body.status, written: true } })
    }
    const day = (back: number) =>
      new Date(Date.now() - back * 86_400_000).toISOString().slice(0, 10)
    const snapshots = [4, 3, 2, 1, 0].map((b) => ({
      dayKey: day(b),
      plannedMinutes: 60,
      doneMinutes: 0,
      reviewsDone: 0,
    }))
    const records = closedDays.map((d) => ({
      dayKey: d,
      status: 'skipped',
      promptId: 'x',
      at: new Date().toISOString(),
    }))
    return route.fulfill({
      json: {
        zone: 'UTC',
        dayStartHour: 0,
        today: day(0),
        trackingSince: day(4),
        snapshots,
        records,
      },
    })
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

test('close-out card: skipping posts only the skip and moves to the next day', async ({ page }) => {
  await prepare(page, { theme: 'light', rtl: false })
  const posts: Record<string, unknown>[] = []
  await seed(page, posts)
  await page.goto('/planner')
  const card = page.getByRole('region', { name: /close out/i })
  await expect(card).toBeVisible()
  // The card shows the newest finished day without a close-out. Skipping it moves on to the next older one.
  const dayLine = card.locator('bdi')
  const firstDay = await dayLine.innerText()
  await card.getByRole('button', { name: /skip/i }).click()
  await expect(dayLine).not.toHaveText(firstDay)
  const skip = posts.find((p) => p.status === 'skipped')
  expect(skip).toBeTruthy()
  expect(skip?.answer).toBeUndefined()
  // The numbers are never sent by the client; the server recomputes them.
  expect(skip).not.toHaveProperty('plannedMinutes')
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
  // The close-out card comes from the same ledger query, so once it shows the ledger has loaded. Only then is
  // "catch-up is hidden" meaningful; before that the card is absent just because nothing has loaded yet.
  await expect(page.getByRole('region', { name: /close out/i })).toBeVisible()
  await expect(page.getByRole('region', { name: /catch up/i })).toBeHidden()
})

for (const look of LOOKS) {
  const name = `${look.theme}${look.rtl ? ' rtl' : ''}`
  test(`catch-up card: controls are reachable above the fixed nav (${name})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    await prepare(page, look)
    await seed(page)
    await page.goto('/planner')
    await applyLook(page, look)
    const card = page.getByRole('region', { name: look.rtl ? /تعويض/ : /catch up/i })
    await expect(card).toBeVisible()
    // Close-out day is an isolated left-to-right run even in Arabic.
    await expect(page.locator('bdi[dir="ltr"]').first()).toBeVisible()
    await card.scrollIntoViewIfNeeded()
    await card.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await page.waitForTimeout(300)
    // Every control must be the element actually hit at its centre, not covered by the fixed nav.
    const controls = card.getByRole('button')
    const n = await controls.count()
    expect(n).toBeGreaterThan(1)
    for (let i = 0; i < n; i++) {
      const c = controls.nth(i)
      await expect(c).toBeVisible()
      const box = await c.boundingBox()
      expect(box).not.toBeNull()
      const hit = await c.evaluate((el) => {
        const r = el.getBoundingClientRect()
        const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
        return !!top && (top === el || el.contains(top))
      })
      expect(hit).toBe(true)
      expect(box!.y + box!.height).toBeLessThanOrEqual(800)
    }
    await page.screenshot({ path: shotPath('planner-cards', 'catch-up-viewport', look) })
  })
}
