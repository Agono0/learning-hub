/**
 * The related pages panel (spec 04.36 PGS-470 to PGS-475) on a real page in EN and AR, light and
 * dark, desktop and phone. Seeds one workspace per file (the registry caps workspaces at 20 and the
 * shards share a database): a hub page that links out and is linked to, shares tags with another
 * page, sits beside two siblings and holds one pinned relation. Screenshots go to ui-screenshots/.
 */
import { expect, test, type APIRequestContext } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

/** Owner-session writes must look same-origin; the API request context sends neither header. */
const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }

const TEXT = {
  en: {
    title: 'Related pages',
    linkedFrom: 'Linked from',
    linksTo: 'Links to',
    sameTags: 'Same tags',
    pinned: 'Pinned',
    reasonLinks: 'Links to this page',
  },
  ar: {
    title: 'الصفحات ذات الصلة',
    linkedFrom: 'مرتبطة بهذه الصفحة',
    linksTo: 'ترتبط بها هذه الصفحة',
    sameTags: 'الوسوم نفسها',
    pinned: 'المثبتة',
    reasonLinks: 'تشير إلى هذه الصفحة',
  },
}

let shared: { workspaceId: string; hubId: string } | null = null

async function createPage(
  request: APIRequestContext,
  suffix: string,
  title: string,
  markdown?: string,
): Promise<string> {
  const res = await request.post(`/api/pages${suffix}`, {
    headers: SAME_ORIGIN,
    data: markdown === undefined ? { title } : { title, markdown },
  })
  expect(res.ok(), `create page ${title} ${res.status()}`).toBeTruthy()
  const body = (await res.json()) as { page?: { id: string }; id?: string }
  return body.page?.id ?? body.id!
}

async function seed(request: APIRequestContext, stamp: string) {
  if (shared) return shared
  const wsRes = await request.post('/api/workspaces', {
    headers: SAME_ORIGIN,
    data: { action: 'create', name: `Related shots ${stamp}` },
  })
  expect(wsRes.ok(), `workspaces create ${wsRes.status()}`).toBeTruthy()
  const ws = (await wsRes.json()) as { workspace?: { id: string }; id?: string }
  const workspaceId = ws.workspace?.id ?? ws.id!
  const suffix = `?workspaceId=${encodeURIComponent(workspaceId)}`

  await createPage(request, suffix, 'Outbound Note', 'A page the hub links to.')
  const peerId = await createPage(request, suffix, 'Pinned Peer', 'Pinned by hand.')
  const hubId = await createPage(
    request,
    suffix,
    'Hub Note',
    'See [[Outbound Note]].\n\n#alpha #beta #gamma',
  )
  await createPage(request, suffix, 'Backlinker', 'This one points at [[Hub Note]].')
  await createPage(request, suffix, 'Tag Mate', 'Shares the tags.\n\n#alpha #beta #gamma')

  const pin = await request.post(`/api/pages/${hubId}/relations${suffix}`, {
    headers: SAME_ORIGIN,
    data: { otherId: peerId },
  })
  expect(pin.status(), `pin ${pin.status()} ${(await pin.text()).slice(0, 200)}`).toBe(201)

  shared = { workspaceId, hubId }
  return shared
}

const SIZES = [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'phone', width: 390, height: 844 },
] as const

for (const size of SIZES)
  for (const look of LOOKS)
    test(`related panel ${size.name} ${look.theme}${look.rtl ? ' ar' : ' en'}`, async ({
      page,
      request,
    }) => {
      const t = look.rtl ? TEXT.ar : TEXT.en
      const stamp = `${Date.now()}-${look.theme}-${look.rtl ? 'ar' : 'en'}`
      const { workspaceId, hubId } = await seed(request, stamp)

      await page.setViewportSize({ width: size.width, height: size.height })
      await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
      await prepare(page, look)
      await page.addInitScript((id) => {
        window.localStorage.setItem('pages-active-workspace', id)
      }, workspaceId)

      await page.goto(`/p?pageId=${hubId}`, { waitUntil: 'domcontentloaded' })
      await applyLook(page, look)
      if (look.rtl) await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')

      const panel = page.getByTestId('related-panel')
      await expect(panel).toBeVisible({ timeout: 30000 })
      await expect(panel.getByRole('heading', { name: t.title, exact: true })).toBeVisible()
      await expect(panel.getByRole('button', { name: new RegExp(t.pinned) })).toBeVisible()
      await expect(panel.getByRole('button', { name: new RegExp(t.linkedFrom) })).toBeVisible()
      await expect(panel.getByRole('button', { name: new RegExp(t.linksTo) })).toBeVisible()
      await expect(panel.getByRole('button', { name: new RegExp(t.sameTags) })).toBeVisible()
      await expect(panel.locator('[data-section="linked-from"]')).toContainText('Backlinker')
      await expect(panel.locator('[data-section="linked-from"]')).toContainText(t.reasonLinks)
      await expect(panel.locator('[data-section="links-to"]')).toContainText('Outbound Note')
      await expect(panel.locator('[data-section="pinned"]')).toContainText('Pinned Peer')
      await expect(panel.locator('[data-section="same-tags"]')).toContainText('Tag Mate')
      await panel.scrollIntoViewIfNeeded()
      expect(await fitsViewport(page)).toBeTruthy()
      await panel.screenshot({ path: shotPath('related-panel', `${size.name}-panel`, look) })
      await page.screenshot({
        path: shotPath('related-panel', `${size.name}-page`, look),
        fullPage: true,
      })
    })
