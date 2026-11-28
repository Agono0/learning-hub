import { expect, test } from '@playwright/test'

/**
 * Shared Materials page browser coverage: the six flows render, the guided
 * publish wizard starts on the deck picker, and the raw forms stay under
 * Advanced. Engine behavior is covered by the core vitest suite; this spec
 * checks the page wiring end to end.
 */

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    window.localStorage.setItem('lh-onboarding-dismissed', '1')
  })
})

test('shared materials page renders its six flows', async ({ page }) => {
  await page.goto('/shared')
  await expect(page.getByRole('heading', { name: 'Shared Materials', level: 1 })).toBeVisible({
    timeout: 60_000,
  })
  await expect(page.getByRole('tab', { name: 'Shared with me' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Share', exact: true })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Updates' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Hosting' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Collections' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Advanced' })).toBeVisible()
})

test('the shared-with-me tab starts empty with guidance', async ({ page }) => {
  await page.goto('/shared')
  await expect(page.getByText(/Nothing yet\. Open a share link/)).toBeVisible({ timeout: 60_000 })
})

test('the share tab opens the guided wizard, not a JSON form', async ({ page }) => {
  await page.goto('/shared')
  await page.getByRole('tab', { name: 'Share', exact: true }).click()
  await expect(page.getByRole('list', { name: 'Publish steps' })).toBeVisible()
  await expect(page.getByText('1. Choose material')).toBeVisible()
  // The deck picker lists this learner's own decks; a fresh database has none.
  await expect(page.getByText(/No decks yet|Find a deck/)).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Channel id' })).toHaveCount(0)
})

test('advanced tab keeps the raw channel form', async ({ page }) => {
  await page.goto('/shared')
  await page.getByRole('tab', { name: 'Advanced' }).click()
  await expect(page.getByRole('textbox', { name: 'Channel id' })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Your public handle' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Create channel' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Merge into my copy' })).toBeVisible()
})

test.describe('channel detail route (static-export safe, /shared/detail?channelId=)', () => {
  const manifest = {
    channelId: 'nav-test-channel',
    type: 'deck',
    title: 'Navigation Test Channel',
    description: 'seeded locally',
    authorHandle: 'tester',
    visibility: 'link',
    createdAt: '2026-01-01T00:00:00.000Z',
    currentVersion: 1,
    versions: [
      {
        version: 1,
        publishedAt: '2026-01-01T00:00:00.000Z',
        changelog: 'first',
        checksum: 'abcdef0123456789',
        items: [{ id: 'i1', content: { front: 'Q1', back: 'A1' }, revision: 1 }],
      },
    ],
  }

  test('loads a subscribed channel by query parameter', async ({ page }) => {
    await page.addInitScript((m) => {
      window.localStorage.setItem(
        'lh-share-channels-v1',
        JSON.stringify([{ manifest: m, localVersion: 1 }]),
      )
    }, manifest)
    await page.goto(`/shared/detail?channelId=${encodeURIComponent(manifest.channelId)}`)
    await expect(page.getByTestId('channel-detail')).toBeVisible({ timeout: 60_000 })
    await expect(page.getByText('Navigation Test Channel')).toBeVisible()
    await expect(page.getByTestId('channel-item-i1')).toBeVisible()
  })

  test('shows the not-found state for an unknown or missing channel id', async ({ page }) => {
    await page.goto('/shared/detail?channelId=does-not-exist')
    await expect(page.getByText('Channel not found')).toBeVisible({ timeout: 60_000 })
    await page.goto('/shared/detail')
    await expect(page.getByText('Channel not found')).toBeVisible({ timeout: 60_000 })
    await expect(page.getByText('No channel id was given.')).toBeVisible()
  })

  test('the old dynamic /shared/<id> route no longer exists', async ({ page }) => {
    const res = await page.goto('/shared/nav-test-channel')
    expect(res?.status()).toBe(404)
  })
})
