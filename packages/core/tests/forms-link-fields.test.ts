import { describe, expect, it } from 'vitest'
import {
  FormError,
  assertValidField,
  isWritablePropertyType,
  validateSubmission,
  type FormField,
} from '../src/forms'
import type { DatabaseProperty } from '../src/databases/types'

/**
 * DBS-016 in the form builder: url and email are writable field types, and a submission is
 * checked with the same link rules the database cell uses. Cases go through assertValidField and
 * validateSubmission, the entry points the builder and the submit route call.
 */
function field(id: string, propertyType: 'url' | 'email', over: Partial<FormField> = {}): FormField {
  return {
    id,
    formId: 'form1',
    propertyId: `p-${id}`,
    propertyType,
    label: 'Link',
    help: '',
    required: false,
    readOnly: false,
    position: 1,
    sectionId: null,
    defaultValue: null,
    rules: {},
    ...over,
  }
}
const prop = (id: string, type: 'url' | 'email'): DatabaseProperty => ({
  id: `p-${id}`,
  name: id,
  type,
  config: {},
  position: 'a',
  deletedAt: null,
})
const website = field('w', 'url')
const mail = field('m', 'email')
const props = [prop('w', 'url'), prop('m', 'email')]

describe('url and email form fields', () => {
  it('are writable field types, and a valid field passes the builder check', () => {
    expect(isWritablePropertyType('url')).toBe(true)
    expect(isWritablePropertyType('email')).toBe(true)
    expect(() => assertValidField(website)).not.toThrow()
    expect(() => assertValidField(mail)).not.toThrow()
  })

  it('refuse rules that belong to text (pattern, maxChars)', () => {
    expect(() => assertValidField(field('w', 'url', { rules: { pattern: '.*' } }))).toThrow(
      FormError,
    )
    expect(() => assertValidField(field('m', 'email', { rules: { maxChars: 5 } }))).toThrow(
      FormError,
    )
  })

  it('accept a safe address and write it as typed', () => {
    const r = validateSubmission([website, mail], props, {
      w: 'https://example.com/a',
      m: 'ada@example.com',
    })
    expect(r.ok).toBe(true)
    expect(r.values).toEqual({ w: 'https://example.com/a', m: 'ada@example.com' })
  })

  it.each(['javascript:alert(1)', 'data:text/html,<b>x</b>', 'file:///etc/passwd', 'mailto:a@b.co'])(
    'refuse %j in a url field and write no row',
    (raw) => {
      const r = validateSubmission([website], props, { w: raw })
      expect(r.ok).toBe(false)
      expect(r.errors.w?.code).toMatch(/unsafe_scheme|invalid_url/)
      expect(r.values).toEqual({})
    },
  )

  it('refuse a malformed email and an over-long url', () => {
    expect(validateSubmission([mail], props, { m: 'not-an-email' }).errors.m?.code).toBe(
      'invalid_email',
    )
    expect(
      validateSubmission([website], props, { w: 'https://example.com/' + 'a'.repeat(2100) })
        .errors.w?.code,
    ).toBe('too_long')
  })

  it('refuse a value that is not text', () => {
    expect(validateSubmission([website], props, { w: 5 }).errors.w?.code).toBe('not_text')
  })

  it('an empty optional field is fine and an empty required one is refused', () => {
    expect(validateSubmission([website], props, {}).ok).toBe(true)
    expect(validateSubmission([field('w', 'url', { required: true })], props, {}).errors.w?.code).toBe(
      'required',
    )
  })
})
