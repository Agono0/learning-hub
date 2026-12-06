/**
 * The deletion registry (spec 22.17, REL-1902): one plan read by the screen and by the run, the
 * three actions, and the gap check that keeps a table out of a deletion it was never registered for.
 *
 * The registry itself is data over the real schema (`packages/db/src/deletion-inventory.ts`), so its
 * coverage is proved there; this file proves the decisions taken over whatever registry it is given.
 */
import { describe, expect, it } from 'vitest'

import {
  DELETION_ACTIONS,
  deletionPlan,
  planLines,
  planTables,
  planTotals,
  registryGaps,
  type RegistryEntry,
} from '../src/deletion/registry'

const REGISTRY: readonly RegistryEntry[] = [
  { table: 'notes', key: 'user_id', action: 'delete', reason: 'Your notes are removed.' },
  {
    table: 'lesson_progress',
    key: 'user_id',
    action: 'delete',
    reason: 'Your progress is removed.',
  },
  {
    table: 'review_votes',
    key: 'user_id',
    action: 'anonymise',
    reason: 'Kept with your identifier replaced, because a vote counts in someone else’s score.',
  },
  {
    table: 'certificates',
    key: 'user_id',
    action: 'keep_for_retention',
    reason: 'Kept because a certificate is a record issued to you.',
  },
]

const COUNTS = Object.fromEntries(REGISTRY.map((entry) => [entry.table, 3]))

describe('REL-1902 what is deleted and what is kept', () => {
  it('names the four actions, and only the four', () => {
    expect(DELETION_ACTIONS).toEqual(['delete', 'anonymise', 'keep_total', 'keep_for_retention'])
  })

  it('puts each table in the group its action names', () => {
    const plan = deletionPlan(COUNTS, REGISTRY)
    expect(plan.deletes.map((line) => line.table)).toEqual(['notes', 'lesson_progress'])
    expect(plan.anonymises.map((line) => line.table)).toEqual(['review_votes'])
    expect(plan.keeps.map((line) => line.table)).toEqual(['certificates'])
  })

  it('carries the key column each line is reached by, so the run cannot guess one', () => {
    const plan = deletionPlan(COUNTS, REGISTRY)
    expect(planLines(plan).every((line) => line.key === 'user_id')).toBe(true)
  })

  it('keeps a certificate for its own retention window and says why', () => {
    const certificate = deletionPlan(COUNTS, REGISTRY).keeps.find(
      (line) => line.table === 'certificates',
    )
    expect(certificate?.reason).toContain('record issued to you')
  })

  it('reads one registry for the screen and the run, so the totals add up', () => {
    const plan = deletionPlan(COUNTS, REGISTRY)
    expect(planLines(plan)).toHaveLength(REGISTRY.length)
    expect(planTotals(plan)).toEqual({ deleted: 6, anonymised: 3, kept: 3 })
  })

  it('states zero for a registered table the account has nothing in, rather than hiding it', () => {
    const plan = deletionPlan({ notes: 2 }, REGISTRY)
    expect(plan.deletes.find((line) => line.table === 'lesson_progress')?.count).toBe(0)
  })

  it('touches every delete and anonymise table and no kept one', () => {
    expect(planTables(deletionPlan(COUNTS, REGISTRY))).toEqual([
      'notes',
      'lesson_progress',
      'review_votes',
    ])
  })

  it('fails when a table the run knows about is not registered', () => {
    const known = [...REGISTRY.map((entry) => entry.table), 'brand_new_table']
    expect(registryGaps(known, REGISTRY)).toEqual(['brand_new_table'])
    expect(
      registryGaps(
        REGISTRY.map((entry) => entry.table),
        REGISTRY,
      ),
    ).toEqual([])
  })
})

describe('a required registry is enforced, not only typed', () => {
  it('refuses a gap check with no registry, instead of checking against every kind', () => {
    const oneArgument = registryGaps as unknown as (known: readonly string[]) => readonly string[]
    expect(() => oneArgument(['pages'])).toThrow(/needs the registry/)
  })

  it('refuses a plan with no registry, instead of planning nothing', () => {
    const oneArgument = deletionPlan as unknown as (counts: Record<string, number>) => unknown
    expect(() => oneArgument({})).toThrow(/needs the registry/)
  })
})
