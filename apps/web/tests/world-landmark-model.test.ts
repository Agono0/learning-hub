import { describe, expect, it } from 'vitest'
import {
  WORLD_LANDMARKS,
  findLandmark,
  isLandmarkClick,
  landmarkCamera,
  allowsWorldMovement,
  LANDMARK_DETAIL_COUNT,
} from '../src/lib/three/WorldLandmarkModel'
import { getDecorPlacement, DEFAULT_MARKET_CATALOG } from '@learning-hub/core/world'

describe('read-only world destinations', () => {
  it('has unique IDs and fixed existing internal destinations', () => {
    expect(new Set(WORLD_LANDMARKS.map((item) => item.id)).size).toBe(3)
    expect(WORLD_LANDMARKS.map((item) => item.href)).toEqual(['/courses', '/review', '/planner'])
    for (const item of WORLD_LANDMARKS) {
      expect(findLandmark(item.id)).toBe(item)
      expect(item.description.length).toBeGreaterThan(30)
    }
  })
  it('rejects unknown IDs rather than inventing a destination or camera frame', () => {
    for (const bad of [
      null,
      undefined,
      '',
      '../review',
      'https://example.com',
      '__proto__',
      {},
      1,
    ]) {
      expect(findLandmark(bad)).toBeNull()
      expect(landmarkCamera(bad)).toBeNull()
    }
  })
  it('keeps footprints on the island, clear of timer, pond, scholar spawn and each other', () => {
    for (const item of WORLD_LANDMARKS) {
      const [x, y, z] = item.position
      expect(Math.hypot(x, z)).toBeLessThan(18)
      expect(Math.hypot(x, z)).toBeGreaterThan(7)
      expect(y).toBeGreaterThan(0)
      expect(Math.hypot(x + 10.5, z - 7.5)).toBeGreaterThan(8)
      expect(Math.hypot(x - 2.2, z - 6.8)).toBeGreaterThan(5)
      for (const other of WORLD_LANDMARKS.filter((o) => o !== item))
        expect(Math.hypot(x - other.position[0], z - other.position[2])).toBeGreaterThan(6)
    }
  })
  it('does not overlap fixed marketplace decor anchors', () => {
    const decor = DEFAULT_MARKET_CATALOG.filter((item) => item.category === 'decor')
    expect(decor.length).toBeGreaterThan(0)
    for (const item of WORLD_LANDMARKS)
      for (const asset of decor) {
        const anchor = getDecorPlacement(asset.id)
        expect(
          Math.hypot(item.position[0] - anchor.x, item.position[2] - anchor.z),
          `${item.id} / ${asset.id}`,
        ).toBeGreaterThan(3.8)
      }
  })
  it('has bounded deterministic camera frames without mutating landmark positions', () => {
    const before = JSON.stringify(WORLD_LANDMARKS)
    for (const item of WORLD_LANDMARKS) {
      const frame = landmarkCamera(item.id)!
      expect(frame).toEqual(landmarkCamera(item.id))
      expect(frame.position.every(Number.isFinite)).toBe(true)
      expect(Math.hypot(...frame.position)).toBeLessThan(45)
      expect(frame.target[0]).toBe(item.position[0])
      expect(frame.target[2]).toBe(item.position[2])
    }
    expect(JSON.stringify(WORLD_LANDMARKS)).toBe(before)
  })
  it('bounds optional detail by quality without removing navigation', () => {
    expect(LANDMARK_DETAIL_COUNT).toEqual({ low: 0, medium: 3, high: 6 })
    expect(WORLD_LANDMARKS).toHaveLength(3)
  })
})

describe('intentional pointer selection and typing protection', () => {
  const start = { x: 10, y: 10, id: 2, time: 100 }
  it('accepts small short clicks including exact threshold', () => {
    expect(isLandmarkClick(start, { ...start, x: 16, time: 200 })).toBe(true)
    expect(isLandmarkClick(start, { ...start, time: 100 })).toBe(true)
  })
  it('rejects drag, long press, changed pointer, missing down and invalid clock', () => {
    for (const end of [
      { ...start, x: 17 },
      { ...start, time: 800 },
      { ...start, id: 4 },
      { ...start, time: 99 },
      { ...start, x: NaN },
    ])
      expect(isLandmarkClick(start, end)).toBe(false)
    expect(isLandmarkClick(null, start)).toBe(false)
  })
  it('blocks form controls and editable descendants via closest', () => {
    let selector = ''
    expect(
      allowsWorldMovement({
        closest: (value) => {
          selector = value
          return {}
        },
      }),
    ).toBe(false)
    for (const element of [
      'input',
      'textarea',
      'select',
      'button',
      'a',
      'contenteditable',
      'role="dialog"',
    ])
      expect(selector).toContain(element)
    expect(allowsWorldMovement({ closest: () => null })).toBe(true)
    expect(allowsWorldMovement(null)).toBe(true)
    expect(allowsWorldMovement({})).toBe(true)
  })
})
