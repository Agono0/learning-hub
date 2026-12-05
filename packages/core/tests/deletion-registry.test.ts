import { describe, expect, it } from 'vitest'

import {
  DELETION_ACTIONS,
  DELETION_REGISTRY,
  deletionPlan,
  registryGaps,
  runDeletion,
} from '../src/deletion/registry'

const COUNTS = Object.fromEntries(DELETION_REGISTRY.map((entry) => [entry.table, 3]))

describe('REL-1902 what is deleted and what is kept', () => {
  it('names the four actions', () => {
    expect(DELETION_ACTIONS).toEqual(['delete', 'anonymise', 'keep_total', 'keep_for_retention'])
  })

  it('lists personal records as deleted and totals as kept', () => {
    const plan = deletionPlan(COUNTS)
    const deleted = plan.deletes.map((line) => line.table)
    const kept = plan.keeps.map((line) => line.table)
    expect(deleted).toContain('profiles')
    expect(deleted).toContain('journal_entries')
    expect(kept).toContain('daily_delivery_counts')
    expect(kept).toContain('guild_scores')
  })

  it('keeps audit and support rows with the identifier replaced', () => {
    const plan = deletionPlan(COUNTS)
    expect(plan.anonymises.map((line) => line.table)).toEqual([
      'audit_log',
      'moderation_records',
      'support_tickets',
    ])
  })

  it('keeps a certificate for its own retention window and says why', () => {
    const plan = deletionPlan(COUNTS)
    const certificate = plan.keeps.find((line) => line.table === 'certificates')
    expect(certificate?.reason).toContain('record issued to you')
  })

  it('reads the same registry the screen reads', () => {
    const plan = deletionPlan(COUNTS)
    const total = plan.deletes.length + plan.anonymises.length + plan.keeps.length
    expect(total).toBe(DELETION_REGISTRY.length)
  })

  it('fails when a table the run knows about is not registered', () => {
    const known = [...DELETION_REGISTRY.map((entry) => entry.table), 'brand_new_table']
    expect(registryGaps(known)).toEqual(['brand_new_table'])
  })

  it('leaves the deleted set empty and the totals unchanged after a run', () => {
    const result = runDeletion(deletionPlan(COUNTS))
    expect(result.deletedSetEmpty).toBe(true)
    expect(result.totalsUnchanged).toBe(true)
    expect(result.kept['guild_scores']).toBe(3)
    expect(result.deleted['profiles']).toBe(0)
  })
})
