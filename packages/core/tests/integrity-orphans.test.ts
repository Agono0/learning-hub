import { describe, expect, it } from 'vitest'

import {
  ENFORCED_RELATIONS,
  ORPHAN_SAMPLE_SIZE,
  SOFT_RELATIONS,
  checkRelation,
  orphanReport,
  unlistedRelations,
} from '../src/integrity/orphans'

const ENFORCED = { child: 'units', column: 'course_id', parent: 'courses' }
const SOFT = { child: 'cards', column: 'deck_id', parent: 'decks' }

describe('REL-1001 orphan rows', () => {
  it('keeps the enforced and the soft relations in two stated lists', () => {
    expect(ENFORCED_RELATIONS.length).toBeGreaterThan(0)
    expect(SOFT_RELATIONS.length).toBeGreaterThan(0)
    expect(ENFORCED_RELATIONS).not.toContainEqual(SOFT)
  })

  it('reports a count and up to five ids, and no content', () => {
    const finding = checkRelation({
      relation: SOFT,
      count: 9,
      sampleIds: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
      readLimit: 1000,
    })
    expect(finding?.sampleIds).toHaveLength(ORPHAN_SAMPLE_SIZE)
    expect(Object.keys(finding ?? {})).not.toContain('content')
  })

  it('raises an S2 for an enforced relation and a ticket for a soft one', () => {
    const enforced = checkRelation({ relation: ENFORCED, count: 1, sampleIds: [], readLimit: 100 })
    const soft = checkRelation({ relation: SOFT, count: 1, sampleIds: [], readLimit: 100 })
    expect(enforced?.severity).toBe('S2')
    expect(soft?.severity).toBe('ticket')
  })

  it('reports nothing when a relation has no orphans', () => {
    expect(checkRelation({ relation: SOFT, count: 0, sampleIds: [], readLimit: 100 })).toBeNull()
  })

  it('says when the read limit was reached', () => {
    const finding = checkRelation({ relation: SOFT, count: 500, sampleIds: [], readLimit: 500 })
    expect(finding?.reachedLimit).toBe(true)
  })

  it('groups the report into incidents and tickets', () => {
    const enforced = checkRelation({ relation: ENFORCED, count: 2, sampleIds: [], readLimit: 100 })
    const soft = checkRelation({ relation: SOFT, count: 2, sampleIds: [], readLimit: 100 })
    const report = orphanReport([enforced!, soft!])
    expect(report.s2).toHaveLength(1)
    expect(report.tickets).toHaveLength(1)
  })

  it('names a schema relation that is on neither list', () => {
    const schema = [
      ...ENFORCED_RELATIONS,
      ...SOFT_RELATIONS,
      { child: 'new_child', column: 'x_id', parent: 'x' },
    ]
    expect(unlistedRelations(schema)).toEqual(['new_child.x_id->x'])
  })
})
