/**
 * The fixed layer stack (spec 18/21 LYR-001).
 *
 * The rules a page can be held to without a browser: one order for the six kinds, highlights under ink,
 * text above it, one row per kind with a count, and a page that holds nothing but its template saying so
 * instead of drawing six empty rows.
 */
import { describe, expect, it } from 'vitest'
import {
  LAYER_KINDS,
  LAYER_Z_STEP,
  layerRank,
  layerRows,
  layerZ,
  onlyTemplate,
} from '../src/ink/layers'

describe('the stack', () => {
  it('is one fixed order from the template up to the typed text', () => {
    expect(LAYER_KINDS).toEqual(['template', 'background', 'images', 'highlights', 'ink', 'text'])
    expect(LAYER_KINDS.map(layerRank)).toEqual([0, 1, 2, 3, 4, 5])
  })

  it('draws highlights under ink and the page text above it', () => {
    expect(layerZ('highlights')).toBeLessThan(layerZ('ink'))
    expect(layerZ('ink')).toBeLessThan(layerZ('text'))
    expect(layerZ('template')).toBeLessThan(layerZ('background'))
    expect(layerZ('background')).toBeLessThan(layerZ('images'))
    expect(layerZ('images')).toBeLessThan(layerZ('highlights'))
  })

  it('leaves room inside a kind for its own z, without crossing into the next kind', () => {
    for (const kind of LAYER_KINDS.slice(0, -1)) {
      expect(layerZ(kind) + LAYER_Z_STEP).toBeLessThanOrEqual(
        layerZ(LAYER_KINDS[layerRank(kind) + 1]!),
      )
    }
  })
})

describe('the panel rows', () => {
  it('lists every kind, top of the stack first, with its count', () => {
    const rows = layerRows([
      { kind: 'template' },
      { kind: 'ink' },
      { kind: 'ink' },
      { kind: 'highlights' },
      { kind: 'text' },
    ])
    expect(rows.map((row) => row.kind)).toEqual([
      'text',
      'ink',
      'highlights',
      'images',
      'background',
      'template',
    ])
    expect(rows.find((row) => row.kind === 'ink')?.count).toBe(2)
    expect(rows.find((row) => row.kind === 'highlights')?.count).toBe(1)
    // A kind with nothing in it is a row with a zero, never a missing row.
    expect(rows.find((row) => row.kind === 'images')?.count).toBe(0)
    expect(rows).toHaveLength(6)
  })

  it('counts a page of only its template as empty, and any object as not', () => {
    expect(onlyTemplate(layerRows([{ kind: 'template' }]))).toBe(true)
    expect(onlyTemplate(layerRows([]))).toBe(true)
    expect(onlyTemplate(layerRows([{ kind: 'template' }, { kind: 'ink' }]))).toBe(false)
  })
})
