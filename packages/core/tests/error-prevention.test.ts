/**
 * @file packages/core/tests/error-prevention.test.ts
 * @description What protects a destructive action (BRL-005).
 *
 * The cases read the table rather than restating it: a row is checked for the protection it claims,
 * an action nobody registered is treated as the strictest case, and the audit catches a row that was
 * added without thinking about reversibility.
 */

import { describe, expect, it } from 'vitest'
import {
  auditProtections,
  bulkNeedsCount,
  DESTRUCTIVE_ACTIONS,
  destructiveAction,
  goesToTrash,
  isReversible,
  needsTypedConfirmation,
  protectionFor,
  UNDO_TOAST_SECONDS,
  undoOffered,
  warnsOnSync,
} from '../src/a11y/error-prevention'

describe('a delete goes to the trash and can be taken back (rule 1)', () => {
  it('sends a page and a row to the trash', () => {
    expect(goesToTrash('page.delete')).toBe(true)
    expect(goesToTrash('database.row.delete')).toBe(true)
    expect(isReversible('page.delete')).toBe(true)
  })

  it('does not pretend a permanent delete is reversible', () => {
    expect(isReversible('trash.empty')).toBe(false)
    expect(goesToTrash('trash.empty')).toBe(false)
  })
})

describe('an irreversible action needs more than one tap (rule 2)', () => {
  it('asks for a typed confirmation on the actions that cannot be undone', () => {
    expect(needsTypedConfirmation('trash.empty')).toBe(true)
    expect(needsTypedConfirmation('deck.delete')).toBe(true)
    expect(needsTypedConfirmation('database.property.delete')).toBe(true)
  })

  it('asks for a hold on a touch surface where typing is not the gesture', () => {
    expect(protectionFor('account.delete')).toBe('hold')
    expect(needsTypedConfirmation('account.delete')).toBe(true)
  })

  it('accepts a single confirmation for an action that is recoverable elsewhere', () => {
    expect(needsTypedConfirmation('share.revoke')).toBe(false)
    expect(protectionFor('share.revoke')).toBe('confirm')
  })

  it('treats an action nobody registered as the strictest case', () => {
    expect(protectionFor('something.new')).toBe('typed')
    expect(needsTypedConfirmation('something.new')).toBe(true)
    expect(destructiveAction('something.new')).toBeNull()
  })
})

describe('a bulk action says how many (rule 3)', () => {
  it('needs a count from two items up', () => {
    expect(bulkNeedsCount(0)).toBe(false)
    expect(bulkNeedsCount(1)).toBe(false)
    expect(bulkNeedsCount(2)).toBe(true)
    expect(bulkNeedsCount(1200)).toBe(true)
  })

  it('does not ask for a count it cannot show', () => {
    expect(bulkNeedsCount(Number.NaN)).toBe(false)
    expect(bulkNeedsCount(Number.POSITIVE_INFINITY)).toBe(false)
  })
})

describe('an undo stays reachable for ten seconds (rule 4)', () => {
  it('is ten seconds, the same window the note editor already uses', () => {
    expect(UNDO_TOAST_SECONDS).toBe(10)
  })

  it('is offered exactly for the actions that can be taken back', () => {
    for (const action of DESTRUCTIVE_ACTIONS) {
      expect(undoOffered(action.id)).toBe(action.reversible)
    }
  })
})

describe('a delete that reaches another device warns once (rule 5)', () => {
  it('warns for a page and a row, and not for a local block', () => {
    expect(warnsOnSync('page.delete')).toBe(true)
    expect(warnsOnSync('database.row.delete')).toBe(true)
    expect(warnsOnSync('block.delete')).toBe(false)
  })

  it('warns for an action it does not know, because silence is the wrong default', () => {
    expect(warnsOnSync('something.new')).toBe(true)
  })
})

describe('the table is the list of destructive actions (rule 6)', () => {
  it('audits clean', () => {
    expect(auditProtections()).toEqual([])
  })

  it('covers the actions the app actually ships', () => {
    const ids = DESTRUCTIVE_ACTIONS.map((action) => action.id)
    expect(ids).toContain('page.delete')
    expect(ids).toContain('deck.delete')
    expect(ids).toContain('account.delete')
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('carries no English in the table, only catalog keys', () => {
    for (const action of DESTRUCTIVE_ACTIONS) {
      expect(action.labelKey).toMatch(/^[a-z][A-Za-z0-9.]*\.[A-Za-z0-9.]+$/)
    }
  })
})
