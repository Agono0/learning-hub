import { expect, test, type Page } from '@playwright/test'
import { en as s4En } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'

/** Owner-session writes must look same-origin; the API request context sends neither Origin nor Sec-Fetch-Site. */
const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }

/**
 * L1 screens: the row views this lane owns (table, grouped table, board, calendar, timeline), in
 * both themes, in Arabic RTL, and in their empty, loading and error states.
 *
 * Shots land in `ui-screenshots/` beside the other UI evidence, so the existing artifact upload
 * picks them up with no workflow change. Every shot is taken under emulated reduced motion, so
 * nothing is caught mid-transition, and the table test also asserts that nothing is animating.
 *
 * States are covered per surface where the surface has one: the table and the board have an empty
 * state, the table has the loading and error states of the shared row query, and the calendar and
 * timeline say when their date property is missing (their setup line), which is their empty state.
 */

const SHOTS = 'ui-screenshots'

const EN = {
  settings: /Properties and view settings/,
  layout: 'View layout',
  groupBy: 'Group by',
  board: 'Database board',
  calendarGrid: 'Month calendar grid',
  calendarProperty: 'Calendar date property',
  calendarZone: 'Viewer timezone',
  calendarFocus: 'Focused calendar day',
  timelineList: 'Timeline list twin',
  showTimelineList: 'Show timeline list',
  timelineProperty: 'Timeline date property',
  timelineZone: 'Timeline viewer timezone',
  timelineFocus: 'Timeline focus date',
  loading: 'Loading rows…',
  empty: 'No matching rows.',
}

const AR = {
  settings: /الخصائص وإعدادات العرض/,
  layout: 'تخطيط العرض',
  groupBy: 'تجميع حسب',
  board: 'لوحة قاعدة البيانات',
  calendarGrid: 'شبكة تقويم الشهر',
  timelineList: 'قائمة بديلة للمخطط',
  showTimelineList: 'عرض قائمة المخطط',
}

/** The view names are data, so they stay the same in both locales. The first view is "Table". */
const VIEWS = {
  table: 'Table',
  board: 'Board view',
  calendar: 'Calendar view',
  timeline: 'Timeline view',
} as const

async function paint(page: Page, theme: 'light' | 'dark', rtl = false) {
  await page.evaluate(
    ({ dark, rightToLeft }) => {
      document.documentElement.classList.toggle('dark', dark)
      document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
      document.documentElement.dir = rightToLeft ? 'rtl' : 'ltr'
    },
    { dark: theme === 'dark', rightToLeft: rtl },
  )
}

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true })
}

async function openPanel(page: Page, settings: RegExp = EN.settings) {
  if (
    await page
      .getByLabel('Property name', { exact: true })
      .isVisible()
      .catch(() => false)
  )
    return
  await page.locator('summary').filter({ hasText: settings }).first().click()
  await expect(page.getByLabel('Property name', { exact: true })).toBeVisible()
}

async function closePanel(page: Page, settings: RegExp = EN.settings) {
  if (
    await page
      .getByLabel('Property name', { exact: true })
      .isVisible()
      .catch(() => false)
  )
    await page.locator('summary').filter({ hasText: settings }).first().click()
  await expect(page.getByLabel('Property name', { exact: true })).toBeHidden()
}

/** One collection with a checkbox and a date property, and three rows that use both. */
async function seed(page: Page, name: string, rows = true) {
  await page.goto('/databases', { waitUntil: 'domcontentloaded' })
  page.once('dialog', (dialog) => dialog.accept(`${name} workspace`))
  await page.getByRole('button', { name: 'New workspace', exact: true }).click()
  await expect(page.getByLabel('Database workspace', { exact: true })).not.toHaveValue('')
  page.once('dialog', (dialog) => dialog.accept(name))
  await page.getByRole('button', { name: 'New collection', exact: true }).click()
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
  await openPanel(page)
  for (const [property, type] of [
    ['Done', 'checkbox'],
    ['When', 'date'],
  ] as const) {
    await page.getByLabel('Property name', { exact: true }).fill(property)
    await page.getByLabel('Property type', { exact: true }).selectOption(type)
    await page.getByRole('button', { name: 'Add property', exact: true }).click()
    await expect(page.getByText(`${property} (${type})`, { exact: true })).toBeVisible()
  }
  await closePanel(page)
  const workspaceId = await page.getByLabel('Database workspace', { exact: true }).inputValue()
  const databaseId = await page.getByLabel('Collection', { exact: true }).inputValue()
  const { database } = await (
    await page.request.get(`/api/databases/${databaseId}?workspaceId=${workspaceId}`)
  ).json()
  const done = database.properties.find((p: { name: string }) => p.name === 'Done').id
  const when = database.properties.find((p: { name: string }) => p.name === 'When').id
  if (rows)
    for (const [title, checked, day] of [
      ['كتاب / Book one', true, '2026-12-02'],
      ['Book two', false, '2026-12-05'],
      ['Book three', true, '2026-12-09'],
    ] as const) {
      expect(
        (
          await page.request.post(`/api/databases/${databaseId}/rows?workspaceId=${workspaceId}`, {
            headers: SAME_ORIGIN,
            data: { title, values: { [done]: checked, [when]: { start: day, hasTime: false } } },
          })
        ).status(),
      ).toBe(201)
    }
  await page.reload({ waitUntil: 'domcontentloaded' })
  return { workspaceId, databaseId, done, when }
}

