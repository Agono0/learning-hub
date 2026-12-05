/**
 * Keyboard shortcuts core (S3-35): combo normalization, override conflicts,
 * event resolution (incl. the `?`/shift+/ duality), and the effective map.
 */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SHORTCUTS,
  comboFromEvent,
  detectConflicts,
  effectiveShortcuts,
  normalizeCombo,
  resolveShortcut,
  shortcutOverridesSchema,
} from '../src/tasks/shortcuts'

describe('normalizeCombo', () => {
  it('canonicalizes modifiers into ctrl→alt→shift order, lowercase', () => {
    expect(normalizeCombo('Shift+Ctrl+J')).toBe('ctrl+shift+j')
    expect(normalizeCombo(' alt + k ')).toBe('alt+k')
  })

  it('rejects unknown modifiers and junk finals', () => {
    expect(normalizeCombo('meta+j')).toBeNull()
    expect(normalizeCombo('')).toBeNull()
    expect(normalizeCombo('ctrl+shift+notakey!!')).toBeNull()
  })

  it('accepts symbol finals like ?', () => {
    expect(normalizeCombo('?')).toBe('?')
    expect(normalizeCombo('shift+?')).toBe('shift+?')
  })
})

describe('effectiveShortcuts', () => {
  it('defaults mirror the shipped S3-73 behavior', () => {
    const map = effectiveShortcuts({})
    expect(map['task.cursor-down']).toBe('j')
    expect(map['task.cursor-up']).toBe('k')
    expect(map['task.select']).toBe('x')
    expect(map['app.cheat-sheet']).toBe('?')
  })

  it('applies valid overrides and keeps defaults for invalid ones', () => {
    const map = effectiveShortcuts({ 'task.cursor-down': 'ctrl+j', 'task.select': 'meta+x' })
    expect(map['task.cursor-down']).toBe('ctrl+j')
    expect(map['task.select']).toBe('x') // meta isn't in the grammar → default
  })

  it('every default binding id is unique', () => {
    const ids = DEFAULT_SHORTCUTS.map((b) => b.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('detectConflicts', () => {
  it('flags two bindings on the same combo', () => {
    const conflicts = detectConflicts({ 'task.cursor-down': 'k' })
    expect(conflicts).toEqual(['task.cursor-down', 'task.cursor-up'])
  })

  it('no conflicts in the shipped defaults', () => {
    expect(detectConflicts({})).toEqual([])
  })
})

describe('resolveShortcut', () => {
  it('resolves plain key events against the map', () => {
    const map = effectiveShortcuts({})
    expect(resolveShortcut({ key: 'j', ctrlKey: false, shiftKey: false, altKey: false }, map)).toBe(
      'task.cursor-down',
    )
    expect(resolveShortcut({ key: 'x', ctrlKey: false, shiftKey: false, altKey: false }, map)).toBe(
      'task.select',
    )
  })

  it('resolves the ? cheat sheet from both shapes', () => {
    const map = effectiveShortcuts({})
    expect(resolveShortcut({ key: '?', ctrlKey: false, shiftKey: true, altKey: false }, map)).toBe(
      'app.cheat-sheet',
    )
    expect(resolveShortcut({ key: '/', ctrlKey: false, shiftKey: true, altKey: false }, map)).toBe(
      'app.cheat-sheet',
    )
  })

  it('honors overrides', () => {
    const map = effectiveShortcuts({ 'task.cursor-down': 'ctrl+alt+j' })
    expect(resolveShortcut({ key: 'j', ctrlKey: true, shiftKey: false, altKey: true }, map)).toBe(
      'task.cursor-down',
    )
    // Plain `j` no longer answers to the task list. It still answers to the reader's own surface
    // (spec 18/07 RAX-001 rule 3), which is why the assertion is about the task binding, not null.
    expect(
      resolveShortcut({ key: 'j', ctrlKey: false, shiftKey: false, altKey: false }, map),
    ).not.toBe('task.cursor-down')
  })

  it('schema rejects non-record overrides at the boundary', () => {
    expect(shortcutOverridesSchema.safeParse('j').success).toBe(false)
    expect(shortcutOverridesSchema.safeParse({ 'task.cursor-down': 5 }).success).toBe(false)
  })

  it('comboFromEvent drops unmatchable keys', () => {
    expect(comboFromEvent({ key: 'Dead', ctrlKey: false, shiftKey: false, altKey: false })).toBe(
      null,
    )
    expect(comboFromEvent({ key: 'F5', ctrlKey: false, shiftKey: false, altKey: false })).toBe('f5')
  })
})

const ev = (
  key: string,
  o: Partial<{ code: string; ctrlKey: boolean; shiftKey: boolean }> = {},
) => ({
  key,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  ...o,
})

describe('combo grammar (L8 hardening, spec 16/115 SCQ-001)', () => {
  it('accepts named keys with modifiers, including the shipped shift+enter default', () => {
    expect(normalizeCombo('shift+enter')).toBe('shift+enter')
    expect(normalizeCombo('Ctrl+F1')).toBe('ctrl+f1')
    expect(normalizeCombo('shift+tab')).toBe('shift+tab')
    expect(normalizeCombo('ctrl+plus')).toBe('ctrl+plus')
  })

  it('every default combo normalizes to itself', () => {
    for (const b of DEFAULT_SHORTCUTS) expect(normalizeCombo(b.defaultCombo)).toBe(b.defaultCombo)
  })

  it('refuses a lone modifier, in any spelling', () => {
    for (const raw of ['ctrl', 'ctrl+', 'ctrl++', 'ctrl+ ', 'shift+alt']) {
      expect(normalizeCombo(raw)).toBeNull()
    }
  })

  it('refuses unknown multi-character keys without a modifier', () => {
    expect(normalizeCombo('foo')).toBeNull()
    expect(normalizeCombo('enter')).toBe('enter')
  })

  it('keeps the override length limits (empty now allowed, 41 chars refused)', () => {
    expect(shortcutOverridesSchema.safeParse({ a: '' }).success).toBe(true)
    expect(shortcutOverridesSchema.safeParse({ a: 'x'.repeat(41) }).success).toBe(false)
    expect(shortcutOverridesSchema.safeParse({ ['k'.repeat(81)]: 'x' }).success).toBe(false)
  })
})

describe('event to combo (L8 hardening, spec 16/115 SCQ-002)', () => {
  it('matches a letter by physical key on a non Latin layout', () => {
    expect(comboFromEvent(ev('\u062c', { code: 'KeyJ' }))).toBe('j')
    expect(resolveShortcut(ev('\u062c', { code: 'KeyJ' }), {})).toBe('task.cursor-down')
  })

  it('without a code, an Arabic letter still matches nothing', () => {
    expect(comboFromEvent(ev('\u062c'))).toBeNull()
  })

  it('space and shift+digit are matchable', () => {
    expect(comboFromEvent(ev(' '))).toBe('space')
    expect(comboFromEvent(ev('!', { code: 'Digit1', shiftKey: true }))).toBe('shift+1')
    expect(normalizeCombo('shift+1')).toBe('shift+1')
  })

  it('a held modifier alone and unknown key names are not combos', () => {
    expect(comboFromEvent(ev('Shift', { shiftKey: true }))).toBeNull()
    expect(comboFromEvent(ev('Unidentified'))).toBeNull()
    expect(comboFromEvent(ev(''))).toBeNull()
  })

  it('the plus sign resolves as plus', () => {
    expect(comboFromEvent(ev('+', { ctrlKey: true }))).toBe('ctrl+plus')
  })
})

describe('overrides and conflicts (L8 hardening, spec 16/115 SCQ-003)', () => {
  it('an empty override unassigns the binding and the key does nothing', () => {
    const map = effectiveShortcuts({ 'task.select': '' })
    expect(map['task.select']).toBe('')
    expect(resolveShortcut(ev('x'), { 'task.select': '' })).toBeNull()
  })

  it('unassigned bindings never conflict', () => {
    expect(detectConflicts({ 'task.select': '', 'task.open': '' })).toEqual([])
  })

  it('a task-list binding and a global binding on one key conflict', () => {
    expect(detectConflicts({ 'app.cancel': 'enter' })).toEqual(['task.open', 'app.cancel'])
  })

  it('conflicts are case blind and list both ids', () => {
    expect(detectConflicts({ 'task.cursor-down': 'K' })).toEqual([
      'task.cursor-down',
      'task.cursor-up',
    ])
  })

  it('unknown ids are ignored and an invalid override keeps the default', () => {
    expect(Object.keys(effectiveShortcuts({ nope: 'q' })).length).toBe(DEFAULT_SHORTCUTS.length)
    expect(effectiveShortcuts({ 'task.cursor-down': 'meta+j' })['task.cursor-down']).toBe('j')
  })
})

describe('the reader surface (spec 18/07 RAX-001)', () => {
  it('registers the reader defaults and keeps them off the task list', () => {
    const reader = DEFAULT_SHORTCUTS.filter((b) => b.surface === 'reader')
    expect(reader.map((b) => b.defaultCombo).sort()).toEqual(
      ['[', ']', 'end', 'g', 'home', 'j', 'k', 'n', 'p', 'shift+space', 'space'].sort(),
    )
    for (const binding of reader)
      expect(normalizeCombo(binding.defaultCombo)).toBe(binding.defaultCombo)
  })

  it('accepts the square brackets as final keys', () => {
    expect(normalizeCombo('[')).toBe('[')
    expect(normalizeCombo(']')).toBe(']')
    expect(normalizeCombo('shift+]')).toBe('shift+]')
  })

  it('checks conflicts per surface, so j on the reader is not a clash with the task list', () => {
    // `j` is the task list's cursor and the reader's line: two surfaces, no clash.
    expect(detectConflicts({})).toEqual([])
    // The same combo twice inside the reader surface is a clash.
    expect(detectConflicts({ 'reader.line-up': 'j' }).sort()).toEqual([
      'reader.line-down',
      'reader.line-up',
    ])
  })

  it('overriding j on the reader leaves the task list alone', () => {
    const map = effectiveShortcuts({ 'reader.line-down': 'ctrl+j' })
    expect(map['task.cursor-down']).toBe('j')
    expect(map['reader.line-down']).toBe('ctrl+j')
  })
})
