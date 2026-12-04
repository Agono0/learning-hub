/**
 * Prefilling a form from a link (FPF-001, FPF-002, FPF-003, spec 14.15).
 *
 * These cases are about what a person sees and what a response records: only
 * allow-listed fields fill, the link key is the field id (so a renamed label
 * still works), an invalid or hidden value never lands, and a response keeps
 * marks, never the prefilled original.
 */
import { describe, expect, it } from 'vitest'
import {
  applyPrefill,
  personalDataKind,
  prefillCell,
  prefillMarks,
  prefillQuery,
  readPrefillParams,
  responsesToCsv,
  type PrefillTarget,
} from '../src/forms'

const allowed = { prefill: true }

const text = (id: string, extra: Partial<PrefillTarget> = {}): PrefillTarget => ({
  id,
  propertyType: 'text',
  readOnly: false,
  rules: { ...allowed },
  ...extra,
})

describe('the link key (FPF-001 rule 2)', () => {
  it('reads only prefill keys and keeps the first value of a doubled key', () => {
    const params = readPrefillParams(
      '?l=abc&lang=ar&prefill.name=Sam&prefill.name=Other&prefill.=empty&other=1',
    )
    expect(params).toEqual({ name: 'Sam' })
  })

  it('round-trips a value through the link builder, encoded once', () => {
    const query = prefillQuery({ name: 'Sam Lee', note: 'a&b=c é', blank: '   ' })
    expect(readPrefillParams(`?${query}`)).toEqual({ name: 'Sam Lee', note: 'a&b=c é' })
  })
})

describe('applying a link (FPF-001 rules 1, 3, 4, 5, 6)', () => {
  it('fills an allow-listed field and reports it as applied', () => {
    const out = applyPrefill([text('name')], { name: 'Sam' })
    expect(out.answers).toEqual({ name: 'Sam' })
    expect(out.applied).toEqual(['name'])
    expect(out.ignored).toEqual([])
  })

  it('ignores a parameter for a field the owner did not allow, and records only the reason', () => {
    const out = applyPrefill([text('name', { rules: {} })], { name: 'Sam' })
    expect(out.answers).toEqual({})
    expect(out.ignored).toEqual([{ fieldId: 'name', reason: 'not-allowed' }])
  })

  it('ignores an unknown field id without echoing its value', () => {
    const out = applyPrefill([text('name')], { ghost: 'secret value' })
    expect(out.answers).toEqual({})
    expect(out.ignored).toEqual([{ fieldId: 'ghost', reason: 'unknown' }])
    expect(JSON.stringify(out.ignored)).not.toContain('secret value')
  })

  it('never fills a read-only field', () => {
    const out = applyPrefill([text('name', { readOnly: true })], { name: 'Sam' })
    expect(out.answers).toEqual({})
    expect(out.ignored).toEqual([{ fieldId: 'name', reason: 'read-only' }])
  })

  it('does not apply a value that fails the field validation', () => {
    const number = (id: string): PrefillTarget => ({
      id,
      propertyType: 'number',
      readOnly: false,
      rules: { ...allowed, min: 1, max: 10 },
    })
    const out = applyPrefill([number('n'), number('m')], { n: 'abc', m: '42' })
    expect(out.answers).toEqual({})
    expect(out.ignored).toEqual([
      { fieldId: 'n', reason: 'invalid' },
      { fieldId: 'm', reason: 'invalid' },
    ])
  })

  it('accepts a select only by option id, never by label', () => {
    const select: PrefillTarget = {
      id: 'color',
      propertyType: 'select',
      readOnly: false,
      rules: { ...allowed },
      optionIds: ['opt_red', 'opt_blue'],
    }
    expect(applyPrefill([select], { color: 'opt_blue' }).answers).toEqual({ color: 'opt_blue' })
    const byLabel = applyPrefill([select], { color: 'Blue' })
    expect(byLabel.answers).toEqual({})
    expect(byLabel.ignored).toEqual([{ fieldId: 'color', reason: 'invalid' }])
  })

  it('refuses a multi-select when any one option id is unknown', () => {
    const multi: PrefillTarget = {
      id: 'tags',
      propertyType: 'multi_select',
      readOnly: false,
      rules: { ...allowed },
      optionIds: ['a', 'b'],
    }
    expect(applyPrefill([multi], { tags: 'a,b' }).answers).toEqual({ tags: ['a', 'b'] })
    expect(applyPrefill([multi], { tags: 'a,zzz' }).answers).toEqual({})
  })

  it('never fills a field a visibility rule hides at load (rule 6)', () => {
    const trigger = text('trigger')
    const hidden = text('detail', {
      rules: { ...allowed, visibleWhen: { fieldId: 'trigger', operator: 'is', value: 'yes' } },
    })
    const out = applyPrefill([trigger, hidden], { detail: 'x' })
    expect(out.answers).toEqual({})
    expect(out.ignored).toEqual([{ fieldId: 'detail', reason: 'hidden' }])
  })

  it('fills a conditional field when the link also shows its trigger', () => {
    const trigger = text('trigger')
    const shown = text('detail', {
      rules: { ...allowed, visibleWhen: { fieldId: 'trigger', operator: 'is', value: 'yes' } },
    })
    const out = applyPrefill([trigger, shown], { trigger: 'yes', detail: 'x' })
    expect(out.answers).toEqual({ trigger: 'yes', detail: 'x' })
  })

  it('treats an empty parameter as absent', () => {
    const out = applyPrefill([text('name')], { name: '' })
    expect(out.answers).toEqual({})
    expect(out.ignored).toEqual([])
  })
})

