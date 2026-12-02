/**
 * Page counts and health checks (spec 04.26 PGS-370, PGS-374) on a real page in EN and AR, light and
 * dark, desktop and phone. Seeds one workspace per file (the registry caps workspaces at 20 and the
 * shards share a database): one page with prose, an empty heading and a stale date. Screenshots go
 * to ui-screenshots/.
 */
import { expect, test, type APIRequestContext } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

/** Owner-session writes must look same-origin; the API request context sends neither header. */
const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }

const TEXT = {
  en: {
    title: 'Page insights',
    run: 'Run health checks',
    empty: 'Empty headings',
    stale: 'Stale dates',
    under: 'Under 1 minute',
  },
  ar: {
    title: 'تحليلات الصفحة',
    run: 'تشغيل فحوص الصحة',
    empty: 'عناوين فارغة',
    stale: 'تواريخ قديمة',
    under: 'أقل من دقيقة',
  },
}

const MARKDOWN =
  '# Quarterly Notes\n\nThe team met on 2020-03-04 to plan the work.\n\n## Empty Section\n\n# Next\n\nمرحبا بكم في الصفحة'

let shared: { workspaceId: string; pageId: string } | null = null

async function seed(request: APIRequestContext, stamp: string) {
  if (shared) return shared
  const wsRes = await request.post('/api/workspaces', {
    headers: SAME_ORIGIN,
    data: { action: 'create', name: `Insights shots ${stamp}` },
  })
  expect(wsRes.ok(), `workspaces create ${wsRes.status()}`).toBeTruthy()
  const ws = (await wsRes.json()) as { workspace?: { id: string }; id?: string }
  const workspaceId = ws.workspace?.id ?? ws.id!
  const suffix = `?workspaceId=${encodeURIComponent(workspaceId)}`
  const created = await request.post(`/api/pages${suffix}`, {
    headers: SAME_ORIGIN,
    data: { title: 'Quarterly Notes', markdown: MARKDOWN },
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

for (const size of SIZES)
  for (const look of LOOKS)
    test(`page insights ${size.name} ${look.theme}${look.rtl ? ' ar' : ' en'}`, async ({
      page,
      request,
    }) => {
      const t = look.rtl ? TEXT.ar : TEXT.en
      const { workspaceId, pageId } = await seed(
        request,
        `${Date.now()}-${look.theme}-${look.rtl ? 'ar' : 'en'}`,
      )
      await page.setViewportSize({ width: size.width, height: size.height })
      await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
      await prepare(page, look)
      await page.addInitScript((id) => {
        window.localStorage.setItem('pages-active-workspace', id)
      }, workspaceId)
      await page.goto(`/p?pageId=${pageId}`, { waitUntil: 'domcontentloaded' })
      await applyLook(page, look)
      if (look.rtl) await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')

      const panel = page.getByTestId('page-insights')
      await expect(panel).toBeVisible({ timeout: 30000 })
      await expect(panel).toHaveAttribute('aria-label', t.title)
      await expect(panel.getByTestId('count-reading')).toHaveText(t.under)
      await panel.getByRole('button', { name: t.run }).click()
      await expect(panel.locator('[data-check="empty-heading"]')).toContainText(t.empty)
      await expect(panel.locator('[data-check="empty-heading"]')).toContainText('Empty Section')
      await expect(panel.locator('[data-check="stale-date"]')).toContainText(t.stale)
      await expect(panel.locator('[data-check="stale-date"]')).toContainText('2020-03-04')
      await panel.scrollIntoViewIfNeeded()
      expect(await fitsViewport(page)).toBeTruthy()
      await panel.screenshot({ path: shotPath('page-insights', `${size.name}-panel`, look) })
      await page.screenshot({
        path: shotPath('page-insights', `${size.name}-page`, look),
        fullPage: true,
      })
    })
