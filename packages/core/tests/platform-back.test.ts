import { describe, expect, it } from 'vitest'
import {
  SECRET_CLEAR_MS,
  backAction,
  backNeedsConfirm,
  planClipboardWrite,
  planShare,
  type BackContext,
} from '../src/platform-back'

const base: BackContext = {
  layer: 'none',
  focusSession: false,
  pairingOrSync: false,
  unsavedChanges: false,
  historyDepth: 0,
  surface: 'root',
}

describe('Android back order (PLAT-008)', () => {
  it('closes the topmost layer before anything else (rule 1)', () => {
    expect(backAction({ ...base, layer: 'dialog', historyDepth: 3 })).toBe('dismiss-layer')
    expect(backAction({ ...base, layer: 'sheet', focusSession: true })).toBe('dismiss-layer')
    expect(backAction({ ...base, layer: 'menu' })).toBe('dismiss-layer')
  })

  it('never walks history out of a focus session (rule 2)', () => {
    expect(backAction({ ...base, focusSession: true, historyDepth: 2 })).toBe('focus-gate')
    expect(backAction({ ...base, focusSession: true, surface: 'root' })).toBe('focus-gate')
  })

  it('cancels pairing or sync behind a confirm that names what stops (rule 3)', () => {
    expect(backAction({ ...base, pairingOrSync: true, historyDepth: 1 })).toBe('cancel-confirm')
    expect(backNeedsConfirm('cancel-confirm')).toBe(true)
  })

  it('asks before discarding unsaved changes (rule 4)', () => {
    expect(backAction({ ...base, unsavedChanges: true })).toBe('discard-prompt')
    expect(backNeedsConfirm('discard-prompt')).toBe(true)
  })

  it('walks in-tab history, then app back, then the exit confirm (rule 1)', () => {
    expect(backAction({ ...base, historyDepth: 1 })).toBe('history-back')
    expect(backAction({ ...base, surface: 'inner' })).toBe('app-back')
    expect(backAction(base)).toBe('exit-confirm')
    expect(backNeedsConfirm('exit-confirm')).toBe(true)
    expect(backNeedsConfirm('history-back')).toBe(false)
    expect(backNeedsConfirm('dismiss-layer')).toBe(false)
  })
})

describe('clipboard writes (PLAT-087)', () => {
  const full = { asyncClipboard: true, richClipboard: true, webShare: true }

  it('offers a rich write only when the target takes HTML and nothing is secret', () => {
    expect(planClipboardWrite('ordinary', full).payload).toBe('rich')
    expect(planClipboardWrite('pairing-code', full).payload).toBe('plain')
    expect(planClipboardWrite('recovery-code', full).payload).toBe('plain')
  })

  it('falls back to a selection prompt without the async API', () => {
    expect(planClipboardWrite('ordinary', { ...full, asyncClipboard: false }).fallback).toBe(
      'selection-prompt',
    )
    expect(planClipboardWrite('ordinary', full).fallback).toBeNull()
  })

  it('clears secrets on a timer only where the platform allows a rewrite', () => {
    expect(planClipboardWrite('pairing-code', full).clearAfterMs).toBe(SECRET_CLEAR_MS)
    expect(planClipboardWrite('ordinary', full).clearAfterMs).toBeNull()
    expect(
      planClipboardWrite('recovery-code', { ...full, asyncClipboard: false }).clearAfterMs,
    ).toBeNull()
  })

  it('prefers the share sheet, then copy, and never a dead end', () => {
    expect(planShare(full).strategy).toBe('share-sheet')
    expect(planShare({ ...full, webShare: false }).strategy).toBe('copy')
    expect(
      planShare({ asyncClipboard: false, richClipboard: false, webShare: false }).strategy,
    ).toBe('none')
  })
})
