import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  bodyOverCap,
  envelopeFor,
  isJsonContentType,
  leaksInternals,
  MAX_BODY_BYTES,
} from '../src/platform-server-http'

const httpSource = readFileSync(
  new URL('../../../apps/server/src/http.ts', import.meta.url),
  'utf8',
)

describe('PLAT-1023 server HTTP helpers and envelope', () => {
  it('rule 1: the envelope maps not-found, validation and everything else', () => {
    expect(envelopeFor({ name: 'CardNotFoundError', message: 'no card' })).toEqual({
      status: 404,
      body: { error: 'no card' },
    })
    expect(envelopeFor({ status: 400, message: 'bad' })).toEqual({
      status: 400,
      body: { error: 'bad' },
    })
    expect(envelopeFor({ name: 'ValidationError', message: 'bad' }).status).toBe(400)
  })

  it('acceptance 3: an unexpected throw is a sanitized 500 with no internals', () => {
    const shown = envelopeFor(new Error('SQLITE_ERROR: no such table: users') as never)
    expect(shown.status).toBe(500)
    expect(shown.body.error).toBe('Internal error')
    expect(JSON.stringify(shown.body)).not.toContain('SQLITE')
    expect(leaksInternals()).toBe(false)
  })

  it('acceptance 2: a 2 MiB body is refused before parsing', () => {
    expect(MAX_BODY_BYTES).toBe(1024 * 1024)
    expect(bodyOverCap(MAX_BODY_BYTES)).toBe(false)
    expect(bodyOverCap(2 * 1024 * 1024)).toBe(true)
    expect(httpSource).toContain('const MAX_BODY_BYTES = 1024 * 1024')
  })

  it('rule 5: the content type check tolerates parameters', () => {
    expect(isJsonContentType('application/json')).toBe(true)
    expect(isJsonContentType('application/json; charset=utf-8')).toBe(true)
    expect(isJsonContentType('text/plain')).toBe(false)
    expect(isJsonContentType(null)).toBe(false)
  })
})
