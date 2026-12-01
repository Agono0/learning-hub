import { describe, expect, it } from 'vitest'
import {
  DEFAULT_COLOR_SLOTS,
  DEFAULT_WIDTHS,
  MIN_PRESSURE_FLOOR,
  cleanPresetName,
  dashArray,
  defaultPresets,
  moveColorSlot,
  presetLimits,
  resolvePresets,
  toolOpacity,
  validatePreset,
  widthAtPressure,
} from '../src/ink/presets'

const good = {
  id: 'fine-blue',
  name: 'Fine blue',
  tool: 'pen',
  pattern: 'dashed',
  width: 2,
  colorSlots: ['#0000ff', '#00ff00'],
  pressure: { enabled: true, floor: 0.5 },
  sort: 2,
}

describe('default preset', () => {
  it('reproduces the six colors and three widths of the first ink pad', () => {
    const d = defaultPresets()[0]!
    expect(d.colorSlots).toEqual([...DEFAULT_COLOR_SLOTS])
    expect(d.colorSlots).toHaveLength(6)
    expect(DEFAULT_WIDTHS).toEqual([2, 4, 8])
    expect(d.width).toBe(4)
  })
  it('the highlighter is a separate translucent tool', () => {
    const h = defaultPresets().find((p) => p.tool === 'highlighter')!
    expect(toolOpacity(h.tool)).toBeLessThan(1)
    expect(toolOpacity('pen')).toBe(1)
  })
  it('resolvePresets falls back to the defaults and orders stored ones', () => {
    expect(resolvePresets([]).map((p) => p.id)).toEqual(['default', 'highlighter'])
    const a = { ...defaultPresets()[0]!, id: 'a', sort: 5 }
    const b = { ...defaultPresets()[0]!, id: 'b', sort: 1 }
    expect(resolvePresets([a, b]).map((p) => p.id)).toEqual(['b', 'a'])
  })
})

describe('validatePreset', () => {
  it('accepts a good preset and lowercases colors', () => {
    const r = validatePreset({ ...good, colorSlots: ['#0000FF'] })
    expect(r.ok && r.preset.colorSlots).toEqual(['#0000ff'])
  })
  it.each([
    [{ ...good, id: 'bad id!' }, 'bad-id'],
    [{ ...good, name: '   ' }, 'bad-name'],
    [{ ...good, name: 'x'.repeat(41) }, 'bad-name'],
    [{ ...good, tool: 'brush' }, 'bad-tool'],
    [{ ...good, pattern: 'wavy' }, 'bad-pattern'],
    [{ ...good, width: 0 }, 'bad-width'],
    [{ ...good, width: 49 }, 'bad-width'],
    [{ ...good, width: Number.NaN }, 'bad-width'],
    [{ ...good, colorSlots: [] }, 'bad-colors'],
    [{ ...good, colorSlots: ['red'] }, 'bad-colors'],
    [{ ...good, colorSlots: ['#111111', '#111111'] }, 'bad-colors'],
    [{ ...good, pressure: { enabled: 'yes', floor: 0.5 } }, 'bad-pressure'],
    [null, 'bad-id'],
  ])('refuses %#', (input, error) => {
    const r = validatePreset(input)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error).toBe(error)
  })
  it('raises a pressure floor below the minimum instead of removing the range', () => {
    const r = validatePreset({ ...good, pressure: { enabled: true, floor: 0 } })
    expect(r.ok && r.preset.pressure.floor).toBe(MIN_PRESSURE_FLOOR)
  })
  it('strips bidi overrides and control characters from the name', () => {
    expect(cleanPresetName('  Pen\u202e  one\u0007 ')).toBe('Pen one')
  })
})

describe('pressure, pattern, slots', () => {
  const p = validatePreset(good)
  const preset = p.ok ? p.preset : (null as never)
  it('scales width between the floor and the base width', () => {
    expect(widthAtPressure(preset, 0)).toBeCloseTo(1)
    expect(widthAtPressure(preset, 1)).toBeCloseTo(2)
    expect(widthAtPressure(preset, null)).toBe(2)
    expect(widthAtPressure({ ...preset, pressure: { enabled: false, floor: 0.5 } }, 0)).toBe(2)
  })
  it('flags a pressure preset as limited without a stylus, never as an error', () => {
    expect(presetLimits(preset, { pressure: false })).toEqual({ pressureLimited: true })
    expect(presetLimits(preset, { pressure: true })).toEqual({ pressureLimited: false })
  })
  it('builds a dash array per pattern', () => {
    expect(dashArray('solid', 4)).toBeNull()
    expect(dashArray('dashed', 2)).toBe('8 6')
    expect(dashArray('dotted', 2)).toBe('0.01 4')
  })
  it('moves a color slot and ignores out-of-range moves', () => {
    expect(moveColorSlot(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a'])
    expect(moveColorSlot(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b'])
    expect(moveColorSlot(['a', 'b'], 0, 5)).toEqual(['a', 'b'])
  })
})

describe('pattern in stored strokes', () => {
  it('round trips a dashed stroke and exports a dash array', async () => {
    const { encodeStroke, decodeStroke, strokesToSvg } = await import('../src/ink/index')
    const s = {
      id: 's1',
      kind: 'pen' as const,
      color: '#000000',
      width: 2,
      pattern: 'dashed' as const,
      points: [
        { x: 0, y: 0, p: 0.5, t: 0 },
        { x: 9, y: 9, p: 0.5, t: 5 },
      ],
    }
    expect(decodeStroke('s1', encodeStroke(s))?.pattern).toBe('dashed')
    expect(strokesToSvg([s], 10, 10)).toContain('stroke-dasharray="8 6"')
    expect('pa' in encodeStroke({ ...s, pattern: undefined })).toBe(false)
    expect(decodeStroke('s1', { ...encodeStroke(s), pa: 'wavy' })?.pattern).toBeUndefined()
  })
})
