/**
 * Graph history (spec 05.23) in English and Arabic RTL, light and dark:
 * the time slider with the play control and the growth chart, and the
 * incomplete-history notice before the log start. APIs are mocked so the
 * shots are deterministic; artifacts upload as ui-screenshots in CI.
 */
import { test, expect } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

const WORKSPACE = { id: 'ws-hist', name: 'Hist' }

const AT = {
  date: '2026-12-01T00:00:00.000Z',
  incomplete: false,
  nodes: [
    { id: 'p1', title: 'Hub' },
    { id: 'p2', title: 'Leaf one' },
    { id: 'p3', title: 'Leaf two' },
  ],
  links: [
    { sourceId: 'p1', targetId: 'p2', sourceTitle: 'Hub', targetTitle: 'Leaf one' },
    { sourceId: 'p1', targetId: 'p3', sourceTitle: 'Hub', targetTitle: 'Leaf two' },
  ],
}

const STATS = {
  points: Array.from({ length: 24 }, (_, i) => ({
    month: `2025-${String((i % 12) + 1).padStart(2, '0')}`,
    pages: i,
    links: Math.floor(i * 1.5),
    avgLinksPerPage: 1.5,
    linksAddedThisWeek: i % 3,
    incomplete: i < 2,
  })),
}

async function mockApis(page: import('@playwright/test').Page, at: unknown) {
  await page.route('**/api/workspaces**', (r) => r.fulfill({ json: { workspaces: [WORKSPACE] } }))
  await page.route('**/api/pages/graph**', (r) => r.fulfill({ json: { nodes: [], edges: [] } }))
  await page.route('**/api/graph/history/at**', (r) => r.fulfill({ json: at }))
  await page.route('**/api/graph/history/stats**', (r) => r.fulfill({ json: STATS }))
}

for (const look of LOOKS) {
  const name = `${look.theme}${look.rtl ? ' rtl' : ''}`

  test(`graph history view (${name})`, async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 900 })
    await prepare(page, look)
    await mockApis(page, AT)
    await page.goto('/notes/graph/history')
    await applyLook(page, look)
    if (look.rtl) await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.getByTestId('graph-history')).toBeVisible()
    await expect(page.getByTestId('graph-time-slider')).toBeVisible()
    await expect(page.getByTestId('graph-growth-stats')).toBeVisible()
    await page.screenshot({ path: shotPath('graph-history', 'view', look), fullPage: true })
    expect(await fitsViewport(page)).toBe(true)
  })

  test(`graph history incomplete notice (${name})`, async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 900 })
    await prepare(page, look)
    await mockApis(page, { ...AT, incomplete: true, nodes: [], links: [] })
    await page.goto('/notes/graph/history')
    await applyLook(page, look)
    await expect(page.getByTestId('graph-history')).toBeVisible()
    await page.screenshot({ path: shotPath('graph-history', 'incomplete', look), fullPage: true })
    expect(await fitsViewport(page)).toBe(true)
  })
}
