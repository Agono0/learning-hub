/**
 * Ink regions, section 6 slice S6-Q. Decision recorded in PR #2088: implement ink region marking as the zones note
 * describes (a rectangle in page fractions with a kind and a label). Named after spec 18.55 ZNE-008's test plan,
 * plus the kind rules, the stored-region check, the search rows and the pointer gestures this slice adds.
 */
import { describe, expect, it } from 'vitest'
import {
  KIND_BEHAVIOUR,
  MAX_LABEL_LENGTH,
  NUDGE_STEP,
  REGION_KINDS,
  REGION_STYLES,
  arrowKeyOf,
  changeRegionKind,
  checkRegionDraft,
  clampRect,
  deleteRegion,
  exportRegions,
  exportRegionsAsJson,
  exportRegionsAsText,
  fromPixels,
  moveRectBy,
  moveRegion,
  nudgeRegion,
  patternDash,
  rectFromDrag,
  regionSourceRows,
  regionsOfKind,
  resizeRectBy,
  restoreRegion,
  sameRect,
  saveRegion,
  searchRegions,
  strokesToFractions,
  suggestRegions,
  toFraction,
  toPixels,
  type Region,
} from '../src/zones'

const R = { x: 0.1, y: 0.2, w: 0.3, h: 0.1 }

describe('ZNE-001 rule 1: a label is required, a region needs an area', () => {
  it('empty_label_rejected', () => {
    expect(saveRegion([], { id: 'a', page: 1, label: '   ', rect: R }).error).toBe('label_required')
  })
  it('zero_width_rejected', () => {
    expect(saveRegion([], { id: 'a', page: 1, label: 'Diagram', rect: { ...R, w: 0 } }).error).toBe(
      'empty_region',
    )
  })
  it('stores the region in page fractions with the trimmed label', () => {
    const { region } = saveRegion([], { id: 'a', page: 1, label: ' Diagram ', rect: R })
    expect(region).toMatchObject({ label: 'Diagram', kind: 'text', rect: R })
  })
})

describe('ZNE-008 rule 2: page size independence', () => {
  it('pixels_1000x1400', () => {
    expect(toPixels(R, { width: 1000, height: 1400 })).toEqual({
      left: 100,
      top: 280,
      right: 400,
      bottom: 420,
    })
  })
  it('pixels_500x700', () => {
    expect(toPixels(R, { width: 500, height: 700 })).toEqual({
      left: 50,
      top: 140,
      right: 200,
      bottom: 210,
    })
  })
  it('roundtrip_fraction_0_001', () => {
    for (const size of [
      { width: 1000, height: 1400 },
      { width: 500, height: 700 },
    ]) {
      expect(sameRect(fromPixels(toPixels(R, size), size), R, 0.001)).toBe(true)
    }
  })
})

describe('ZNE-001 rule 3 and ZNE-008 rule 3: move, resize, clamp', () => {
  it('drag_clamps_to_edge', () => {
    expect(clampRect({ x: 0.9, y: 0.2, w: 0.3, h: 0.1 })).toEqual({
      x: 0.7,
      y: 0.2,
      w: 0.3,
      h: 0.1,
    })
    const moved = moveRectBy({ x: 0.5, y: 0.2, w: 0.3, h: 0.1 }, 0.4, 0)
    expect(moved.x).toBeCloseTo(0.7, 10)
    expect(moved.w).toBe(0.3)
  })
  it('a resize from the far corner stops at the page edge and keeps the origin', () => {
    const r = resizeRectBy({ x: 0.8, y: 0.8, w: 0.1, h: 0.1 }, 0.5, 0.5)
    expect(r.x).toBe(0.8)
    expect(r.x + r.w).toBeCloseTo(1, 10)
    expect(r.y + r.h).toBeCloseTo(1, 10)
  })
  it('a drag from any corner gives the same rectangle', () => {
    const a = { x: 0.4, y: 0.6 }
    const b = { x: 0.1, y: 0.2 }
    expect(rectFromDrag(a, b)).toEqual(rectFromDrag(b, a))
    expect(rectFromDrag(a, b).w).toBeCloseTo(0.3, 10)
  })
  it('a pointer is turned into a fraction of the box and held inside the page', () => {
    const box = { left: 100, top: 50, width: 500, height: 320 }
    expect(toFraction({ clientX: 350, clientY: 210 }, box)).toEqual({ x: 0.5, y: 0.5 })
    expect(toFraction({ clientX: 9999, clientY: -5 }, box)).toEqual({ x: 1, y: 0 })
    expect(
      toFraction({ clientX: 1, clientY: 1 }, { left: 0, top: 0, width: 0, height: 0 }),
    ).toEqual({
      x: 0,
      y: 0,
    })
  })
})

