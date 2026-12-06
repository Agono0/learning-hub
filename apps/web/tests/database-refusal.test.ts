import { describe, expect, it } from 'vitest'
import { DatabaseError } from '@learning-hub/core/databases/index'
import { en as s4En } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { databaseRefusalText } from '../src/lib/database-refusal'

describe('databaseRefusalText', () => {
  it('says why when the core refused the change', () => {
    const text = databaseRefusalText(
      new DatabaseError('invalid_value', 'Date range ends before it starts'),
      s4En['s4.el.failure.what.change'],
    )
    expect(text).toBe('Date range ends before it starts')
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
})
