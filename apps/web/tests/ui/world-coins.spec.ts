import { expect, test, type Page } from '@playwright/test'

/**
 * Screenshot evidence for the coin-history page and the ledger/session
 * export buttons (ECO-309, CAT-909; PR l10a2 cycle 2). Fixture APIs only —
 * these tests never prove live economy writes. Screenshots land in
 * ui-screenshots/ (CI artifact ui-screenshots-N).
 *
 * States: light + dark, empty, loading, error, RTL, reduced motion on.
 */

/** 25 signed rows so the first page (20) leaves a second page to load. */
const LEDGER_ROWS = Array.from({ length: 25 }, (_, i) => {
  const id = 25 - i // newest first
  const earning = id % 3 !== 0
  return {
    id,
    amount: earning ? 10 + (id % 5) : -15,
    balanceAfter: 50 + id * 7,
    reason: earning
      ? id % 2 === 0
        ? 'verified_review'
        : 'verified_focus_block'
      : 'market_purchase',
    referenceId: earning ? `ref-${id}` : 'tree_sakura',
    signature: `${id.toString(16).padStart(2, '0')}`.repeat(32),
    createdAt: `2026-11-${String(((id - 1) % 28) + 1).padStart(2, '0')}T09:00:00.000Z`,
  }
})

async function stubLedger(page: Page, rows = LEDGER_ROWS) {
  await page.route('**/api/world/ledger**', (route) => {
    const url = new URL(route.request().url())
    const limit = url.searchParams.get('limit')
    const offsetParam = url.searchParams.get('offset')
    if (limit !== null || offsetParam !== null) {
      const pageSize = Math.max(1, Number(limit ?? 20))
      const offset = Math.max(0, Number(offsetParam ?? 0))
      const slice = rows.slice(offset, offset + pageSize)
      return route.fulfill({
        json: {
          ok: true,
          count: slice.length,
          offset,
          hasMore: offset + slice.length < rows.length,
          transactions: slice,
        },
      })
    }
    return route.fulfill({
      json: {
        ok: true,
        count: rows.length,
        chainValid: true,
        transactions: [...rows].reverse(),
      },
    })
  })
}

async function openCoins(page: Page, opts: { dark?: boolean; rtl?: boolean } = {}): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: opts.dark ? 'dark' : 'light' })
  await page.addInitScript(
    (theme) => {
      localStorage.setItem('lh-onboarding-dismissed', '1')
      localStorage.setItem('lh-theme', theme)
    },
    opts.dark ? 'dark' : 'light',
  )
  await page.goto('/world/coins')
  await page.evaluate((opts) => {
    document.documentElement.classList.toggle('dark', !!opts.dark)
    document.documentElement.style.colorScheme = opts.dark ? 'dark' : 'light'
    if (opts.rtl) document.documentElement.dir = 'rtl'
  }, opts)
}

for (const theme of ['light', 'dark'] as const) {
  test(`coin history pages with load more (${theme})`, async ({ page }) => {
    await stubLedger(page)
    await openCoins(page, { dark: theme === 'dark' })

    const list = page.getByTestId('world-coins-list')
    await expect(list).toBeVisible({ timeout: 60000 })
    await expect(page.getByTestId('world-coins-row')).toHaveCount(20)

    const loadMore = page.getByTestId('world-coins-load-more')
    await expect(loadMore).toBeVisible()
    await loadMore.click()
    await expect(page.getByTestId('world-coins-row')).toHaveCount(25)
    await expect(loadMore).toHaveCount(0)

    // No horizontal overflow in either direction.
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(1)
    await page.screenshot({ path: `ui-screenshots/world-coins-list-${theme}.png`, fullPage: true })
  })
}

test('coin history mirrors in RTL', async ({ page }) => {
  await stubLedger(page)
  await openCoins(page, { rtl: true })
  await expect(page.getByTestId('world-coins-row')).toHaveCount(20, { timeout: 60000 })
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(1)
  await page.screenshot({ path: 'ui-screenshots/world-coins-list-light-rtl.png', fullPage: true })
})

test('coin history empty state', async ({ page }) => {
  await stubLedger(page, [])
  await openCoins(page)
  await expect(page.getByTestId('world-coins-empty')).toBeVisible({ timeout: 60000 })
  await page.screenshot({ path: 'ui-screenshots/world-coins-empty-light.png', fullPage: true })
})

test('coin history loading state', async ({ page }) => {
  await page.route('**/api/world/ledger**', async () => {
    // Never resolve: the page must hold its skeleton, not a blank pane.
    await new Promise(() => {})
  })
  await openCoins(page)
  await expect(page.getByTestId('world-coins-loading')).toBeVisible({ timeout: 60000 })
  await page.screenshot({ path: 'ui-screenshots/world-coins-loading-light.png' })
})

