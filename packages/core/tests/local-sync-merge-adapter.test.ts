/**
 * Merge adapter (spec 26-local-sync LSYN-006): applies one remote change set through the
 * injected executor, maps the report to the session summary counts, and classifies failures
 * so merge-stage errors never look retryable (LSYN-037 rule 3).
 */
import { describe, expect, it } from 'vitest'

import { applyRemoteChangeSet, type SessionMergeExecutor } from '../src/local-sync/merge-adapter'

function validationError(message: string): Error {
  const err = new Error(message)
  err.name = 'ValidationError'
  return err
}

describe('applyRemoteChangeSet', () => {
  it('maps the executor report to session counts, replay included (LSYN-008 rule 3)', async () => {
    const executor: SessionMergeExecutor = {
      merge: async () => ({ inserted: 3, updated: 2, tombstoned: 1, rescheduledCards: 4 }),
    }
    const result = await applyRemoteChangeSet(executor, { version: 1 })
    expect(result).toEqual({
      ok: true,
      counts: { inserted: 3, updated: 2, tombstoned: 1, cardsToReplay: 4 },
    })
  })

  it('hands the change set through untouched', async () => {
    const payload = { version: 1, tables: { decks: [{ name: 'Physics' }] } }
    let seen: unknown = null
    const executor: SessionMergeExecutor = {
      merge: (changeSet) => {
        seen = changeSet
        return { inserted: 1, updated: 0, tombstoned: 0, rescheduledCards: 0 }
      },
    }
    await applyRemoteChangeSet(executor, payload)
    expect(seen).toBe(payload)
  })

  it('normalizes counts to non-negative integers', async () => {
    const executor: SessionMergeExecutor = {
      merge: () => ({ inserted: 2.9, updated: -1, tombstoned: Number.NaN, rescheduledCards: 0 }),
    }
    const result = await applyRemoteChangeSet(executor, {})
    expect(result).toEqual({
      ok: true,
      counts: { inserted: 2, updated: 0, tombstoned: 0, cardsToReplay: 0 },
    })
  })

  it('classifies a rejected payload as a transfer failure, keeping the first-issue detail', async () => {
    const executor: SessionMergeExecutor = {
      merge: () => {
        throw validationError('backup contains unknown table(s): future_cards')
      },
    }
    const result = await applyRemoteChangeSet(executor, {})
    expect(result).toEqual({
      ok: false,
      stage: 'transfer',
      code: 'invalid-manifest',
      message: 'backup contains unknown table(s): future_cards',
    })
  })

  it('classifies any other failure as the merge stage so the UI offers no retry', async () => {
    const executor: SessionMergeExecutor = {
      merge: () => {
        throw new Error('disk full')
      },
    }
    const result = await applyRemoteChangeSet(executor, {})
    expect(result).toMatchObject({ ok: false, stage: 'merge', code: 'invalid-manifest' })
  })
})
