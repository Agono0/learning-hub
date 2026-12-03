/** Hidden and pinned widget states (DSG-904). */
import { describe, expect, it } from 'vitest'
import {
  allHidden,
  duplicatePinned,
  firstFreePosition,
  ghostFor,
  pinnedFirst,
  resolveHidden,
  restorePosition,
  sharedDocumentHidden,
} from '../src/designer/widget-visibility'

describe('hidden state', () => {
  it('lets the device override the shared document both ways', () => {
    const hidden = resolveHidden({ layoutHidden: ['a', 'b'], deviceHidden: { b: false, c: true } })
    expect([...hidden].sort()).toEqual(['a', 'c'])
  })

  it('keeps a hidden widget as a ghost that keeps position and settings', () => {
    const hidden = resolveHidden({ layoutHidden: ['a'], deviceHidden: {} })
    expect(ghostFor('a', hidden)).toEqual({
      id: 'a',
      ghost: true,
      keepsPosition: true,
      keepsSettings: true,
    })
    expect(ghostFor('b', hidden)).toBeNull()
  })

  it('never writes per device state into the shared document', () => {
    expect(sharedDocumentHidden({ layoutHidden: ['a'], deviceHidden: { z: true } })).toEqual(['a'])
  })

  it('shows the empty state when everything is hidden', () => {
    expect(allHidden(['a', 'b'], new Set(['a', 'b']))).toBe(true)
    expect(allHidden(['a', 'b'], new Set(['a']))).toBe(false)
    expect(allHidden([], new Set())).toBe(false)
  })
})

describe('pinned state', () => {
  it('places pinned widgets first at every breakpoint', () => {
    expect(pinnedFirst(['a', 'b', 'c'], ['c'])).toEqual(['c', 'a', 'b'])
    expect(pinnedFirst(['a', 'b'], [])).toEqual(['a', 'b'])
  })

  it('reports a widget pinned twice', () => {
    expect(duplicatePinned(['a', 'b', 'a'])).toEqual(['a'])
  })
})

describe('restore', () => {
  it('returns to the stored position when free and to the first free slot when taken', () => {
    const positions = new Map([['other', { x: 0, y: 0 }]])
    expect(restorePosition({ id: 'a', stored: { x: 4, y: 2 }, positions })).toEqual({
      id: 'a',
      position: { x: 4, y: 2 },
      placement: 'stored',
    })
    const taken = restorePosition({ id: 'a', stored: { x: 0, y: 0 }, positions })
    expect(taken.placement).toBe('first-free')
    expect(taken.position).toEqual({ x: 1, y: 0 })
    expect(firstFreePosition(new Map())).toEqual({ x: 0, y: 0 })
  })
})
