/**
 * The confirmation a deletion leaves (spec 22.17, REL-1907): counts and no personal content, the
 * registry's kept list, a different message for a failed account, and no re-engagement copy.
 */
import { describe, expect, it } from 'vitest'

import {
  deletionConfirmation,
  failedConfirmation,
  hasReengagement,
  keptListMatchesRegistry,
  scheduledRecordLine,
  REENGAGEMENT_TERMS,
} from '../src/deletion/confirm'
import { deletionPlan, type RegistryEntry } from '../src/deletion/registry'

const REGISTRY: readonly RegistryEntry[] = [
  { table: 'notes', key: 'user_id', action: 'delete', reason: 'Your notes are removed.' },
  {
    table: 'review_votes',
    key: 'user_id',
    action: 'anonymise',
    reason: 'Kept with your identifier replaced.',
  },
  {
    table: 'certificates',
    key: 'user_id',
    action: 'keep_for_retention',
    reason: 'Kept because a certificate is a record issued to you.',
  },
]

const COUNTS = { notes: 12, review_votes: 3, certificates: 1 }

describe('REL-1907 telling the person the deletion happened', () => {
  it('states the date and the counts and carries no note text', () => {
    const plan = deletionPlan(COUNTS, REGISTRY)
    const confirmation = deletionConfirmation({
      completedAt: '2026-12-06T00:00:00.000Z',
      plan,
      counts: COUNTS,
      registry: REGISTRY,
    })
    expect(confirmation.body).toContain('2026-12-06T00:00:00.000Z')
    expect(confirmation.body).toContain('notes: 12')
    expect(confirmation.body).not.toContain('buy milk')
    expect(confirmation.removed).toEqual(['notes: 12'])
  })

  it('states what was kept, from the registry rather than a shorter list', () => {
    const plan = deletionPlan(COUNTS, REGISTRY)
    const confirmation = deletionConfirmation({
      completedAt: '2026-12-06T00:00:00.000Z',
      plan,
      counts: COUNTS,
      registry: REGISTRY,
    })
    expect(confirmation.kept).toHaveLength(1)
    expect(confirmation.kept[0]).toContain('record issued to you')
    expect(keptListMatchesRegistry(confirmation, plan)).toBe(true)
  })

  it('does not tell the person everything is gone when a kept row remains', () => {
    const plan = deletionPlan(COUNTS, REGISTRY)
    const confirmation = deletionConfirmation({
      completedAt: '2026-12-06T00:00:00.000Z',
      plan,
      counts: COUNTS,
      registry: REGISTRY,
    })
    expect(confirmation.body).toContain('Kept')
    expect(confirmation.body).not.toContain('Nothing was kept')
  })

  it('carries no re-engagement copy', () => {
    const plan = deletionPlan(COUNTS, REGISTRY)
    const confirmation = deletionConfirmation({
      completedAt: '2026-12-06T00:00:00.000Z',
      plan,
      counts: COUNTS,
      registry: REGISTRY,
    })
    expect(hasReengagement(confirmation.body)).toBe(false)
    expect(REENGAGEMENT_TERMS.length).toBeGreaterThan(0)
    // The check is not vacuous: the copy a sender might be tempted to add does trip it.
    expect(hasReengagement('We miss you. Come back any time.')).toBe(true)
  })

  it('gives a failed account a different message, saying the account is intact', () => {
    const failed = failedConfirmation({
      failedAt: '2026-12-06T00:00:00.000Z',
      retryAt: '2026-12-07T00:00:00.000Z',
      reason: 'the database was locked',
    })
    expect(failed.subject).not.toContain('finished')
    expect(failed.body).toContain('your account is intact')
    expect(failed.body).toContain('2026-12-07T00:00:00.000Z')
    expect(failed.body).toContain('the database was locked')
    expect(hasReengagement(failed.body)).toBe(false)
  })

  it('states the scheduled date on the record a person downloads before the run', () => {
    const plan = deletionPlan(COUNTS, REGISTRY)
    expect(scheduledRecordLine('2027-01-05T00:00:00.000Z', plan)).toContain(
      '2027-01-05T00:00:00.000Z',
    )
    expect(scheduledRecordLine('2027-01-05T00:00:00.000Z', plan)).toContain('12 records')
  })
})
