/**
 * @file packages/core/tests/placement.test.ts
 * @description Where the primary actions sit (spec 16.67 OBS-002).
 *
 * The cases follow the rules in order: the placement table, back and save in their slots, and the
 * mirroring for a right to left language.
 */

import { describe, expect, it } from 'vitest'
import {
  ACTION_PLACEMENTS,
  isPlacedCorrectly,
  physicalSide,
  sameSlot,
  slotFor,
} from '../src/cognitive/placement'

describe('OBS-002 consistent placement', () => {
  it('keeps back at the start and save at the end', () => {
    expect(slotFor('back')).toBe('leading')
    expect(slotFor('save')).toBe('trailing')
    expect(slotFor('primary')).toBe('primary')
    expect(Object.keys(ACTION_PLACEMENTS).length).toBeGreaterThan(2)
  })

  it('says nothing about an action nobody placed', () => {
    expect(slotFor('something.new')).toBeNull()
    expect(isPlacedCorrectly('something.new', 'trailing')).toBe(false)
  })

  it('checks an action against its slot', () => {
    expect(isPlacedCorrectly('save', 'trailing')).toBe(true)
    expect(isPlacedCorrectly('save', 'leading')).toBe(false)
  })

  it('mirrors for a right to left language rather than moving by hand', () => {
    expect(physicalSide('leading', 'ltr')).toBe('left')
    expect(physicalSide('trailing', 'ltr')).toBe('right')
    expect(physicalSide('leading', 'rtl')).toBe('right')
    expect(physicalSide('trailing', 'rtl')).toBe('left')
    expect(physicalSide('primary', 'ltr')).toBe('right')
    expect(physicalSide('primary', 'rtl')).toBe('left')
  })

  it('catches two actions that would share a slot', () => {
    expect(sameSlot('save', 'cancel')).toBe(true)
    expect(sameSlot('back', 'save')).toBe(false)
    expect(sameSlot('back', 'something.new')).toBe(false)
  })
})
