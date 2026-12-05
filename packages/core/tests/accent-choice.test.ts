/**
 * Accent colour choice (THM-003).
 *
 * Rule 1 is that every preset passes on both light and dark themes; rule 2 is
 * that a custom value is validated live and a failing one is refused with its
 * ratio. Both are plain function calls here.
 */
import { describe, expect, it } from 'vitest'
import {
  ACCENT_EXCLUDED,
  ACCENT_MIN_RATIO,
  ACCENT_PRESETS,
  ACCENT_PROPERTY,
  ACCENT_SURFACES,
  accentPreset,
  accentPropertyValue,
  checkAccent,
  checkPresets,
  normalizeAccent,
} from '../src/settings/accent-choice'

describe('the presets', () => {
  it('are the app steps, not a second list', () => {
    expect(ACCENT_PRESETS.map((p) => p.id)).toEqual(['indigo', 'teal', 'amber', 'rose'])
    for (const preset of ACCENT_PRESETS) {
      expect(preset.value).toMatch(/^#[0-9a-f]{6}$/i)
      expect(preset.labelKey).toBe(`settings.appearance.accent.option.${preset.id}`)
    }
  })

  it('all clear the floor on both surfaces (rule 1)', () => {
    for (const preset of checkPresets()) {
      expect(preset.passes, `${preset.id} ${preset.light}/${preset.dark}`).toBe(true)
      expect(preset.worst).toBeGreaterThanOrEqual(ACCENT_MIN_RATIO)
    }
  })

  it('are held to the non-text floor, which is the one that applies to them', () => {
    // Measured, not assumed: at a 4.5 floor the app's own default would fail on
    // the dark surface, so 3:1 is the standard this setting can honestly hold.
    const indigo = checkAccent('#4f46e5')
    expect(indigo.light).toBeCloseTo(5.97, 1)
    expect(indigo.dark).toBeCloseTo(3.13, 1)
    expect(checkAccent('#4f46e5', 4.5).passes).toBe(false)
    expect(ACCENT_MIN_RATIO).toBe(3)
  })

  it('leave out a shipped step that does not read on the dark surface', () => {
    // slate is one of the app's own steps; measured 2.60:1 on #090a16.
    expect(ACCENT_EXCLUDED.map((e) => e.id)).toEqual(['slate'])
    const slate = ACCENT_EXCLUDED[0]
    expect(slate.dark).toBeCloseTo(2.6, 1)
    expect(slate.passes).toBe(false)
    expect(accentPreset('slate')).toBeNull()
  })

  it('resolves by id, and an unknown id is not a preset', () => {
    expect(accentPreset('teal')?.value).toBe('#0f766e')
    expect(accentPreset('chartreuse')).toBeNull()
    expect(accentPreset(null)).toBeNull()
  })
})

describe('a custom value (rule 2)', () => {
  it('is measured against both surfaces and keeps the lower one', () => {
    const check = checkAccent('#4f46e5')
    expect(check.value).toBe('#4f46e5')
    expect(check.light).toBeGreaterThan(0)
    expect(check.dark).toBeGreaterThan(0)
    expect(check.worst).toBe(Math.min(check.light, check.dark))
  })

  it('refuses a value that fails on either surface, and says by how much', () => {
    const pale = checkAccent('#eeeeee')
    expect(pale.passes).toBe(false)
    expect(pale.worst).toBeLessThan(ACCENT_MIN_RATIO)
    expect(pale.worst).toBeGreaterThan(0)
    expect(pale.required).toBe(ACCENT_MIN_RATIO)
    // The floor is the non-text one: 3:1, per SC 1.4.11 and ACC-022 rule 2.
    expect(pale.required).toBe(3)
  })

  it('treats anything that is not a colour as a failure, not as a pass', () => {
    for (const bad of ['', 'red', '#ff', '#gggggg', null, 42]) {
      const check = checkAccent(bad)
      expect(check.passes, String(bad)).toBe(false)
      expect(check.value).toBeNull()
    }
  })

  it('normalises case and a missing hash', () => {
    expect(normalizeAccent('4F46E5')).toBe('#4f46e5')
    expect(normalizeAccent('#4f46e5')).toBe('#4f46e5')
  })
})

describe('what reaches the page', () => {
  it('writes exactly one property, the interactive accent (rule 3)', () => {
    expect(ACCENT_PROPERTY).toBe('--color-hub-accent')
  })

  it('gives a value for a preset or a passing colour, and nothing otherwise', () => {
    expect(accentPropertyValue('teal')).toBe('#0f766e')
    expect(accentPropertyValue('#4f46e5')).toBe('#4f46e5')
    expect(accentPropertyValue('#eeeeee')).toBeNull()
    expect(accentPropertyValue('nonsense')).toBeNull()
    expect(accentPropertyValue(undefined)).toBeNull()
  })

  it('checks against the lightest and darkest surfaces the app ships', () => {
    expect(ACCENT_SURFACES.light).toBe('#faf9f5')
    expect(ACCENT_SURFACES.dark).toBe('#090a16')
  })
})
