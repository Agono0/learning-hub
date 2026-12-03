/**
 * Data integrity checks (spec 22/09 REL-1001 … REL-1007).
 */
import { describe, expect, it } from 'vitest'
import {
  INTEGRITY_POLICY,
  MAX_FINDING_IDS,
  buildIntegrityReport,
  checkCounts,
  findDuplicates,
  findOrphans,
  planRepair,
} from '../src/integrity'

describe('orphans (REL-1001)', () => {
  it('finds a child that points at a parent that is gone', () => {
    const findings = findOrphans(
      'cards',
      'deck_id',
      [
        { id: 'c1', ref: 'd1' },
        { id: 'c2', ref: 'd2' },
      ],
      new Set(['d1']),
    )
    expect(findings).toEqual([{ kind: 'orphan', table: 'cards', column: 'deck_id', ids: ['c2'] }])
  })

  it('treats an unlinked row as a different question, not an orphan', () => {
    expect(findOrphans('cards', 'deck_id', [{ id: 'c1', ref: null }], new Set())).toEqual([])
  })

  it('caps the ids a finding lists', () => {
    const rows = Array.from({ length: MAX_FINDING_IDS + 10 }, (_, i) => ({
      id: `c${i}`,
      ref: 'gone',
    }))
    expect(findOrphans('cards', 'deck_id', rows, new Set())[0]?.ids).toHaveLength(MAX_FINDING_IDS)
  })
})

describe('duplicates (REL-1003)', () => {
  it('reports the repeats and keeps the first row out of the repair list', () => {
    const findings = findDuplicates('tags', [
      { id: 't1', key: 'arabic' },
      { id: 't2', key: 'arabic' },
      { id: 't3', key: 'math' },
    ])
    expect(findings).toEqual([{ kind: 'duplicate', table: 'tags', key: 'arabic', ids: ['t2'] }])
  })

  it('says nothing about unique keys', () => {
    expect(
      findDuplicates('tags', [
        { id: 't1', key: 'a' },
        { id: 't2', key: 'b' },
      ]),
    ).toEqual([])
  })
})

describe('counts (REL-1002)', () => {
  it('reports a stated count that disagrees with the rows', () => {
    const findings = checkCounts([
      { name: 'deck.card_count', stated: 10, actual: 9 },
      { name: 'deck.review_count', stated: 5, actual: 5 },
    ])
    expect(findings).toEqual([{ kind: 'count', name: 'deck.card_count', stated: 10, actual: 9 }])
  })
})

describe('repair (REL-1004)', () => {
  const findings = [
    { kind: 'orphan' as const, table: 'cards', column: 'deck_id', ids: ['c2', 'c3'] },
    { kind: 'count' as const, name: 'deck.card_count', stated: 10, actual: 9 },
  ]

  it('plans an action per finding with a reason, and a record a person reads', () => {
    const plan = planRepair(findings)
    expect(plan.actions).toHaveLength(3)
    expect(plan.record[0]).toBe(
      'delete cards#c2: cards.deck_id points at a row that does not exist',
    )
    expect(plan.record[2]).toBe('recount deck.card_count: 10 -> 9')
  })

  it('caps the run and says how much it left', () => {
    const plan = planRepair(findings, 1)
    expect(plan.actions).toHaveLength(1)
    expect(plan.deferred).toBe(2)
    expect(plan.record).toHaveLength(1)
  })

  it('plans nothing when there is nothing to repair', () => {
    expect(planRepair([])).toEqual({ actions: [], deferred: 0, record: [] })
  })
})

describe('the report (REL-1006)', () => {
  it('calls an orphan and a duplicate errors and a stale count a warning', () => {
    const report = buildIntegrityReport(
      [
        { kind: 'orphan', table: 'cards', column: 'deck_id', ids: ['c2'] },
        { kind: 'duplicate', table: 'tags', key: 'arabic', ids: ['t2'] },
        { kind: 'count', name: 'deck.card_count', stated: 10, actual: 9 },
      ],
      3,
    )
    expect(report.errors).toBe(2)
    expect(report.warnings).toBe(1)
    expect(report.unchecked).toBe(false)
    expect(report.rows[0]?.summary).toContain('cards')
  })

  it('reports nothing checked as unchecked, not as clean', () => {
    const report = buildIntegrityReport([], 0)
    expect(report.rows).toEqual([])
    expect(report.unchecked).toBe(true)
  })
})

describe('policy (REL-1007)', () => {
  it('states that checks are read only and repairs are capped and recorded', () => {
    expect(INTEGRITY_POLICY.readOnly).toBe(true)
    expect(INTEGRITY_POLICY.repairsNeedARecord).toBe(true)
    expect(INTEGRITY_POLICY.maxActionsPerRun).toBe(200)
    expect(INTEGRITY_POLICY.emptyResultIsNotAPass).toBe(true)
  })
})
