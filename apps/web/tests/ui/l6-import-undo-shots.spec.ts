import { expect, test, type Page } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

/**
 * Rendered proof for the import undo dialog (spec 17.70 IRS-002) on /backup: the plain delete
 * (nothing reviewed), the keep-or-delete choice (some cards have review history) and a closed
 * window, each in EN and AR, light and dark. Only the API is stubbed; the dialog, copy and focus
 * handling are the real ones. Shots land in ui-screenshots/l6-import-undo-<state>-<look>.png.
 */

type Seed = 'plain' | 'reviewed' | 'closed'

const PREVIEWS: Record<Seed, unknown> = {
  plain: {
    deckId: 7,
    deckName: 'Biology (import 2)',
    cardCount: 120,
    reviewedCount: 0,
    plan: { allowed: true, marker: { kind: 'apkg', importedOn: '2026-12-01' }, choice: 'delete' },
  },
  reviewed: {
    deckId: 7,
    deckName: 'Biology (import 2)',
    cardCount: 120,
    reviewedCount: 10,
    plan: {
      allowed: true,
      marker: { kind: 'apkg', importedOn: '2026-12-01' },
      choice: 'keep-or-delete',
    },
  },
  closed: {
    deckId: 7,
    deckName: 'Biology (import 2)',
    cardCount: 120,
    reviewedCount: 0,
    plan: { allowed: false, reason: 'window-closed' },
  },
}

async function open(page: Page, look: (typeof LOOKS)[number], seed: Seed) {
  // The most recently registered route wins, so the catch-all goes first.
  await page.route('**/api/**', (route) => route.fulfill({ json: {} }))
  // The backup page reads decks and sync state on load and crashes on a bare {} (it reads
  // `decks.length`), so give those two the shapes it expects. Registered after the catch-all.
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
    // An import made "today" on this device, so the Undo line is inside its 7-day window.
    window.localStorage.setItem(
      'lh.import.last.v1',
      JSON.stringify({
        deckId: 7,
        deckName: 'Biology (import 2)',
        imported: 120,
        at: new Date().toISOString(),
      }),
    )
  })
  await page.route('**/api/import/undo**', (route) => route.fulfill({ json: PREVIEWS[seed] }))
  await page.goto('/backup')
  await applyLook(page, look)
  await page
    .getByRole('button', { name: /Undo import|تراجع عن الاستيراد/ })
    .click({ timeout: 45000 })
  await expect(page.getByRole('alertdialog')).toBeVisible()
}

const shot = async (page: Page, path: string) => {
  await page.waitForTimeout(400)
  await page.screenshot({ path, fullPage: true })
}

for (const look of LOOKS) {
  const suffix = look.theme + (look.rtl ? '-rtl' : '')

  test(`import undo, nothing reviewed: ${suffix}`, async ({ page }) => {
    await open(page, look, 'plain')
    // The dialog states the deck and count, and focus starts on Cancel, never on the delete.
    await expect(page.getByRole('alertdialog')).toContainText('Biology (import 2)')
    await expect(page.locator('#import-undo-cancel')).toBeFocused()
    expect(await fitsViewport(page)).toBe(true)
    await shot(page, shotPath('l6-import-undo', 'plain', look))
  })

  test(`import undo, some cards reviewed: ${suffix}`, async ({ page }) => {
    await open(page, look, 'reviewed')
    await expect(page.getByRole('alertdialog').getByRole('button')).toHaveCount(4, {
      timeout: 15000,
    })
    await expect(page.locator('#import-undo-cancel')).toBeFocused()
    expect(await fitsViewport(page)).toBe(true)
    await shot(page, shotPath('l6-import-undo', 'reviewed', look))
  })

  test(`import undo, window closed: ${suffix}`, async ({ page }) => {
    await open(page, look, 'closed')
    // A closed window offers no delete button, only Cancel (and the modal's close icon).
    await expect(page.getByRole('alertdialog').getByRole('button')).toHaveCount(2, {
      timeout: 15000,
    })
    await shot(page, shotPath('l6-import-undo', 'closed', look))
  })
}
