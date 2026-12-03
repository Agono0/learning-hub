import { describe, expect, it } from 'vitest'
import {
  cardDigits,
  validateCard,
  validateIdentity,
  validateItem,
  validateLogin,
  validateRecoveryCodes,
} from '../src/vault-items/item-validation'
import { parseCsv, planImport, proposeMapping } from '../src/vault-items/csv-import'

const NOW = new Date('2026-12-01T00:00:00Z')

describe('login validation (ENC-034)', () => {
  it('accepts a normal login with an https url', () => {
    expect(
      validateLogin({ username: 'ann', password: 'pw', url: 'https://example.com/x' }),
    ).toEqual({ ok: true })
  })

  it('does not trim the password', () => {
    expect(validateLogin({ username: 'ann', password: '   ' })).toEqual({ ok: true })
  })

  it('names the field, not the value', () => {
    const r = validateLogin({ username: '', password: 'p'.repeat(501), url: 'http://x.test' })
    expect(r).toEqual({
      ok: false,
      errors: [
        { field: 'username', code: 'required' },
        { field: 'password', code: 'too_long' },
        { field: 'url', code: 'not_https' },
      ],
    })
    expect(JSON.stringify(r)).not.toContain('ppp')
  })

  it('flags an unparseable url', () => {
    expect(validateLogin({ username: 'a', password: 'b', url: 'not a url' })).toMatchObject({
      ok: false,
    })
  })
})

describe('card validation (ENC-034)', () => {
  const card = {
    number: '4111 1111-1111 1111',
    expiryMonth: 12,
    expiryYear: 2028,
    securityCode: '123',
    holder: 'A B',
  }

  it('strips spaces and dashes before counting digits', () => {
    expect(cardDigits('4111 1111-1111 1111')).toBe('4111111111111111')
    expect(validateCard(card, NOW)).toEqual({ ok: true })
  })

  it('checks number length, month, year window, code and holder', () => {
    const r = validateCard(
      { number: '1234', expiryMonth: 13, expiryYear: 2060, securityCode: '12', holder: '' },
      NOW,
    )
    expect(r).toEqual({
      ok: false,
      errors: [
        { field: 'number', code: 'too_short' },
        { field: 'expiryMonth', code: 'out_of_range' },
        { field: 'expiryYear', code: 'out_of_range' },
        { field: 'securityCode', code: 'bad_format' },
        { field: 'holder', code: 'required' },
      ],
    })
  })

  it('refuses letters in the number and too many digits', () => {
    expect(validateCard({ ...card, number: '4111x' }, NOW)).toMatchObject({ ok: false })
    const long = validateCard({ ...card, number: '1'.repeat(20) }, NOW)
    expect(long).toMatchObject({ ok: false, errors: [{ field: 'number', code: 'too_long' }] })
  })

  it('accepts a 4 digit code and the year window edges', () => {
    expect(validateCard({ ...card, securityCode: '1234', expiryYear: 2046 }, NOW)).toEqual({
      ok: true,
    })
    expect(validateCard({ ...card, expiryYear: 2047 }, NOW)).toMatchObject({ ok: false })
    expect(validateCard({ ...card, expiryYear: 2025 }, NOW)).toEqual({ ok: true })
  })
})