describe('the marks a response records (FPF-002 rules 3 and 6)', () => {
  const fields = [text('name'), text('city', { rules: {} })]

  it('marks an untouched prefilled field as not changed', () => {
    const marks = prefillMarks(fields, { name: 'Sam' }, { name: 'Sam' })
    expect(marks).toEqual({ name: { changed: false } })
  })

  it('marks an edited prefilled field as changed', () => {
    const marks = prefillMarks(fields, { name: 'Sam' }, { name: 'Samira' })
    expect(marks).toEqual({ name: { changed: true } })
  })

  it('marks a cleared prefilled field as changed', () => {
    const marks = prefillMarks(fields, { name: 'Sam' }, { name: '' })
    expect(marks).toEqual({ name: { changed: true } })
  })

  it('ignores a multi-select order change', () => {
    const multi: PrefillTarget = {
      id: 'tags',
      propertyType: 'multi_select',
      readOnly: false,
      rules: { ...allowed },
      optionIds: ['a', 'b'],
    }
    const marks = prefillMarks([multi], { tags: ['a', 'b'] }, { tags: ['b', 'a'] })
    expect(marks).toEqual({ tags: { changed: false } })
  })

  it('never marks a field the owner did not allow, so a client cannot mark arbitrary fields', () => {
    expect(prefillMarks(fields, { city: 'Cairo' }, { city: 'Cairo' })).toBeNull()
  })

  it('never marks a read-only field or an original that no longer validates', () => {
    const readOnly = text('name', { readOnly: true })
    expect(prefillMarks([readOnly], { name: 'Sam' }, { name: 'Sam' })).toBeNull()
    const number: PrefillTarget = {
      id: 'n',
      propertyType: 'number',
      readOnly: false,
      rules: { ...allowed, min: 1, max: 10 },
    }
    expect(prefillMarks([number], { n: 99 }, { n: 99 })).toBeNull()
  })

  it('returns null when nothing was prefilled, so the column stays empty', () => {
    expect(prefillMarks(fields, {}, { name: 'Sam' })).toBeNull()
  })
})

describe('the export column (FPF-002 rule 7)', () => {
  it('adds a prefilled column per allow-listed field and never changes the value cell', () => {
    const csv = responsesToCsv(
      [
        { id: 'name', label: 'Name', prefillable: true },
        { id: 'city', label: 'City' },
      ],
      [
        {
          values: { name: 'Samira', city: 'Cairo' },
          createdAt: '2026-12-03T10:00:00.000Z',
          status: 'new',
          prefill: { name: { changed: true } },
        },
        {
          values: { name: 'Sam', city: 'Giza' },
          createdAt: '2026-12-03T11:00:00.000Z',
          status: 'new',
          prefill: null,
        },
      ],
    )
    const [, header, first, second] = csv.replace(/^\uFEFF/, '').split('\r\n')
    expect(header).toBe('Name,City,Name (prefilled),submitted_at,status')
    // The mark has a comma in it, so RFC 4180 quoting applies to that cell only.
    expect(first).toBe('Samira,Cairo,"prefilled, changed",2026-12-03T10:00:00.000Z,new')
    expect(second).toBe('Sam,Giza,,2026-12-03T11:00:00.000Z,new')
  })

  it('names the two states in plain words', () => {
    expect(prefillCell({ changed: false })).toBe('prefilled')
    expect(prefillCell({ changed: true })).toBe('prefilled, changed')
    expect(prefillCell(undefined)).toBe('')
  })
})

describe('personal data in a link (FPF-003 rule 6)', () => {
  it('spots an email address and a phone-like number', () => {
    expect(personalDataKind('sam@example.com')).toBe('email')
    expect(personalDataKind('+20 100 123 4567')).toBe('phone')
  })

  it('does not flag ordinary words or short numbers', () => {
    expect(personalDataKind('Blue')).toBeNull()
    expect(personalDataKind('42')).toBeNull()
  })
})
