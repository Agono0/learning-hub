/**
 * A row assertion compares the row's own actor column, not the caller's claim about who they are.
 *
 * The helper is the one `/api/tasks/import/[batchId]/undo` calls before it acts on a batch, and the
 * one every id-addressed route should call: the row names its owner, and the caller is compared to
 * it. A refusal is the 404 a missing row gets, so "not yours" and "does not exist" look the same.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ApiError } from '@/lib/api'
import { requireOwnedRow } from '@/lib/auth'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-owned-row-')), 'o.db')

const caller = (actorId: string) => ({ actorId })

function refusal(fn: () => void): ApiError {
  try {
    fn()
  } catch (err) {
    return err as ApiError
  }
  throw new Error('expected a refusal')
}

describe('requireOwnedRow', () => {
  it('admits the actor the row records', () => {
    expect(() => requireOwnedRow(caller('actor-a'), 'actor-a')).not.toThrow()
  })

  it('refuses another actor as not found, and says nothing about whose the row is', () => {
    // The comparison is the assertion: a version that only checked the row exists would pass
    // the two cases below and let this one through.
    const err = refusal(() => requireOwnedRow(caller('actor-b'), 'actor-a'))
    expect(err).toBeInstanceOf(ApiError)
    expect(err.status).toBe(404)
    expect(err.code).toBe('not-found')
    expect(err.message).toBe('not-found')
  })

  it('answers a missing row the way it answers another actor row', () => {
    expect(refusal(() => requireOwnedRow(caller('actor-a'), null)).status).toBe(404)
    expect(refusal(() => requireOwnedRow(caller('actor-a'), undefined)).status).toBe(404)
    expect(refusal(() => requireOwnedRow(caller('actor-a'), '')).status).toBe(404)
  })
})