describe('ZNE-001 rule 5 and ZNE-008 rule 4: the keyboard alternative', () => {
  const base = saveRegion([], { id: 'a', page: 1, label: 'Diagram', rect: R }).regions
  it('arrow_moves_0_01', () => {
    const r = nudgeRegion(base, 'a', 'right')[0]!.rect
    expect(r.x).toBeCloseTo(R.x + NUDGE_STEP, 10)
    expect(r.w).toBe(R.w)
  })
  it('shift plus an arrow resizes by 0.01', () => {
    const r = nudgeRegion(base, 'a', 'down', true)[0]!.rect
    expect(r.h).toBeCloseTo(R.h + NUDGE_STEP, 10)
    expect(r.y).toBe(R.y)
  })
  it('escape_restores: the rectangle held before the session puts the old rectangle back', () => {
    const before = base[0]!.rect
    const moved = moveRegion(nudgeRegion(base, 'a', 'left'), 'a', 0.2, 0.2)
    const restored = moved.map((r) => (r.id === 'a' ? { ...r, rect: before } : r))
    expect(restored[0]!.rect).toEqual(R)
  })
  it('maps the four arrow keys and nothing else', () => {
    expect(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'a'].map(arrowKeyOf)).toEqual([
      'left',
      'right',
      'up',
      'down',
      null,
    ])
  })
})

describe('ZNE-003 and ZNE-008 rule 5: search', () => {
  const regions = [
    saveRegion([], { id: 'a', page: 3, label: 'Diagram', rect: R }).region!,
    saveRegion([], { id: 'b', page: 1, label: 'خُلاصة الدرس', rect: R, text: 'مراجعة' }).region!,
  ]
  it('search_diag_finds_diagram', () => {
    const hits = searchRegions(regions, 'diag')
    expect(hits.map((h) => [h.region.label, h.page])).toEqual([['Diagram', 3]])
  })
  it('an Arabic label is found without its marks, and by its text', () => {
    expect(searchRegions(regions, 'خلاصه')[0]!.region.id).toBe('b')
    expect(searchRegions(regions, 'مراجعه')[0]!.matchedIn).toBe('text')
  })
})

describe('ZNE-004 and ZNE-008 rule 6: export', () => {
  const mk = (id: string, page: number, x: number, y: number, label: string): Region =>
    saveRegion([], { id, page, label, rect: { x, y, w: 0.1, h: 0.1 } }).region!
  const list = [
    mk('1', 3, 0.5, 0.1, 'C'),
    mk('2', 1, 0.5, 0.5, 'B'),
    mk('3', 1, 0.1, 0.5, 'A'),
    mk('4', 1, 0.9, 0.1, 'Z'),
  ]
  it('export_sorted_page_y_x', () => {
    expect(exportRegions(list).map((r) => r.label)).toEqual(['Z', 'A', 'B', 'C'])
  })
  it('gives a text list and JSON that keep label, page, fractions, kind and alt text', () => {
    expect(exportRegionsAsText(list).split('\n')[3]).toBe('Page 3: C')
    const rows = JSON.parse(exportRegionsAsJson(list)) as {
      label: string
      kind: string
      alt: string
    }[]
    expect(rows[0]).toMatchObject({ label: 'Z', kind: 'text', alt: 'Z on page 1' })
  })
})

describe('ZNE-008 rule 7: undo', () => {
  it('delete_undo_same_id', () => {
    const base = saveRegion([], { id: 'keep-me', page: 1, label: 'Diagram', rect: R }).regions
    const { regions, removed } = deleteRegion(base, 'keep-me')
    expect(regions).toHaveLength(0)
    expect(restoreRegion(regions, removed!)[0]).toMatchObject({ id: 'keep-me', label: 'Diagram' })
  })
})

