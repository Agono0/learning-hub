/**
 * Version restore and burst selection (FFM-008, FRS-005).
 */
import { describe, expect, it } from 'vitest'
import { diffVersions, planRestore, selectBurst, suggestBursts, bodyKey } from '../src/forms'
import type { FormField } from '../src/forms'

const field = (id: string, propertyId: string, label: string): FormField => ({
  id,
  formId: 'f1',
  propertyId,
  propertyType: 'text',
  label,
  help: '',
  required: false,
  readOnly: false,
  position: 0,
  sectionId: null,
  defaultValue: null,
  rules: {},
})

describe('planRestore (FFM-008 rules 4 and 10)', () => {
  it('keeps original field ids and flags fields whose property is gone', () => {
    const def = { fields: [field('a', 'p1', 'Name'), field('b', 'p2', 'City')] }
    const plan = planRestore(def, [
      { id: 'p1', type: 'text', deletedAt: null },
      { id: 'p2', type: 'text', deletedAt: 1 },
    ])
    expect(plan.fields.map((f) => f.id)).toEqual(['a', 'b'])
    expect(plan.brokenFieldIds).toEqual(['b'])
  })
  it('flags a type change as broken too', () => {
    const plan = planRestore({ fields: [field('a', 'p1', 'Name')] }, [
      { id: 'p1', type: 'number', deletedAt: null },
    ])
    expect(plan.brokenFieldIds).toEqual(['a'])
  })
})

describe('diffVersions', () => {
  it('reports added, removed and relabelled fields', () => {
    const d = diffVersions(
      { fields: [field('a', 'p1', 'Name'), field('b', 'p2', 'City')] },
      { fields: [field('a', 'p1', 'Full name'), field('c', 'p3', 'Age')] },
    )
    expect(d.added).toEqual(['c'])
    expect(d.removed).toEqual(['b'])
    expect(d.changed).toEqual([{ id: 'a', before: 'Name', after: 'Full name' }])
  })
})

describe('burst selection (FRS-005 rules 3 and 8)', () => {
  const rows = [
    { id: '1', values: { a: 'x', b: 1 }, createdAt: '2026-01-01T00:00:01Z' },
    { id: '2', values: { b: 1, a: 'x' }, createdAt: '2026-01-01T00:00:02Z' },
    { id: '3', values: { a: 'y' }, createdAt: '2026-01-01T00:00:03Z' },
    { id: '4', values: { a: 'x', b: 1 }, createdAt: '2026-01-02T00:00:00Z' },
  ]
  it('ignores key order and stays inside the window', () => {
    expect(bodyKey(rows[0].values)).toBe(bodyKey(rows[1].values))
    expect(
      selectBurst(rows, '1', { since: '2026-01-01T00:00:00Z', until: '2026-01-01T23:59:59Z' }),
    ).toEqual(['1', '2'])
  })
  it('returns nothing for an unknown sample and suggests the biggest group', () => {
    expect(selectBurst(rows, 'nope', { since: '', until: '9' })).toEqual([])
    expect(suggestBursts(rows, 3)).toEqual([{ sampleId: '1', count: 3 }])
  })
})
