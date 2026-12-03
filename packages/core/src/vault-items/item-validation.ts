/**
 * Learning HUB: field validation per vault item kind (ENC-034). Validation
 * runs before encryption, so an invalid item never produces a blob. Errors
 * name the field, never the value.
 */

export type ItemKind = 'login' | 'card' | 'identity' | 'recovery-codes' | 'note'

export interface FieldError {
  field: string
  code:
    | 'required'
    | 'too_short'
    | 'too_long'
    | 'not_https'
    | 'bad_format'
    | 'out_of_range'
    | 'duplicate'
  /** For duplicates: the zero-based position of the repeated entry. */
  position?: number
}

export type Validation = { ok: true } | { ok: false; errors: FieldError[] }

function len(field: string, v: unknown, min: number, max: number, errors: FieldError[]): void {
  if (typeof v !== 'string' || v.length === 0) {
    if (min > 0) errors.push({ field, code: 'required' })
    return
  }
  if (v.length < min) errors.push({ field, code: 'too_short' })
  else if (v.length > max) errors.push({ field, code: 'too_long' })
}

function finish(errors: FieldError[]): Validation {
  return errors.length === 0 ? { ok: true } : { ok: false, errors }
}

/** The optional url must parse as https. */
function httpsUrl(field: string, v: unknown, errors: FieldError[]): void {
  if (v === undefined || v === null || v === '') return
  if (typeof v !== 'string') {
    errors.push({ field, code: 'bad_format' })
    return
  }
  try {
    if (new URL(v).protocol !== 'https:') errors.push({ field, code: 'not_https' })
  } catch {
    errors.push({ field, code: 'bad_format' })
  }
}

export function validateLogin(input: Record<string, unknown>): Validation {
  const errors: FieldError[] = []
  len('username', input.username, 1, 200, errors)
  // The password is never trimmed: leading or trailing spaces are part of it.
  len('password', input.password, 1, 500, errors)
  httpsUrl('url', input.url, errors)
  return finish(errors)
}

/** Digits after removing spaces and dashes. */
export function cardDigits(raw: string): string {
  return raw.replace(/[\s-]/g, '')
}

export function validateCard(input: Record<string, unknown>, now: Date = new Date()): Validation {
  const errors: FieldError[] = []
  const number = typeof input.number === 'string' ? cardDigits(input.number) : ''
  if (!number) errors.push({ field: 'number', code: 'required' })
  else if (!/^\d+$/.test(number)) errors.push({ field: 'number', code: 'bad_format' })
  else if (number.length < 12) errors.push({ field: 'number', code: 'too_short' })
  else if (number.length > 19) errors.push({ field: 'number', code: 'too_long' })

  const month = Number(input.expiryMonth)
  if (input.expiryMonth === undefined || input.expiryMonth === '')
    errors.push({ field: 'expiryMonth', code: 'required' })
  else if (!Number.isInteger(month) || month < 1 || month > 12)
    errors.push({ field: 'expiryMonth', code: 'out_of_range' })

  const year = Number(input.expiryYear)
  const thisYear = now.getUTCFullYear()
  if (input.expiryYear === undefined || input.expiryYear === '')
    errors.push({ field: 'expiryYear', code: 'required' })
  else if (!Number.isInteger(year) || year < thisYear - 1 || year > thisYear + 20) {
    errors.push({ field: 'expiryYear', code: 'out_of_range' })
  }

  const code = typeof input.securityCode === 'string' ? input.securityCode : ''
  if (!code) errors.push({ field: 'securityCode', code: 'required' })
  else if (!/^\d{3,4}$/.test(code)) errors.push({ field: 'securityCode', code: 'bad_format' })

  len('holder', input.holder, 1, 120, errors)
  return finish(errors)
}

export function validateIdentity(input: Record<string, unknown>): Validation {
  const errors: FieldError[] = []
  len('idNumber', input.idNumber, 4, 40, errors)
  len('issuer', input.issuer, 1, 120, errors)
  const exp = input.expiry
  if (exp !== undefined && exp !== null && exp !== '') {
    const ok = typeof exp === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(exp) && isRealDate(exp)
    if (!ok) errors.push({ field: 'expiry', code: 'bad_format' })
  }
  return finish(errors)
}

function isRealDate(iso: string): boolean {
  const d = new Date(`${iso}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso
}

export function validateRecoveryCodes(input: { codes?: unknown }): Validation {
  const errors: FieldError[] = []
  const codes = input.codes
  if (!Array.isArray(codes) || codes.length === 0)
    return { ok: false, errors: [{ field: 'codes', code: 'required' }] }
  if (codes.length > 100) errors.push({ field: 'codes', code: 'too_long' })
  const seen = new Map<string, number>()
  codes.forEach((c, i) => {
    if (typeof c !== 'string') {
      errors.push({ field: `codes[${i}]`, code: 'bad_format' })
      return
    }
    if (c.length < 4) errors.push({ field: `codes[${i}]`, code: 'too_short' })
    else if (c.length > 40) errors.push({ field: `codes[${i}]`, code: 'too_long' })
    if (seen.has(c))
      errors.push({ field: `codes[${i}]`, code: 'duplicate', position: seen.get(c)! })
    else seen.set(c, i)
  })
  return finish(errors)
}

/** One entry point that picks the validator for the kind. */
export function validateItem(
  kind: ItemKind,
  input: Record<string, unknown>,
  now?: Date,
): Validation {
  switch (kind) {
    case 'login':
      return validateLogin(input)
    case 'card':
      return validateCard(input, now)
    case 'identity':
      return validateIdentity(input)
    case 'recovery-codes':
      return validateRecoveryCodes(input as { codes?: unknown })
    case 'note':
      return finish(
        (() => {
          const e: FieldError[] = []
          len('title', input.title, 1, 200, e)
          return e
        })(),
      )
  }
}
