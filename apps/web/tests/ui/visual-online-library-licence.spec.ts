import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import { fileURLToPath } from 'node:url'

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')

/**
 * Actual-route visual check of the community library's licence and score on /online (real
 * `next dev`, real Chromium, the real page). FIXTURES (mocked): GET /api/online/identity,
 * GET /api/online/library and GET /api/online/library/ratings return synthetic data, so the
 * library tab shows one item with its licence, its Bayesian score and the star control, and the
 * publish panel shows the licence picker with a plain-words option selected. Nothing is
 * published and no worker is contacted. Screenshots land in visual-out/.
 */
const OUT = path.resolve(WEB, 'visual-out')
mkdirSync(OUT, { recursive: true })
const PORT = process.env.UI_SMOKE_PORT ?? 3100
const NOW = '2026-11-26T00:00:00.000Z'

const library = {
  ok: true,
  items: [
    {
      id: 'item_' + 'a'.repeat(32),
      type: 'deck',
      title: 'Memory biases, drilled',
      description: 'Thirty biases with retrieval prompts, remixed from a CC0 deck.',
      author: 'Fixture Learner',
      authorVerified: true,
      authorKey: 'pk_fixture',
      downloads: 12,
      rating: 4,
      license: 'CC-BY-4.0',
      tags: ['psychology', 'biases'],
      shareString: 'LH1_fixture',
      publishedAt: NOW,
    },
  ],
}

const rating = {
  ok: true,
  itemId: library.items[0].id,
  score: 4.18,
  count: 7,
  distribution: { '1': 0, '2': 0, '3': 1, '4': 3, '5': 3 },
  flagged: false,
}

test('online library shows a licence, a score and the licence picker', async ({
  page,
  context,
}) => {
  await context.addInitScript(() => window.localStorage.setItem('lh-onboarding-dismissed', '1'))
  await page.setViewportSize({ width: 1280, height: 900 })
  const json = (body: unknown) => ({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(body),
  })
  await page.route('**/api/online/identity', (r) =>
    r.fulfill(
      json({
        ok: true,
        identity: {
          id: 1,
          mode: 'device_key',
          userId: 'u1',
          alias: 'Fixture Learner',
          pubKey: null,
          registeredAt: null,
        },
        prefs: { showOnLeaderboard: true, allowBuddyRequests: true, sharePresence: true },
        server: `http://localhost:${PORT}`,
      }),
    ),
  )
  // The ratings route first: the library pattern below would also match it.
  await page.route('**/api/online/library/ratings**', (r) => r.fulfill(json(rating)))
  await page.route('**/api/online/library**', (r) => r.fulfill(json(library)))

  await page.goto('/online')
  await page.getByRole('tab', { name: /Community Library/ }).click()

  // The item is listed with its licence and its score, not only its title.
  await expect(page.getByText('Memory biases, drilled')).toBeVisible()
  await expect(page.getByText('CC-BY-4.0', { exact: true })).toBeVisible()
  await expect(page.getByText('4.2 out of 5 · 7 ratings')).toBeVisible()

  // The publish panel states the licence in words a person can choose from.
  await expect(page.getByText('Publish to the library')).toBeVisible()
  const licence = page.getByLabel('Licence')
  await licence.selectOption('ARR')
  await expect(page.getByText('All rights reserved — kept on this device only')).toBeVisible()
  // A rating needs an install first: the star control is disabled until the item is imported.
  await expect(page.getByRole('button', { name: 'Rate 5 out of 5' })).toBeDisabled()

  await page.screenshot({ path: path.join(OUT, 'online-library-licence.png'), fullPage: true })
})
