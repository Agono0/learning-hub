import { describe, expect, it } from 'vitest'
import {
  DATABASE_REFUSAL_KEYS,
  DatabaseError,
  validateCell,
  type DatabaseProperty,
} from '@learning-hub/core/databases/index'
import { ar } from '@learning-hub/core/i18n/catalogs/ar'
import { en as wholeEn } from '@learning-hub/core/i18n/catalogs/en'
import { en as databasesEn } from '@learning-hub/core/i18n/catalogs/lanes/l1-editor-databases'
import { en as s4En } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { bulkRefusalText, databaseRefusalText, refusedPlanError } from '../src/lib/database-refusal'
import { HubApiError } from '../src/lib/transport'
import { writeFailureText } from '../src/lib/write-failure'

const WHAT = s4En['s4.el.failure.what.change']
/** The English sentence the catalog owns for the refusal this file is about. */
const REASON = databasesEn[DATABASE_REFUSAL_KEYS.dateRangeEndsBeforeStart]
const DATE_PROPERTY: DatabaseProperty = {
  id: 'due',
  name: 'Due',
  type: 'date',
  config: {},
  position: 'a0',
  deletedAt: null,
}

/** The refusal the core itself throws for a range whose end is before its start. */
function coreRefusal(): DatabaseError {
  try {
    validateCell(DATE_PROPERTY, { start: '2026-03-02', end: '2026-03-01', hasTime: false })
  } catch (err) {
    if (err instanceof DatabaseError) return err
    throw err
  }
  throw new Error('the core accepted a date range that ends before it starts')
}

/** The same refusal as the server answers it: the key rides in `detail` beside the code (#3391). */
function serverRefusal(withKey = true): HubApiError {
  return new HubApiError(400, 'refused', {
    code: 'invalid_value',
    ...(withKey ? { messageKey: DATABASE_REFUSAL_KEYS.dateRangeEndsBeforeStart } : {}),
  })
}

describe('databaseRefusalText', () => {
  it('says why when the core refused the change', () => {
    const text = databaseRefusalText(new DatabaseError('invalid_value', REASON), WHAT)
    expect(text).toBe(REASON)
  })

  it('keeps the shared words for anything else, never the raw message', () => {
    const text = databaseRefusalText(
      new Error('SQLITE_BUSY: database is locked'),
      s4En['s4.el.failure.what.change'],
    )
    expect(text).toContain("Couldn't save that change")
    expect(text).not.toContain('SQLITE_BUSY')
  })

  it('does not trust a message-less database error', () => {
    expect(
      databaseRefusalText(
        new DatabaseError('invalid_value', ' '),
        s4En['s4.el.failure.what.change'],
      ),
    ).toContain("Couldn't save that change")
  })

  it('carries a catalog key on the refusal the core throws, next to its English message', () => {
    const err = coreRefusal()
    expect(err.message).toBe(REASON)
    expect(err.messageKey).toBe(DATABASE_REFUSAL_KEYS.dateRangeEndsBeforeStart)
  })

  it('keeps that sentence in both catalogs, and the Arabic is a translation of it', () => {
    const key = DATABASE_REFUSAL_KEYS.dateRangeEndsBeforeStart
    expect(wholeEn[key]).toBe(REASON)
    expect(ar[key]).toMatch(/[\u0600-\u06FF]/)
    expect(ar[key]).not.toBe(REASON)
  })

  it('shows the reason in the language the reader is reading', () => {
    const key = DATABASE_REFUSAL_KEYS.dateRangeEndsBeforeStart
    expect(databaseRefusalText(coreRefusal(), WHAT, 'ar')).toBe(ar[key])
  })

  it('keeps the core sentence for an English reader, and for a language with no catalog', () => {
    expect(databaseRefusalText(coreRefusal(), WHAT, 'en')).toBe(REASON)
    expect(databaseRefusalText(coreRefusal(), WHAT, 'fr')).toBe(REASON)
  })

  it('says the reason in the reader\'s language when the server refused the change', () => {
    const key = DATABASE_REFUSAL_KEYS.dateRangeEndsBeforeStart
    expect(databaseRefusalText(serverRefusal(), WHAT, 'ar')).toBe(ar[key])
  })

  it('keeps the words it had for an English reader, and for a refusal with no key', () => {
    const keyed = serverRefusal()
    expect(databaseRefusalText(keyed, WHAT, 'en')).toBe(writeFailureText(keyed, WHAT))
    const bare = new HubApiError(400, 'refused', { code: 'invalid_value' })
    expect(databaseRefusalText(bare, WHAT, 'ar')).toBe(writeFailureText(bare, WHAT))
  })
})

describe('bulkRefusalText', () => {
  const KEY = DATABASE_REFUSAL_KEYS.dateRangeEndsBeforeStart

  it('keeps the message for a refusal that carries no key', () => {
    expect(bulkRefusalText({ message: REASON }, 'ar')).toBe(REASON)
  })

  it('says the reason in the reader\'s language when the refusal carries a key', () => {
    expect(bulkRefusalText({ message: REASON, messageKey: KEY }, 'ar')).toBe(ar[KEY])
  })

  it('keeps the message for an English reader, and for a language with no catalog', () => {
    expect(bulkRefusalText({ message: REASON, messageKey: KEY }, 'en')).toBe(REASON)
    expect(bulkRefusalText({ message: REASON, messageKey: KEY }, 'fr')).toBe(REASON)
  })
})

describe('refusedPlanError', () => {
  const KEY = DATABASE_REFUSAL_KEYS.dateRangeEndsBeforeStart

  it('carries the plan\'s key, so the reason speaks the reader\'s language', () => {
    const err = refusedPlanError([{ message: REASON, messageKey: KEY }])
    expect(err).toBeInstanceOf(DatabaseError)
    expect(databaseRefusalText(err, WHAT, 'ar')).toBe(ar[KEY])
  })

  it('keeps the joined messages for a plan whose refusals carry no key', () => {
    const err = refusedPlanError([{ message: REASON }, { message: 'row 2' }])
    expect(err).not.toBeInstanceOf(DatabaseError)
    expect(err.message).toBe(`${REASON}; row 2`)
    expect(databaseRefusalText(err, WHAT, 'ar')).toBe(writeFailureText(err, WHAT))
  })

  it('keeps the joined messages when the refused rows carry different keys', () => {
    const err = refusedPlanError([
      { message: REASON, messageKey: KEY },
      { message: 'row 2', messageKey: DATABASE_REFUSAL_KEYS.textTooLong },
    ])
    expect(err).not.toBeInstanceOf(DatabaseError)
    expect(databaseRefusalText(err, WHAT, 'ar')).toBe(writeFailureText(err, WHAT))
  })

  it('uses one key shared by every refused row', () => {
    const err = refusedPlanError([
      { message: REASON, messageKey: KEY },
      { message: 'row 2', messageKey: KEY },
    ])
    expect(databaseRefusalText(err, WHAT, 'ar')).toBe(ar[KEY])
  })
})

describe('DATABASE_REFUSAL_KEYS', () => {
  it('has a sentence in both catalogs for every refusal a person can reach', () => {
    for (const key of Object.values(DATABASE_REFUSAL_KEYS)) {
      expect(wholeEn[key], key).toBeTruthy()
      expect(ar[key], key).toMatch(/[\u0600-\u06FF]/)
      expect(ar[key], key).not.toBe(wholeEn[key])
    }
  })
})