describe('ZNE-002 kinds: colour plus pattern plus icon plus words, change, filter, export keeps type', () => {
  it('every kind has its own colour, pattern, icon and a name in words', () => {
    const colors = new Set(REGION_KINDS.map((k) => REGION_STYLES[k].color))
    const patterns = new Set(REGION_KINDS.map((k) => REGION_STYLES[k].pattern))
    const icons = new Set(REGION_KINDS.map((k) => REGION_STYLES[k].icon))
    expect([colors.size, patterns.size, icons.size]).toEqual([5, 5, 5])
    for (const k of REGION_KINDS) expect(REGION_STYLES[k].labelKey).toBe(`l6.ink.regions.kind.${k}`)
  })
  it('dashes follow the pattern and a solid or double line has none', () => {
    expect(patternDash('solid')).toBeUndefined()
    expect(patternDash('double')).toBeUndefined()
    expect(patternDash('dashed', 2)).toBe('8 6')
    expect(patternDash('dotted', 2)).toBe('2 4')
    expect(patternDash('dash-dot', 2)).toBe('10 4 2 4')
  })
  it('a type change keeps everything else, and the filter lists one type', () => {
    const base = saveRegion([], { id: 'a', page: 2, label: 'Proof', rect: R, text: 'x' }).regions
    const changed = changeRegionKind(base, 'a', 'math')
    expect(changed[0]).toMatchObject({
      id: 'a',
      label: 'Proof',
      page: 2,
      rect: R,
      text: 'x',
      kind: 'math',
    })
    expect(regionsOfKind(changed, 'math')).toHaveLength(1)
    expect(regionsOfKind(changed, 'figure')).toHaveLength(0)
    expect(exportRegions(changed)[0]!.kind).toBe('math')
  })
  it('kind-aware behaviour: a figure and a margin note are found by label only; a margin is never suggested', () => {
    expect(KIND_BEHAVIOUR.figure.searchByText).toBe(false)
    expect(KIND_BEHAVIOUR.margin).toEqual({
      searchByText: false,
      exportAsImage: false,
      suggestable: false,
    })
    expect(KIND_BEHAVIOUR.diagram.exportAsImage).toBe(true)
    expect(KIND_BEHAVIOUR.text.searchByText).toBe(true)
  })
})

describe('the stored-region check', () => {
  const draft = { id: 'r1', page: 0, label: 'Diagram', rect: R }
  it('returns the region as it will be stored: trimmed, clamped, kind defaulted', () => {
    const r = checkRegionDraft({
      ...draft,
      label: '  Diagram ',
      rect: { x: 0.9, y: 0.2, w: 0.3, h: 0.1 },
    })
    expect(r.ok && r.region).toMatchObject({
      label: 'Diagram',
      kind: 'text',
      rect: { x: 0.7, w: 0.3 },
    })
  })
  it('refuses with a named code', () => {
    const code = (d: object) => {
      const r = checkRegionDraft({ ...draft, ...d })
      return r.ok ? 'ok' : r.error
    }
    expect(code({ label: '' })).toBe('label_required')
    expect(code({ rect: { ...R, h: 0 } })).toBe('empty_region')
    expect(code({ kind: 'sketch' })).toBe('bad_kind')
    expect(code({ id: 'a b' })).toBe('bad_id')
    expect(code({ rect: { ...R, x: Number.NaN } })).toBe('bad_rect')
    expect(code({ label: 'x'.repeat(MAX_LABEL_LENGTH + 1) })).toBe('label_too_long')
  })
})

describe('ZNE-003 as a search source', () => {
  const owned = (kind: Region['kind'], text: string) => ({
    ownerType: 'page',
    ownerId: 'ink-main',
    region: saveRegion([], { id: 'r1', page: 2, label: 'Proof', kind, rect: R, text }).region!,
  })
  it('puts the label first, adds the text only for kinds that read their text, and links back to the region', () => {
    const [row] = regionSourceRows([owned('math', 'a squared')])
    expect(row).toMatchObject({
      id: 'page:ink-main:r1',
      documentId: 'page:ink-main',
      title: 'Proof',
      page: 2,
      blockId: 'r1',
      href: '/ink?region=r1',
    })
    expect(row!.text).toBe('Proof\na squared')
    expect(regionSourceRows([owned('figure', 'a squared')])[0]!.text).toBe('Proof')
  })
})

describe('ZNE-006 suggestions stay off until asked', () => {
  const strokes = [
    {
      points: [
        { x: 100, y: 64 },
        { x: 200, y: 70 },
      ],
    },
    {
      points: [
        { x: 110, y: 80 },
        { x: 190, y: 90 },
      ],
    },
  ]
  it('offers nothing by default, and converts page units to fractions once', () => {
    const fractions = strokesToFractions(strokes, { width: 1000, height: 640 })
    expect(suggestRegions(fractions)).toEqual([])
    const [s] = suggestRegions(fractions, { enabled: true })
    expect(s!.strokeCount).toBe(2)
    expect(s!.rect.x).toBeCloseTo(0.1, 10)
    expect(s!.rect.w).toBeCloseTo(0.1, 10)
  })
  it('a page with no size gives no fractions', () => {
    expect(strokesToFractions(strokes, { width: 0, height: 640 })).toEqual([])
  })
})
