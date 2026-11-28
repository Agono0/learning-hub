import { describe, expect, it } from 'vitest'

import {
  buildShareLink,
  normalizeHostBaseUrl,
  parseShareTarget,
  SHARE_LINK_PATH,
} from '../src/share-channels/links'
import { createChannel } from '../src/share-channels/engine'

describe('share links', () => {
  it('round-trips a link channel', () => {
    const link = buildShareLink({ origin: 'https://hub.example', channelId: 'ch-phys' })
    expect(link).toBe(`https://hub.example${SHARE_LINK_PATH}?v=2&c=ch-phys`)
    expect(parseShareTarget(link)).toEqual({
      kind: 'link',
      parts: { channelId: 'ch-phys', hostBaseUrl: 'https://hub.example' },
    })
  })

  it('keeps the invite token in the fragment only', () => {
    const link = buildShareLink({
      origin: 'https://hub.example',
      channelId: 'ch-phys',
      inviteToken: 'lh2.abcdefghijklmnopqrstuv',
    })
    expect(link).toContain('#t=lh2.abcdefghijklmnopqrstuv')
    expect(link.split('#')[0]).not.toContain('lh2.')
    const parsed = parseShareTarget(link)
    expect(parsed.kind).toBe('link')
    if (parsed.kind !== 'link') return
    expect(parsed.parts.inviteToken).toBe('lh2.abcdefghijklmnopqrstuv')
  })

  it('writes a host that differs from the link origin', () => {
    const link = buildShareLink({
      origin: 'https://app.example',
      channelId: 'ch-1',
      hostBaseUrl: 'https://hub.example/base',
    })
    expect(link).toContain('h=https%3A%2F%2Fhub.example%2Fbase')
    const parsed = parseShareTarget(link)
    if (parsed.kind !== 'link') throw new Error('expected a link')
    expect(parsed.parts.hostBaseUrl).toBe('https://hub.example/base')
  })

  it('accepts a relative join path without inventing a host', () => {
    const parsed = parseShareTarget('/shared/join?v=2&c=ch-1#t=lh2.abcdefghijklmnopqrstuv')
    if (parsed.kind !== 'link') throw new Error('expected a link')
    expect(parsed.parts).toEqual({
      channelId: 'ch-1',
      inviteToken: 'lh2.abcdefghijklmnopqrstuv',
    })
  })

  it('accepts a pasted manifest as the offline fallback', () => {
    const manifest = createChannel({
      channelId: 'ch-1',
      type: 'deck',
      title: 'T',
      authorHandle: 'a',
      visibility: 'link',
      items: [{ id: 'i1', content: { front: 'f', back: 'b' } }],
      now: '2026-01-01T00:00:00Z',
    })
    const parsed = parseShareTarget(JSON.stringify(manifest))
    expect(parsed.kind).toBe('manifest')
  })

  it('rejects bad input without throwing', () => {
    expect(parseShareTarget('').kind).toBe('invalid')
    expect(parseShareTarget('not a link').kind).toBe('invalid')
    expect(parseShareTarget('{bad json').kind).toBe('invalid')
    expect(parseShareTarget('{"hello":1}').kind).toBe('invalid')
    expect(parseShareTarget('https://hub.example/other?c=ch-1').kind).toBe('invalid')
    expect(parseShareTarget('/shared/join?v=9&c=ch-1').kind).toBe('invalid')
    expect(parseShareTarget('/shared/join?v=2').kind).toBe('invalid')
  })

  it('normalizes hosts and refuses unsafe ones', () => {
    expect(normalizeHostBaseUrl('https://hub.example/')).toBe('https://hub.example')
    expect(normalizeHostBaseUrl('http://localhost:3000/')).toBe('http://localhost:3000')
    expect(normalizeHostBaseUrl('http://hub.example')).toBeNull()
    expect(normalizeHostBaseUrl('javascript:alert(1)')).toBeNull()
    expect(normalizeHostBaseUrl('https://user:pw@hub.example')).toBeNull()
    expect(normalizeHostBaseUrl('https://hub.example/?q=1')).toBeNull()
  })
})
