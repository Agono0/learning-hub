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
 * The offline exam packs screen (/exam-sim/packs), rendered in English and in
 * Arabic RTL (spec 24/07 ARE-086, ARE-088 to ARE-090).
 *
 * The API is mocked in the browser, so these screenshots show the real client
 * UI over fixture data: one ready pack, one stale pack whose profile moved to
 * a newer format. The pack lifecycle behind it is covered by the core and
 * repo tests; what is checked here is that the screen renders, reads in both
 * directions and fits the viewport.
 */

const packs = [
  {
    id: 1,
    profileId: 12,
    profileVersion: 3,
    seed: 42,
    sizeBytes: 184_320,
    expiresAt: '2027-01-01T00:00:00.000Z',
    state: 'downloaded',
    stale: false,
    createdAt: '2026-12-01T06:00:00.000Z',
    updatedAt: '2026-12-01T06:00:00.000Z',
  },
  {
    id: 2,
    profileId: 12,
    profileVersion: 2,
    seed: 7,
    sizeBytes: 92_160,
    expiresAt: '2026-12-20T00:00:00.000Z',
    state: 'started',
    stale: true,
    createdAt: '2026-11-20T06:00:00.000Z',
    updatedAt: '2026-11-25T06:00:00.000Z',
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
      sections: [],
    },
  },
]

async function mock(page: Page) {
  await page.route('**/api/exam-packs', (route) =>
    route.fulfill({ json: { packs, totalBytes: 276_480 } }),
  )
  await page.route('**/api/exam-profiles', (route) =>
    route.fulfill({
      json: { profiles, presets: [], disclaimerKey: 'exam.profile.presetDisclaimer' },
    }),
  )
}

// Light theme in both directions at 1280: the point is copy and layout, not palette.
const SHOT_LOOKS = LOOKS.filter((look) => look.theme === 'light')

/** The packs screen (/exam-sim/packs): one ready pack and one stale one. */
async function packsScreen(page: Page, look: Look) {
  await prepare(page, look)
  await mock(page)
  await page.goto('/exam-sim/packs')
  await applyLook(page, look)
  if (look.rtl) await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')

  const studio = page.getByTestId('exam-packs-studio')
  await expect(studio).toBeVisible()
  await expect(studio).toContainText(look.rtl ? 'ورقة القراءة العربية' : 'Arabic reading paper')

  await page.screenshot({
    path: shotPath('exam-packs', 'list', look),
    fullPage: true,
  })
  expect(await fitsViewport(page)).toBe(true)
}

for (const look of SHOT_LOOKS) {
  const label = look.rtl ? 'ar' : 'en'

  test(`exam packs (${label})`, async ({ page }) => {
    await applyViewport(page, look)
    await packsScreen(page, look)
  })
}

// The phone pass: the packs screen at 360 in all four looks. A pack card carries a size, a date and
// two buttons on one row, which is the shape that has to reflow rather than widen the page.
for (const look of PHONE_LOOKS) {
  const label = `${look.rtl ? 'ar' : 'en'}, ${look.theme}, ${look.width}px`

  test(`exam packs at phone width (${label})`, async ({ page }) => {
    await applyViewport(page, look)
    await packsScreen(page, look)
  })
}