test('coin history error state with retry', async ({ page }) => {
  await page.route('**/api/world/ledger**', (route) =>
    route.fulfill({ status: 500, json: { ok: false, error: 'boom' } }),
  )
  await openCoins(page)
  await expect(page.getByTestId('world-coins-error')).toBeVisible({ timeout: 60000 })
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible()
  await page.screenshot({ path: 'ui-screenshots/world-coins-error-light.png', fullPage: true })
})

for (const theme of ['light', 'dark'] as const) {
  test(`world page shows the signed-ledger export strip (${theme})`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: theme })
    await page.addInitScript((t) => {
      localStorage.setItem('lh-onboarding-dismissed', '1')
      localStorage.setItem('lh-theme', t)
    }, theme)
    // Generic world APIs first; the ledger route (registered after) wins its path.
    await page.route('**/api/world/**', (route) => {
      const path = new URL(route.request().url()).pathname
      return route.fulfill({
        json: path.endsWith('/market')
          ? { ok: true, catalog: [] }
          : {
              ok: true,
              avatar: {
                characterId: 'char_apprentice',
                equippedHead: null,
                equippedHand: null,
                equippedCompanion: null,
                equippedSkin: '#f2c29b',
                unlockedCharacters: ['char_apprentice'],
                unlockedItems: [],
                unlockedTrees: [],
              },
              balance: 50,
              plots: [],
              settings: {
                viewMode: 'diorama',
                timerTheme: 'tree',
                integrationMode: 'dedicated',
                soundscape: 'none',
                lowPolyQuality: 'low',
              },
            },
      })
    })
    await stubLedger(page, LEDGER_ROWS.slice(0, 3))
    await page.goto('/world')
    await page.evaluate((dark) => {
      document.documentElement.classList.toggle('dark', dark)
      document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
    }, theme === 'dark')

    const strip = page.getByTestId('world-ledger-export')
    await strip.scrollIntoViewIfNeeded()
    await expect(strip).toBeVisible({ timeout: 60000 })
    await expect(strip.getByRole('button', { name: /Export JSON/ })).toBeEnabled()
    await expect(strip.getByRole('link', { name: 'View history' })).toBeVisible()
    await strip.screenshot({ path: `ui-screenshots/world-ledger-export-${theme}.png` })
  })
}

const FAKE_SESSION = {
  id: 1,
  setId: 'proto-bird-typicality',
  phase: 'complete',
  trials: { setId: 'proto-bird-typicality', typicalityRatings: {}, classifications: {} },
  metrics: { cri: 64, tsc: 71, mcd: 58, maturityBand: 'typicality_sensate', overallAccuracy: 83 },
  accuracy: 83,
  createdAt: '2026-11-29T15:04:00.000Z',
}

for (const theme of ['light', 'dark'] as const) {
  test(`studio history offers the session export (${theme})`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: theme })
    await page.addInitScript((t) => {
      localStorage.setItem('lh-onboarding-dismissed', '1')
      localStorage.setItem('lh-theme', t)
    }, theme)
    // GET (catalog) passes through to the real server; only the POST actions
    // are fixture answers.
    await page.route('**/api/prototype-exemplar', (route) => {
      if (route.request().method() !== 'POST') return route.continue()
      const action = (route.request().postDataJSON() as { action?: string }).action
      if (action === 'listSessions') {
        return route.fulfill({ json: { ok: true, sessions: [FAKE_SESSION], total: 1 } })
      }
      if (action === 'exportSessions') {
        return route.fulfill({ json: { ok: true, count: 1, sessions: [FAKE_SESSION] } })
      }
      return route.fulfill({ status: 400, json: { ok: false, error: 'unstubbed action' } })
    })
    await page.goto('/prototype-exemplar')
    await page.evaluate((dark) => {
      document.documentElement.classList.toggle('dark', dark)
      document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
    }, theme === 'dark')

    const exportButton = page.getByTestId('prototype-exemplar-export')
    await exportButton.scrollIntoViewIfNeeded()
    await expect(exportButton).toBeEnabled({ timeout: 60000 })
    await page.screenshot({
      path: `ui-screenshots/prototype-exemplar-export-${theme}.png`,
      fullPage: true,
    })

    if (theme === 'light') {
      // The click downloads the dated JSON ledger.
      const downloadPromise = page.waitForEvent('download')
      await exportButton.click()
      const download = await downloadPromise
      expect(download.suggestedFilename()).toMatch(
        /^categorization-sessions-\d{4}-\d{2}-\d{2}\.json$/,
      )
    }
  })
}
