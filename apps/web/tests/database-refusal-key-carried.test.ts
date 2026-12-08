/**
 * A refusal that carries a catalog key keeps it when it leaves the server.
 *
 * A `DatabaseError` thrown by the core's own checks is the reason a change was refused, written for
 * the person. When the refusal is one a person reads it carries a catalog key beside its message
 * (`DatabaseError.messageKey`, #3391). `databaseAction` answers with the code and the message, so the
 * key has to travel with them or the other end has no way to say the sentence in the reader's
 * language. A refusal with no key answers exactly as it did.
 *
 * The messages here are the test's own, not a catalog sentence: what travels is the key, and a copy
 * change must not have to reach this file.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { DatabaseError } from '@learning-hub/core/databases/index'
import { DATABASE_REFUSAL_KEYS } from '@learning-hub/core/databases/refusals'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'db-refusal-key-')), 'db.sqlite')

let root: typeof import('@/server/handlers/databases/route')

beforeAll(async () => {
  root = await import('@/server/handlers/databases/route')
})

/** What `databaseAction` answered with: the refusal it threw, or the value the work returned. */
async function answered(fn: () => never): Promise<unknown> {
  try {
    return await root.databaseAction(fn)
  } catch (error) {
    return error
  }
}

it('carries the catalog key beside the code and the message', async () => {
  const error = (await answered(() => {
    throw new DatabaseError(
      'invalid_value',
      'refused for this test',
      DATABASE_REFUSAL_KEYS.dateRangeEndsBeforeStart,
    )
  })) as { status: number; message: string; detail?: Record<string, unknown> }

  expect(error.status).toBe(400)
  expect(error.message).toBe('refused for this test')
  expect(error.detail).toEqual({
    code: 'invalid_value',
    messageKey: DATABASE_REFUSAL_KEYS.dateRangeEndsBeforeStart,
  })
})

it('answers a refusal with no key with the code alone', async () => {
  const error = (await answered(() => {
    throw new DatabaseError('invalid_value', 'refused for this test')
  })) as { status: number; detail?: Record<string, unknown> }

  expect(error.status).toBe(400)
  expect(Object.keys(error.detail ?? {})).toEqual(['code'])
})
