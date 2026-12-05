import { describe, expect, it } from 'vitest'
import {
  checkBodySize,
  errorEnvelope,
  exceededBodyLimit,
  INVALID_BODY_MESSAGE,
  INVALID_QUERY_MESSAGE,
  issueDetail,
  mapError,
  MAX_BODY_BYTES,
  PAYLOAD_TOO_LARGE_STATUS,
} from '../src/platform-server/http'

describe('body limits (PLAT-1774)', () => {
  it('accepts a body at or under one mebibyte', () => {
    expect(checkBodySize(String(MAX_BODY_BYTES)).ok).toBe(true)
    expect(checkBodySize('0').ok).toBe(true)
  })

  it('refuses a declared length over the limit with 413 before reading', () => {
    expect(checkBodySize(String(MAX_BODY_BYTES + 1))).toEqual({
      ok: false,
      status: PAYLOAD_TOO_LARGE_STATUS,
      message: 'Request body too large',
    })
  })

  it('allows an absent or unparseable length, because the streamed count still applies', () => {
    expect(checkBodySize(null).ok).toBe(true)
    expect(checkBodySize(undefined).ok).toBe(true)
    expect(checkBodySize('not-a-number').ok).toBe(true)
  })

  it('applies the same limit to the streamed byte count', () => {
    expect(exceededBodyLimit(MAX_BODY_BYTES)).toBe(false)
    expect(exceededBodyLimit(MAX_BODY_BYTES + 1)).toBe(true)
    expect(exceededBodyLimit(5, 4)).toBe(true)
  })
})

describe('error mapping (PLAT-1774)', () => {
  it('lets an API error carry its own status, message and detail', () => {
    const err = Object.assign(new Error('Nope'), {
      name: 'ApiError',
      status: 418,
      detail: { why: 'teapot' },
    })
    expect(mapError(err)).toEqual({
      status: 418,
      message: 'Nope',
      detail: { why: 'teapot' },
      sanitized: false,
    })
  })

  it('maps a missing card to 404 and a validation failure to 400', () => {
    expect(
      mapError(Object.assign(new Error('Card not found'), { name: 'CardNotFoundError' })),
    ).toMatchObject({ status: 404, sanitized: false })
    expect(
      mapError(Object.assign(new Error('bad input'), { name: 'ValidationError' })),
    ).toMatchObject({
      status: 400,
      sanitized: false,
    })
  })

  it('sanitizes a status-bearing error that is not an API error', () => {
    // A transport error with a status is not an ApiError, and its message is exactly the string that
    // names a host, a path or a query. The server checks instanceof; this says the same.
    const err = Object.assign(new Error('connect ECONNREFUSED 10.0.0.5:5432'), { status: 503 })
    expect(mapError(err)).toEqual({ status: 500, message: 'Internal error', sanitized: true })
  })

  it('sanitizes anything else to 500 Internal error and marks it for logging', () => {
    expect(mapError(new Error('ENOENT /home/user/.secret'))).toEqual({
      status: 500,
      message: 'Internal error',
      sanitized: true,
    })
    expect(mapError('a thrown string')).toMatchObject({ status: 500, sanitized: true })
    expect(mapError(null)).toMatchObject({ status: 500, sanitized: true })
  })

  it('never echoes the original message of an unhandled error', () => {
    const mapped = mapError(new Error('connect ECONNREFUSED 127.0.0.1:5432'))
    expect(JSON.stringify(mapped)).not.toContain('ECONNREFUSED')
  })
})

describe('envelope shape (PLAT-1774)', () => {
  it('carries detail only when there is one', () => {
    expect(errorEnvelope('Not found: GET /nope')).toEqual({ error: 'Not found: GET /nope' })
    expect(errorEnvelope('Invalid request body', [{ path: 'id', message: 'Required' }])).toEqual({
      error: 'Invalid request body',
      detail: [{ path: 'id', message: 'Required' }],
    })
  })

  it('keeps a null detail rather than dropping it', () => {
    expect(errorEnvelope('x', null)).toEqual({ error: 'x', detail: null })
  })

  it('flattens an issue path to a dotted string', () => {
    expect(
      issueDetail([
        { path: ['deckId'], message: 'Required' },
        { path: ['cards', 0, 'grade'], message: 'Too small' },
      ]),
    ).toEqual([
      { path: 'deckId', message: 'Required' },
      { path: 'cards.0.grade', message: 'Too small' },
    ])
  })

  it('keeps the recorded message strings', () => {
    // The JSON message is not pinned here: it is asserted where it is sent, in
    // webhooks-inbound.test.ts, because a constant asserting its own literal is a test that
    // pins a declaration and never notices if the handler stops using it.
    expect(INVALID_BODY_MESSAGE).toBe('Invalid request body')
    expect(INVALID_QUERY_MESSAGE).toBe('Invalid query parameters')
  })
})
