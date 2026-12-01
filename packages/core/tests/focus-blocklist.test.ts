import { describe, expect, it } from 'vitest'
import { buildDnrRules, DEFAULT_ALLOWED_DOMAINS, isDomainAllowed } from '../src/focus-lock'
import {
  BLOCKLIST_LIMITS,
  blocklistConflicts,
  buildBlockDnrRules,
  decideNavigation,
  defaultAllowedDomains,
  findBlockMatch,
  isHostBlocked,
  matchesBlockEntry,
  parseBlockEntry,
  parseBlockList,
  type BlockEntry,
} from '../src/focus-lock/blocklist'

const entry = (pattern: string, scope: 'host' | 'suffix' = 'suffix'): BlockEntry => ({
  pattern,
  scope,
})

describe('block list entries (LOK-102, LOK-501)', () => {
  it('turns a pasted URL into a bare hostname', () => {
    expect(parseBlockEntry('https://www.Example.com:8080/a?b#c')).toMatchObject({
      ok: true,
      pattern: 'example.com',
      scope: 'suffix',
    })
    expect(parseBlockEntry('*.youtube.com').pattern).toBe('youtube.com')
    expect(parseBlockEntry('.reddit.com').pattern).toBe('reddit.com')
  })

  it('refuses credentials, empties, single labels and over-long entries', () => {
    expect(parseBlockEntry('user:pw@site.com')).toMatchObject({ ok: false, error: 'credentials' })
    expect(parseBlockEntry('   ')).toMatchObject({ ok: false, error: 'empty' })
    expect(parseBlockEntry('youtube')).toMatchObject({ ok: false, error: 'invalid' })
    expect(parseBlockEntry('x'.repeat(BLOCKLIST_LIMITS.entryMaxLength + 1))).toMatchObject({
      ok: false,
      error: 'too-long',
    })
    expect(
      parseBlockEntry('reddit.com', 'y'.repeat(BLOCKLIST_LIMITS.noteMaxLength + 1)),
    ).toMatchObject({ ok: false, error: 'too-long' })
  })

  it('matches a host and its subdomains on a label boundary only', () => {
    expect(matchesBlockEntry('youtube.com', entry('youtube.com'))).toBe(true)
    expect(matchesBlockEntry('music.youtube.com', entry('youtube.com'))).toBe(true)
    expect(matchesBlockEntry('notyoutube.com', entry('youtube.com'))).toBe(false)
    // Host scope blocks one host, not its subdomains.
    expect(matchesBlockEntry('music.youtube.com', entry('youtube.com', 'host'))).toBe(false)
    expect(matchesBlockEntry('youtube.com', entry('youtube.com', 'host'))).toBe(true)
    // `www.` is stripped by normalizeDomain (LOK-102), so a host-scope entry
    // matches www.<host> as the same host rather than as a subdomain.
    expect(matchesBlockEntry('www.youtube.com', entry('youtube.com', 'host'))).toBe(true)
  })

  it('picks the most specific matching entry', () => {
    const entries = [entry('youtube.com'), entry('music.youtube.com')]
    expect(findBlockMatch('music.youtube.com', entries)?.pattern).toBe('music.youtube.com')
    expect(findBlockMatch('www.youtube.com', entries)?.pattern).toBe('youtube.com')
    expect(findBlockMatch('example.com', entries)).toBeNull()
    expect(isHostBlocked('example.com', entries)).toBe(false)
  })

  it('validates a whole list, de-duplicates it and reports what it refused', () => {
    const parsed = parseBlockList({
      entries: [
        { pattern: 'https://youtube.com/watch?v=1' },
        { pattern: 'youtube.com' },
        { pattern: 'mail.example.com', scope: 'host' },
        { pattern: '??' },
      ],
    })
    expect(parsed.entries).toEqual([
      { pattern: 'youtube.com', scope: 'suffix', note: undefined },
      { pattern: 'mail.example.com', scope: 'host', note: undefined },
    ])
    expect(parsed.errors).toEqual([{ pattern: '??', error: 'invalid' }])
  })

  it('caps a list at the entry limit and reports the overflow', () => {
    const many = Array.from({ length: BLOCKLIST_LIMITS.maxEntries + 1 }, (_, i) => ({
      pattern: `site${i}.example.com`,
    }))
    const parsed = parseBlockList({ entries: many })
    expect(parsed.entries).toHaveLength(BLOCKLIST_LIMITS.maxEntries)
    expect(parsed.errors).toEqual([{ pattern: 'site500.example.com', error: 'list-full' }])
  })
})

