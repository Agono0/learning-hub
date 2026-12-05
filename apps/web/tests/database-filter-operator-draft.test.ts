import { describe, expect, it } from 'vitest'
import {
  addProperty,
  createDatabase,
  operatorSpec,
  operatorsFor,
  validateClause,
  type DatabaseProperty,
  type DatabaseState,
  type FilterCondition,
  type FilterOperator,
} from '@learning-hub/core/databases/index'
import { chooseOperatorDraft, newCondition } from '../src/lib/database-view-drafts'

const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`

function seeded(): DatabaseState {
  let s = createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'Tasks',
    titlePropertyId: id(4),
    viewId: id(5),
  })
  s = addProperty(s, { id: id(6), name: 'Score', type: 'number', config: {} })
  s = addProperty(s, {
    id: id(7),
    name: 'Status',
    type: 'select',
    config: { options: [{ id: 'todo', label: 'To do', color: 'slate' }] },
  })
  s = addProperty(s, { id: id(8), name: 'Done', type: 'checkbox', config: {} })
  s = addProperty(s, { id: id(9), name: 'Due', type: 'date', config: {} })
  return s
}

function prop(s: DatabaseState, pid: string): DatabaseProperty {
  return s.properties.find((p) => p.id === pid)!
}

describe('choosing a filter operator on a fresh clause (DBS-415 rules 4 and 5)', () => {
  it('keeps an operator that needs a value pending instead of committing an invalid clause', () => {
    const s = seeded()
    const title = prop(s, id(4))
    const fresh = newCondition(s)!
    // "Add filter" gives a not_empty clause: no operand, and no editor for one.
    expect(fresh.operator).toBe('not_empty')
    expect(operatorSpec('text.is_not_empty').operand).toBe('none')

    const picked = chooseOperatorDraft(title, fresh, 'contains' as never)
    expect(picked.operator).toBe('text.contains')
    // Nothing is committed: a text clause with no value is refused by validateView, which is why
    // the select used to snap back and the operand field never rendered.
    expect(picked.commit).toBeNull()
    expect(() => validateClause(title, { ...fresh, operator: picked.operator })).toThrow()
  })

  it('commits the same clause once its operand is a real value', () => {
    const s = seeded()
    const title = prop(s, id(4))
    const fresh = newCondition(s)!
    const picked = chooseOperatorDraft(title, fresh, 'contains' as never)
    const committed = validateClause(title, {
      ...fresh,
      operator: picked.operator,
      value: 'Missing',
    })
    expect(committed.operator).toBe('text.contains')
    expect(committed.value).toBe('Missing')
    // And once committed, choosing the operator again is a no-op commit rather than a pending one.
    const again = chooseOperatorDraft(title, committed, 'contains' as never)
    expect(again.commit).not.toBeNull()
    expect(again.commit?.value).toBe('Missing')
  })

  it('holds every operator that needs an operand pending, for every property type', () => {
    const s = seeded()
    const fresh = newCondition(s)!
    const needsOperand: Array<[string, FilterOperator, FilterCondition]> = []
    for (const pid of [id(4), id(6), id(7), id(8), id(9)]) {
      const property = prop(s, pid)
      for (const op of operatorsFor(property.type)) {
        const operand = operatorSpec(op).operand
        if (operand === 'none') continue
        needsOperand.push([property.name, op, { ...fresh, propertyId: pid, operator: op }])
      }
    }
    expect(needsOperand.length).toBeGreaterThan(10)
    for (const [name, op, clause] of needsOperand) {
      const property = prop(s, clause.propertyId)
      const picked = chooseOperatorDraft(property, { ...fresh, propertyId: clause.propertyId }, op)
      // A fresh not_empty clause has no operand, so nothing may commit for any of them.
      expect(picked.commit, `${name} ${op}`).toBeNull()
    }
  })

  it('keeps a legacy short id working by canonicalizing before the registry lookup', () => {
    const s = seeded()
    const title = prop(s, id(4))
    const picked = chooseOperatorDraft(
      title,
      { ...(newCondition(s) as FilterCondition), value: 'x' },
      'contains' as never,
    )
    expect(picked.operator).toBe('text.contains')
    expect(picked.commit).not.toBeNull()
    expect(picked.commit?.operator).toBe('text.contains')
  })
})
