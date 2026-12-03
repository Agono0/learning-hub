/**
 * @file packages/core/tests/classes.test.ts
 * @description Sorting destructive actions into classes (spec 16.55 CNF-001).
 *
 * The cases follow the rules in order: reversible gets an undo, recoverable goes to the trash,
 * permanent needs a confirmation that cannot be clicked through, an unclassified action is treated as
 * permanent, and a shortcut never skips the pattern.
 */

import { describe, expect, it } from 'vitest'
import {
  ACTION_CLASSES,
  classFor,
  hasUndo,
  needsConfirmation,
  needsTypedConfirmation,
  patternFor,
  patternForAction,
  shortcutMaySkipPattern,
} from '../src/destructive/classes'

describe('CNF-001 destructive action classes', () => {
  it('sorts the actions the app performs', () => {
    expect(classFor('tag.remove')).toBe('reversible')
    expect(classFor('note.delete')).toBe('recoverable')
    expect(classFor('account.delete')).toBe('permanent')
    expect(Object.keys(ACTION_CLASSES).length).toBeGreaterThan(5)
  })

  it('treats an action nobody classified as permanent', () => {
    expect(classFor('something.new')).toBe('permanent')
  })

  it('gives each class its pattern', () => {
    expect(patternFor('reversible')).toBe('undo_toast')
    expect(patternFor('recoverable')).toBe('trash')
    expect(patternFor('permanent')).toBe('typed_confirm')
    expect(patternForAction('page.delete')).toBe('trash')
  })

  it('asks for a confirmation only when there is no undo', () => {
    expect(needsConfirmation('tag.remove')).toBe(false)
    expect(hasUndo('tag.remove')).toBe(true)
    expect(needsConfirmation('note.delete')).toBe(true)
    expect(hasUndo('note.delete')).toBe(false)
  })

  it('reserves the typed confirmation for what cannot be undone', () => {
    expect(needsTypedConfirmation('workspace.delete')).toBe(true)
    expect(needsTypedConfirmation('note.delete')).toBe(false)
  })

  it('never lets a shortcut skip the pattern', () => {
    for (const id of Object.keys(ACTION_CLASSES)) {
      expect(shortcutMaySkipPattern(id)).toBe(false)
    }
    expect(shortcutMaySkipPattern('something.new')).toBe(false)
  })
})
