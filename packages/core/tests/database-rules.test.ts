import { describe, expect, it } from 'vitest'
import {
  DATABASE_LIMITS,
  DatabaseError,
  addProperty,
  addRow,
  assertRowValid,
  createDatabase,
  isIncomplete,
  isRequired,
  missingRequired,
  missingRequiredFilter,
  setCell,
  validateProperty,
  validateRuleConfig,
  validateRules,
  type DatabaseState,
  type ValidationRule,
} from '../src/databases/index'

const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`

function seed(): DatabaseState {
  let s = createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'Orders',
    titlePropertyId: id(4),
    viewId: id(5),
  })
  s = addProperty(s, { id: id(6), name: 'Code', type: 'text', config: { required: true } })
  s = addProperty(s, { id: id(7), name: 'Total', type: 'number', config: { required: true } })
  s = addProperty(s, { id: id(8), name: 'Formula', type: 'formula', config: { formula: '1 + 1' } })
  s = addRow(s, { id: id(20), pageId: id(30), title: 'First order' }, 1)
  s = addRow(s, { id: id(21), pageId: id(31), title: '' }, 2)
  return s
}

const property = (state: DatabaseState, n: number) => state.properties.find((p) => p.id === id(n))!

function withRules(rules: ValidationRule[]) {
  const s = seed()
  const base = property(s, 6)
  return { ...base, config: { ...base.config, rules } }
}

describe('required properties', () => {
  it('treats the title as always required and computed properties as never required', () => {
    const s = seed()
    expect(isRequired(property(s, 4))).toBe(true)
    expect(isRequired(property(s, 6))).toBe(true)
    expect(isRequired(property(s, 8))).toBe(false)
    const computed = property(s, 8)
    expect(() =>
      validateRuleConfig({ ...computed, config: { ...computed.config, required: true } }),
    ).toThrow()
  })

  it('reports the empty required cells of a row without blocking the save', () => {
    const s = seed()
    const first = s.rows.find((r) => r.id === id(20))!
    expect(missingRequired(s.properties, first)).toEqual([id(6), id(7)])
    expect(isIncomplete(s.properties, first)).toBe(true)
    // The write above succeeded: the grid is drafts-first (DBS-464 rule 2).
    expect(s.rows).toHaveLength(2)
    const filled = setCell(setCell(s, id(20), id(6), 'A-1', 3), id(20), id(7), 10, 4)
    expect(
      missingRequired(
        filled.properties,
        filled.rows.find((r) => r.id === id(20))!,
      ),
    ).toEqual([])
  })

  it('counts a missing title as an incomplete row', () => {
    const s = seed()
    const untitled = s.rows.find((r) => r.id === id(21))!
    expect(missingRequired(s.properties, untitled)).toContain(id(4))
  })

  it('builds the missing-required-values preset and omits it when nothing is required', () => {
    const s = seed()
    const filter = missingRequiredFilter(s.properties)!
    expect(filter.op).toBe('and')
    expect(filter.items).toHaveLength(3)
    expect(filter.items.map((i) => ('operator' in i ? i.operator : i.op))).toEqual([
      'text.is_empty',
      'text.is_empty',
      'number.is_empty',
    ])
    const bare = createDatabase({
      id: id(40),
      workspaceId: id(2),
      pageId: id(41),
      title: 'Bare',
      titlePropertyId: id(42),
      viewId: id(43),
    })
    expect(missingRequiredFilter(bare.properties.filter((p) => p.type !== 'title'))).toBeNull()
  })

  it('validates a required flag through the property write path', () => {
    const s = seed()
    expect(() => validateProperty(property(s, 6))).not.toThrow()
    const computed = property(s, 8)
    expect(() =>
      validateProperty({ ...computed, config: { ...computed.config, required: true } }),
    ).toThrow()
  })
})

describe('validation rules', () => {
  it('runs length, pattern, number and date rules per kind', () => {
    const code = withRules([
      { kind: 'min_length', value: 3 },
      { kind: 'pattern', value: '^[A-Z]{2}-\\d+$' },
    ])
    expect(validateRules(code, 'AB-12')).toEqual([])
    expect(validateRules(code, 'ab-12').map((v) => v.kind)).toEqual(['pattern'])
    expect(validateRules(code, 'A').map((v) => v.kind)).toEqual(['min_length', 'pattern'])
    const total = {
      ...property(seed(), 7),
      config: {
        rules: [
          { kind: 'min' as const, value: 5 },
          { kind: 'max' as const, value: 10 },
        ],
      },
    }
    expect(validateRules(total, 7)).toEqual([])
    expect(validateRules(total, 2).map((v) => v.kind)).toEqual(['min'])
    expect(validateRules(total, 11).map((v) => v.kind)).toEqual(['max'])
    const due = {
      ...property(seed(), 7),
      type: 'date' as const,
      config: {
        rules: [
          { kind: 'earliest' as const, value: '2026-01-01' },
          { kind: 'latest' as const, value: '2026-12-31' },
        ],
      },
    }
    expect(validateRules(due, { start: '2026-06-01', hasTime: false })).toEqual([])
    expect(validateRules(due, { start: '2025-12-31', hasTime: false }).map((v) => v.kind)).toEqual([
      'earliest',
    ])
    const link = {
      ...property(seed(), 6),
      type: 'text' as const,
      config: { rules: [{ kind: 'domain' as const, value: 'example.com' }] },
    }
    expect(validateRules(link, 'https://docs.example.com/a')).toEqual([])
    expect(validateRules(link, 'https://evil.test/a').map((v) => v.kind)).toEqual(['domain'])
  })

  it('never runs a rule on an empty cell', () => {
    const code = withRules([{ kind: 'min_length', value: 3 }])
    expect(validateRules(code, null)).toEqual([])
    expect(validateRules(code, '')).toEqual([])
  })

  it('refuses patterns and inputs beyond the safety caps instead of scanning them', () => {
    const tooLong = withRules([
      { kind: 'pattern', value: 'a'.repeat(DATABASE_LIMITS.rulePatternChars + 1) },
    ])
    expect(() => validateRuleConfig(tooLong)).toThrow()
    const code = withRules([{ kind: 'pattern', value: '^a+$' }])
    expect(() => validateRules(code, 'a'.repeat(DATABASE_LIMITS.ruleInputChars + 1))).toThrow()
    expect(() => validateRuleConfig(withRules([{ kind: 'pattern', value: '(' }]))).toThrow()
  })

  it('uses the author message per locale with an English fallback', () => {
    const code = withRules([
      {
        kind: 'min_length',
        value: 3,
        messages: { en: 'Must be 3 characters', ar: 'يجب أن يكون ٣ أحرف' },
      },
    ])
    expect(validateRules(code, 'ab', 'ar')[0]!.message).toBe('يجب أن يكون ٣ أحرف')
    expect(validateRules(code, 'ab', 'fr')[0]!.message).toBe('Must be 3 characters')
  })

  it('rejects rule kinds a property type does not take', () => {
    expect(() => validateRuleConfig(withRules([{ kind: 'min', value: 1 }]))).toThrow()
    const many = new Array<ValidationRule>(DATABASE_LIMITS.rulesPerProperty + 1).fill({
      kind: 'min_length',
      value: 1,
    })
    expect(() => validateRuleConfig(withRules(many))).toThrow()
  })
})

describe('write surface policy (DBS-464 rule 1)', () => {
  it('lets a draft save an incomplete row and refuses the same row on commit', () => {
    const s = seed()
    const incomplete = s.rows.find((r) => r.id === id(21))!
    expect(() => assertRowValid(s.properties, incomplete, 'draft')).not.toThrow()
    expect(() => assertRowValid(s.properties, incomplete)).not.toThrow()
    expect(() => assertRowValid(s.properties, incomplete, 'commit')).toThrow(DatabaseError)
    // The title is always required, so it is the first property named on a row that has none.
    expect(() => assertRowValid(s.properties, incomplete, 'commit')).toThrow(/"Title" is required/)
    const titled = setCell(s, incomplete.id, id(4), 'Second order', 3)
    const row = titled.rows.find((r) => r.id === incomplete.id)!
    expect(() => assertRowValid(titled.properties, row, 'commit')).toThrow(/"Code" is required/)
  })

  it('accepts a complete row on commit', () => {
    const s = seed()
    const complete = s.rows.find((r) => r.id === id(20))!
    const filled = setCell(setCell(s, complete.id, id(6), 'A-1', 3), complete.id, id(7), 5, 4)
    const row = filled.rows.find((r) => r.id === complete.id)!
    expect(() => assertRowValid(filled.properties, row, 'commit')).not.toThrow()
  })

  it('refuses a rule violation on commit and names the rule message', () => {
    const s = seed()
    const base = property(s, 6)
    const rule: ValidationRule = { kind: 'min_length', value: 4 } as ValidationRule
    const ruled: DatabaseState = {
      ...s,
      properties: s.properties.map((p) =>
        p.id === base.id ? { ...p, config: { ...p.config, rules: [rule] } } : p,
      ),
    }
    const complete = ruled.rows.find((r) => r.id === id(20))!
    const filled = setCell(setCell(ruled, complete.id, id(6), 'A1', 3), complete.id, id(7), 5, 4)
    const row = filled.rows.find((r) => r.id === complete.id)!
    expect(() => assertRowValid(filled.properties, row, 'draft')).not.toThrow()
    expect(() => assertRowValid(filled.properties, row, 'commit')).toThrow(/Too short/)
  })
})
