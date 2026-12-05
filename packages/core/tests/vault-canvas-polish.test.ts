/** Canvas editor operations added for polish: group labels, edge colors and arrows, copies, zoom. */
import { describe, expect, it } from 'vitest'
import {
  addCard,
  arrowHeadPoints,
  canvasCssColor,
  CANVAS_PRESET_COLORS,
  clampZoom,
  connectCards,
  DUPLICATE_OFFSET,
  duplicateCard,
  edgeArrows,
  edgeMidpoint,
  fitZoom,
  MAX_ZOOM,
  MIN_ZOOM,
  setEdgeArrow,
  setEdgeColor,
  setGroupLabel,
  type CanvasDoc,
} from '../src/vault/index'

const base: CanvasDoc = { nodes: [], edges: [] }
const withTwo = () => {
  let d = addCard(base, { type: 'text', text: 'a' }, 0, 0, 'a')
  d = addCard(d, { type: 'text', text: 'b' }, 500, 0, 'b')
  return connectCards(d, 'a', 'b', 'e1')
}

describe('setGroupLabel', () => {
  it('sets, trims to nothing, and ignores other card types', () => {
    let d = addCard(base, { type: 'group', label: 'Old' }, 0, 0, 'g')
    d = addCard(d, { type: 'text', text: 'x' }, 0, 0, 't')
    const named = setGroupLabel(d, 'g', 'New')
    expect(named.nodes.find((n) => n.id === 'g')).toMatchObject({ label: 'New' })
    const cleared = setGroupLabel(named, 'g', '   ')
    expect('label' in (cleared.nodes.find((n) => n.id === 'g') as object)).toBe(false)
    expect(setGroupLabel(d, 't', 'nope').nodes.find((n) => n.id === 't')).not.toHaveProperty(
      'label',
    )
  })
  it('caps the label length', () => {
    const d = addCard(base, { type: 'group' }, 0, 0, 'g')
    const long = setGroupLabel(d, 'g', 'x'.repeat(900)).nodes[0] as { label: string }
    expect(long.label).toHaveLength(500)
  })
})

describe('setEdgeColor', () => {
  it('accepts presets and hex colors, and clears on anything else', () => {
    const d = withTwo()
    expect(setEdgeColor(d, 'e1', '3').edges[0]?.color).toBe('3')
    expect(setEdgeColor(d, 'e1', '#ABC').edges[0]?.color).toMatch(/^#/i)
    const colored = setEdgeColor(d, 'e1', '2')
    expect(setEdgeColor(colored, 'e1', 'red').edges[0]).not.toHaveProperty('color')
    expect(setEdgeColor(colored, 'e1', undefined).edges[0]).not.toHaveProperty('color')
  })
  it('leaves other edges alone', () => {
    const d = setEdgeColor(withTwo(), 'missing', '1')
    expect(d.edges[0]).not.toHaveProperty('color')
  })
})

describe('setEdgeArrow', () => {
  it('writes the end explicitly', () => {
    const d = withTwo()
    const both = setEdgeArrow(setEdgeArrow(d, 'e1', 'from', true), 'e1', 'to', false)
    expect(both.edges[0]).toMatchObject({ fromEnd: 'arrow', toEnd: 'none' })
  })
})

describe('duplicateCard', () => {
  it('copies next to the original with a new id and no edges', () => {
    const d = withTwo()
    const copy = duplicateCard(d, 'a', 'a2')
    const a = copy.nodes.find((n) => n.id === 'a')!
    const a2 = copy.nodes.find((n) => n.id === 'a2')!
    expect(a2).toMatchObject({
      type: 'text',
      text: 'a',
      x: a.x + DUPLICATE_OFFSET,
      y: a.y + DUPLICATE_OFFSET,
    })
    expect(copy.edges).toEqual(d.edges)
    expect(copy.nodes).toHaveLength(3)
  })
  it('puts a copied group at the back', () => {
    let d = addCard(base, { type: 'text', text: 'x' }, 0, 0, 't')
    d = addCard(d, { type: 'group', label: 'G' }, 0, 0, 'g')
    expect(duplicateCard(d, 'g', 'g2').nodes[0]?.id).toBe('g2')
  })
  it('returns the same document for an unknown id', () => {
    const d = withTwo()
    expect(duplicateCard(d, 'nope')).toBe(d)
  })
})

describe('colors', () => {
  it('maps presets and hex to CSS, and drops the rest', () => {
    expect(canvasCssColor('1')).toBe(CANVAS_PRESET_COLORS['1'])
    expect(canvasCssColor('#a1b2c3')).toBe('#a1b2c3')
    expect(canvasCssColor('9')).toBeUndefined()
    expect(canvasCssColor('url(x)')).toBeUndefined()
    expect(canvasCssColor(undefined)).toBeUndefined()
  })
})

describe('zoom', () => {
  it('clamps to the supported range', () => {
    expect(clampZoom(0)).toBe(MIN_ZOOM)
    expect(clampZoom(99)).toBe(MAX_ZOOM)
    expect(clampZoom(NaN)).toBe(1)
    expect(clampZoom(1.5)).toBe(1.5)
  })
  it('fits a large canvas into the viewport and never enlarges a small one', () => {
    expect(fitZoom({ width: 4000, height: 1000 }, 1000, 800)).toBeCloseTo(1000 / 4160)
    expect(fitZoom({ width: 100, height: 100 }, 1000, 800)).toBe(1)
    expect(fitZoom({ width: 100, height: 100 }, 0, 0)).toBe(1)
  })
})

describe('edge geometry', () => {
  const a = { x: 0, y: 0 }
  it('puts the midpoint of a straight run halfway', () => {
    const m = edgeMidpoint(a, 'right', { x: 400, y: 0 }, 'left')
    expect(m.x).toBeCloseTo(200)
    expect(m.y).toBeCloseTo(0)
  })
  it('puts the midpoint of a symmetric S curve at the centre', () => {
    const m = edgeMidpoint(a, 'bottom', { x: 100, y: 300 }, 'top')
    expect(m.x).toBeCloseTo(50)
    expect(m.y).toBeCloseTo(150)
  })
  it('draws the head pointing into the card on every side', () => {
    expect(arrowHeadPoints({ x: 10, y: 10 }, 'right', 10)).toBe('10,10 20,5 20,15')
    expect(arrowHeadPoints({ x: 10, y: 10 }, 'left', 10)).toBe('10,10 0,5 0,15')
    expect(arrowHeadPoints({ x: 10, y: 10 }, 'top', 10)).toBe('10,10 5,0 15,0')
    expect(arrowHeadPoints({ x: 10, y: 10 }, 'bottom', 10)).toBe('10,10 5,20 15,20')
  })
  it('shows the end arrow by default and the start arrow only when set', () => {
    expect(edgeArrows({})).toEqual({ from: false, to: true })
    expect(edgeArrows({ fromEnd: 'arrow', toEnd: 'none' })).toEqual({ from: true, to: false })
  })
})
