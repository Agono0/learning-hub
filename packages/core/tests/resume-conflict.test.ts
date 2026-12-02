import { describe, expect, it } from 'vitest'
import { FAR_APART, choosePosition, storePosition } from '../src/resume/conflict'
import type { DevicePosition } from '../src/resume/conflict'

const a: DevicePosition = { deviceId: 'A', percent: 30, savedAt: 100 }
const b: DevicePosition = { deviceId: 'B', percent: 10, savedAt: 200 }

describe('position conflicts (RSM-006)', () => {
  it('takes the only position there is', () => {
    expect(choosePosition([a])).toEqual({ kind: 'single', percent: 30, deviceId: 'A' })
  })

  it('takes the newest position when the devices are close', () => {
    const near: DevicePosition = { deviceId: 'B', percent: 25, savedAt: 200 }
    expect(choosePosition([a, near])).toMatchObject({ kind: 'newest', percent: 25, deviceId: 'B' })
  })

  it('asks when the newest position is far ahead', () => {
    const choice = choosePosition([a, b])
    expect(choice.kind).toBe('prompt')
    expect(choice.kind === 'prompt' && choice.options.map((o) => o.deviceId)).toEqual(['B', 'A'])
  })

  it('asks at exactly the far apart gap, not one point under', () => {
    const atGap: DevicePosition = { deviceId: 'B', percent: 30 - FAR_APART, savedAt: 200 }
    expect(choosePosition([a, atGap]).kind).toBe('prompt')
    const underGap: DevicePosition = { deviceId: 'B', percent: 30 - FAR_APART + 1, savedAt: 200 }
    expect(choosePosition([a, underGap]).kind).toBe('newest')
  })

  it('honours a remembered choice for the document without asking again', () => {
    expect(choosePosition([a, b], 'A')).toMatchObject({
      kind: 'newest',
      percent: 30,
      deviceId: 'A',
    })
  })

  it('keeps both device positions when one device saves again', () => {
    const store = storePosition(storePosition([], a), b)
    expect(store.map((p) => p.deviceId)).toEqual(['B', 'A'])
    const again = storePosition(store, { deviceId: 'A', percent: 35, savedAt: 300 })
    expect(again).toHaveLength(2)
    expect(again[0]).toEqual({ deviceId: 'A', percent: 35, savedAt: 300 })
  })
})