describe('identity and recovery codes (ENC-034)', () => {
  it('validates identity fields and an optional real date', () => {
    expect(validateIdentity({ idNumber: 'AB12', issuer: 'EG' })).toEqual({ ok: true })
    expect(validateIdentity({ idNumber: 'AB1', issuer: 'EG' })).toMatchObject({ ok: false })
    expect(
      validateIdentity({ idNumber: 'AB12', issuer: 'EG', expiry: '2027-02-30' }),
    ).toMatchObject({ ok: false })
    expect(validateIdentity({ idNumber: 'AB12', issuer: 'EG', expiry: '2027-02-28' })).toEqual({
      ok: true,
    })
  })

  it('names the position of a duplicate recovery code', () => {
    const r = validateRecoveryCodes({ codes: ['aaaa', 'bbbb', 'aaaa'] })
    expect(r).toEqual({
      ok: false,
      errors: [{ field: 'codes[2]', code: 'duplicate', position: 0 }],
    })
  })

  it('bounds the number and length of recovery codes', () => {
    expect(validateRecoveryCodes({ codes: [] })).toMatchObject({ ok: false })
    expect(validateRecoveryCodes({ codes: ['abc'] })).toMatchObject({ ok: false })
    expect(
      validateRecoveryCodes({ codes: Array.from({ length: 101 }, (_, i) => `code-${i}`) }),
    ).toMatchObject({
      ok: false,
    })
    expect(validateRecoveryCodes({ codes: ['abcd', 5] })).toMatchObject({ ok: false })
  })

  it('dispatches by kind', () => {
    expect(validateItem('login', { username: 'a', password: 'b' })).toEqual({ ok: true })
    expect(validateItem('note', { title: '' })).toMatchObject({ ok: false })
    expect(validateItem('note', { title: 'x' })).toEqual({ ok: true })
    expect(validateItem('recovery-codes', { codes: ['abcd'] })).toEqual({ ok: true })
  })
})

describe('CSV parsing (ENC-074)', () => {
  it('handles quotes, commas, doubled quotes, CRLF and a BOM', () => {
    const rows = parseCsv('\uFEFFname,url\r\n"A, B","say ""hi"""\r\nplain,x\n')
    expect(rows).toEqual([
      ['name', 'url'],
      ['A, B', 'say "hi"'],
      ['plain', 'x'],
    ])
  })

  it('keeps an embedded newline inside a quoted field', () => {
    expect(parseCsv('a,b\n"x\ny",z')).toEqual([
      ['a', 'b'],
      ['x\ny', 'z'],
    ])
  })

  it('drops blank lines and keeps a final row with no newline', () => {
    expect(parseCsv('a\n\nb')).toEqual([['a'], ['b']])
  })
})

describe('CSV import plan (ENC-074)', () => {
  const csv = [
    'name,login_username,login_password,login_uri,extra',
    'Mail,ann,pw1,https://mail.test,',
    ',bob,pw2,https://x.test,',
    'Wifi,,,,home network',
    'Bank,cy,pw3,http://bank.test,',
    'Forum,,pw4,,',
  ].join('\n')

  it('proposes a mapping from common headers', () => {
    expect(
      proposeMapping(['Name', 'Login_Username', 'Login_Password', 'login_uri', 'Extra', 'zzz']),
    ).toEqual({
      0: 'title',
      1: 'username',
      2: 'password',
      3: 'url',
      4: 'notes',
      5: null,
    })
  })

  it('does not map two columns to one field', () => {
    const m = proposeMapping(['name', 'title'])
    expect(m[0]).toBe('title')
    expect(m[1]).toBeNull()
  })

  it('imports, skips and counts with line numbers and reasons', () => {
    const rows = parseCsv(csv)
    const plan = planImport(rows, proposeMapping(rows[0]!))
    expect(plan.importCount).toBe(3)
    expect(plan.skipCount).toBe(2)
    expect(plan.skipped).toEqual([
      { line: 3, reason: 'missing_title' },
      { line: 5, reason: 'invalid_item', fields: ['url'] },
    ])
    expect(plan.items.map((i) => [i.line, i.kind])).toEqual([
      [2, 'login'],
      [4, 'note'],
      [6, 'login'],
    ])
  })

  it('logs item_created with source csv and no values', () => {
    const rows = parseCsv(csv)
    const plan = planImport(rows, proposeMapping(rows[0]!))
    expect(plan.logEntries[0]).toEqual({ action: 'item_created', source: 'csv', line: 2 })
    expect(JSON.stringify(plan.logEntries)).not.toContain('pw1')
  })

  it('never trims a password', () => {
    const rows = parseCsv('name,password\nA, secret ')
    const plan = planImport(rows, proposeMapping(rows[0]!))
    expect(plan.items[0]!.fields.password).toBe(' secret ')
  })
})
