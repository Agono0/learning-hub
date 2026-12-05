/**
 * Bookmarks surface (spec 04.02 PGS-051): the standalone /bookmarks page in EN and AR, light and
 * dark, desktop and phone. Seeds a real workspace, page, two bookmarks and a group through the
 * API, then proofs the localized strings and layout. Screenshots go to ui-screenshots/ for CI.
 */
import { expect, test, type APIRequestContext } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

/** Owner-session writes must look same-origin; the API request context sends neither Origin nor Sec-Fetch-Site. */
const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }

const TEXT = {
  en: {
    heading: 'Bookmarks',
    ungrouped: 'Ungrouped',
    addLink: 'Add link',
    newGroup: 'New group',
  },
  ar: {
    heading: 'الإشارات المرجعية',
    ungrouped: 'غير مصنفة',
    addLink: 'أضف الرابط',
    newGroup: 'مجموعة جديدة',
  },
}
let sharedWorkspaceId = ''

/**
 * Seeds once per file: the registry caps workspaces at 20 and this shard shares
 * a database with the databases specs, which create their own. Every test then
 * reads the same populated workspace.
 */
async function seed(request: APIRequestContext, stamp: string): Promise<string> {
  if (sharedWorkspaceId) return sharedWorkspaceId
  const wsRes = await request.post('/api/workspaces', {
    headers: SAME_ORIGIN,
    data: { action: 'create', name: `Shots ${stamp}` },
  })
  expect(
    wsRes.ok(),
    `workspaces create ${wsRes.status()} ${(await wsRes.text()).slice(0, 300)}`,
  ).toBeTruthy()
  const ws = (await wsRes.json()) as { workspace?: { id: string }; id?: string }
  const workspaceId = ws.workspace?.id ?? ws.id!
  expect(workspaceId).toBeTruthy()
  const suffix = `?workspaceId=${encodeURIComponent(workspaceId)}`

  const pageRes = await request.post(`/api/pages${suffix}`, {
    headers: SAME_ORIGIN,
    data: { title: 'Shot Page' },
  })
  expect(pageRes.ok()).toBeTruthy()
  const created = (await pageRes.json()) as { page?: { id: string }; id?: string }
  const pageId = created.page?.id ?? created.id!
  expect(pageId).toBeTruthy()

  const bm1 = await request.post(`/api/bookmarks${suffix}`, {
    headers: SAME_ORIGIN,
    data: { kind: 'page', target: pageId },
  })
  expect(bm1.status()).toBe(201)
  const bm2 = await request.post(`/api/bookmarks${suffix}`, {
    headers: SAME_ORIGIN,
    data: { kind: 'url', target: 'https://example.com/spec', title: 'Spec link' },
  })
  expect(bm2.status()).toBe(201)
  const grp = await request.post(`/api/bookmarks/groups${suffix}`, {
    headers: SAME_ORIGIN,
    data: { name: 'Reading' },
  })
  expect(grp.status()).toBe(201)
  const groupId = ((await grp.json()) as { group: { id: string } }).group.id
  const bm2Body = (await bm2.json()) as { bookmark: { id: string } }
  const moved = await request.patch(`/api/bookmarks/${bm2Body.bookmark.id}${suffix}`, {
    headers: SAME_ORIGIN,
    data: { groupId },
  })
  expect(moved.ok()).toBeTruthy()
  const tagRes = await request.post('/api/tags', {
    headers: SAME_ORIGIN,
    data: { name: 'Shots tag' },
  })
  expect(tagRes.ok(), `tag create ${tagRes.status()}`).toBeTruthy()
  const tagId = ((await tagRes.json()) as { tag: { id: string } }).tag.id
  const tagBm = await request.post(`/api/bookmarks${suffix}`, {
    headers: SAME_ORIGIN,
    data: { kind: 'tag', target: tagId },
  })
  expect(tagBm.status()).toBe(201)
  sharedWorkspaceId = workspaceId
  return workspaceId
}

const SIZES = [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'phone', width: 390, height: 844 },
] as const

for (const size of SIZES)
  for (const look of LOOKS)
    test(`bookmarks ${size.name} ${look.theme}${look.rtl ? ' ar' : ' en'}`, async ({
      page,
      request,
    }) => {
      const t = look.rtl ? TEXT.ar : TEXT.en
      const stamp = `${Date.now()}-${look.theme}-${look.rtl ? 'ar' : 'en'}`

      const workspaceId = await seed(request, stamp)

      await page.setViewportSize({ width: size.width, height: size.height })
      await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
      await prepare(page, look)
      await page.addInitScript((id) => {
        window.localStorage.setItem('pages-active-workspace', id)
      }, workspaceId)
      const diag: string[] = []
      page.on('console', (m) => diag.push(`console.${m.type()}: ${m.text().slice(0, 300)}`))
      page.on('pageerror', (e) => diag.push(`pageerror: ${String(e).slice(0, 300)}`))
      page.on('response', (r) => {
        if (r.url().includes('/api/')) diag.push(`${r.status()} ${r.url().slice(-90)}`)
      })
      await page.goto('/bookmarks', { waitUntil: 'domcontentloaded' })
      await applyLook(page, look)

      try {
        await expect(page.getByRole('heading', { name: t.heading, exact: true })).toBeVisible({
          timeout: 25000,
        })
      } catch (err) {
        const body = await page
          .locator('body')
          .innerText()
          .catch(() => '<no body>')
        throw new Error(
          `bookmarks heading missing. url=${page.url()} body=${body.slice(0, 400)} diag=${diag.slice(0, 25).join(' | ')}`,
          { cause: err },
        )
      }
      await expect(page.getByText('Shot Page', { exact: true })).toBeVisible()
      await expect(page.getByText('Spec link', { exact: true })).toBeVisible()
      await expect(page.getByText('Shots tag', { exact: true }).first()).toBeVisible()
      await expect(page.getByRole('heading', { name: 'Reading', exact: true })).toBeVisible()
      await expect(page.getByText(t.ungrouped, { exact: true })).toBeVisible()
      await expect(page.getByRole('button', { name: t.addLink, exact: true })).toBeVisible()
      await expect(page.getByRole('button', { name: t.newGroup, exact: true })).toBeVisible()
      expect(await fitsViewport(page)).toBeTruthy()

      await page.screenshot({
        path: shotPath('bookmarks', `${size.name}-populated`, look),
        fullPage: true,
      })
    })
