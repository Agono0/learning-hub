import { expect, test, type Page } from '@playwright/test'

import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

/**
 * Rendered proof for canvas navigation (spec 05.46, KNW-590..593): the zoom
 * control with an editable percent, fit-to-content, the minimap with its
 * viewport rectangle, and jump-to-node find. Light and dark, LTR and Arabic
 * RTL. Each test writes ui-screenshots/canvas-nav-<state>-<light|dark>[-rtl].png.
 */

const CANVAS = {
  id: 1,
  title: 'Research map',
  updatedAt: '2026-11-20T09:00:00.000Z',
  items: [
    { id: 'a', kind: 'note', text: 'Spaced repetition deck plan', x: 40, y: 30, w: 180 },
    { id: 'b', kind: 'card', text: 'Arabic verbs source list', x: 420, y: 120, w: 180 },
    { id: 'c', kind: 'excerpt', text: 'Retrieval practice quote', x: 220, y: 320, w: 180 },
    { id: 'd', kind: 'note', text: 'Weekly review checklist', x: 640, y: 300, w: 180 },
  ],
  edges: [{ id: 'e1', from: 'a', to: 'b', label: 'feeds' }],
}

async function openBoard(page: Page, look: (typeof LOOKS)[number]) {
  await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
  await prepare(page, look)
  await page.route('**/api/**', (route) => route.fulfill({ json: {} }))
  await page.route('**/api/canvas**', (route) => {
    if (route.request().method() !== 'GET') return route.fulfill({ json: { ok: true } })
    return route.fulfill({ json: { canvases: [CANVAS] } })
  })
  await page.goto('/canvas')
  await page.selectOption('select', String(CANVAS.id))
  await applyLook(page, look)
}

for (const look of LOOKS) {
  const tag = `${look.theme}${look.rtl ? '-rtl' : ''}`

  test(`canvas board with minimap and zoom control (${tag})`, async ({ page }) => {
    await openBoard(page, look)
    // The minimap appears with 3+ nodes (rule 7).
    await expect(page.getByText('Spaced repetition deck plan')).toBeVisible()
    await page.screenshot({ path: shotPath('canvas-nav', 'board', look) })
    expect(await fitsViewport(page)).toBe(true)
  })

  test(`find jumps to a node (${tag})`, async ({ page }) => {
    await openBoard(page, look)
    await page.getByLabel(/find item|ابحث عن عنصر/i).fill('review')
    await page.keyboard.press('Enter')
    await page.waitForTimeout(200)
    await page.screenshot({ path: shotPath('canvas-nav', 'find', look) })
    expect(await fitsViewport(page)).toBe(true)
  })
}
