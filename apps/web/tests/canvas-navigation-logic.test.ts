/**
 * Canvas navigation logic (spec 05.46): viewport zoom/pan math
 * (KNW-590), minimap visibility (KNW-591), find (KNW-592) and the view
 * rules (KNW-593).
 */
import { expect, it } from 'vitest'
import {
  ZOOM_MAX,
  ZOOM_MIN,
  clampZoom,
  contentBounds,
  fitRect,
  panBy,
  parseZoomPercent,
  stepZoom,
  zoomAt,
  zoomPercent,
} from '@/components/canvas/viewport'
import { minimapVisible } from '@/components/canvas/Minimap'
import { FIND_RESULT_CAP, cycleResult, findNodes, viewportToNode } from '@/components/canvas/find'
import {
  canAddView,
  validateViewName,
  viewShortcut,
  VIEW_CAP,
  VIEW_NAME_MAX,
} from '@/components/canvas/views'

it('zoom clamps at 10 and 400 percent and steps by 10 (KNW-590 rules 1-2)', () => {
  expect(ZOOM_MIN).toBe(0.1)
  expect(ZOOM_MAX).toBe(4)
  expect(clampZoom(0.01)).toBe(0.1)
  expect(clampZoom(9)).toBe(4)
  expect(stepZoom(1, 1)).toBeCloseTo(1.1)
  expect(stepZoom(0.1, -1)).toBe(0.1)
  expect(stepZoom(4, 1)).toBe(4)
})

it('zoom centers on the pointer (KNW-590 rule 5)', () => {
  const view = { zoom: 1, x: 0, y: 0 }
  const next = zoomAt(view, 2, { x: 100, y: 50 })
  expect(next.zoom).toBe(2)
  // The board point under the pointer (100, 50) is unchanged.
  expect(next.x + 100 / 2).toBeCloseTo(100)
  expect(next.y + 50 / 2).toBeCloseTo(50)
})

it('fit to selection works with one node and respects the zoom clamp (rule 3)', () => {
  const fit = fitRect(
    { x: 10, y: 20, width: 5, height: 5 },
    { x: 0, y: 0, width: 800, height: 600 },
  )
  expect(fit.zoom).toBeLessThanOrEqual(4)
  // Centered: node center (12.5, 22.5) maps to the viewport center.
  expect(fit.x + 400 / fit.zoom).toBeCloseTo(12.5)
  expect(fit.y + 300 / fit.zoom).toBeCloseTo(22.5)
  expect(contentBounds([])).toBeNull()
})

it('pan moves in board space and the zoom percent parses (rules 4-6)', () => {
  expect(panBy({ zoom: 2, x: 0, y: 0 }, 20, -10)).toEqual({ zoom: 2, x: -10, y: 5 })
  expect(zoomPercent(1.5)).toBe(150)
  expect(parseZoomPercent('150%')).toBeCloseTo(1.5)
  expect(parseZoomPercent('5')).toBe(0.1)
  expect(parseZoomPercent('abc')).toBeNull()
})

it('the minimap hides under 3 nodes (KNW-591 rule 7)', () => {
  expect(minimapVisible(2)).toBe(false)
  expect(minimapVisible(3)).toBe(true)
})

const NODES = [
  { id: 'a', text: 'Alpha note', x: 0, y: 0, width: 100, height: 60 },
  { id: 'b', text: 'beta card', x: 300, y: 100, width: 100, height: 60 },
  { id: 'c', text: 'ALPHA hidden', x: 600, y: 0, width: 100, height: 60, hidden: true },
]

it('find is case insensitive, caps at 10 and skips hidden nodes (KNW-592)', () => {
  expect(findNodes(NODES, 'ALPHA').map((n) => n.id)).toEqual(['a'])
  expect(findNodes(NODES, '')).toEqual([])
  const many = Array.from({ length: 15 }, (_, i) => ({ ...NODES[0], id: `n${i}` }))
  expect(findNodes(many, 'alpha')).toHaveLength(FIND_RESULT_CAP)
  expect(cycleResult(0, 3, 1)).toBe(1)
  expect(cycleResult(0, 3, -1)).toBe(2)
  expect(cycleResult(2, 3, 1)).toBe(0)
  expect(cycleResult(0, 0, 1)).toBe(-1)
  const view = viewportToNode(NODES[1], { width: 800, height: 600 })
  expect(view.x + 400 / view.zoom).toBeCloseTo(350)
})

it('views: 20 cap, 40-char names, shortcuts 1-9 (KNW-593)', () => {
  expect(VIEW_CAP).toBe(20)
  expect(canAddView(19)).toBe(true)
  expect(canAddView(20)).toBe(false)
  expect(validateViewName('', [])).toEqual({ ok: false, problem: 'bad-name' })
  expect(validateViewName('x'.repeat(VIEW_NAME_MAX + 1), [])).toEqual({
    ok: false,
    problem: 'bad-name',
  })
  expect(validateViewName('Overview', ['overview'])).toEqual({ ok: false, problem: 'name-taken' })
  expect(validateViewName(' Overview ', [])).toEqual({ ok: true, name: 'Overview' })
  expect(viewShortcut(0)).toBe(1)
  expect(viewShortcut(8)).toBe(9)
  expect(viewShortcut(9)).toBeNull()
})