async function addView(page: Page, name: string, layout: string) {
  page.once('dialog', (dialog) => dialog.accept(name))
  await page.getByRole('button', { name: 'Add view', exact: true }).click()
  await page.getByRole('tab', { name, exact: true }).click()
  await page.getByLabel(EN.layout, { exact: true }).selectOption(layout)
}

/** Configure every view once, in English, so the Arabic pass only has to switch tabs. */
async function configureViews(page: Page) {
  await addView(page, VIEWS.board, 'board')
  await groupByDone(page)
  await expect(page.getByLabel(EN.board, { exact: true })).toBeVisible()

  await addView(page, VIEWS.calendar, 'calendar')
  await openPanel(page)
  await page.getByLabel(EN.calendarProperty, { exact: true }).selectOption({ label: 'When' })
  await page.getByLabel(EN.calendarZone, { exact: true }).fill('Africa/Cairo')
  await page.getByLabel(EN.calendarFocus, { exact: true }).fill('2026-12-01')
  await closePanel(page)
  await expect(page.getByLabel(EN.calendarGrid, { exact: true })).toBeVisible()

  await addView(page, VIEWS.timeline, 'timeline')
  await openPanel(page)
  await page.getByLabel(EN.timelineProperty, { exact: true }).selectOption({ label: 'When' })
  await page.getByLabel(EN.timelineZone, { exact: true }).fill('Africa/Cairo')
  await page.getByLabel(EN.timelineFocus, { exact: true }).fill('2026-12-01')
  await closePanel(page)
  await showTimelineList(page)
}

/**
 * Group by lives in the View settings panel, a different disclosure from the property editor that
 * openPanel opens. Waiting for it inside the closed panel never resolves.
 */
async function groupByDone(page: Page) {
  const summary = page
    .locator('summary')
    .filter({ hasText: /^View settings/ })
    .first()
  await summary.click()
  await page.getByLabel(EN.groupBy, { exact: true }).selectOption({ label: 'Done' })
  await summary.click()
}

/**
 * The timeline opens as a chart on a wide screen and as its list twin on a narrow one. These
 * screens read the list, so switch to it when the chart is showing.
 */
async function showTimelineList(page: Page, text: typeof EN | typeof AR = EN) {
  const toggle = page.getByRole('button', { name: text.showTimelineList, exact: true })
  const list = page.getByLabel(text.timelineList, { exact: true })
  // isVisible() does not wait, and the timeline mounts after its rows load, so wait for either
  // the toggle or the list before deciding whether to click.
  await expect(toggle.or(list)).toBeVisible()
  if (await toggle.isVisible()) await toggle.click()
  await expect(list).toBeVisible()
}

async function openView(page: Page, name: string) {
  const tab = page.getByRole('tab', { name, exact: true })
  await tab.click()
  await expect(tab).toHaveAttribute('aria-selected', 'true')
}

