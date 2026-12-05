/**
 * Collections surfaces (spec 05.39 KNW-520/521/522/523): /collections and one
 * collection in EN and AR, light and dark, desktop and phone. Seeds a real
 * workspace, three pages, one collection holding two of them and one list
 * share through the API, then proofs the localized strings and layout.
 * Screenshots go to ui-screenshots/ for CI.
 */
import { expect, test, type APIRequestContext } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

/** Owner-session writes must look same-origin; the API request context sends neither Origin nor Sec-Fetch-Site. */
const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }

const TEXT = {
  en: {
    heading: 'Collections',
    newButton: 'New collection',
    addNote: 'Search notes to add…',
    shareHint: 'A list role never grants access to the notes in it.',
    collection: 'Reading queue',
  },
  ar: {
    heading: 'المجموعات',
    newButton: 'مجموعة جديدة',
    addNote: 'ابحث عن ملاحظة لإضافتها…',
    shareHint: 'دور القائمة لا يمنح الوصول إلى ملاحظاتها أبدا.',
    collection: 'قائمة القراءة',
  },
}

let shared: { workspaceId: string; collectionId: string } | null = null

/**
 * Seeds once per file: the registry caps workspaces at 20 and this shard shares
 * a database with the other specs, which create their own. Every test then
 * reads the same populated workspace.
 */
async function seed(
  request: APIRequestContext,
  stamp: string,
): Promise<{ workspaceId: string; collectionId: string }> {
  if (shared) return shared
  const wsRes = await request.post('/api/workspaces', {
    headers: SAME_ORIGIN,
    data: { action: 'create', name: `Collections shots ${stamp}` },
  })
  expect(
    wsRes.ok(),
    `workspaces create ${wsRes.status()} ${(await wsRes.text()).slice(0, 300)}`,
  ).toBeTruthy()
  const ws = (await wsRes.json()) as { workspace?: { id: string }; id?: string }
  const workspaceId = ws.workspace?.id ?? ws.id!
  expect(workspaceId).toBeTruthy()
  const suffix = `?workspaceId=${encodeURIComponent(workspaceId)}`

  const noteIds: string[] = []
  for (const title of ['Shot One', 'Shot Two', 'Shot Three']) {
    const pageRes = await request.post(`/api/pages${suffix}`, {
      headers: SAME_ORIGIN,
      data: { title },
    })
    expect(pageRes.ok()).toBeTruthy()
    const created = (await pageRes.json()) as { page?: { id: string }; id?: string }
    noteIds.push(created.page?.id ?? created.id!)
  }

  const colRes = await request.post(`/api/collections${suffix}`, {
    headers: SAME_ORIGIN,
    data: { name: TEXT.en.collection, description: 'Two notes, hand picked' },
  })
  expect(colRes.status()).toBe(201)
  const collectionId = ((await colRes.json()) as { collection: { id: string } }).collection.id

  for (const noteId of noteIds.slice(0, 2)) {
    const add = await request.post(`/api/collections/${collectionId}/items${suffix}`, {
      headers: SAME_ORIGIN,
      data: { noteId },
    })
    expect(add.status()).toBe(201)
  }

  const share = await request.put(`/api/collections/${collectionId}/share${suffix}`, {
    headers: SAME_ORIGIN,
    data: { principalKind: 'user', principalId: 'friend@example.test', role: 'view' },
  })
  expect(share.ok()).toBeTruthy()

  shared = { workspaceId, collectionId }
  return shared
}

const SIZES = [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'phone', width: 390, height: 844 },
] as const

for (const size of SIZES)
  for (const look of LOOKS)
    test(`collections ${size.name} ${look.theme}${look.rtl ? ' ar' : ' en'}`, async ({
      page,
      request,
    }) => {
      const t = look.rtl ? TEXT.ar : TEXT.en
      const stamp = `${Date.now()}-${look.theme}-${look.rtl ? 'ar' : 'en'}`
      const { workspaceId, collectionId } = await seed(request, stamp)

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

      // The index: the list, its count and the create form.
      await page.goto('/collections', { waitUntil: 'domcontentloaded' })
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
          `collections heading missing. url=${page.url()} body=${body.slice(0, 400)} diag=${diag.slice(0, 25).join(' | ')}`,
          { cause: err },
        )
      }
      await expect(page.getByRole('link', { name: TEXT.en.collection, exact: true })).toBeVisible()
      await expect(page.getByRole('button', { name: t.newButton, exact: true })).toBeVisible()
      expect(await fitsViewport(page)).toBeTruthy()
      await page.screenshot({
        path: shotPath('collections', `${size.name}-index`, look),
        fullPage: true,
      })

      // One collection: the ordered notes, the add picker and the list share.
      await page.goto(`/collections?id=${collectionId}`, { waitUntil: 'domcontentloaded' })
      await applyLook(page, look)
      await expect(
        page.getByRole('heading', { name: TEXT.en.collection, exact: true }),
      ).toBeVisible({
        timeout: 25000,
      })
      await expect(page.getByText('Shot One', { exact: true })).toBeVisible()
      await expect(page.getByText('Shot Two', { exact: true })).toBeVisible()
      await expect(page.getByPlaceholder(t.addNote)).toBeVisible()
      await expect(page.getByText(t.shareHint, { exact: true })).toBeVisible()
      await expect(page.getByText('friend@example.test', { exact: true })).toBeVisible()
      expect(await fitsViewport(page)).toBeTruthy()
      await page.screenshot({
        path: shotPath('collections', `${size.name}-detail`, look),
        fullPage: true,
      })
    })
