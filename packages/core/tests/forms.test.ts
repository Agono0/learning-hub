/**
 * Forms core tests (bundle 9 slice 9b): the model (FFM-001/009, FRS-001/008),
 * field rules (FFM-002), conditions (FFM-005) and submission validation
 * (FFM-003, FRM-020/021). The browser/server parity requirement (FFM-003
 * rule 7) is met structurally: both sides import this one module.
 */
import { describe, expect, it } from 'vitest'
import { CSV_BOM, responsesToCsv } from '../src/forms/export'
import {
  FORM_LIMITS,
  FormError,
  NON_WRITABLE_PROPERTY_TYPES,
  assertFormTransition,
  assertSafeRedirectUrl,
  assertValidCondition,
  assertValidField,
  closureStatus,
  defaultFormSettings,
  evaluateCondition,
  fieldHealth,
  isWritablePropertyType,
  limitReached,
  reopenSettings,
  validateSubmission,
  visibleFieldIds,
  type FormField,
} from '../src/forms'
import type { DatabaseProperty } from '../src/databases/types'

let seq = 0
function field(over: Partial<FormField>): FormField {
  seq += 1
  return {
    id: over.id ?? `f${seq}`,
    formId: 'form1',
    propertyId: over.propertyId ?? `p${seq}`,
    propertyType: 'text',
    label: 'Question',
    help: '',
    required: false,
    readOnly: false,
    position: seq,
    sectionId: null,
    defaultValue: null,
    rules: {},
    ...over,
  }
}

const textProp: DatabaseProperty = {
  id: 'p1',
  name: 'Name',
  type: 'text',
  config: {},
  position: 'a',
  deletedAt: null,
}

describe('writable types (FFM-001 rule 6, FRM-001)', () => {
  it('refuses formula, rollup and audit types', () => {
    for (const t of ['formula', 'rollup', 'created_time', 'edited_time', 'created_by'])
      expect(isWritablePropertyType(t)).toBe(false)
    for (const t of ['title', 'text', 'number', 'select', 'multi_select', 'date', 'checkbox'])
      expect(isWritablePropertyType(t)).toBe(true)
    expect(() => assertValidField(field({ propertyType: 'created_time' as never }))).toThrow(
      FormError,
    )
  })

  it('refuses the server-assigned id types (DBS-191)', () => {
    expect(NON_WRITABLE_PROPERTY_TYPES).toContain('unique_id')
    expect(NON_WRITABLE_PROPERTY_TYPES).toContain('auto_number')
    for (const t of ['unique_id', 'auto_number']) expect(isWritablePropertyType(t)).toBe(false)
  })
})

describe('field rules (FFM-002)', () => {
  it('refuses read-only plus required (rule 10)', () => {
    expect(() => assertValidField(field({ readOnly: true, required: true }))).toThrow(
      /read-only field cannot also be required/,
    )
  })
  it('refuses rule keys that do not apply to the type', () => {
    expect(() => assertValidField(field({ rules: { min: 1 } }))).toThrow(/does not apply/)
    expect(() =>
      assertValidField(field({ propertyType: 'number', rules: { min: 5, max: 2 } })),
    ).toThrow(/minimum cannot exceed/)
    expect(() => assertValidField(field({ rules: { pattern: '([' } }))).toThrow(
      /regular expression/,
    )
  })
  it('marks fields broken or type-changed against the live database', () => {
    const f = field({ propertyId: 'p1' })
    expect(fieldHealth(f, [textProp])).toBe('ok')
    expect(fieldHealth(f, [])).toBe('broken')
    expect(fieldHealth(f, [{ ...textProp, type: 'number' }])).toBe('type-changed')
    expect(fieldHealth(f, [{ ...textProp, deletedAt: 1 }])).toBe('broken')
  })
  it('names the limit that is reached (FFM-009 rule 2)', () => {
    const many = Array.from({ length: FORM_LIMITS.fields }, () => field({}))
    expect(limitReached(many, 0)).toBe('fields')
    expect(limitReached([], 0)).toBe(null)
  })
})

