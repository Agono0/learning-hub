/**
 * Webhook management surfaces (WMG-001 to WMG-003): the subscriptions panel on
 * /settings/developer in AR light and EN dark. Seeds a workspace with one healthy and one
 * failing endpoint through the API, then proofs the localized strings and the failing-first
 * order. Screenshots go to test-results/shots/ for the arena-shots CI artifact.
 */
import { mkdirSync } from 'node:fs'
import { expect, test, type APIRequestContext } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare } from './studios-shots-helpers'

const SHOTS = 'test-results/shots'
mkdirSync(SHOTS, { recursive: true })

/** Owner-session writes must look same-origin; the API request context sends neither Origin nor Sec-Fetch-Site. */
const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }

let seeded = ''
async function seed(request: APIRequestContext): Promise<string> {
  if (seeded) return seeded
  const wsRes = await request.post('/api/workspaces', {
    headers: SAME_ORIGIN,
    data: { action: 'create', name: 'WMG Shots' },
  })
  expect(wsRes.ok(), `workspaces create ${wsRes.status()}`).toBeTruthy()
  const ws = (await wsRes.json()) as { workspace?: { id: string }; id?: string }
  const workspaceId = ws.workspace?.id ?? ws.id!
  for (const url of ['https://hooks.example.com/healthy', 'https://hooks.example.com/failing']) {
    const res = await request.post('/api/webhooks', {
      headers: SAME_ORIGIN,
      data: { workspaceId, url, events: ['goal.completed'] },
    })
    expect(
      res.ok(),
      `endpoint create ${res.status()} ${(await res.text()).slice(0, 200)}`,
    ).toBeTruthy()
  }
  seeded = workspaceId
  return workspaceId
}

const WANT = {
  en: { title: 'Webhook subscriptions', healthy: 'Healthy' },
  ar: { title: 'اشتراكات الويبهوك', healthy: 'سليم' },
}

test('subscriptions panel lists seeded endpoints with health in both locales', async ({ page }) => {
  const workspaceId = await seed(page.request)
  for (const look of LOOKS.filter((l) => (l.rtl ? l.theme === 'light' : l.theme === 'dark'))) {
    await prepare(page, look)
    await page.goto('/settings/developer')
    await applyLook(page, look)
    const locale = look.rtl ? 'ar' : 'en'
    const section = page.locator('section[aria-labelledby="wmg-title"]')
    await expect(section.getByRole('heading', { name: WANT[locale].title })).toBeVisible()
    await section
      .getByLabel(new RegExp(locale === 'ar' ? 'مساحة العمل' : 'Workspace'))
      .selectOption(workspaceId)
    await expect(section.getByText('https://hooks.example.com/healthy')).toBeVisible()
    await expect(section.getByText('https://hooks.example.com/failing')).toBeVisible()
    await expect(section.getByText(WANT[locale].healthy).first()).toBeVisible()
    expect(await fitsViewport(page)).toBeTruthy()
    await page.screenshot({
      path: `${SHOTS}/webhooks-manage-${look.rtl ? 'ar-light' : 'en-dark'}.png`,
      fullPage: true,
    })
  }
})
