import { describe, expect, it } from 'vitest'
import {
  formatHotkey,
  hotkeyFromEvent,
  hotkeyProblem,
  normalizeHotkey,
  parseHotkey,
  parseHotkeyStep,
  resolveMod,
  stepFromEvent,
  stepMatches,
} from '../src/commands/hotkeys'

const ev = (o: Partial<Parameters<typeof stepFromEvent>[0]> & { key: string }) => ({
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  ...o,
})

describe('normalizeHotkey', () => {
  it('orders modifiers and lowercases keys', () => {
    expect(normalizeHotkey('Shift+Mod+K')).toBe('mod+shift+k')
    expect(normalizeHotkey('Option+Cmd+J')).toBe('meta+alt+j')
  })
  it('keeps chords as space separated steps', () => {
    expect(normalizeHotkey('G  D')).toBe('g d')
    expect(normalizeHotkey('mod+k mod+s')).toBe('mod+k mod+s')
  })
  it('accepts named keys, aliases and function keys', () => {
    expect(normalizeHotkey('Esc')).toBe('escape')
    expect(normalizeHotkey('alt+Left')).toBe('alt+arrowleft')
    expect(normalizeHotkey('F2')).toBe('f2')
    expect(normalizeHotkey('mod+plus')).toBe('mod++')
    expect(normalizeHotkey('mod++')).toBe('mod++')
  })
  it('rejects junk', () => {
    expect(normalizeHotkey('')).toBeNull()
    expect(normalizeHotkey('mod+')).toBeNull()
    expect(normalizeHotkey('foo+k')).toBeNull()
    expect(normalizeHotkey('mod+mod+k')).toBeNull()
    expect(normalizeHotkey('mod+ctrl+k')).toBeNull()
    expect(normalizeHotkey('f25')).toBeNull()
    expect(normalizeHotkey('a b c d')).toBeNull()
  })
})

describe('parseHotkeyStep', () => {
  it('returns modifier flags', () => {
    expect(parseHotkeyStep('ctrl+alt+x')).toMatchObject({
      ctrl: true,
      alt: true,
      shift: false,
      key: 'x',
    })
  })
})

describe('formatHotkey', () => {
  it('uses glyphs on mac and words elsewhere', () => {
    expect(formatHotkey('mod+shift+k', 'mac')).toBe('⌘⇧K')
    expect(formatHotkey('mod+shift+k', 'other')).toBe('Ctrl+Shift+K')
    expect(formatHotkey('g d', 'other')).toBe('G D')
    expect(formatHotkey('alt+arrowleft', 'mac')).toBe('⌥←')
  })
  it('passes invalid input through', () => {
    expect(formatHotkey('???x', 'mac')).toBe('???x')
  })
})

describe('hotkeyProblem', () => {
  it('flags reserved browser combos on either platform', () => {
    expect(hotkeyProblem('mod+w')).toBe('reserved')
    expect(hotkeyProblem('mod+t')).toBe('reserved')
    expect(hotkeyProblem('f5')).toBe('reserved')
  })
  it('flags bare printable keys but allows chords and function keys', () => {
    expect(hotkeyProblem('j')).toBe('bare-key-in-field')
    expect(hotkeyProblem('g d')).toBeNull()
    expect(hotkeyProblem('f2')).toBeNull()
    expect(hotkeyProblem('escape')).toBeNull()
  })
  it('flags invalid and over-long input', () => {
    expect(hotkeyProblem('nope+')).toBe('invalid')
    expect(hotkeyProblem('a b c d')).toBe('too-long')
  })
  it('accepts normal bindings', () => {
    expect(hotkeyProblem('mod+o')).toBeNull()
    expect(hotkeyProblem('alt+n')).toBeNull()
  })
})

describe('events', () => {
  it('ignores bare modifier presses', () => {
    expect(stepFromEvent(ev({ key: 'Shift', shiftKey: true }))).toBeNull()
  })
  it('uses event.code so Option layouts still yield letters', () => {
    expect(stepFromEvent(ev({ key: '˜', code: 'KeyN', altKey: true }))).toMatchObject({
      alt: true,
      key: 'n',
    })
  })
  it('records mod on each platform', () => {
    expect(hotkeyFromEvent(ev({ key: 'o', code: 'KeyO', metaKey: true }), 'mac')).toBe('mod+o')
    expect(hotkeyFromEvent(ev({ key: 'o', code: 'KeyO', ctrlKey: true }), 'other')).toBe('mod+o')
    expect(hotkeyFromEvent(ev({ key: 'o', code: 'KeyO', ctrlKey: true }), 'mac')).toBe('ctrl+o')
  })
  it('drops shift for symbol keys typed with shift alone', () => {
    expect(hotkeyFromEvent(ev({ key: '?', shiftKey: true }), 'other')).toBe('?')
    expect(hotkeyFromEvent(ev({ key: '?', ctrlKey: true, shiftKey: true }), 'other')).toBe(
      'mod+shift+?',
    )
  })
  it('matches bindings after resolving mod', () => {
    const b = parseHotkey('mod+o')![0]!
    const act = stepFromEvent(ev({ key: 'o', code: 'KeyO', metaKey: true }))!
    expect(stepMatches(b, act, 'mac')).toBe(true)
    expect(stepMatches(b, act, 'other')).toBe(false)
    expect(resolveMod(b, 'other').ctrl).toBe(true)
  })
})

describe('normalizeHotkey is idempotent for every catalog default', () => {
  it('re-normalizing changes nothing and formats on both platforms', async () => {
    const { NOTES_COMMANDS } = await import('../src/commands/catalog')
    for (const d of NOTES_COMMANDS) {
      if (!d.hotkey) continue
      expect(normalizeHotkey(normalizeHotkey(d.hotkey)!)).toBe(d.hotkey)
      expect(formatHotkey(d.hotkey, 'mac').length).toBeGreaterThan(0)
      expect(formatHotkey(d.hotkey, 'other')).not.toContain('mod')
    }
  })
})

describe('regression: Ctrl and Cmd held together', () => {
  it('records literal meta+ctrl instead of an unparseable mod+ctrl', () => {
    const e = {
      key: 'a',
      code: 'KeyA',
      metaKey: true,
      ctrlKey: true,
      altKey: false,
      shiftKey: false,
    }
    expect(hotkeyFromEvent(e, 'mac')).toBe('meta+ctrl+a')
    expect(hotkeyFromEvent(e, 'other')).toBe('meta+ctrl+a')
    expect(normalizeHotkey('meta+ctrl+a')).toBe('meta+ctrl+a')
  })
})
