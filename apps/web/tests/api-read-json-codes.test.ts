/**
 * The web API's own zod boundaries answer with a code, not only a sentence (AMB-4).
 *
 * `readJson` and `readQuery` used to throw an `ApiError` with the right status and message and no
 * `code`, while the reading handlers and the worker already answered `{ error, code }`. A client
 * could therefore tell a malformed body from a wrong one only by parsing English. These cases hold
 * the three codes to the existing tokens.
 */
import { describe, it, expect } from 'vitest'
import { z } from 'zod'
import { ApiError, readJson, readQuery } from '@/lib/api'

const schema = z.object({ name: z.string() })

const post = (body: string) =>
  new Request('http://localhost/api/thing', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
  })

async function refusal(run: () => Promise<unknown> | unknown): Promise<ApiError> {
  try {
    await run()
  } catch (error) {
    return error as ApiError
  }
  throw new Error('expected a refusal')
}

describe('readJson codes', () => {
  it('codes a body that is not JSON as invalid_json', async () => {
    const error = await refusal(() => readJson(post('{nope'), schema))
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(400)
    expect(error.code).toBe('invalid_json')
    expect(error.message).toBe('Request body must be valid JSON')
  })

  it('codes a body that fails validation as invalid_body and keeps the issues as detail', async () => {
    const error = await refusal(() => readJson(post('{"name":2}'), schema))
    expect(error.status).toBe(400)
    expect(error.code).toBe('invalid_body')
    expect(error.message).toBe('Invalid request body')
    expect(error.detail).toEqual([{ path: 'name', message: expect.any(String) }])
  })

  it('still reads a body that fits', async () => {
    await expect(readJson(post('{"name":"ok"}'), schema)).resolves.toEqual({ name: 'ok' })
  })
})

describe('readQuery codes', () => {
  it('codes query parameters that do not fit as invalid_query', async () => {
    const error = await refusal(() =>
      readQuery(new Request('http://localhost/api/thing?name='), schema),
    )
    expect(error.status).toBe(400)
    expect(error.code).toBe('invalid_query')
    expect(error.message).toBe('Invalid query parameters')
  })
})
