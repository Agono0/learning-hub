/**
 * The anonymous principal (spec 11 PRM-100). The rules that matter: the link's role is
 * the whole capability set, comment needs a signed-in visitor, and every way a token can
 * fail answers one shape.
 */
import { describe, expect, it } from 'vitest'
import {
  anonymousCapabilities,
  checkShareReadLimit,
  decideShareComment,
  decideShareRead,
  shareBlocksToText,
  shareRateLimitKeys,
  shareReaderDirection,
  shouldSampleLastUsed,
  SHARE_LAST_USED_SAMPLE_MS,
} from '../src/permissions/anonymous'

describe('anonymous capabilities (PRM-100 rule 1)', () => {
  it('gives a viewer read and nothing else', () => {
    expect(anonymousCapabilities({ linkRole: 'viewer', signedIn: true })).toEqual(['page.read'])
  })

  it('gives a commenter link read, and comment only when the visitor is signed in', () => {
    expect(anonymousCapabilities({ linkRole: 'commenter', signedIn: false })).toEqual(['page.read'])
    expect(anonymousCapabilities({ linkRole: 'commenter', signedIn: true })).toEqual([
      'page.read',
      'page.comment',
    ])
  })
})

describe('decideShareRead (PRM-100 rules 2 and 5)', () => {
  const base = {
    linkActive: true,
    pageExists: true,
    pageTrashed: false,
    linkRole: 'viewer' as const,
    signedIn: false,
  }

  it('reads a live page', () => {
    expect(decideShareRead(base).ok).toBe(true)
  })

  it('answers one refusal for unknown, expired, revoked and trashed', () => {
    for (const patch of [{ linkActive: false }, { pageExists: false }, { pageTrashed: true }]) {
      expect(decideShareRead({ ...base, ...patch })).toEqual({ ok: false, refusal: 'not_found' })
    }
  })
})

describe('decideShareComment (PRM-100 rule 3)', () => {
  it('refuses an anonymous comment with a sign-in prompt', () => {
    const decision = decideShareComment({ signedIn: false })
    expect(decision.ok).toBe(false)
    if (!decision.ok) expect(decision.promptKey).toBe('share.comment.signIn')
  })

  it('allows a signed-in visitor to comment', () => {
    expect(decideShareComment({ signedIn: true }).ok).toBe(true)
  })
})

describe('rate limit and the sampled touch (PRM-100 rules 4 and 6)', () => {
  it('keys the limit per token and per address', () => {
    const keys = shareRateLimitKeys('hash', '203.0.113.9')
    expect(keys.tokenKey).toBe('share:token:hash')
    expect(keys.addressKey).toBe('share:addr:203.0.113.9')
  })

  it('refuses past the limit and reports a retry window', () => {
    expect(checkShareReadLimit({ count: 0 })).toMatchObject({ ok: true, remaining: 60 })
    expect(checkShareReadLimit({ count: 60 })).toMatchObject({ ok: false, retryAfterSeconds: 60 })
  })

  it('samples last_used_at once per window instead of every read', () => {
    expect(shouldSampleLastUsed(null, 1_000)).toBe(true)
    expect(shouldSampleLastUsed(1_000, 2_000)).toBe(false)
    expect(shouldSampleLastUsed(1_000, 1_000 + SHARE_LAST_USED_SAMPLE_MS)).toBe(true)
  })
})

describe('the reader renders the page, not the visitor (PRM-100 UI note)', () => {
  it('takes direction from the page language, including a regional tag', () => {
    expect(shareReaderDirection('ar')).toBe('rtl')
    expect(shareReaderDirection('ar-EG')).toBe('rtl')
    expect(shareReaderDirection('he')).toBe('rtl')
    expect(shareReaderDirection('en')).toBe('ltr')
    expect(shareReaderDirection(null)).toBe('ltr')
    expect(shareReaderDirection('')).toBe('ltr')
  })

  it('flattens blocks to their readable strings in order, skipping what it cannot read', () => {
    const blocks = [
      { type: 'paragraph', text: 'First line' },
      { type: 'heading', content: '  Heading  ' },
      { type: 'image', caption: 'A caption', src: 'x.png' },
      { type: 'divider' },
      { type: 'list', children: [{ text: 'Child one' }, { text: 'Child two' }] },
      null,
      42,
    ]
    expect(shareBlocksToText(blocks)).toEqual([
      'First line',
      'Heading',
      'A caption',
      'Child one',
      'Child two',
    ])
  })

  it('answers an empty list for anything that is not a block array', () => {
    expect(shareBlocksToText(null)).toEqual([])
    expect(shareBlocksToText({ text: 'x' })).toEqual([])
    expect(shareBlocksToText([])).toEqual([])
  })
})