test('row views render in light and dark, and stay still under reduced motion', async ({
  page,
}) => {
  test.setTimeout(240_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await seed(page, 'Screens collection')
  await configureViews(page)

  for (const theme of ['light', 'dark'] as const) {
    await openView(page, VIEWS.table)
    await paint(page, theme)
    await expect(page.getByText('Book two', { exact: true })).toBeVisible()
    await shot(page, `l1-database-table-filled-${theme}`)
  }

  const plainRows = await page.getByRole('grid').getByRole('row').count()
  await groupByDone(page)
  // A grouped table adds a header row per group, so it is never shorter than the plain table.
  expect(await page.getByRole('grid').getByRole('row').count()).toBeGreaterThan(plainRows)
  for (const theme of ['light', 'dark'] as const) {
    await paint(page, theme)
    await shot(page, `l1-database-table-grouped-filled-${theme}`)
  }

  for (const theme of ['light', 'dark'] as const) {
    await openView(page, VIEWS.board)
    await paint(page, theme)
    await expect(page.getByLabel(EN.board, { exact: true })).toContainText('Book two')
    await shot(page, `l1-database-board-filled-${theme}`)

    await openView(page, VIEWS.calendar)
    await paint(page, theme)
    await expect(page.getByLabel(EN.calendarGrid, { exact: true })).toContainText('Book two')
    await shot(page, `l1-database-calendar-filled-${theme}`)

    await openView(page, VIEWS.timeline)
    await showTimelineList(page)
    await paint(page, theme)
    await expect(page.getByLabel(EN.timelineList, { exact: true })).toContainText('Book two')
    await shot(page, `l1-database-timeline-filled-${theme}`)
  }

  // The views define no animation, so reduced motion must leave nothing running.
  expect(
    await page.evaluate(
      () => document.getAnimations().filter((a) => a.playState === 'running').length,
    ),
  ).toBe(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('row views render in Arabic RTL', async ({ page }) => {
  test.setTimeout(240_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await seed(page, 'RTL collection')
  await configureViews(page)

  // The interface language is a stored setting; a reload picks it up.
  await page.context().addInitScript(() => {
    window.localStorage.setItem('language.locale', JSON.stringify('ar'))
  })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.getByLabel(AR.layout, { exact: true })).toBeVisible()

  for (const theme of ['light', 'dark'] as const) {
    await paint(page, theme, true)
    await openView(page, VIEWS.table)
    await expect(page.getByText('Book two', { exact: true })).toBeVisible()
    await shot(page, `l1-database-table-filled-${theme}-rtl`)

    await openView(page, VIEWS.board)
    await expect(page.getByLabel(AR.board, { exact: true })).toContainText('Book two')
    await shot(page, `l1-database-board-filled-${theme}-rtl`)

    await openView(page, VIEWS.calendar)
    await expect(page.getByLabel(AR.calendarGrid, { exact: true })).toContainText('Book two')
    await shot(page, `l1-database-calendar-filled-${theme}-rtl`)

    await openView(page, VIEWS.timeline)
    await showTimelineList(page, AR)
    await expect(page.getByLabel(AR.timelineList, { exact: true })).toContainText('Book two')
    await shot(page, `l1-database-timeline-filled-${theme}-rtl`)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})

test('empty, loading and error states say what they are', async ({ page }) => {
  test.setTimeout(240_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await seed(page, 'States collection', false)

  for (const theme of ['light', 'dark'] as const) {
    await paint(page, theme)
    await expect(page.getByText(EN.empty, { exact: true })).toBeVisible()
    await shot(page, `l1-database-table-empty-${theme}`)
  }

  await addView(page, VIEWS.board, 'board')
  for (const theme of ['light', 'dark'] as const) {
    await paint(page, theme)
    await expect(page.getByLabel(EN.board, { exact: true })).toBeVisible()
    await shot(page, `l1-database-board-empty-${theme}`)
  }

  // A slow query keeps the surface in its loading state long enough to look at.
  await page.route('**/api/databases/*/query*', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 4000))
    await route.continue()
  })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.getByText(EN.loading, { exact: true })).toBeVisible()
  for (const theme of ['light', 'dark'] as const) {
    await paint(page, theme)
    await shot(page, `l1-database-table-loading-${theme}`)
  }
  await expect(page.getByText(EN.loading, { exact: true })).toBeHidden({ timeout: 20000 })
  await page.unroute('**/api/databases/*/query*')

  // A refused query shows the shared failure words instead of an empty grid.
  await page.route('**/api/databases/*/query*', (route) =>
    route.fulfill({ status: 500, json: { error: 'The rows could not be loaded.' } }),
  )
  await page.reload({ waitUntil: 'domcontentloaded' })
  // The app shell also has assertive live regions with role=alert; this one is the workspace's.
  await expect(page.locator('main div[role="alert"]')).toContainText(
    `Couldn't load these rows. Nothing was changed. ${s4En['s4.el.failure.recovery.server']!}`,
  )
  for (const theme of ['light', 'dark'] as const) {
    await paint(page, theme)
    await shot(page, `l1-database-table-error-${theme}`)
  }
})
