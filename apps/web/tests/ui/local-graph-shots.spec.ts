/**
 * Local graph (spec 05.47) in English and Arabic RTL, light and dark: the
 * canvas with depth/direction chips and the filter row, and the empty
 * state of a note without links. The graph APIs are mocked so the shots
 * are deterministic; screenshots upload as ui-screenshots in CI.
 */
import { test, expect } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

const WORKSPACE = { id: 'ws-shots', name: 'Shots' }

const GRAPH = {
  nodes: [
    { id: 'p1', title: 'Reading notes', degree: 2 },
    { id: 'p2', title: 'Spaced repetition', degree: 1 },
    { id: 'p3', title: 'Memory palace', degree: 1 },
  ],
  edges: [
    { from: 'p1', to: 'p2', weight: 1 },
    { from: 'p1', to: 'p3', weight: 1 },
  ],
}

const LOCAL = {
  focusId: 'p1',
  depth: 1,
  direction: 'both',
  nodeCount: 3,
  edgeCount: 2,
  hiddenNeighbors: 0,
  capped: false,
  truncated: false,
  generatedAt: '2026-12-01T03:00:00.000Z',
  cacheTtlSeconds: 60,
  graph: {
    nodes: [
      {
        id: 'p1',
        title: 'Reading notes',
        degree: 2,
        tags: [],
        group: null,
        groupColor: null,
        hiddenNeighbors: 0,
      },
      {
        id: 'p2',
        title: 'Spaced repetition',
        degree: 1,
        tags: [],
        group: null,
        groupColor: null,
        hiddenNeighbors: 0,
      },
      {
        id: 'p3',
        title: 'Memory palace',
        degree: 1,
        tags: [],
        group: null,
        groupColor: null,
        hiddenNeighbors: 0,
      },
    ],
    edges: [
      { from: 'p1', to: 'p2', weight: 1, stub: false, suggested: false },
      { from: 'p1', to: 'p3', weight: 1, stub: false, suggested: false },
    ],
  },
}

async function mockApis(page: import('@playwright/test').Page, local: unknown) {
  await page.route('**/api/workspaces**', (r) => r.fulfill({ json: { workspaces: [WORKSPACE] } }))
  await page.route('**/api/pages/graph**', (r) => r.fulfill({ json: GRAPH }))
  await page.route('**/api/graph/local/**', (r) => r.fulfill({ json: local }))
}

for (const look of LOOKS) {
  const name = `${look.theme}${look.rtl ? ' rtl' : ''}`

  test(`local graph canvas (${name})`, async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 800 })
    await prepare(page, look)
    await mockApis(page, LOCAL)
    await page.goto('/notes/graph?page=p1')
    await applyLook(page, look)
    if (look.rtl) await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.getByTestId('local-graph')).toBeVisible()
    await page.screenshot({ path: shotPath('local-graph', 'canvas', look), fullPage: true })
    expect(await fitsViewport(page)).toBe(true)
  })

  test(`local graph empty state (${name})`, async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 800 })
    await prepare(page, look)
    await mockApis(page, {
      ...LOCAL,
      nodeCount: 1,
      edgeCount: 0,
      graph: { nodes: [LOCAL.graph.nodes[0]], edges: [] },
    })
    await page.goto('/notes/graph?page=p1')
    await applyLook(page, look)
    await expect(page.getByTestId('local-graph')).toBeVisible()
    await page.screenshot({ path: shotPath('local-graph', 'empty', look), fullPage: true })
    expect(await fitsViewport(page)).toBe(true)
  })
}
