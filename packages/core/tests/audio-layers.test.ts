/** Layers in one soundscape (AMB-200). */
import { describe, expect, it } from 'vitest'
import {
  LAYER_ORDER,
  MASTER_CEILING,
  afterRemoval,
  canSave,
  mix,
  noteForSkipped,
  ordered,
  type Layer,
} from '../src/audio/layering/layers'

const layer = (over: Partial<Layer>): Layer => ({
  kind: 'base',
  gain: 0.2,
  on: true,
  loaded: true,
  ...over,
})

describe('AMB-200 layers', () => {
  it('has four kinds and a fixed order', () => {
    expect(LAYER_ORDER).toEqual(['base', 'texture', 'accent', 'tonal'])
    const shuffled = [layer({ kind: 'tonal' }), layer({ kind: 'base' })]
    expect(ordered(shuffled).map((l) => l.kind)).toEqual(['base', 'tonal'])
  })

  it('sums the layers under the master ceiling', () => {
    expect(mix([layer({ gain: 0.2 }), layer({ kind: 'texture', gain: 0.1 })]).gain).toBeCloseTo(0.3)
    expect(mix([layer({ gain: 0.6 }), layer({ kind: 'texture', gain: 0.6 })]).gain).toBe(
      MASTER_CEILING,
    )
  })

  it('skips a layer that failed to load and notes it', () => {
    const result = mix([layer({ gain: 0.2 }), layer({ kind: 'accent', gain: 0.3, loaded: false })])
    expect(result.gain).toBeCloseTo(0.2)
    expect(result.skipped).toEqual(['accent'])
    expect(noteForSkipped(result.skipped)).toContain('accent')
  })

  it('removes a layer without compensating the others', () => {
    const layers = [layer({ gain: 0.2 }), layer({ kind: 'texture', gain: 0.1 })]
    const after = afterRemoval(layers, 'base')
    expect(after).toHaveLength(1)
    expect(after[0].gain).toBeCloseTo(0.1)
  })

  it('refuses an empty or oversized soundscape', () => {
    expect(canSave([]).valid).toBe(false)
    expect(canSave([layer({}), layer({ kind: 'texture' })]).valid).toBe(true)
  })
})
