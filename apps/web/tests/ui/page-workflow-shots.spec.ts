/**
 * The page workflow bar (spec 04.35 PGS-460 to PGS-465) on a real page in EN and AR, light and dark,
 * desktop and phone. Seeds one workspace per file (the registry caps workspaces at 20 and the shards
 * share a database): one page with a 90 day interval, a verification and an open review. The
 * review moves the status to in review. Screenshots go to ui-screenshots/.
 */
import { expect, test, type APIRequestContext } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

/** Owner-session writes must look same-origin; the API request context sends neither header. */
const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }

const TEXT = {
  en: {
    title: 'Page workflow',
    chip: 'In review',
    banner: 'Review in progress',
    verified: 'Verified until',
  },
  ar: {
    title: 'سير عمل الصفحة',
    chip: 'قيد المراجعة',
    banner: 'المراجعة جارية',
    verified: 'موثّقة حتى',
  },
}

let shared: { workspaceId: string; pageId: string } | null = null

async function seed(request: APIRequestContext, stamp: string) {
  if (shared) return shared
  const wsRes = await request.post('/api/workspaces', {
    headers: SAME_ORIGIN,
    data: { action: 'create', name: `Workflow shots ${stamp}` },
  })
  expect(wsRes.ok(), `workspaces create ${wsRes.status()}`).toBeTruthy()
  const ws = (await wsRes.json()) as { workspace?: { id: string }; id?: string }
  const workspaceId = ws.workspace?.id ?? ws.id!
  const suffix = `?workspaceId=${encodeURIComponent(workspaceId)}`
  const created = await request.post(`/api/pages${suffix}`, {
    headers: SAME_ORIGIN,
    data: { title: 'Release Plan', markdown: 'The plan for the next release.' },
  })
  expect(created.ok(), `create page ${created.status()}`).toBeTruthy()
  const body = (await created.json()) as { page?: { id: string }; id?: string }
  const pageId = body.page?.id ?? body.id!

  const put = (path: string, method: 'PUT' | 'POST', data: unknown) =>
    request.fetch(`/api/pages/${pageId}/${path}${suffix}`, { method, headers: SAME_ORIGIN, data })
  const steps = [
    await put('freshness', 'PUT', { intervalDays: 90 }),
    await put('verify', 'POST', { days: 30 }),
    await put('reviews', 'POST', {
      reviewers: ['ada-reviewer'],
      dueDate: '2099-12-20',
      note: 'Check the dates.',
    }),
  ]
  for (const res of steps) expect(res.ok(), `seed step ${res.status()}`).toBeTruthy()

  shared = { workspaceId, pageId }
  return shared
}

const SIZES = [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'phone', width: 390, height: 844 },
] as const

for (const size of SIZES)
  for (const look of LOOKS)
    test(`page workflow ${size.name} ${look.theme}${look.rtl ? ' ar' : ' en'}`, async ({
      page,
      request,
    }) => {
      const t = look.rtl ? TEXT.ar : TEXT.en
      const stamp = `${Date.now()}-${look.theme}-${look.rtl ? 'ar' : 'en'}`
      const { workspaceId, pageId } = await seed(request, stamp)

      await page.setViewportSize({ width: size.width, height: size.height })
      await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
      await prepare(page, look)
      await page.addInitScript((id) => {
        window.localStorage.setItem('pages-active-workspace', id)
      }, workspaceId)

      await page.goto(`/p?pageId=${pageId}`, { waitUntil: 'domcontentloaded' })
      await applyLook(page, look)
      if (look.rtl) await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')

      const bar = page.getByTestId('page-workflow')
      await expect(bar).toBeVisible({ timeout: 30000 })
      await expect(bar).toHaveAttribute('aria-label', t.title)
      await expect(bar.getByTestId('status-chip')).toHaveText(t.chip)
      await expect(bar.getByTestId('review-banner')).toContainText(t.banner)
      await expect(bar.getByTestId('review-banner')).toContainText('ada-reviewer')
      await expect(bar.getByTestId('verified-badge')).toContainText(t.verified)
      await bar.scrollIntoViewIfNeeded()
      expect(await fitsViewport(page)).toBeTruthy()
      await bar.screenshot({ path: shotPath('page-workflow', `${size.name}-bar`, look) })
      await page.screenshot({
        path: shotPath('page-workflow', `${size.name}-page`, look),
        fullPage: true,
      })
    })
