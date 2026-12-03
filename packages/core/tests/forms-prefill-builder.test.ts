/**
 * The core side of the link builder (FPF-001 rule 1, FPF-003 rule 6): which
 * types a link may fill, and the personal-data warning that names the field and
 * kind but never repeats the value.
 */
import { describe, expect, it } from 'vitest'
import { canPrefill, personalDataWarnings, PREFILLABLE_TYPES } from '../src/forms'

describe('canPrefill (FPF-001 rule 1)', () => {
  it('allows the typed and choice types on a writable field', () => {
    for (const type of PREFILLABLE_TYPES) {
      expect(canPrefill({ propertyType: type, readOnly: false })).toBe(true)
    }
  })

  it('refuses a file answer, which a link never carries', () => {
    expect(canPrefill({ propertyType: 'file', readOnly: false })).toBe(false)
  })

  it('refuses a read-only field, which takes no input at all', () => {
    expect(canPrefill({ propertyType: 'title', readOnly: true })).toBe(false)
  })
})

describe('personalDataWarnings (FPF-003 rule 6)', () => {
  it('flags an email address and a phone-like value by field and kind', () => {
    expect(
      personalDataWarnings({
        'f-1': 'ada@example.com',
        'f-2': '+44 20 7946 0958',
        'f-3': 'Track A',
      }),
    ).toEqual([
      { fieldId: 'f-1', kind: 'email' },
      { fieldId: 'f-2', kind: 'phone' },
    ])
  })

  it('never returns the value itself', () => {
    const [warning] = personalDataWarnings({ 'f-1': 'ada@example.com' })
    expect(JSON.stringify(warning)).not.toContain('ada@example.com')
  })

  it('stays quiet for ordinary words and numbers too short to be a phone', () => {
    expect(personalDataWarnings({ 'f-1': 'Ada', 'f-2': '42' })).toEqual([])
  })
})
