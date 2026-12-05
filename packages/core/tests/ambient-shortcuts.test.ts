import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SHORTCUTS,
  RESERVED_COMBINATIONS,
  firstVisitHint,
  helpSheet,
  isReserved,
  normalizeCombo,
  rebind,
  shortcutActive,
} from '../src/ambient/shortcuts'
import type { BindingMap } from '../src/ambient/shortcuts'

const bindings: BindingMap = { ...DEFAULT_SHORTCUTS }

describe('focus mode shortcuts (AMB-701)', () => {
  it('binds the documented key set', () => {
    expect(DEFAULT_SHORTCUTS[' ']).toBe('pause')
    expect(DEFAULT_SHORTCUTS.m).toBe('mute')
    expect(DEFAULT_SHORTCUTS.f).toBe('fullscreen')
    expect(DEFAULT_SHORTCUTS.n).toBe('next-block')
    expect(DEFAULT_SHORTCUTS.s).toBe('skip-break')
    expect(DEFAULT_SHORTCUTS['?']).toBe('help')
    expect(DEFAULT_SHORTCUTS.Escape).toBe('exit-fullscreen')
  })

  it('refuses a reserved browser combination', () => {
    expect(RESERVED_COMBINATIONS).toContain('ctrl+w')
    expect(isReserved('Ctrl+W')).toBe(true)
    expect(isReserved('Ctrl+Shift+W')).toBe(true)
    expect(isReserved('m')).toBe(false)
    expect(rebind(bindings, 'ctrl+t', 'mute')).toEqual({
      ok: false,
      reason: 'reserved',
      combo: 'ctrl+t',
    })
  })

  it('rejects a duplicate rebind and names the action it clashes with', () => {
    const result = rebind(bindings, 'n', 'mute')
    expect(result).toEqual({ ok: false, reason: 'duplicate', combo: 'n', action: 'next-block' })
  })

  it('moves an action to a new key', () => {
    const result = rebind(bindings, 'p', 'mute')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.bindings.p).toBe('mute')
    expect(Object.values(result.bindings)).not.toContain(undefined)
    expect(Object.keys(result.bindings)).not.toContain('m')
  })

  it('does nothing in a text field except Escape', () => {
    expect(shortcutActive('m', false)).toBe(true)
    expect(shortcutActive('m', true)).toBe(false)
    expect(shortcutActive('Escape', true)).toBe(true)
  })

  it('lists every binding in the help sheet, grouped', () => {
    const sheet = helpSheet(bindings)
    expect(sheet.openKey).toBe('?')
    expect(sheet.rows).toHaveLength(Object.keys(bindings).length)
    expect(sheet.rows.map((r) => r.area)).toContain('audio')
    expect(normalizeCombo(' Shift + Ctrl + W ')).toBe('ctrl+shift+w')
  })

  it('shows the first visit hint once', () => {
    expect(firstVisitHint(false)).toEqual({ show: true, key: 'ambient.shortcuts.hint' })
    expect(firstVisitHint(true).show).toBe(false)
  })
})