describe('conditions (FFM-005)', () => {
  const trigger = field({ id: 'a', position: 1 })
  const dependent = field({
    id: 'b',
    position: 2,
    rules: { visibleWhen: { fieldId: 'a', operator: 'is', value: 'yes' } },
  })

  it('evaluates every operator', () => {
    expect(evaluateCondition({ fieldId: 'a', operator: 'is', value: 'x' }, { a: 'x' })).toBe(true)
    expect(evaluateCondition({ fieldId: 'a', operator: 'is_not', value: 'x' }, { a: 'y' })).toBe(
      true,
    )
    expect(evaluateCondition({ fieldId: 'a', operator: 'is_empty' }, { a: '' })).toBe(true)
    expect(evaluateCondition({ fieldId: 'a', operator: 'is_not_empty' }, { a: [] })).toBe(false)
    expect(
      evaluateCondition({ fieldId: 'a', operator: 'contains', value: 'ell' }, { a: 'hello' }),
    ).toBe(true)
    expect(evaluateCondition({ fieldId: 'a', operator: 'gt', value: 2 }, { a: 3 })).toBe(true)
    expect(evaluateCondition({ fieldId: 'a', operator: 'lt', value: 2 }, { a: 1 })).toBe(true)
    // Multi-select `is` means the chosen options contain the value.
    expect(evaluateCondition({ fieldId: 'a', operator: 'is', value: 'x' }, { a: ['x', 'y'] })).toBe(
      true,
    )
  })

  it('refuses a self condition and a later-field condition (rules 2 and 3)', () => {
    expect(() =>
      assertValidCondition('b', { fieldId: 'b', operator: 'is', value: 1 }, [trigger, dependent]),
    ).toThrow(/itself/)
    expect(() =>
      assertValidCondition('a', { fieldId: 'b', operator: 'is', value: 1 }, [trigger, dependent]),
    ).toThrow(/later field/)
    expect(() =>
      assertValidCondition('b', { fieldId: 'ghost', operator: 'is' }, [trigger, dependent]),
    ).toThrow(/not on this form/)
  })

  it('refuses nested conditions (rule 7)', () => {
    const nested = field({
      id: 'c',
      position: 3,
      rules: { visibleWhen: { fieldId: 'b', operator: 'is' } },
    })
    expect(() =>
      assertValidCondition('c', { fieldId: 'b', operator: 'is', value: 1 }, [
        trigger,
        dependent,
        nested,
      ]),
    ).toThrow(/Nested/)
  })

  it('computes visibility in field order', () => {
    expect(visibleFieldIds([trigger, dependent], { a: 'yes' }).has('b')).toBe(true)
    expect(visibleFieldIds([trigger, dependent], { a: 'no' }).has('b')).toBe(false)
  })
})

describe('submission validation (FFM-003, FRM-020/021)', () => {
  const nameField = field({ id: 'f1', propertyId: 'p1', required: true, rules: { maxChars: 5 } })
  const ageField = field({
    id: 'f2',
    propertyId: 'p2',
    propertyType: 'number',
    rules: { min: 1, max: 10 },
  })
  const props: DatabaseProperty[] = [textProp, { ...textProp, id: 'p2', type: 'number' }]

  it('accepts a valid submission and returns writable values', () => {
    const result = validateSubmission([nameField, ageField], props, { f1: 'abc', f2: 5 })
    expect(result).toMatchObject({ ok: true, values: { f1: 'abc', f2: 5 } })
  })

  it('requires a visible required field', () => {
    const result = validateSubmission([nameField], props, {})
    expect(result.ok).toBe(false)
    expect(result.errors.f1.code).toBe('required')
  })

  it('counts characters, not bytes, with Arabic text (FRM-021)', () => {
    // Five Arabic characters: multi-byte, still within maxChars 5.
    const result = validateSubmission([nameField], props, { f1: 'مرحبا بال' })
    expect(result.errors.f1?.code).toBe('too_long')
    expect(validateSubmission([nameField], props, { f1: 'مرحبا' }).ok).toBe(true)
  })

  it('rejects out-of-range numbers instead of clamping (FFM-002 rule 3)', () => {
    expect(validateSubmission([ageField], props, { f2: 11 }).errors.f2.code).toBe('above_max')
    expect(validateSubmission([ageField], props, { f2: 0 }).errors.f2.code).toBe('below_min')
  })

  it('rejects an unknown field id with the id named (rule 4)', () => {
    const result = validateSubmission([nameField], props, { f1: 'ok', ghost: 'x' })
    expect(result.ok).toBe(false)
    expect(result.formError).toBe('Unknown field: ghost')
  })

  it('discards and never requires a hidden field (rule 3, FFM-005 rule 5)', () => {
    const hidden = field({
      id: 'f3',
      propertyId: 'p3',
      required: true,
      position: 3,
      rules: { visibleWhen: { fieldId: 'f1', operator: 'is', value: 'show' } },
    })
    const result = validateSubmission([nameField, hidden], props, { f1: 'abc', f3: 'crafted' })
    expect(result.ok).toBe(true)
    expect(result.values.f3).toBeUndefined()
  })

  it('applies the property schema: select option membership (FRM-020)', () => {
    const colorProp: DatabaseProperty = {
      ...textProp,
      id: 'p4',
      type: 'select',
      config: { options: [{ id: 'r', label: 'Red', color: 'red' }] },
    }
    const colorField = field({ id: 'f4', propertyId: 'p4', propertyType: 'select' })
    expect(validateSubmission([colorField], [colorProp], { f4: 'r' }).ok).toBe(true)
    expect(validateSubmission([colorField], [colorProp], { f4: 'blue' }).errors.f4.code).toBe(
      'invalid_value',
    )
  })

  it('refuses a value for a property deleted from the database (FFM-001 rule 4)', () => {
    const result = validateSubmission([nameField], [], { f1: 'abc' })
    expect(result.errors.f1.code).toBe('broken')
  })

  it('never accepts a read-only field value (FFM-002 rule 10)', () => {
    const ro = field({ id: 'f5', propertyId: 'p5', readOnly: true })
    const result = validateSubmission([ro], [{ ...textProp, id: 'p5' }], { f5: 'typed' })
    expect(result.ok).toBe(true)
    expect(result.values.f5).toBeUndefined()
  })
})

