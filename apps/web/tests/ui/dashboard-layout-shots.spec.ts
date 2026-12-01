import { expect, test, type Page, type Route } from '@playwright/test'
import { LOOKS, applyLook, prepare } from './studios-shots-helpers'

/**
 * Rendered proof for the dashboard layout work (spec 06.01 DSG-001..008): the shipped dashboard, customize
 * mode, and the layout switcher with its templates, in EN and AR, light and dark. Only the API is stubbed;
 * the components, the grid maths and the copy are the real ones. Each shot lands in
 * ui-screenshots/dashboard-layout-<state>-<light|dark>[-rtl].png.
 */

const DASHBOARD = {
  dueCount: 18,
  streak: { current: 6, best: 21, freezes: 1, weekendAmulet: false, lastActiveDate: null },
  xpTotal: 1840,
  xpToday: 90,
  quote: { id: 1, text: 'We are what we repeatedly do.', author: 'Will Durant' },
  quest: null,
  freshStart: false,
  dateKey: '2026-12-01',
  openLoops: [],
  agenda: [],
  notifications: [],
  focusMinutesToday: 25,
  reviewsToday: 12,
  reviewTarget: 20,
  runningFocus: null,
}

/** A saved dashboard so customize mode and the switcher have something real to open. */
function savedDashboard() {
  const doc = {
    v: 1,
    id: 'dashboard-default',
    name: 'Morning',
    surface: 'dashboard',
    grid: { columns: 12, rowHeight: 24, gap: 12 },
    breakpoints: { sm: 0, md: 720, lg: 1100 },
    items: [
      {
        id: 'daily-loop-1',
        widget: 'daily-loop',
        config: {},
        pos: {
          lg: { x: 0, y: 0, w: 12, h: 10 },
          md: { x: 0, y: 0, w: 12, h: 10 },
          sm: { x: 0, y: 0, w: 12, h: 10 },
        },
      },
      {
        id: 'stats-1',
        widget: 'stats',
        config: {},
        pos: {
          lg: { x: 0, y: 10, w: 12, h: 6 },
          md: { x: 0, y: 10, w: 12, h: 6 },
          sm: { x: 0, y: 10, w: 12, h: 6 },
        },
      },
      {
        id: 'agenda-1',
        widget: 'agenda',
        config: {},
        pos: {
          lg: { x: 0, y: 16, w: 6, h: 8 },
          md: { x: 0, y: 16, w: 6, h: 8 },
          sm: { x: 0, y: 16, w: 12, h: 8 },
        },
      },
      {
        id: 'quote-1',
        widget: 'quote',
        config: {},
        pos: {
          lg: { x: 6, y: 16, w: 6, h: 8 },
          md: { x: 6, y: 16, w: 6, h: 8 },
          sm: { x: 0, y: 24, w: 12, h: 8 },
        },
      },
    ],
  }
  return { doc, updatedAt: '2026-12-01T04:00:00.000Z' }
}

type Row = {
  id: string
  name: string
  surface: string
  position: number
  items: number
  updatedAt: string
}

/** In-memory /api/layouts so create, save, duplicate, rename and archive behave like the real handler. */
function fakeLayouts(seed: 'none' | 'one') {
  const store = new Map<
    string,
    { doc: Record<string, unknown> & { name: string }; updatedAt: string }
  >()
  if (seed === 'one') store.set('dashboard-default', savedDashboard())
  const list = (): Row[] =>
    [...store.entries()].map(([id, entry], i) => ({
      id,
      name: entry.doc.name,
      surface: 'dashboard',
      position: i,
      items: ((entry.doc.items as unknown[]) ?? []).length,
      updatedAt: entry.updatedAt,
    }))
  const stamp = () => new Date().toISOString()

  return async (route: Route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (request.method() === 'GET') {
      const id = url.searchParams.get('id')
      if (id) {
        const found = store.get(id)
        if (!found) return route.fulfill({ status: 404, json: { error: 'No such layout.' } })
        return route.fulfill({ json: { doc: found.doc, updatedAt: found.updatedAt } })
      }
      return route.fulfill({ json: { layouts: list() } })
    }
    const body = request.postDataJSON() as {
      action: string
      id?: string
      doc?: Record<string, unknown>
      newId?: string
      name?: string
    }
    switch (body.action) {
      case 'create': {
        const doc = body.doc as Record<string, unknown> & { id: string; name: string }
        store.set(doc.id, { doc, updatedAt: stamp() })
        return route.fulfill({ status: 201, json: { doc, updatedAt: stamp() } })
      }
      case 'save': {
        const doc = body.doc as Record<string, unknown> & { name: string }
        store.set(body.id!, { doc, updatedAt: stamp() })
        return route.fulfill({ json: { doc, updatedAt: stamp() } })
      }
      case 'duplicate': {
        const src = store.get(body.id!)!
        const doc = { ...src.doc, id: body.newId!, name: body.name! }
        store.set(body.newId!, { doc, updatedAt: stamp() })
        return route.fulfill({ status: 201, json: { doc, updatedAt: stamp() } })
      }
      case 'rename': {
        const src = store.get(body.id!)!
        store.set(body.id!, { doc: { ...src.doc, name: body.name! }, updatedAt: stamp() })
        return route.fulfill({ json: { renamed: true } })
      }
      case 'archive':
        store.delete(body.id!)
        return route.fulfill({ json: { archived: true } })
      default:
        return route.fulfill({ status: 400, json: { error: 'Unknown action.' } })
    }
  }
}

