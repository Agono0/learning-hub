import { describe, expect, it } from 'vitest'
import {
  SECRET_KEYS,
  redactHeaders,
  redactQueryString,
  redactValue,
  safeError,
  stripAbsolutePaths,
} from '@learning-hub/core/permissions/redact'
import { REDACTED } from '@learning-hub/core'

const FIXTURE = {
  authorization: 'Bearer sk-live-123',
  cookie: 'sid=abc',
  'set-cookie': 'sid=abc; HttpOnly',
  token: 'tok_9',
  api_key: 'key_7',
  secret: 'shh',
  password: 'hunter2',
  passphrase: 'correct horse',
  priv_key: '-----BEGIN-----',
  session: 'sess_1',
  nested: { token: 'tok_nested', keep: 'visible' },
  list: [{ password: 'p' }, { keep: 1 }],
}

describe('secret redaction (PRM-078)', () => {
  it('covers every listed key in a nested body', () => {
    const out = JSON.stringify(redactValue(FIXTURE))
    for (const key of SECRET_KEYS) {
      expect(out).not.toContain(String((FIXTURE as Record<string, unknown>)[key]))
    }
    expect(out).not.toContain('tok_nested')
    expect(out).toContain('visible')
    expect(out).toContain('"keep":1')
  })

  it('redacts headers', () => {
    const out = redactHeaders({ Authorization: 'Bearer x', Cookie: 'a=b', Accept: 'json' })
    expect(out.Authorization).toBe(REDACTED)
    expect(out.Cookie).toBe(REDACTED)
    expect(out.Accept).toBe('json')
  })

  it('redacts a query string and keeps the rest', () => {
    const out = redactQueryString('https://api.example.com/x?token=abc&page=2')
    expect(out).toContain('page=2')
    expect(out).not.toContain('abc')
    expect(redactQueryString('?api_key=k&q=hi')).not.toContain('=k')
  })

  it('leaves an address with no query exactly as it was', () => {
    // An address with nothing after the path has no query to redact, so it must come back
    // untouched rather than percent-encoded as if it were a bare query string.
    expect(redactQueryString('https://api.example.com/x')).toBe('https://api.example.com/x')
    expect(redactQueryString('api.example.com/x')).toBe('api.example.com/x')
  })

  it('strips absolute paths from a stack trace', () => {
    const stack = 'at fn (/home/sandbox/lh/apps/web/src/lib/x.ts:12:3)'
    const out = stripAbsolutePaths(stack)
    expect(out).not.toContain('/home/sandbox')
    expect(out).toContain('x.ts')
  })

  it('gives the error screen a code and a catalog key, not the raw message', () => {
    const err = new TypeError('failed with token tok_9')
    const safe = safeError(err)
    expect(safe).toEqual({ code: 'TypeError', messageKey: 'error.unexpected' })
    expect(JSON.stringify(safe)).not.toContain('tok_9')
  })
})

describe('the diagnostics log is the redaction boundary (PRM-078)', () => {
  it('stores a redacted value for a secret-shaped field', async () => {
    const { createLog } = await import('../src/lib/log')
    const log = createLog({ level: 'debug' })
    const entry = log.error('x', 'log.test', { apiToken: 'tok_9', count: 2 })
    expect(entry?.fields.apiToken).toBe(REDACTED)
    expect(entry?.fields.count).toBe(2)
    expect(JSON.stringify(entry)).not.toContain('tok_9')
  })
})
