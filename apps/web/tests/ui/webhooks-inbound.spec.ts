import { expect, test } from '@playwright/test'

const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }

/**
 * WHK-007 visual check: the inbound endpoints panel on the developer settings page renders in
 * Arabic right-to-left and in dark mode, with a created endpoint row showing its scheme and the
 * never-called line. The one-time token panel stays left-to-right, because an address is ASCII.
 */
test('inbound endpoints panel, Arabic RTL light and English dark, with one endpoint', async ({
  page,
}) => {
  test.setTimeout(180000)
  const post = (path: string, data: Record<string, unknown>) =>
    page.request.post(path, { headers: SAME_ORIGIN, data })
  const get = (path: string) => page.request.get(path, { headers: SAME_ORIGIN })

  const wsRes = await get('/api/workspaces')
  expect(wsRes.ok(), `workspaces ${wsRes.status()}`).toBeTruthy()
  const ws = (await wsRes.json()) as { workspaces?: { id: string }[] }
  const workspaceId = ws.workspaces?.[0]?.id
  expect(workspaceId, 'a workspace exists').toBeTruthy()

  const createRes = await post('/api/webhooks/inbound', {
    workspaceId,
    label: 'بناء المشروع',
    scheme: 'path',
  })
  expect(createRes.ok(), `create ${createRes.status()}`).toBeTruthy()

  await page.addInitScript(() => {
    window.localStorage.setItem('language.locale', JSON.stringify('ar'))
    window.localStorage.setItem('lh-onboarding-dismissed', '1')
  })
  await page.goto('/settings/developer', { waitUntil: 'domcontentloaded' })
  await expect(page.getByText('خطافات واردة')).toBeVisible()
  await expect(page.getByText('بناء المشروع')).toBeVisible()
  await expect(page.getByText('لم تُنادَ قط')).toBeVisible()
  await page.screenshot({
    path: 'test-results/shots/webhooks-inbound-ar-light.png',
    fullPage: true,
  })

  await page.evaluate(() => {
    window.localStorage.setItem('language.locale', JSON.stringify('en'))
    document.documentElement.classList.add('dark')
    document.documentElement.style.colorScheme = 'dark'
  })
  await page.goto('/settings/developer', { waitUntil: 'domcontentloaded' })
  await expect(page.getByText('Inbound webhooks')).toBeVisible()
  await expect(page.getByText('بناء المشروع')).toBeVisible()
  await expect(page.getByText('never called')).toBeVisible()
  await page.screenshot({ path: 'test-results/shots/webhooks-inbound-en-dark.png', fullPage: true })
})