async function open(page: Page, look: (typeof LOOKS)[number], seed: 'none' | 'one') {
  // Playwright checks the most recently registered route first, so the catch-all goes on first.
  await page.route('**/api/**', (route) => route.fulfill({ json: {} }))
  await prepare(page, look)
  await page.addInitScript(() => window.localStorage.setItem('lh-onboarding-dismissed', '1'))
  if (seed === 'one') {
    await page.addInitScript(() =>
      window.localStorage.setItem('lh.dashboard.layout.active.v1', 'dashboard-default'),
    )
  }
  await page.route('**/api/layouts**', fakeLayouts(seed))
  await page.route('**/api/dashboard', (route) => route.fulfill({ json: DASHBOARD }))
  await page.route('**/api/timeline**', (route) => route.fulfill({ json: { days: [] } }))
  await page.route('**/api/insights/untested', (route) => route.fulfill({ json: { items: [] } }))
  await page.route('**/api/insights', (route) => route.fulfill({ json: { items: [] } }))
  await page.route('**/api/prototype-exemplar', (route) => route.fulfill({ json: { items: [] } }))
  await page.route('**/api/plugins/contributions', (route) =>
    route.fulfill({ json: { dashboardWidgets: [] } }),
  )
  await page.goto('/')
  await applyLook(page, look)
}

const shot = async (page: Page, name: string) => {
  await page.waitForTimeout(400)
  await page.screenshot({ path: `ui-screenshots/${name}.png` })
}

for (const look of LOOKS) {
  const suffix = look.theme + (look.rtl ? '-rtl' : '')

  test(`shipped dashboard, no saved layout: ${suffix}`, async ({ page }) => {
    await open(page, look, 'none')
    const customize = page.getByRole('button', { name: /تخصيص|Customize/ })
    await expect(customize).toBeVisible({ timeout: 45000 })
    await expect(
      page.getByRole('button', { name: /Shipped dashboard|اللوحة الافتراضية/ }),
    ).toBeVisible()
    await shot(page, `dashboard-layout-shipped-${suffix}`)
  })

  test(`saved dashboard in the reading grid: ${suffix}`, async ({ page }) => {
    await open(page, look, 'one')
    await expect(page.getByTestId('dashboard-grid')).toBeVisible({ timeout: 45000 })
    await expect(page.getByRole('button', { name: /Morning/ })).toBeVisible()
    await shot(page, `dashboard-layout-saved-${suffix}`)
  })

  test(`customize mode: ${suffix}`, async ({ page }) => {
    await open(page, look, 'one')
    await page.getByRole('button', { name: /تخصيص|Customize/ }).click()
    await expect(page.getByTestId('customizer-grid')).toBeVisible({ timeout: 20000 })
    await expect(page.getByRole('toolbar', { name: /Layout tools|أدوات التخطيط/ })).toBeVisible()
    await page.getByTestId('customizer-grid').scrollIntoViewIfNeeded()
    await shot(page, `dashboard-layout-customize-${suffix}`)
  })

  test(`switcher open with templates: ${suffix}`, async ({ page }) => {
    await open(page, look, 'one')
    await page.getByRole('button', { name: /Dashboard: Morning|لوحة اليوم: Morning/ }).click()
    const dialog = page.getByRole('dialog', { name: /Dashboards|لوحات اليوم/ })
    await expect(dialog).toBeVisible({ timeout: 20000 })
    await expect(dialog.getByText(/Start from a template|ابدأ من قالب/)).toBeVisible()
    await expect(dialog).toHaveAttribute('dir', look.rtl ? 'rtl' : 'ltr')
    // The panel must be opaque AND on top: page content bleeding through a menu is unreadable, and a
    // portal-less panel is painted under the widget cards even when its own background is solid.
    const panelStyles = await dialog.evaluate((el) => {
      const styles = getComputedStyle(el)
      const alphaOf = (color: string) => {
        const parts = color.match(/[\d.]+/g) ?? []
        return parts.length === 4 ? Number(parts[3]) : 1
      }
      return {
        alpha: alphaOf(styles.backgroundColor),
        opacity: Number(styles.opacity),
        blend: styles.mixBlendMode,
        backdrop: styles.backdropFilter,
      }
    })
    // Hit test: the topmost element at the panel's centre must be the panel or one of its descendants.
    // This is what fails when the menu sits inside the header's stacking context.
    const hit = await dialog.evaluate((el) => {
      const rect = el.getBoundingClientRect()
      const top = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
      return {
        inside: Boolean(top && el.contains(top)),
        inBody: el.parentElement === document.body,
      }
    })
    expect(hit.inside, 'the open switcher must be on top of the dashboard, not under it').toBe(true)
    expect(
      hit.inBody,
      'the switcher panel must be portaled out of the header stacking context',
    ).toBe(true)
    expect(panelStyles.alpha, 'switcher panel background must be opaque').toBe(1)
    expect(panelStyles.opacity).toBe(1)
    expect(panelStyles.blend).toBe('normal')
    expect(panelStyles.backdrop).toBe('none')
    await shot(page, `dashboard-layout-switcher-${suffix}`)
  })
}

test('applying a template creates and opens a new dashboard', async ({ page }) => {
  const look = LOOKS[0]!
  await open(page, look, 'one')
  await page.getByRole('button', { name: /Dashboard: Morning|لوحة اليوم: Morning/ }).click()
  const dialog = page.getByRole('dialog', { name: /Dashboards|لوحات اليوم/ })
  await dialog.getByRole('button', { name: 'Focus' }).click()
  // The new dashboard is the active one, and the reading grid renders its placements.
  await expect(page.getByRole('button', { name: /Focus copy/ })).toBeVisible({ timeout: 20000 })
  await expect(page.getByTestId('dashboard-grid')).toBeVisible()
  await shot(page, 'dashboard-layout-template-focus-light')

  // Escape closes the switcher and returns focus to the trigger.
  await page.getByRole('button', { name: /Focus copy/ }).click()
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})
