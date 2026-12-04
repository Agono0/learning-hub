import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PEN_EXTRAS,
  cleanExtras,
  emptyPenStore,
  fingerWidth,
  parsePenStore,
  penWidth,
  saveSettings,
  serializePenStore,
  settingsForDevice,
  smoothPoints,
  smoothingEpsilon,
  tiltOpacity,
} from '../src/ink/pen-settings'
import type { InkPoint } from '../src/ink'

const zig: InkPoint[] = Array.from({ length: 40 }, (_, i) => ({
  x: i,
  y: i % 2 === 0 ? 0 : 0.5,
  p: 0.5,
  t: i * 8,
}))

describe('pen settings (PEN-001, PEN-003, PEN-006, PEN-007)', () => {
  it('keeps a custom pressure curve between the presets and clamps a wild stored value', () => {
    const custom = { ...DEFAULT_PEN_EXTRAS, curve: 'custom' as const, customExponent: 1 }
    expect(penWidth(custom, 4, 0.5, 'pen')).toBeCloseTo(4 * (0.4 + 1.2 * 0.5), 5)
    expect(penWidth(custom, 4, 0.5, 'mouse')).toBe(4)
    expect(cleanExtras({ curve: 'custom', customExponent: 99 }).customExponent).toBe(2)
    expect(cleanExtras({ curve: 'bogus', hand: 'x', smoothing: { pen: 9 } })).toEqual(
      DEFAULT_PEN_EXTRAS,
    )
  })

  it('stores settings per device and survives a round trip', () => {
    let store = emptyPenStore()
    const a = { ...settingsForDevice(store, 'a'), hand: 'left' as const, curve: 'firm' as const }
    store = saveSettings(store, a)
    store = saveSettings(store, { ...settingsForDevice(store, 'b'), tilt: true })
    const again = parsePenStore(serializePenStore(store))
    expect(settingsForDevice(again, 'a')).toMatchObject({
      hand: 'left',
      curve: 'firm',
      tilt: false,
    })
    expect(settingsForDevice(again, 'b')).toMatchObject({ hand: 'right', tilt: true })
    expect(settingsForDevice(again, 'new')).toMatchObject({ hand: 'right', curve: 'normal' })
  })

  it('reads a broken blob as an empty store', () => {
    expect(parsePenStore('{nope')).toEqual(emptyPenStore())
    expect(parsePenStore(null)).toEqual(emptyPenStore())
    expect(parsePenStore('{"v":2}')).toEqual(emptyPenStore())
  })

  it('shades by tilt only when asked', () => {
    expect(tiltOpacity(DEFAULT_PEN_EXTRAS, 80)).toBe(1)
    const on = { ...DEFAULT_PEN_EXTRAS, tilt: true }
    expect(tiltOpacity(on, 0)).toBe(1)
    expect(tiltOpacity(on, 90)).toBeCloseTo(0.6, 5)
  })

  it('smooths by level and never edits the raw points', () => {
    const before = JSON.stringify(zig)
    expect(smoothingEpsilon(0)).toBe(0)
    expect(smoothPoints(zig, 0)).toHaveLength(zig.length)
    expect(smoothPoints(zig, 5).length).toBeLessThan(smoothPoints(zig, 1).length + 1)
    expect(smoothPoints(zig, 5).length).toBeLessThan(zig.length)
    expect(JSON.stringify(zig)).toBe(before)
  })

  it('keeps constant width for finger and mouse unless speed width is chosen', () => {
    expect(fingerWidth(DEFAULT_PEN_EXTRAS, 4, 1.5, 'touch')).toBe(4)
    const speed = { ...DEFAULT_PEN_EXTRAS, fingerWidth: 'speed' as const }
    expect(fingerWidth(speed, 4, 0, 'mouse')).toBeGreaterThan(fingerWidth(speed, 4, 2, 'mouse'))
    expect(fingerWidth(speed, 4, 1, 'pen')).toBe(4)
  })
})
