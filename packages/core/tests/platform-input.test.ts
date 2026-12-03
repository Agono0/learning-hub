import { describe, expect, it } from 'vitest'
import {
  CLIPBOARD_TRUNCATE_BYTES,
  browserReservedHijackAllowed,
  comboAssignable,
  compositionOutcome,
  defaultGlobalHotkey,
  deniedClipboardFallback,
  dictationDisableAllowed,
  dragOutFormat,
  dropAccepted,
  focusRingRemovable,
  hardTimeoutAllowed,
  hardwareKeyboardShortcuts,
  inputTypeFor,
  keyboardMayCoverFocusedField,
  layoutChangeDuringChord,
  marksSensitive,
  modalFocusPlan,
  nextGraphemeBoundary,
  normalizeOnSave,
  planCopy,
  primaryModifier,
  registerGlobalHotkey,
  remapShortcut,
  sanitizePlainPaste,
  searchFormsEqual,
  shortcutFires,
  tabOrder,
  truncateClipboardPayload,
  validateDrop,
} from '../src/platform-input'

describe('shortcuts', () => {
  it('uses Command on macOS and Control elsewhere (PLAT-170 rule 1)', () => {
    expect(primaryModifier('macos')).toBe('command')
    expect(primaryModifier('windows')).toBe('control')
    expect(primaryModifier('linux')).toBe('control')
    expect(primaryModifier('web')).toBe('control')
  })

  it('never binds OS-reserved or accessibility-owned combos (PLAT-557 rules 1 and 4)', () => {
    expect(comboAssignable({ osReserved: true })).toBe(false)
    expect(comboAssignable({ accessibilityOwned: true })).toBe(false)
    expect(comboAssignable({})).toBe(true)
  })

  it('never overrides text editing (PLAT-170 rule 3)', () => {
    expect(shortcutFires({ editing: false }, true)).toBe(false)
    expect(shortcutFires({ editing: true }, true)).toBe(true)
    expect(shortcutFires({ editing: false }, false)).toBe(true)
  })

  it('rejects remap conflicts naming both actions (PLAT-170 rule 5)', () => {
    const existing = { 'open-search': ['mod', 'k'] }
    expect(remapShortcut('new-item', ['mod', 'n'], existing, [])).toEqual({ ok: true })
    expect(remapShortcut('new-item', ['mod', 'k'], existing, [])).toEqual({
      ok: false,
      reason: 'conflict',
      actionA: 'new-item',
      actionB: 'open-search',
    })
    expect(remapShortcut('new-item', ['ctrl', 'alt', 'del'], {}, [['ctrl', 'alt', 'del']])).toEqual(
      {
        ok: false,
        reason: 'os-reserved',
        warning: true,
      },
    )
  })

  it('registers no global hotkey by default and errors on OS conflict (PLAT-170 rule 2)', () => {
    expect(defaultGlobalHotkey()).toBeNull()
    expect(registerGlobalHotkey(true)).toEqual({ ok: false, reason: 'os-conflict' })
    expect(registerGlobalHotkey(false)).toEqual({ ok: true })
  })

  it('cancels chords on layout change and passes desktop shortcuts to hardware keyboards', () => {
    expect(layoutChangeDuringChord()).toBe('cancel-chord')
    const desktop = [{ action: 'save' }]
    expect(hardwareKeyboardShortcuts(desktop)).toBe(desktop)
  })
})

describe('focus', () => {
  const controls = [
    { id: 'a', visualIndex: 0 },
    { id: 'b', visualIndex: 1, hidden: true },
    { id: 'c', visualIndex: 2, disabled: true },
    { id: 'd', visualIndex: 3 },
  ]

  it('orders tabs by reading order and skips hidden or disabled controls (PLAT-171 rule 1)', () => {
    expect(tabOrder(controls, false)).toEqual(['a', 'd'])
    expect(tabOrder(controls, true)).toEqual(['d', 'a'])
  })

  it('never hijacks browser-reserved shortcuts and keeps the focus ring (PLAT-171)', () => {
    expect(browserReservedHijackAllowed()).toBe(false)
    expect(focusRingRemovable()).toBe(false)
  })

  it('traps modal focus and restores the invoker (PLAT-171 rule 3)', () => {
    expect(modalFocusPlan()).toEqual({ trapInside: true, restoreToInvoker: true })
  })

  it('allows no hard timeouts alternative input cannot meet (PLAT-560 rule 2)', () => {
    expect(hardTimeoutAllowed()).toBe(false)
  })
})

