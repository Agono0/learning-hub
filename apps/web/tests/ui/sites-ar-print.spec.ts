import { expect, test } from '@playwright/test'

const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }

/**
 * SIT-009 visual check: an Arabic published site renders right-to-left on screen and in print.
 * Print drops the navigation, the banner and the controls and adds the site title with the
 * canonical URL; the published database table (SIT-003) stays readable in both.
 */
test('Arabic published site, screen and print layout, with the published table', async ({
  page,
}) => {
  test.setTimeout(180000)
  const post = (path: string, data: Record<string, unknown>) =>
    page.request.post(path, { headers: SAME_ORIGIN, data })
  const patch = (path: string, data: Record<string, unknown>) =>
    page.request.patch(path, { headers: SAME_ORIGIN, data })

  const wsRes = await post('/api/workspaces', { action: 'create', name: 'AR print shots' })
  expect(wsRes.ok(), `workspace ${wsRes.status()}`).toBeTruthy()
  const ws = (await wsRes.json()) as { workspace?: { id: string }; id?: string }
  const workspaceId = ws.workspace?.id ?? ws.id!
  const suffix = `?workspaceId=${encodeURIComponent(workspaceId)}`

  const rootRes = await post(`/api/pages${suffix}`, {
    title: 'دليل القراءة',
    markdown:
      'هذه صفحة عربية للتحقق من اتجاه التخطيط عند الطباعة. يجب أن يظهر النص من اليمين إلى اليسار.\n\n- نقطة أولى\n- نقطة ثانية',
  })
  expect(rootRes.ok(), `root page ${rootRes.status()}`).toBeTruthy()
  const rootJson = (await rootRes.json()) as { page?: { id: string }; id?: string }
  const rootId = rootJson.page?.id ?? rootJson.id!

  const dbRes = await post(`/api/databases${suffix}`, { title: 'قائمة الكتب' })
  expect(dbRes.ok(), `database ${dbRes.status()}`).toBeTruthy()
  const db = (await dbRes.json()).database as {
    id: string
    pageId: string
    defaultViewId: string
    properties: { id: string; type: string; name: string }[]
  }
  const titleProp = db.properties.find((p) => p.type === 'title')!
  const propRes = await post(`/api/databases/${db.id}/properties${suffix}`, {
    action: 'add',
    name: 'ملاحظات',
    type: 'text',
  })
  expect(propRes.ok(), `property ${propRes.status()}`).toBeTruthy()
  const textProp = ((await propRes.json()).database as typeof db).properties.find(
    (p) => p.name === 'ملاحظات',
  )!
  for (const [title, note] of [
    ['كتاب أول', 'ملاحظة'],
    ['كتاب ثان', 'ملاحظة'],
  ]) {
    const rowRes = await post(`/api/databases/${db.id}/rows${suffix}`, {
      title,
      values: { [textProp.id]: note },
    })
    expect(rowRes.ok(), `row ${rowRes.status()}`).toBeTruthy()
  }
  const moveRes = await post(`/api/pages/${db.pageId}/move${suffix}`, { parentId: rootId })
  expect(moveRes.ok(), `move ${moveRes.status()}`).toBeTruthy()

  const siteRes = await post('/api/sites', {
    workspaceId,
    rootPageId: rootId,
    title: 'موقع عربي',
  })
  expect(siteRes.ok(), `site ${siteRes.status()}`).toBeTruthy()
  const site = (await siteRes.json()).site as { id: string }
  const themeRes = await patch(`/api/sites/${site.id}`, { theme: { language: 'ar' } })
  expect(themeRes.ok(), `theme ${themeRes.status()}`).toBeTruthy()
  const pagesRes = await post(`/api/sites/${site.id}/pages`, {
    pages: [
      { pageId: rootId, includeChildren: false },
      { pageId: db.pageId, includeChildren: false },
    ],
  })
  expect(pagesRes.ok(), `pages ${pagesRes.status()}`).toBeTruthy()
  const pubDbRes = await patch(`/api/sites/${site.id}/databases/${db.id}`, {
    viewId: db.defaultViewId,
    columns: [titleProp.id, textProp.id],
  })
  expect(pubDbRes.ok(), `publish db ${pubDbRes.status()}`).toBeTruthy()
  const pubRes = await post(`/api/sites/${site.id}/publish`, {})
  expect(pubRes.ok(), `publish ${pubRes.status()}`).toBeTruthy()
  const published = (await pubRes.json()).site as { publicId: string }

  await page.addInitScript(() => {
    window.localStorage.setItem('language.locale', JSON.stringify('ar'))
    window.localStorage.setItem('lh-onboarding-dismissed', '1')
  })
  await page.goto(`/s/${published.publicId}`, { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('heading', { name: 'دليل القراءة' })).toBeVisible()
  await expect(page.getByText('كتاب أول')).toBeVisible()
  await page.screenshot({ path: 'test-results/shots/site-ar-screen.png', fullPage: true })

  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.site-nav')).toBeHidden()
  await expect(page.locator('.site-print-only')).toBeVisible()
  await page.screenshot({ path: 'test-results/shots/site-ar-print.png', fullPage: true })
})
