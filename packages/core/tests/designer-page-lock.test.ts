import { describe, expect, it } from 'vitest'
import { allowsAction, isPageLocked, lockPatch, lockedKeyDecision } from '../src/pages/page-lock'

describe('page lock (DSG-13800)', () => {
  it('reads only the page own flag', () => {
    expect(isPageLocked({ locked: true })).toBe(true)
    expect(isPageLocked({ locked: false })).toBe(false)
  })

  it('allows reading, selecting, copying and printing on a locked page', () => {
    for (const a of ['scroll', 'read', 'select', 'copy', 'print'] as const) {
      expect(allowsAction(true, a)).toBe(true)
    }
  })

  it('blocks typing, deleting, moving and editing on a locked page only', () => {
    for (const a of ['type', 'delete', 'move', 'edit'] as const) {
      expect(allowsAction(true, a)).toBe(false)
      expect(allowsAction(false, a)).toBe(true)
    }
  })

  it('toggles from one entry with no password', () => {
    expect(lockPatch(false)).toEqual({ locked: true })
    expect(lockPatch(true)).toEqual({ locked: false })
  })
})

describe('keys on a locked page (DSG-13801)', () => {
  it('swallows typing, delete and a move chord without a message', () => {
    expect(lockedKeyDecision(true, { key: 'a' })).toBe('ignore')
    expect(lockedKeyDecision(true, { key: 'Backspace' })).toBe('ignore')
    expect(lockedKeyDecision(true, { key: 'Delete' })).toBe('ignore')
    expect(lockedKeyDecision(true, { key: 'Enter' })).toBe('ignore')
    expect(lockedKeyDecision(true, { key: 'ArrowUp', altKey: true })).toBe('ignore')
  })

  it('keeps selection, copy, select-all and navigation working', () => {
    expect(lockedKeyDecision(true, { key: 'c', ctrlKey: true })).toBe('pass')
    expect(lockedKeyDecision(true, { key: 'a', metaKey: true })).toBe('pass')
    expect(lockedKeyDecision(true, { key: 'ArrowDown' })).toBe('pass')
    expect(lockedKeyDecision(true, { key: 'Tab' })).toBe('pass')
    expect(lockedKeyDecision(true, { key: 'Escape' })).toBe('pass')
  })

  it('passes everything on an unlocked page', () => {
    expect(lockedKeyDecision(false, { key: 'Backspace' })).toBe('pass')
  })
})
