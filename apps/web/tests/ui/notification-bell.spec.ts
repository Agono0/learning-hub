import { expect, test, type Page } from '@playwright/test'

/**
 * Notification bell, real browser. One bell must be visible at every shell
 * width (phone, tablet rail, desktop sidebar), its panel must stay inside the
 * viewport, and the opt-in daily reminder must deliver once per page load even
 * though the shell mounts two bell instances (sidebar and phone bar).
 * Set BELL_SHOTS_DIR to also save screenshots.
 */
const WIDTHS = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'tablet', width: 800, height: 1000 },
  { name: 'desktop', width: 1280, height: 800 },
] as const

const bell = (page: Page) => page.getByRole('button', { name: /^Notifications/ })

const DASHBOARD = {
  dueCount: 5,
  notifications: [
    { id: 'exam:Final', tone: 'danger', title: 'Final', detail: 'in 2 day(s)', href: '/courses' },
    {
      id: 'due',
      tone: 'info',
      title: '5 cards due',
      detail: 'reviews keep the forgetting curve at bay',
      href: '/review',
    },
  ],
}

/** Fixed dashboard payload; every other API call gets an empty object so the spec needs no seeded data. */
async function stubApi(page: Page) {
  await page.route('**/api/**', (route) => {
    const body = route.request().url().includes('/api/dashboard') ? DASHBOARD : {}
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(body),
    })
  })
}

async function loadHome(page: Page) {
  await stubApi(page)
  const dashboard = page.waitForResponse((r) => r.url().includes('/api/dashboard') && r.ok())
  await page.goto('/')
  await dashboard
}

async function shot(page: Page, name: string) {
  const dir = process.env.BELL_SHOTS_DIR
  if (dir) await page.screenshot({ path: `${dir}/${name}.png` })
}

for (const w of WIDTHS) {
  test(`one visible bell at ${w.width}px (${w.name})`, async ({ page }) => {
    await page.setViewportSize({ width: w.width, height: w.height })
    await loadHome(page)
    await shot(page, `${w.name}-closed`)
    await expect(bell(page)).toHaveCount(1)
    await bell(page).click()
    const panel = page.getByText('Needs attention', { exact: true })
    await expect(panel).toBeVisible()
    await shot(page, `${w.name}-open`)
    const box = (await panel
      .locator('xpath=ancestor::div[contains(@class,"absolute")][1]')
      .boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(w.width)
  })
}

test('opt-in daily reminder delivers once per page load', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __notifs: string[]; Notification: unknown }
    w.__notifs = []
    class FakeNotification {
      static permission = 'granted'
      static requestPermission = async () => 'granted'
      constructor(title: string, opts?: { body?: string }) {
        w.__notifs.push(`${title}|${opts?.body ?? ''}`)
      }
    }
    w.Notification = FakeNotification
    localStorage.setItem('lh-reminders-enabled', '1')
    localStorage.removeItem('lh-reminders-last-fire')
  })
  await page.setViewportSize({ width: 1280, height: 800 })
  await loadHome(page)
  await page.waitForTimeout(1500)
  const sent = await page.evaluate(() => (window as unknown as { __notifs: string[] }).__notifs)
  expect(sent).toHaveLength(1)
})
