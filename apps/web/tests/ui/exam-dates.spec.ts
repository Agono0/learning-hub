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
 * The exam dates and academic calendars screen (/exam-sim/dates), rendered in
 * English and in Arabic RTL (spec 24/06 ARE-080 to ARE-082).
 *
 * The API is mocked in the browser, so these screenshots show the real client
 * UI over fixture data. The date math and validation behind it are covered by
 * the core and repo tests; what is checked here is that the screen renders,
 * counts down, reads in both directions and fits the viewport.
 */

const dates = [
  {
    id: 1,
    title: 'Arabic paper 1',
    date: '2027-05-10',
    time: '09:00',
    zoneId: 'Africa/Cairo',
    profileId: 12,
    workspaceId: null,
    notes: '',
    weight: 1,
    archivedAt: null,
    createdAt: '2026-11-30T09:00:00.000Z',
    daysLeft: 160,
    countdownZone: 'Africa/Cairo',
  },
  {
    id: 2,
    title: 'Mathematics finals',
    date: '2027-06-01',
    time: null,
    zoneId: null,
    profileId: null,
    workspaceId: null,
    notes: 'Bring a calculator.',
    weight: 2,
    archivedAt: null,
    createdAt: '2026-11-30T09:00:00.000Z',
    daysLeft: 182,
    countdownZone: 'UTC',
  },
  {
    id: 3,
    title: 'Last year paper',
    date: '2026-06-01',
    time: null,
    zoneId: null,
    profileId: null,
    workspaceId: null,
    notes: '',
    weight: 1,
    archivedAt: '2026-06-02T00:00:00.000Z',
    createdAt: '2026-01-01T09:00:00.000Z',
    daysLeft: -183,
    countdownZone: 'UTC',
  },
]

const calendars = [
  {
    calendar: {
      id: 1,
      nameEn: 'School year 2026/27',
      nameAr: 'العام الدراسي 2026/27',
      regionTag: 'any',
      sourceNote: 'Entered by hand from the school letter.',
      version: 2,
      createdAt: '2026-11-01T09:00:00.000Z',
      updatedAt: '2026-11-20T09:00:00.000Z',
    },
    periods: [
      {
        id: 1,
        calendarId: 1,
        nameEn: 'Term 1',
        nameAr: 'الفصل الأول',
        startDate: '2026-09-01',
        endDate: '2026-12-31',
        position: 0,
      },
      {
        id: 2,
        calendarId: 1,
        nameEn: 'Mid-year break',
        nameAr: 'إجازة نصف العام',
        startDate: '2027-01-01',
        endDate: '2027-01-14',
        position: 1,
      },
      {
        id: 3,
        calendarId: 1,
        nameEn: 'Term 2',
        nameAr: 'الفصل الثاني',
        startDate: '2027-01-15',
        endDate: '2027-06-01',
        position: 2,
      },
    ],
  },
]

const profiles = [
  {
    id: 12,
    version: 3,
    origin: 'preset',
    presetId: 'proposal-timed-sections',
    archivedAt: null,
    createdAt: '2026-11-28T09:00:00.000Z',
    updatedAt: '2026-11-30T18:20:00.000Z',
    nameEn: 'Arabic reading paper',
    nameAr: 'ورقة القراءة العربية',
    regionTag: 'eg',
    language: 'ar',
    sourceNote: 'Editable starting point.',
    config: {
      timing: { totalMinutes: 60, allowPause: false, randomSectionOrder: false },
      scoring: {
        pointsPerQuestion: 2,
        negativeFraction: 0.25,
        partialCredit: 'none',
        sectionWeights: null,
        passFraction: 0.6,
        bands: [],
      },
      sections: [
        {
          id: 'choice',
          nameEn: 'Choice',
          nameAr: 'اختيار',
          count: 15,
          minutes: 25,
          mix: [{ type: 'mcq', weight: 1 }],
          lockOnLeave: false,
        },
      ],
    },
  },
]

async function mock(page: Page) {
  await page.route('**/api/exam-dates?*', (route) => route.fulfill({ json: { dates } }))
  await page.route('**/api/exam-dates', (route) => route.fulfill({ json: { dates } }))
  await page.route('**/api/academic-calendars', (route) => route.fulfill({ json: { calendars } }))
  await page.route('**/api/exam-profiles', (route) =>
    route.fulfill({
      json: { profiles, presets: [], disclaimerKey: 'exam.profile.presetDisclaimer' },
    }),
  )
}

// Light theme in both directions at 1280: the point is copy and layout, not palette.
const SHOT_LOOKS = LOOKS.filter((look) => look.theme === 'light')

/** The dates studio and its academic calendars (/exam-sim/dates). */
async function datesStudio(page: Page, look: Look) {
  await prepare(page, look)
  await mock(page)
  await page.goto('/exam-sim/dates')
  await applyLook(page, look)
  if (look.rtl) await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')

  const studio = page.getByTestId('exam-dates-studio')
  await expect(studio).toBeVisible({ timeout: 60_000 })
  // Real copy, never a bare catalog key.
  await expect(studio).not.toContainText('exam.')
  // Both dates render with their countdowns; the archived one sits in history.
  await expect(studio).toContainText('Arabic paper 1')
  await expect(studio).toContainText('2027-05-10')
  await expect(studio).toContainText(look.rtl ? 'السجل' : 'History')
  // The calendar shows the period names matching the interface language.
  await expect(studio).toContainText(look.rtl ? 'الفصل الأول' : 'Term 1')
  await expect(studio).toContainText(look.rtl ? 'إجازة نصف العام' : 'Mid-year break')
  expect(await fitsViewport(page)).toBe(true)
  await page.screenshot({ path: shotPath('exam-dates', 'list', look), fullPage: true })
}

/** The new-date editor, opened from the studio. */
async function dateEditor(page: Page, look: Look) {
  await prepare(page, look)
  await mock(page)
  await page.goto('/exam-sim/dates')
  await applyLook(page, look)

  const studio = page.getByTestId('exam-dates-studio')
  await expect(studio).toBeVisible({ timeout: 60_000 })
  await studio.getByRole('button', { name: look.rtl ? 'موعد جديد' : 'New date' }).click()
  // The editor opens and its save button stays disabled while the draft is invalid.
  const save = page.getByRole('button', { name: look.rtl ? 'حفظ الموعد' : 'Save date' })
  await expect(save).toBeVisible()
  await expect(save).toBeDisabled()
  expect(await fitsViewport(page)).toBe(true)
  await page.screenshot({ path: shotPath('exam-dates', 'editor', look), fullPage: true })
}

for (const look of SHOT_LOOKS) {
  const label = look.rtl ? 'ar' : 'en'

  test(`exam dates and calendars (${label})`, async ({ page }) => {
    await applyViewport(page, look)
    await datesStudio(page, look)
  })

  test(`exam date editor (${label})`, async ({ page }) => {
    await applyViewport(page, look)
    await dateEditor(page, look)
  })
}

// The phone pass: the dates list with its countdowns and the editor at 360 in all four looks. A date
// row carries a title, a date, a countdown and an edit action, and the calendar rows carry a start
// and an end date, so both are the shapes that have to reflow rather than widen the page.
for (const look of PHONE_LOOKS) {
  const label = `${look.rtl ? 'ar' : 'en'}, ${look.theme}, ${look.width}px`

  test(`exam dates and calendars at phone width (${label})`, async ({ page }) => {
    await applyViewport(page, look)
    await datesStudio(page, look)
  })

  test(`exam date editor at phone width (${label})`, async ({ page }) => {
    await applyViewport(page, look)
    await dateEditor(page, look)
  })
}
