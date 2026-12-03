import { describe, expect, it } from 'vitest'
import { changeRegionKind, regionsOfKind, suggestRegions, type Region } from '../src/zones'

const region = (over: Partial<Region> = {}): Region => ({
  id: 'r',
  page: 1,
  label: 'Region',
  kind: 'text',
  rect: { x: 0, y: 0, w: 0.2, h: 0.2 },
  text: '',
  noteIds: [],
  ...over,
})

describe('ZNE-002 region types', () => {
  it('filters by type', () => {
    const regions = [region({ id: 'a', kind: 'text' }), region({ id: 'b', kind: 'diagram' })]
    expect(regionsOfKind(regions, 'diagram').map((r) => r.id)).toEqual(['b'])
  })

  it('changes a type without touching anything else', () => {
    const changed = changeRegionKind([region({ id: 'a', label: 'Keep me' })], 'a', 'math')
    expect(changed[0]!.kind).toBe('math')
    expect(changed[0]!.label).toBe('Keep me')
  })
})

describe('ZNE-006 region suggestions', () => {
  const strokes = [
    {
      points: [
        { x: 0.1, y: 0.1 },
        { x: 0.2, y: 0.12 },
      ],
    },
    {
      points: [
        { x: 0.12, y: 0.14 },
        { x: 0.22, y: 0.16 },
      ],
    },
    {
      points: [
        { x: 0.6, y: 0.7 },
        { x: 0.7, y: 0.72 },
      ],
    },
  ]

  it('suggests nothing unless it is asked for, because it is off by default', () => {
    expect(suggestRegions(strokes)).toEqual([])
  })

  it('groups strokes that sit close together and separates the far one', () => {
    const suggestions = suggestRegions(strokes, { enabled: true })
    expect(suggestions).toHaveLength(2)
    expect(suggestions[0]!.strokeCount).toBe(2)
    expect(suggestions[0]!.rect.x).toBeCloseTo(0.1, 6)
    expect(suggestions[0]!.rect.w).toBeCloseTo(0.12, 6)
  })

  it('ignores an empty stroke', () => {
    expect(suggestRegions([{ points: [] }], { enabled: true })).toEqual([])
  })
})
