import { describe, expect, it } from 'vitest'
import {
  SHORTCUT_OVERRIDES_SYNC,
  bindingKey,
  bindingLabel,
  buildShortcutMap,
  currentBinding,
  findConflicts,
  isReservedBinding,
  rebind,
  resetBindings,
  sanitizeOverrides,
  type ShortcutDef,
} from '../src/settings/shortcut-bindings'

const REGISTRY: ShortcutDef[] = [
  {
    action: 'search',
    scope: 'global',
    labelKey: 'kbd.search',
    default: { code: 'KeyK', ctrl: true },
  },
  {
    action: 'help',
    scope: 'global',
    labelKey: 'kbd.help',
    default: { code: 'Slash', shift: true },
  },
  { action: 'review.again', scope: 'review', labelKey: 'kbd.again', default: { code: 'Digit1' } },
  { action: 'review.good', scope: 'review', labelKey: 'kbd.good', default: { code: 'Digit3' } },
  { action: 'exam.flag', scope: 'exam', labelKey: 'kbd.flag', default: { code: 'KeyF' } },
  {
    action: 'editor.bold',
    scope: 'editor',
    labelKey: 'kbd.bold',
    default: { code: 'KeyB', ctrl: true },
  },
]

describe('keyboard shortcut map (KBD-001)', () => {
  it('every registered shortcut appears once, grouped by screen', () => {
    const map = buildShortcutMap(REGISTRY, {}, 'other')
    const all = Object.values(map).flat()
    expect(all.map((r) => r.action).sort()).toEqual(REGISTRY.map((d) => d.action).sort())
    expect(map.review.map((r) => r.action)).toEqual(['review.again', 'review.good'])
    expect(map.exam).toHaveLength(1)
  })

  it('shows the platform modifier names', () => {
    expect(bindingLabel({ code: 'KeyK', ctrl: true }, 'other')).toBe('Ctrl+K')
    expect(bindingLabel({ code: 'KeyK', meta: true, shift: true }, 'mac')).toBe('⇧⌘K')
    expect(bindingLabel({ code: 'Digit1' }, 'other')).toBe('1')
    expect(bindingLabel({ code: 'Escape' }, 'other')).toBe('Esc')
    expect(bindingLabel({ code: 'KeyB', ctrl: true, alt: true }, 'other')).toBe('Ctrl+Alt+B')
  })

  it('keeps glyphs left to right and marks changed rows', () => {
    const rebound = rebind(REGISTRY, {}, 'exam.flag', { code: 'KeyG' })
    expect(rebound.ok).toBe(true)
    const map = buildShortcutMap(REGISTRY, rebound.ok ? rebound.overrides : {}, 'other')
    expect(map.exam[0]).toMatchObject({ label: 'G', changed: true, dir: 'ltr' })
    expect(map.review[0]).toMatchObject({ changed: false, dir: 'ltr' })
  })

  it('the shipped registry has no conflicts', () => {
    expect(findConflicts(REGISTRY)).toEqual([])
  })
})

describe('custom shortcuts (KBD-002)', () => {
  it('refuses a chord used in the same scope and names the action', () => {
    expect(rebind(REGISTRY, {}, 'review.good', { code: 'Digit1' })).toEqual({
      ok: false,
      reason: 'conflict',
      conflictsWith: 'review.again',
    })
  })

  it('allows the same chord in a different scope', () => {
    expect(rebind(REGISTRY, {}, 'exam.flag', { code: 'Digit1' }).ok).toBe(true)
  })

  it('a global action collides with a scoped one', () => {
    expect(rebind(REGISTRY, {}, 'search', { code: 'KeyB', ctrl: true })).toEqual({
      ok: false,
      reason: 'conflict',
      conflictsWith: 'editor.bold',
    })
    expect(rebind(REGISTRY, {}, 'review.good', { code: 'KeyK', ctrl: true })).toMatchObject({
      reason: 'conflict',
      conflictsWith: 'search',
    })
  })

  it('checks against the current bindings, not only the defaults', () => {
    const first = rebind(REGISTRY, {}, 'review.again', { code: 'Digit9' })
    const overrides = first.ok ? first.overrides : {}
    expect(rebind(REGISTRY, overrides, 'review.good', { code: 'Digit9' })).toMatchObject({
      reason: 'conflict',
    })
    expect(rebind(REGISTRY, overrides, 'review.good', { code: 'Digit1' }).ok).toBe(true)
  })

  it('rebinding an action to its own chord is fine', () => {
    expect(rebind(REGISTRY, {}, 'review.again', { code: 'Digit1' }).ok).toBe(true)
  })

  it('refuses reserved system and browser chords', () => {
    for (const binding of [
      { code: 'KeyW', ctrl: true },
      { code: 'F5' },
      { code: 'F4', alt: true },
      { code: 'KeyQ', meta: true },
    ]) {
      expect(isReservedBinding(binding)).toBe(true)
      expect(rebind(REGISTRY, {}, 'exam.flag', binding)).toEqual({ ok: false, reason: 'reserved' })
    }
    expect(isReservedBinding({ code: 'KeyW' })).toBe(false)
  })

  it('refuses an unknown action', () => {
    expect(rebind(REGISTRY, {}, 'nope', { code: 'KeyZ' })).toEqual({
      ok: false,
      reason: 'unknown-action',
    })
  })

  it('spells one chord one way', () => {
    expect(bindingKey({ code: 'KeyK', shift: true, ctrl: true })).toBe('Ctrl+Shift+KeyK')
    expect(bindingKey({ code: 'KeyK', ctrl: true, shift: false })).toBe('Ctrl+KeyK')
  })

  it('resets one scope or everything', () => {
    let overrides = {}
    for (const [action, code] of [
      ['review.again', 'Digit7'],
      ['review.good', 'Digit8'],
      ['exam.flag', 'KeyG'],
    ] as const) {
      const r = rebind(REGISTRY, overrides, action, { code })
      if (r.ok) overrides = r.overrides
    }
    expect(Object.keys(resetBindings(REGISTRY, overrides, 'review'))).toEqual(['exam.flag'])
    expect(resetBindings(REGISTRY, overrides)).toEqual({})
    expect(currentBinding(REGISTRY[2]!, resetBindings(REGISTRY, overrides))).toEqual({
      code: 'Digit1',
    })
  })

  it('bindings stay on the device', () => {
    expect(SHORTCUT_OVERRIDES_SYNC).toBe('device-local')
  })

  it('cleans stored changes before use', () => {
    const cleaned = sanitizeOverrides(REGISTRY, {
      'review.again': { code: 'Digit9' },
      gone: { code: 'KeyZ' },
      'review.good': { code: 'Digit9' },
      'exam.flag': { code: 'KeyW', ctrl: true },
      'editor.bold': 'nope',
      search: { code: '' },
    })
    expect(cleaned).toEqual({ 'review.again': { code: 'Digit9' } })
    expect(sanitizeOverrides(REGISTRY, null)).toEqual({})
    expect(sanitizeOverrides(REGISTRY, 5)).toEqual({})
  })

  it('finds collisions when a registry is built badly', () => {
    const bad: ShortcutDef[] = [
      ...REGISTRY,
      { action: 'dup', scope: 'review', labelKey: 'kbd.dup', default: { code: 'Digit1' } },
    ]
    expect(findConflicts(bad)).toEqual([['review.again', 'dup']])
  })
})
