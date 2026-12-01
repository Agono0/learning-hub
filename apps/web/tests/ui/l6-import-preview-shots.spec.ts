import { expect, test, type Page } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

/**
 * Rendered proof for the import preview step (spec 17.70 IRS-003) on /backup: a file with a clean
 * preview, a file with skipped cards and note types, and a file the server refuses, each in EN and
 * AR, light and dark. Only the API is stubbed; the panel, copy and button state are the real
 * ones. Shots land in ui-screenshots/l6-import-preview-<state>-<look>.png.
 */

type Seed = 'clean' | 'skips' | 'refused'

const long = 'What is the powerhouse of the cell and why does it make most of the ATP a cell uses?'
const SAMPLES = [
  { type: 'basic', text: 'What is the powerhouse of the cell?' },
  { type: 'cloze', text: 'The {{c1::nucleus}} holds the genetic material.' },
  { type: 'mcq', text: 'Which organelle makes proteins?' },
  { type: 'basic', text: long.slice(0, 79) + '…' },
  { type: 'typein', text: 'Name the process by which plants make glucose' },
]

const REPLIES: Record<Seed, { status: number; json: unknown }> = {
  clean: {
    status: 200,
    json: {
      ok: true,
      dryRun: true,
      wouldImport: 118,
      wouldReject: 0,
      skippedModels: [],
      deckName: 'Biology (import 2)',
      samples: SAMPLES,
    },
  },
  skips: {
    status: 200,
    json: {
      ok: true,
      dryRun: true,
      wouldImport: 118,
      wouldReject: 2,
      skippedModels: ['Cloze (legacy)'],
      deckName: 'Biology (import 2)',
      samples: SAMPLES,
    },
  },
  refused: { status: 400, json: { ok: false, error: 'apkg payload must be a base64 string' } },
}

async function open(page: Page, look: (typeof LOOKS)[number], seed: Seed) {
  // The most recently registered route wins, so the catch-all goes first.
  await page.route('**/api/**', (route) => route.fulfill({ json: {} }))
  // The backup page reads decks and sync state on load and crashes on a bare {} (it reads
  // `decks.length`), so give those two the shapes it expects.
  await page.route('**/api/decks', (route) => route.fulfill({ json: { decks: [] } }))
  await page.route('**/api/sync**', (route) =>
    route.fulfill({
      json: {
        ok: true,
        sync: {
          provider: 'none',
          config: {},
          encryptionEnabled: false,
          hasPassphrase: false,
          lastSyncedAt: null,
        },
        devices: [],
      },
    }),
  )
  await prepare(page, look)
  await page.addInitScript(() => {
    window.localStorage.setItem('lh-onboarding-dismissed', '1')
  })
  await page.route('**/api/import', (route) => {
    const reply = REPLIES[seed]
    return route.fulfill({ status: reply.status, json: reply.json })
  })
  await page.goto('/backup')
  await applyLook(page, look)
  // Pick a plain deck JSON (not a backup envelope), as a person would with "choose file".
  await page.locator('input[type="file"][accept=".apkg,.txt,.json"]').setInputFiles({
    name: 'biology.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ name: 'Biology', cards: [] })),
  })
  await expect(page.getByTestId('import-preview')).toBeVisible({ timeout: 45000 })
}

const shot = async (page: Page, path: string) => {
  await page.waitForTimeout(400)
  await page.screenshot({ path, fullPage: true })
}

for (const look of LOOKS) {
  const suffix = look.theme + (look.rtl ? '-rtl' : '')
  const importButton = (page: Page) =>
    page.getByTestId('import-preview').getByRole('button', { name: /^(Import|استيراد)$/ })

  test(`import preview, clean file: ${suffix}`, async ({ page }) => {
    await open(page, look, 'clean')
    await expect(page.getByTestId('import-preview-samples').getByRole('listitem')).toHaveCount(5, {
      timeout: 15000,
    })
    await expect(importButton(page)).toBeEnabled()
    expect(await fitsViewport(page)).toBe(true)
    await shot(page, shotPath('l6-import-preview', 'clean', look))
  })

  test(`import preview, skipped cards and note types: ${suffix}`, async ({ page }) => {
    await open(page, look, 'skips')
    await expect(page.getByTestId('import-preview')).toContainText('Cloze (legacy)', {
      timeout: 15000,
    })
    await expect(importButton(page)).toBeEnabled()
    await shot(page, shotPath('l6-import-preview', 'skips', look))
  })

  test(`import preview, refused file: ${suffix}`, async ({ page }) => {
    await open(page, look, 'refused')
    await expect(page.getByTestId('import-preview')).toContainText('base64', { timeout: 15000 })
    // A refused file never enables Import.
    await expect(importButton(page)).toBeDisabled()
    await shot(page, shotPath('l6-import-preview', 'refused', look))
  })
}
