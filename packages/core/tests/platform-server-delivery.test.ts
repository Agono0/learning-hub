import { describe, expect, it } from 'vitest'
import {
  DELIVERY_TIMEOUT_MS,
  describeFailure,
  isRedirectStatus,
  REDACTED,
  redirectHost,
  secretFragments,
} from '../src/platform-server/delivery'

const hook = 'https://user:pw@hooks.test/ingest/abc123?token=sekrit&x=1#frag'

describe('webhook redaction (PLAT-1774)', () => {
  it('keeps the error name and message but removes every part of the URL', () => {
    const described = describeFailure(new Error(`POST ${hook} failed`), hook)
    expect(described).toBe(`Error: POST ${REDACTED} failed`)
    expect(described).not.toContain('hooks.test')
    expect(described).not.toContain('sekrit')
    expect(described).not.toContain('abc123')
    expect(described).not.toContain('pw')
  })

  it('redacts path, query, userinfo and fragment; a bare host alone survives', () => {
    // The implementation builds its fragment list from the URL, its href, its
    // userinfo, its path segments, its query and its fragment. The hostname on
    // its own is not in that list, so a message that names only the host keeps
    // it. Stated here rather than fixed, because this port must match what
    // ships; the secret in a webhook URL is the path and query, not the host.
    const described = describeFailure(new Error('connect ECONNREFUSED hooks.test:443'), hook)
    expect(described).toContain('hooks.test')
    expect(described).not.toContain('sekrit')
    expect(described).not.toContain('abc123')
  })

  it('describes a non-Error throw without stringifying it', () => {
    const described = describeFailure({ secret: hook }, hook)
    expect(described).toBe('non-error thrown')
    expect(described).not.toContain(hook)
  })

  it('keeps fragments shorter than three characters out of the list', () => {
    const fragments = secretFragments('https://h.test/a?b=cd')
    expect(fragments.every((f) => f.length >= 3)).toBe(true)
  })

  it('survives a URL it cannot parse, still redacting the raw string', () => {
    // An unparseable URL is still a fragment (nine characters here), so the
    // raw string is redacted wherever it appears in the message.
    expect(describeFailure(new Error('bad not-a-url here'), 'not-a-url')).toBe(
      'Error: bad [redacted] here',
    )
  })
})

describe('redirect classification (PLAT-1774)', () => {
  it('treats 3xx as a redirect and nothing else as one', () => {
    for (const status of [300, 301, 302, 303, 307, 308, 399])
      expect(isRedirectStatus(status)).toBe(true)
    for (const status of [200, 201, 204, 400, 500]) expect(isRedirectStatus(status)).toBe(false)
  })

  it('logs only the redirect host, never the path or query', () => {
    expect(redirectHost('https://elsewhere.test/x?token=abc', 'https://hooks.test/hook')).toBe(
      'elsewhere.test',
    )
    expect(redirectHost('/relative/path?secret=1', 'https://hooks.test/hook')).toBe('hooks.test')
  })

  it('names a missing or unparseable Location instead of guessing', () => {
    expect(redirectHost(null, 'https://hooks.test/hook')).toBe('none')
    expect(redirectHost('http://[bad', 'https://hooks.test/hook')).toBe('unparseable')
  })

  it('keeps the delivery timeout at three seconds', () => {
    expect(DELIVERY_TIMEOUT_MS).toBe(3000)
  })
})