describe('ime', () => {
  it('declares input types so the right keyboard opens (PLAT-172 rule 1)', () => {
    expect(inputTypeFor('pairing-code')).toBe('digits')
    expect(inputTypeFor('sign-in-email')).toBe('email')
    expect(inputTypeFor('title')).toBe('text')
    expect(inputTypeFor('password')).toBe('password')
  })

  it('survives interruptions without losing committed text (PLAT-554 rules 1 and 2)', () => {
    expect(compositionOutcome('background')).toBe('resume')
    expect(compositionOutcome('crash')).toBe('lose-in-flight-only')
    expect(compositionOutcome('ime-switch')).toBe('platform-commit-or-cancel')
  })

  it('never covers the focused field or disables dictation (PLAT-172 rules 3 and 4)', () => {
    expect(keyboardMayCoverFocusedField()).toBe(false)
    expect(dictationDisableAllowed()).toBe(false)
  })

  it('normalizes to NFC and matches precomposed with decomposed (PLAT-558 rules 2 and 3)', () => {
    const precomposed = 'é'
    const decomposed = 'é'
    expect(precomposed).not.toBe(decomposed)
    expect(normalizeOnSave(decomposed)).toBe(precomposed)
    expect(searchFormsEqual(precomposed, decomposed)).toBe(true)
  })

  it('moves the cursor by grapheme so emoji sequences stay whole (PLAT-561 rule 4)', () => {
    const text = 'a👨‍👩‍👧b👍🏽'
    let pos = nextGraphemeBoundary(text, 0, 1)
    expect(pos).toBe(1)
    pos = nextGraphemeBoundary(text, pos, 1)
    expect(pos).toBe(1 + '👨‍👩‍👧'.length)
    pos = nextGraphemeBoundary(text, pos, 1)
    expect(pos).toBe(1 + '👨‍👩‍👧'.length + 1)
    pos = nextGraphemeBoundary(text, pos, -1)
    expect(pos).toBe(1 + '👨‍👩‍👧'.length)
  })
})

describe('clipboard', () => {
  it('copies plain text unless the target accepts rich (PLAT-173 rule 1)', () => {
    expect(planCopy('code123', false, '<b>code123</b>')).toEqual({
      format: 'plain-text',
      text: 'code123',
    })
    expect(planCopy('code123', true, '<b>code123</b>')).toEqual({
      format: 'rich',
      html: '<b>code123</b>',
      text: 'code123',
    })
    expect(planCopy('code123', true)).toEqual({ format: 'plain-text', text: 'code123' })
  })

  it('marks sensitive copies and falls back on denial (PLAT-173 rules 2 and 3)', () => {
    expect(marksSensitive('recovery-code')).toBe(true)
    expect(marksSensitive('pairing-code')).toBe(true)
    expect(marksSensitive('ordinary')).toBe(false)
    expect(deniedClipboardFallback('write')).toBe('selection-prompt')
    expect(deniedClipboardFallback('read')).toBe('manual-paste')
  })

  it('sanitizes markup on plain-text paste (PLAT-173 rule 4)', () => {
    expect(sanitizePlainPaste('<p>Hello <b>world</b></p>')).toBe('Hello world')
    expect(sanitizePlainPaste('<script>alert(1)</script>safe')).toBe('safe')
    expect(sanitizePlainPaste('a &lt; b &amp; c')).toBe('a < b & c')
  })

  it('truncates oversized payloads with a notice, on a codepoint boundary (PLAT-559 rule 1)', () => {
    const small = truncateClipboardPayload('hello', 10)
    expect(small).toEqual({ text: 'hello', truncated: false })
    const big = truncateClipboardPayload('é'.repeat(100), 50)
    expect(big.truncated).toBe(true)
    expect(new TextEncoder().encode(big.text).length).toBeLessThanOrEqual(50)
    expect(() =>
      new TextDecoder('utf-8', { fatal: true }).decode(new TextEncoder().encode(big.text)),
    ).not.toThrow()
    expect(CLIPBOARD_TRUNCATE_BYTES).toBe(10 * 1024 * 1024)
  })
})

describe('drag and drop', () => {
  it('accepts drops on the desktop window and web zones only (PLAT-174 rule 1)', () => {
    expect(dropAccepted('desktop-window')).toBe(true)
    expect(dropAccepted('web-drop-zone')).toBe(true)
    expect(dropAccepted('web-elsewhere')).toBe(false)
  })

  it('rejects unsupported types and oversize before upload, naming the facts (PLAT-174)', () => {
    expect(validateDrop({ type: 'image/png', sizeBytes: 10 }, ['image/png'], 100)).toEqual({
      ok: true,
    })
    expect(validateDrop({ type: 'exe', sizeBytes: 10 }, ['image/png'], 100)).toEqual({
      ok: false,
      error: { kind: 'unsupported-type', acceptedTypes: ['image/png'] },
    })
    expect(validateDrop({ type: 'image/png', sizeBytes: 200 }, ['image/png'], 100)).toEqual({
      ok: false,
      error: { kind: 'too-large', limitBytes: 100 },
    })
  })

  it('drags out as plain text or files (PLAT-174 rule 4)', () => {
    expect(dragOutFormat({ kind: 'text' })).toBe('plain-text')
    expect(dragOutFormat({ kind: 'file' })).toBe('file')
  })
})
