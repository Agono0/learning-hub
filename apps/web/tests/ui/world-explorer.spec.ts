import { expect, test, type Page } from '@playwright/test'

/** Real world page, fixture world APIs. These tests never prove live economy writes. */
async function worldFixture(page: Page) {
  const writes: string[] = []
  await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
  await page.route('**/api/world/**', (route) => {
    const path = new URL(route.request().url()).pathname
    if (route.request().method() !== 'GET') writes.push(path)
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
            balance: 0,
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
  await page.goto('/world')
  await expect(page.getByTestId('world-explorer')).toBeVisible({ timeout: 60000 })
  return writes
}

const destinations = [
  { name: 'Reading grove', activity: 'Open course catalog', href: '/courses' },
  { name: 'Review observatory', activity: 'Open review queue', href: '/review' },
  { name: 'Planning pavilion', activity: 'Open study planner', href: '/planner' },
]

test('all destinations are explicit links, selection and reset perform no writes', async ({
  page,
}) => {
  const writes = await worldFixture(page)
  const panel = page.getByTestId('world-explorer')
  for (const item of destinations) {
    await panel.getByRole('button', { name: item.name, exact: false }).click()
    await expect(panel.getByRole('button', { name: item.name, exact: false })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(panel.getByRole('link', { name: item.activity, exact: true })).toHaveAttribute(
      'href',
      item.href,
    )
  }
  await panel.getByRole('button', { name: 'Reset island view', exact: true }).click()
  await expect(panel.getByRole('link')).toHaveCount(0)
  await expect(panel.getByRole('button', { name: 'Reset island view', exact: true })).toBeDisabled()
  expect(writes).toEqual([])
})

test('WebGL unavailable still offers keyboard-accessible destinations', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type, ...args) {
      if (String(type).startsWith('webgl') || type === 'experimental-webgl') return null
      return Reflect.apply(original, this, [type, ...args])
    } as typeof original
  })
  const writes = await worldFixture(page)
  const panel = page.getByTestId('world-explorer')
  await expect(panel).toContainText('3D is unavailable here')
  const grove = panel.getByRole('button', { name: 'Reading grove', exact: false })
  await grove.focus()
  await page.keyboard.press('Enter')
  await expect(panel.getByRole('link', { name: 'Open course catalog' })).toHaveAttribute(
    'href',
    '/courses',
  )
  await expect(panel.getByRole('button', { name: 'Focus in world' })).toBeDisabled()
  expect(writes).toEqual([])
})

test('scene focus/reset, orbit drag and existing timer controls coexist', async ({ page }) => {
  const writes = await worldFixture(page)
  const panel = page.getByTestId('world-explorer')
  await panel.getByRole('button', { name: 'Review observatory', exact: false }).click()
  const focus = panel.getByRole('button', { name: 'Focus in world' })
  await expect(focus).toBeEnabled({ timeout: 30000 })
  await focus.click()
  await expect(
    panel.getByRole('button', { name: 'Review observatory', exact: false }),
  ).toHaveAttribute('aria-pressed', 'true')
  await panel.getByRole('button', { name: 'Reset island view' }).click()
  const canvas = page.getByTestId('world-canvas')
  await canvas.scrollIntoViewIfNeeded()
  const box = (await canvas.boundingBox())!
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.5)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.6, { steps: 8 })
  await page.mouse.up()
  await expect(panel.getByRole('link')).toHaveCount(0)
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await page.getByRole('button', { name: 'Reset focus timer', exact: true }).click()
  // Starting/pausing a timer is not verified completion, so no reward or plot write.
  expect(writes).toEqual([])
})

for (const view of [
  { width: 390, height: 844, theme: 'light' },
  { width: 1280, height: 900, theme: 'dark' },
] as const) {
  test(`fixture world landmarks render ${view.width} ${view.theme}`, async ({ page }) => {
    await page.setViewportSize(view)
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: view.theme })
    await page.addInitScript((theme) => localStorage.setItem('lh-theme', theme), view.theme)
    await worldFixture(page)
    await page.evaluate((theme) => {
      document.documentElement.classList.toggle('dark', theme === 'dark')
      document.documentElement.dataset.theme = 'atelier'
    }, view.theme)
    const panel = page.getByTestId('world-explorer')
    await panel.getByRole('button', { name: 'Planning pavilion', exact: false }).click()
    const focus = panel.getByRole('button', { name: 'Focus in world' })
    await expect(focus).toBeEnabled({ timeout: 30000 })
    await focus.click()
    await expect(panel.getByRole('link', { name: 'Open study planner' })).toBeVisible()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(1)
    await page.screenshot({
      path: `ui-screenshots/world-explorer-fixture-${view.width}-${view.theme}.png`,
      fullPage: true,
    })
  })
}