describe('the form state model (FFM-009, FRS-001/008)', () => {
  it('allows draft to published and closed back to published (same link)', () => {
    expect(() => assertFormTransition('draft', 'published')).not.toThrow()
    expect(() => assertFormTransition('closed', 'published')).not.toThrow()
    expect(() => assertFormTransition('draft', 'closed')).toThrow(/cannot move/)
  })

  it('restricts redirects to https (FRM-005)', () => {
    expect(() => assertSafeRedirectUrl('https://example.com/thanks')).not.toThrow()
    expect(() => assertSafeRedirectUrl('http://example.com')).toThrow(/https/)
    expect(() => assertSafeRedirectUrl('javascript:alert(1)')).toThrow(FormError)
  })

  it('closes on switch, date or count, any one (FRS-008 rule 1)', () => {
    const settings = defaultFormSettings('Africa/Cairo')
    const base = { state: 'published' as const, closedReason: null, settings }
    expect(
      closureStatus({ ...base, closesAt: null, maxResponses: null }, 0, '2026-01-02T00:00:00Z')
        .open,
    ).toBe(true)
    expect(
      closureStatus(
        { ...base, closesAt: '2026-01-01T22:00:00Z', maxResponses: null },
        0,
        '2026-01-02T00:00:00Z',
      ).reason,
    ).toBe('date')
    expect(
      closureStatus({ ...base, closesAt: null, maxResponses: 3 }, 3, '2026-01-02T00:00:00Z').reason,
    ).toBe('count')
    // A refused submission does not count: 2 accepted under a cap of 3 stays open.
    expect(
      closureStatus({ ...base, closesAt: null, maxResponses: 3 }, 2, '2026-01-02T00:00:00Z').open,
    ).toBe(true)
  })

  it('reopening clears the count and keeps a past date visible (FRS-008 rule 5)', () => {
    const result = reopenSettings(
      { closesAt: '2020-01-01T00:00:00Z', maxResponses: 5 },
      '2026-01-01T00:00:00Z',
    )
    expect(result).toMatchObject({ maxResponses: null, staleDate: true })
    expect(result.closesAt).toBe('2020-01-01T00:00:00Z')
  })
})

describe('response CSV export (FRS-007)', () => {
  it('quotes a comma, a quote and a newline, adds a BOM and joins multi values', () => {
    const csv = responsesToCsv(
      [
        { id: 'f1', label: 'Name' },
        { id: 'f2', label: 'Tags' },
      ],
      [{ values: { f1: 'a,"b"\nc', f2: ['x', 'y'] }, createdAt: '2026-01-01', status: 'new' }],
      { filterNote: 'status=new' },
    )
    expect(csv.startsWith(CSV_BOM)).toBe(true)
    expect(csv).toContain('filter: status=new')
    expect(csv).toContain('"a,""b""\nc",x | y,2026-01-01,new')
    expect(csv).toContain('Name,Tags,submitted_at,status')
  })
})
