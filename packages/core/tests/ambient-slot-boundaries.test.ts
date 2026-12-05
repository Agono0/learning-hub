import { describe, expect, it } from 'vitest'
import {
  SLOT_BOUNDARY_MINUTES,
  resolveSceneForSlotAtMinute,
  slotBoundariesValid,
  slotForMinute,
  type SlotBoundaries,
} from '../src/ambient/scene-catalog.js'

const BOUNDARIES: SlotBoundaries = { morning: 360, day: 720, evening: 1080, night: 1320 }

describe('slotBoundariesValid (AMB-1203 rule 1)', () => {
  it('accepts the four spec defaults', () => {
    expect(SLOT_BOUNDARY_MINUTES).toEqual(BOUNDARIES)
    expect(slotBoundariesValid(BOUNDARIES)).toBe(true)
  })

  it('refuses a set that does not run in day order', () => {
    expect(slotBoundariesValid({ ...BOUNDARIES, day: 300 })).toBe(false)
    expect(slotBoundariesValid({ ...BOUNDARIES, evening: 720 })).toBe(false)
    expect(slotBoundariesValid({ ...BOUNDARIES, night: 1439, evening: 1439 })).toBe(false)
  })

  it('refuses a value outside one day or not a whole minute', () => {
    expect(slotBoundariesValid({ ...BOUNDARIES, morning: -1 })).toBe(false)
    expect(slotBoundariesValid({ ...BOUNDARIES, night: 1440 })).toBe(false)
    expect(slotBoundariesValid({ ...BOUNDARIES, day: 720.5 })).toBe(false)
  })
})

describe('slotForMinute (AMB-1203 rule 7)', () => {
  it('resolves each boundary to the slot that starts there', () => {
    expect(slotForMinute(360, BOUNDARIES)).toBe('morning')
    expect(slotForMinute(720, BOUNDARIES)).toBe('day')
    expect(slotForMinute(1080, BOUNDARIES)).toBe('evening')
    expect(slotForMinute(1320, BOUNDARIES)).toBe('night')
  })

  it('resolves one minute either side of a boundary', () => {
    expect(slotForMinute(359, BOUNDARIES)).toBe('night')
    expect(slotForMinute(719, BOUNDARIES)).toBe('morning')
    expect(slotForMinute(1079, BOUNDARIES)).toBe('day')
    expect(slotForMinute(1319, BOUNDARIES)).toBe('evening')
  })

  it('wraps past midnight, so night runs until the morning boundary', () => {
    expect(slotForMinute(1439, BOUNDARIES)).toBe('night')
    expect(slotForMinute(0, BOUNDARIES)).toBe('night')
    expect(slotForMinute(1440 + 360, BOUNDARIES)).toBe('morning')
  })

  it('follows moved boundaries without changing any row', () => {
    const moved: SlotBoundaries = { morning: 420, day: 780, evening: 1140, night: 1380 }
    expect(slotForMinute(400, moved)).toBe('night')
    expect(slotForMinute(400, BOUNDARIES)).toBe('morning')
  })
})

describe('resolveSceneForSlotAtMinute (AMB-1203 rules 3 and 6)', () => {
  const slots = { morning: 'a', day: null, evening: 'c', night: null }

  it('picks the scene bound to the current slot', () => {
    expect(resolveSceneForSlotAtMinute(slots, 400, ['a', 'c'], null, BOUNDARIES)).toEqual({
      slot: 'morning',
      sceneId: 'a',
      viaFallback: false,
    })
  })

  it('falls back to the nearest earlier slot with an installed scene', () => {
    expect(resolveSceneForSlotAtMinute(slots, 1100, ['a', 'c'], null, BOUNDARIES)).toEqual({
      slot: 'evening',
      sceneId: 'c',
      viaFallback: false,
    })
    expect(resolveSceneForSlotAtMinute(slots, 800, ['a', 'c'], null, BOUNDARIES)).toEqual({
      slot: 'day',
      sceneId: 'a',
      viaFallback: true,
    })
  })

  it('keeps the last used scene when no slot resolves', () => {
    expect(resolveSceneForSlotAtMinute({}, 800, ['x'], 'x', BOUNDARIES)).toEqual({
      slot: 'day',
      sceneId: 'x',
      viaFallback: true,
    })
    expect(resolveSceneForSlotAtMinute({}, 800, ['x'], null, BOUNDARIES)).toEqual({
      slot: 'day',
      sceneId: null,
      viaFallback: true,
    })
  })
})
