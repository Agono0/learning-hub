/**
 * The restore policy on its own (#3811, REL-1906): the window, the anonymised refusal, and the
 * refusal for a page someone else wrote.
 *
 * These are the decisions the store cannot make for itself. The db tests prove the store scopes its
 * reads to the requester; this file proves what the policy does with the rows and refs it is handed,
 * including the two refusals that must be named rather than folded into "not found".
 */
import { describe, expect, it } from 'vitest'

import {
  CONTENT_RESTORE_WINDOW_DAYS,
  isAnonymisedRef,
  planContentRestore,
  type DeletedContentRow,
} from '../src/deletion/restore-window'

const DAY = 24 * 60 * 60 * 1000
const NOW = Date.parse('2026-12-07T10:00:00.000Z')

const row = (id: string, deletedAgoMs: number, ownerRef: string | null = 'principal-owner') =>
  ({ id, title: `Page ${id}`, deletedAt: NOW - deletedAgoMs, ownerRef }) as DeletedContentRow

describe('the window', () => {
  it('restores inside it and refuses outside it, with the reason named', () => {
    const plan = planContentRestore({
      rows: [row('inside', 29 * DAY), row('outside', 31 * DAY)],
      now: NOW,
    })
    expect(plan.restore.map((r) => r.id)).toEqual(['inside'])
    expect(plan.notRestored).toEqual([
      { id: 'outside', title: 'Page outside', reason: 'older-than-window' },
    ])
  })

  it('counts the last day as inside the window', () => {
    const plan = planContentRestore({ rows: [row('edge', 30 * DAY)], now: NOW })
    expect(plan.restore.map((r) => r.id)).toEqual(['edge'])
  })
})

describe('the refusals that are named', () => {
  it('refuses an anonymised row even inside the window', () => {
    const plan = planContentRestore({
      rows: [row('anon', 1 * DAY, 'anon-0123456789abcdef')],
      now: NOW,
    })
    expect(plan.restore).toEqual([])
    expect(plan.notRestored).toEqual([{ id: 'anon', title: 'Page anon', reason: 'anonymised' }])
  })

  it('refuses a page someone else wrote, and carries no title for it', () => {
    const plan = planContentRestore({
      rows: [row('mine', 1 * DAY)],
      requestedIds: ['mine', 'theirs'],
      others: [{ id: 'theirs', ownerRef: 'principal-member' }],
      now: NOW,
    })
    expect(plan.restore.map((r) => r.id)).toEqual(['mine'])
    expect(plan.notRestored).toEqual([{ id: 'theirs', title: '', reason: 'not-yours' }])
  })

  it('names an anonymised id as anonymised rather than as someone else’s', () => {
    const plan = planContentRestore({
      rows: [],
      requestedIds: ['anon'],
      others: [{ id: 'anon', ownerRef: 'anon-0123456789abcdef' }],
      now: NOW,
    })
    expect(plan.notRestored).toEqual([{ id: 'anon', title: '', reason: 'anonymised' }])
  })

  it('still says not found for an id that is in no list', () => {
    const plan = planContentRestore({
      rows: [row('mine', 1 * DAY)],
      requestedIds: ['ghost'],
      others: [{ id: 'theirs', ownerRef: 'principal-member' }],
      now: NOW,
    })
    expect(plan.notRestored).toEqual([{ id: 'ghost', title: '', reason: 'not-found' }])
  })

  it('reads an anonymised ref by its prefix and nothing else', () => {
    expect(isAnonymisedRef('anon-0123456789abcdef')).toBe(true)
    expect(isAnonymisedRef('principal-owner')).toBe(false)
    expect(isAnonymisedRef(null)).toBe(false)
    expect(CONTENT_RESTORE_WINDOW_DAYS).toBe(30)
  })
})
