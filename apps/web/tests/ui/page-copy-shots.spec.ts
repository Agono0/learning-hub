/**
 * The page copy bar and duplicate panel (spec 04.40 PGS-510, PGS-512, PGS-515) on a real page in EN
 * and AR, light and dark, desktop and phone, plus one real duplicate. Seeds one workspace per file
 * (the registry caps workspaces at 20 and the shards share a database). Screenshots go to
 * ui-screenshots/.
 */
import { expect, test, type APIRequestContext } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

/** Owner-session writes must look same-origin; the API request context sends neither header. */
const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }

const TEXT = {
  en: {
    title: 'Copy and duplicate',
    open: 'Duplicate',
    copied: 'Copied',
    notCopied: 'Not copied',
    plain: 'Copy as plain text',
    done: 'Duplicated',
  },
  ar: {
    title: 'النسخ والتكرار',
    open: 'تكرار',
    copied: 'يُنسخ',
    notCopied: 'لا يُنسخ',
    plain: 'نسخ كنص عادي',
    done: 'تم تكرار',
  },
}

let shared: { workspaceId: string; pageId: string } | null = null

async function seed(request: APIRequestContext, stamp: string) {
  if (shared) return shared
  const wsRes = await request.post('/api/workspaces', {
    headers: SAME_ORIGIN,
    data: { action: 'create', name: `Copy shots ${stamp}` },
  })
  expect(wsRes.ok(), `workspaces create ${wsRes.status()}`).toBeTruthy()
  const ws = (await wsRes.json()) as { workspace?: { id: string }; id?: string }
  const workspaceId = ws.workspace?.id ?? ws.id!
  const suffix = `?workspaceId=${encodeURIComponent(workspaceId)}`
  const created = await request.post(`/api/pages${suffix}`, {
    headers: SAME_ORIGIN,
    data: { title: 'Field Guide', markdown: '# Field Guide\n\nA **short** guide.' },
  })
  expect(created.ok(), `create page ${created.status()}`).toBeTruthy()
  const body = (await created.json()) as { page?: { id: string }; id?: string }
  shared = { workspaceId, pageId: body.page?.id ?? body.id! }
  return shared
}

const SIZES = [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'phone', width: 390, height: 844 },
] as const

async function open(
  page: import('@playwright/test').Page,
  look: (typeof LOOKS)[number],
  size: { width: number; height: number },
  ids: { workspaceId: string; pageId: string },
) {
  await page.setViewportSize({ width: size.width, height: size.height })
  await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
  await prepare(page, look)
  await page.addInitScript((id) => {
    window.localStorage.setItem('pages-active-workspace', id)
  }, ids.workspaceId)
  await page.goto(`/p?pageId=${ids.pageId}`, { waitUntil: 'domcontentloaded' })
  await applyLook(page, look)
  if (look.rtl) await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
}

for (const size of SIZES)
  for (const look of LOOKS)
    test(`page copy ${size.name} ${look.theme}${look.rtl ? ' ar' : ' en'}`, async ({
      page,
      request,
    }) => {
      const t = look.rtl ? TEXT.ar : TEXT.en
      const ids = await seed(request, `${Date.now()}-${look.theme}-${look.rtl ? 'ar' : 'en'}`)
      await open(page, look, size, ids)

      const bar = page.getByTestId('page-copy')
      await expect(bar).toBeVisible({ timeout: 30000 })
      await expect(bar).toHaveAttribute('aria-label', t.title)
      await expect(bar.getByRole('button', { name: t.plain })).toBeVisible()
      await bar.getByRole('button', { name: t.open, exact: true }).click()
      const panel = page.getByTestId('duplicate-panel')
      await expect(panel).toContainText(t.copied)
      await expect(panel).toContainText(t.notCopied)
      await bar.scrollIntoViewIfNeeded()
      expect(await fitsViewport(page)).toBeTruthy()
      await bar.screenshot({ path: shotPath('page-copy', `${size.name}-bar`, look) })
      await page.screenshot({
        path: shotPath('page-copy', `${size.name}-page`, look),
        fullPage: true,
      })
    })

test('duplicating a page opens the copy', async ({ page, request }) => {
  const look = LOOKS[0]!
  const ids = await seed(request, `${Date.now()}-dup`)
  await open(page, look, SIZES[0], ids)
  const bar = page.getByTestId('page-copy')
  await expect(bar).toBeVisible({ timeout: 30000 })
  await bar.getByRole('button', { name: TEXT.en.open, exact: true }).click()
  await page.getByTestId('duplicate-panel').getByRole('button', { name: 'Duplicate page' }).click()
  await expect(page.locator('#page-title')).toHaveValue('Field Guide Copy', { timeout: 30000 })
})