describe('navigation decision (LOK-101 extension)', () => {
  const lock = { active: true, domains: ['example.com', 'wikipedia.org'] }

  it('always allows loopback, including the IPv6 literal', () => {
    for (const host of ['localhost', '127.0.0.1', '::1', '[::1]', 'app.localhost']) {
      expect(decideNavigation({ host, lock, blocklist: [entry('localhost')] })).toMatchObject({
        outcome: 'allow',
        reason: 'loopback',
      })
    }
  })

  it('lets the running lock decide, whatever the block list says', () => {
    expect(
      decideNavigation({ host: 'example.com', lock, blocklist: [entry('example.com')] }).outcome,
    ).toBe('allow')
    expect(decideNavigation({ host: 'twitter.com', lock, blocklist: [] }).outcome).toBe('block')
  })

  it('uses the block list when no lock runs', () => {
    const decision = decideNavigation({
      host: 'twitter.com',
      lock: null,
      blocklist: [entry('twitter.com')],
    })
    expect(decision).toMatchObject({ outcome: 'block', reason: 'blocklist' })
    expect(decision.matched?.pattern).toBe('twitter.com')
    expect(decision.messageKey).toBe('focus.block.reason.blocklist')
  })

  it('allows anything else when no lock runs and nothing is blocked', () => {
    expect(
      decideNavigation({ host: 'wikipedia.org', lock: null, blocklist: [entry('twitter.com')] }),
    ).toMatchObject({ outcome: 'allow', reason: 'allowed' })
  })

  it('treats an ended lock as no lock', () => {
    const ended = { active: false, domains: [] }
    expect(decideNavigation({ host: 'twitter.com', lock: ended, blocklist: [] }).outcome).toBe(
      'allow',
    )
  })

  it('names the entries a saved allowlist already permits', () => {
    const conflicts = blocklistConflicts(
      [entry('youtube.com'), entry('twitter.com'), entry('music.youtube.com')],
      ['youtube.com', 'wikipedia.org'],
    )
    expect(conflicts.map((c) => c.entry.pattern)).toEqual(['youtube.com', 'music.youtube.com'])
    expect(conflicts[0]!.allowedBy).toBe('youtube.com')
  })

  it('exposes the domains every lock always carries', () => {
    expect(defaultAllowedDomains()).toEqual([...DEFAULT_ALLOWED_DOMAINS])
  })
})

describe('block list DNR rules (LOK-301 boundary)', () => {
  it('emits one priority 3 redirect per entry, above the allowlist', () => {
    const rules = buildBlockDnrRules({ blocked: [entry('twitter.com'), entry('twitter.com')] })
    expect(rules).toHaveLength(1)
    expect(rules[0]).toMatchObject({
      id: 1,
      priority: 3,
      action: { type: 'redirect', redirect: { extensionPath: '/blocked.html' } },
      condition: { requestDomains: ['twitter.com'], resourceTypes: ['main_frame'] },
    })
  })

  it('narrows a host-scoped entry with a URL filter', () => {
    const rules = buildBlockDnrRules({ blocked: [entry('mail.example.com', 'host')], firstId: 40 })
    expect(rules[0]).toMatchObject({
      id: 40,
      condition: { requestDomains: ['mail.example.com'], urlFilter: '||mail.example.com^' },
    })
  })

  it('merges into the shipped rule set without changing it', () => {
    const plain = buildDnrRules({ domains: ['example.com'] })
    const withBlocks = buildDnrRules({ domains: ['example.com'], blockedDomains: ['twitter.com'] })
    expect(withBlocks).toHaveLength(plain.length + 1)
    expect(withBlocks.filter((r) => r.priority === 1)).toHaveLength(1)
    expect(withBlocks.find((r) => r.priority === 1)?.id).toBe(999999)
    expect(
      withBlocks.filter((r) => r.priority === 3).map((r) => r.condition.requestDomains),
    ).toEqual([['twitter.com']])
    expect(plain.every((rule) => rule.priority !== 3)).toBe(true)
  })

  it('keeps the allowlist matching the block list uses', () => {
    expect(isDomainAllowed('music.youtube.com', ['youtube.com'])).toBe(true)
  })
})
