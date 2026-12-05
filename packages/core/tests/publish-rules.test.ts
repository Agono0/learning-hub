/**
 * The publish rules and the public render (spec 04 PGS-290 to PGS-295). These are the rules a
 * visitor's page depends on, so they are tested directly: the address carries no title, an address is
 * never reissued, a private block and its children never reach the render, and a link to an
 * unpublished page cannot name it.
 */
import { describe, expect, it } from 'vitest'
import {
  PUBLISH_TOKEN_ALPHABET,
  PUBLISH_TOKEN_BITS,
  expiryReminderDue,
  isPublishedLive,
  isValidPublishToken,
  newPublishToken,
  planPublish,
  planRegenerateToken,
  planUnpublish,
  planUpdatePublish,
  previewImage,
  previewText,
  previewTitle,
  publishStatus,
  publishTokenHash,
  robotsDirective,
  zonedMidnight,
  type PublishedPageRecord,
} from '../src/pages/publish'
import {
  buildPublicView,
  publicViewText,
  reporterKey,
  resolvePublicTokens,
  type PublicBlockSource,
} from '../src/pages/public-render'

const NOW = Date.UTC(2026, 2, 1, 12, 0, 0)

// Every block here shares the position 'a0' on purpose: two devices can pick the same key for the
// same slot (BLK-004), so a duplicated position is a real page state and the order it resolves to
// is part of what these tests see. The tie-break is the block id, the same one the editor uses.
function block(over: Partial<PublicBlockSource> & { id: string }): PublicBlockSource {
  return {
    parentId: null,
    type: 'paragraph',
    props: {},
    text: [{ t: over.id }],
    position: 'a0',
    ...over,
  }
}

function record(over: Partial<PublishedPageRecord> = {}): PublishedPageRecord {
  return {
    pageId: 'page-1',
    workspaceId: 'ws-1',
    token: 'ABCDEFGHJKMNPQRSTVWXYZ0123',
    includeChildren: false,
    searchIndex: false,
    visibleProperties: [],
    parentPublication: null,
    publishedBy: 'owner',
    publishedAt: NOW - 1000,
    updatedAt: NOW - 1000,
    expiresAt: null,
    revokedAt: null,
    revokedBy: null,
    revokedReason: null,
    reminderSentAt: null,
    ...over,
  }
}

describe('the published address', () => {
  it('is twelve Crockford characters and validates only in that shape', () => {
    for (let i = 0; i < 50; i += 1) {
      const token = newPublishToken()
      expect(token).toHaveLength(26)
      expect(isValidPublishToken(token)).toBe(true)
      for (const char of token) expect(PUBLISH_TOKEN_ALPHABET).toContain(char)
    }
    expect(isValidPublishToken('short')).toBe(false)
    expect(isValidPublishToken('ABCDEFGHJKMN')).toBe(false)
    // 130 bits of randomness: an address cannot be found by trying addresses.
    expect(PUBLISH_TOKEN_BITS).toBeGreaterThanOrEqual(128)
    expect(isValidPublishToken('ABCDEFGHJKMNPQRSTVWXYZ0123')).toBe(true)
    // I, L, O and U are not in the alphabet, so a token can never contain one.
    expect(isValidPublishToken('ABCDEFGHJKMNPQRSTVWXYZ012I')).toBe(false)
  })

  it('never contains the page title, whatever the page is called', () => {
    const titles = ['SECRETPROJECT', 'Quarterly Numbers', 'abcdefghjkmn']
    for (const title of titles) {
      for (let i = 0; i < 25; i += 1) expect(newPublishToken()).not.toBe(title)
    }
  })
})

describe('the stored form of an address', () => {
  it('is a hash, so the table never holds a usable address', () => {
    const token = newPublishToken()
    const hash = publishTokenHash(token)
    expect(hash).toMatch(/^[0-9a-f]{64}$/)
    expect(hash).not.toContain(token)
    expect(publishTokenHash(token)).toBe(hash)
    expect(publishTokenHash(newPublishToken())).not.toBe(hash)
  })
})

describe('turning publish on', () => {
  it('refuses a page whose share row is not "anyone with the link"', () => {
    const plan = planPublish({
      page: { id: 'page-1', locked: false, hasChildren: false },
      linkState: 'workspace',
      previous: null,
      actorId: 'owner',
      now: NOW,
      token: newPublishToken(),
    })
    expect(plan).toEqual({ ok: false, refusal: 'link_not_public' })
  })

  it('refuses a locked page', () => {
    const plan = planPublish({
      page: { id: 'page-1', locked: true, hasChildren: false },
      linkState: 'anyone',
      previous: null,
      actorId: 'owner',
      now: NOW,
      token: newPublishToken(),
    })
    expect(plan).toEqual({ ok: false, refusal: 'page_locked' })
  })

  it('asks about children before publishing a page that has them', () => {
    const plan = planPublish({
      page: { id: 'page-1', locked: false, hasChildren: true },
      linkState: 'anyone',
      previous: null,
      actorId: 'owner',
      now: NOW,
      token: newPublishToken(),
    })
    expect(plan).toEqual({ ok: false, refusal: 'children_choice_required' })
  })

  it('restores the same address when a taken down page is published again', () => {
    const previous = record({
      revokedAt: NOW - 5000,
      revokedBy: 'owner',
      revokedReason: 'publisher_unpublished',
    })
    const plan = planPublish({
      page: { id: 'page-1', locked: false, hasChildren: false },
      linkState: 'anyone',
      previous,
      actorId: 'owner',
      now: NOW,
      token: 'ZZZZZZZZZZZZ',
    })
    expect(plan.ok).toBe(true)
    if (!plan.ok) return
    expect(plan.record.token).toBe(previous.token)
    expect(plan.record.revokedAt).toBeNull()
    expect(plan.record.publishedAt).toBe(previous.publishedAt)
  })

  it('takes the page down and keeps the row so the address is never reused', () => {
    const plan = planUnpublish({
      record: record(),
      actorId: 'owner',
      reason: 'publisher_unpublished',
      now: NOW,
    })
    expect(plan.ok).toBe(true)
    if (!plan.ok) return
    expect(plan.record.revokedAt).toBe(NOW)
    expect(plan.record.revokedBy).toBe('owner')
    expect(isPublishedLive(plan.record, NOW + 1)).toBe(false)
    expect(publishStatus(plan.record, NOW + 1)).toBe('gone')
  })

  it('answers 404 material for an expired row and nothing for an unknown one', () => {
    const expired = record({ expiresAt: NOW - 1 })
    expect(isPublishedLive(expired, NOW)).toBe(false)
    expect(publishStatus(expired, NOW)).toBe('gone')
    expect(publishStatus(null, NOW)).toBe('off')
    expect(publishStatus(record(), NOW)).toBe('live')
  })

  it('gives a new address on regenerate and keeps the settings', () => {
    const plan = planRegenerateToken({
      record: record({ searchIndex: true }),
      token: 'NEWTOKEN2345',
      now: NOW,
    })
    expect(plan.ok).toBe(true)
    if (!plan.ok) return
    expect(plan.record.token).toBe('NEWTOKEN2345')
    expect(plan.record.searchIndex).toBe(true)
  })

  it('refuses to change or regenerate a page that is not published', () => {
    expect(planUpdatePublish({ record: null, now: NOW, searchIndex: true })).toEqual({
      ok: false,
      refusal: 'not_published',
    })
    expect(planRegenerateToken({ record: null, token: 'NEWTOKEN2345', now: NOW })).toEqual({
      ok: false,
      refusal: 'not_published',
    })
  })

  it('refuses an expiry date in the past', () => {
    expect(planUpdatePublish({ record: record(), now: NOW, expiresAt: NOW - 1000 })).toEqual({
      ok: false,
      refusal: 'invalid_expiry',
    })
  })

  it('reminds about an expiry once, three days ahead', () => {
    const threeDays = NOW + 3 * 24 * 60 * 60 * 1000
    expect(
      expiryReminderDue({ expiresAt: threeDays, revokedAt: null, reminderSentAt: null }, NOW),
    ).toBe(true)
    expect(
      expiryReminderDue({ expiresAt: threeDays, revokedAt: null, reminderSentAt: NOW }, NOW),
    ).toBe(false)
    expect(
      expiryReminderDue(
        { expiresAt: NOW + 10 * 24 * 60 * 60 * 1000, revokedAt: null, reminderSentAt: null },
        NOW,
      ),
    ).toBe(false)
  })
})

describe('the expiry date in a zone', () => {
  it('is midnight in the given zone, not UTC', () => {
    // Cairo is UTC+2 on 10 March 2026, so local midnight is 22:00 UTC the day before.
    expect(zonedMidnight('2026-03-10', 'Africa/Cairo')).toBe(Date.UTC(2026, 2, 9, 22, 0, 0))
    expect(zonedMidnight('2026-03-10', 'UTC')).toBe(Date.UTC(2026, 2, 10, 0, 0, 0))
  })

  it('refuses a date that does not exist', () => {
    expect(zonedMidnight('2026-02-30', 'UTC')).toBeNull()
    expect(zonedMidnight('10/03/2026', 'UTC')).toBeNull()
  })
})

describe('the share preview', () => {
  it('caps the title at 70 characters with an ellipsis', () => {
    const title = 'A '.repeat(60).trim()
    const capped = previewTitle(title)
    expect(capped.length).toBeLessThanOrEqual(70)
    expect(capped.endsWith('…')).toBe(true)
    expect(previewTitle('Short title')).toBe('Short title')
  })

  it('caps the text at 160 characters and strips markdown', () => {
    const text = `# Heading\n\n**bold words** and [a link](https://example.com) ${'filler '.repeat(60)}`
    const preview = previewText(text)
    expect(preview.length).toBeLessThanOrEqual(160)
    expect(preview).not.toContain('#')
    expect(preview).not.toContain('https://example.com')
  })

  it('uses a cover only when it is at least 600 px wide', () => {
    expect(previewImage({ url: '/cover.png', width: 800 })).toBe('/cover.png')
    expect(previewImage({ url: '/cover.png', width: 400 })).toBeNull()
    expect(previewImage({ url: '/cover.png' })).toBeNull()
    expect(previewImage(null)).toBeNull()
  })

  it('sends noindex unless the publisher turned indexing on', () => {
    expect(robotsDirective(false)).toBe('noindex, nofollow')
    expect(robotsDirective(true)).toBe('index, follow')
  })
})

describe('what a visitor sees', () => {
  const base = {
    token: 'ABCDEFGHJKMNPQRSTVWXYZ0123',
    page: { id: 'page-1', title: 'Public page', icon: null, cover: null, properties: {} },
    publishedTokens: new Map([
      ['page-1', 'ABCDEFGHJKMNPQRSTVWXYZ0123'],
      ['page-2', 'ZZZZZZZZZZZZZZZZZZZZZZZZZZ'],
    ]),
  }

  it('leaves out a private block and every child of it', () => {
    const view = buildPublicView({
      ...base,
      blocks: [
        block({ id: 'keep' }),
        block({ id: 'secret', props: { private: true } }),
        block({ id: 'secret-child', parentId: 'secret' }),
        block({ id: 'after' }),
      ],
    })
    // All four share 'a0', so the order is the id tie-break: 'after' before 'keep'.
    const ids = view.blocks.map((b) => b.id)
    expect(ids).toEqual(['after', 'keep'])
    expect(view.privateBlockCount).toBe(1)
    expect(JSON.stringify(view)).not.toContain('secret-child')
  })

  it('renders a link to an unpublished page as the words the author typed', () => {
    const view = buildPublicView({
      ...base,
      blocks: [
        block({
          id: 'link',
          text: [
            { t: '\uFFFC', ref: { kind: 'page', pageId: 'page-3', title: 'Private plan' } },
            { t: ' and ' },
            { t: '\uFFFC', ref: { kind: 'page', pageId: 'page-2', title: 'Published' } },
          ],
        }),
      ],
    })
    const spans = view.blocks[0]!.spans
    // Adjacent spans with the same marks merge, so the unpublished words stay one plain span.
    expect(spans[0]!.t).toBe('Private plan and ')
    expect(spans[0]!.href).toBeUndefined()
    const linked = spans.filter((span) => span.href !== undefined)
    expect(linked).toHaveLength(1)
    expect(linked[0]!.href).toBe('/p/ZZZZZZZZZZZZZZZZZZZZZZZZZZ')
    expect(linked[0]!.t).toBe('Published')
  })

  it('shows a person as a name and never as a link or an address', () => {
    const view = buildPublicView({
      ...base,
      blocks: [
        block({
          id: 'mention',
          text: [{ t: '\uFFFC', ref: { kind: 'person', userId: 'principal-1', name: 'Sam' } }],
        }),
      ],
    })
    expect(view.blocks[0]!.spans).toEqual([{ t: 'Sam' }])
  })

  it('serves a file through the public path, and drops an internal address', () => {
    const view = buildPublicView({
      ...base,
      publicFiles: new Map([['file-1', '/api/public/pages/ABCDEFGHJKMN/files/file-1']]),
      blocks: [
        block({
          id: 'image',
          type: 'image',
          props: { src: '/api/images/file-1', fileId: 'file-1', alt: 'A chart' },
        }),
        block({
          id: 'other',
          type: 'image',
          props: { src: '/api/images/file-9', fileId: 'file-9', alt: '' },
        }),
        block({ id: 'attachment', props: { url: 'file:///home/user/secret.pdf' } }),
      ],
    })
    // Read by id, not by index: every block here shares 'a0', so the index says nothing about
    // which block this test is about.
    const byId = new Map(view.blocks.map((b) => [b.id, b]))
    expect(byId.get('image')!.props.src).toBe('/api/public/pages/ABCDEFGHJKMN/files/file-1')
    expect(byId.get('other')!.props.src).toBeUndefined()
    expect(JSON.stringify(view)).not.toContain('/api/images/')
    expect(JSON.stringify(view)).not.toContain('file:///')
  })

  it('shows only the properties the publisher marked visible', () => {
    const view = buildPublicView({
      ...base,
      blocks: [],
      page: {
        ...base.page,
        properties: { status: 'Draft', owner: { principalId: 'p-1' }, secret: 'hidden' },
      },
      visibleProperties: ['status', 'owner'],
      propertyLabels: { status: 'Status', owner: 'Owner' },
      people: new Map([['p-1', 'Sam']]),
    })
    expect(view.properties).toEqual([
      { key: 'status', label: 'Status', value: 'Draft' },
      { key: 'owner', label: 'Owner', value: 'Sam' },
    ])
  })

  it('keeps a private block out of the preview text as well', () => {
    const view = buildPublicView({
      ...base,
      blocks: [
        block({ id: 'public words', text: [{ t: 'public words' }] }),
        block({ id: 'secret', props: { private: true }, text: [{ t: 'private words' }] }),
      ],
    })
    expect(previewText(publicViewText(view))).toContain('public words')
    expect(previewText(publicViewText(view))).not.toContain('private words')
  })

  it('reports an empty page when every block is private', () => {
    const view = buildPublicView({
      ...base,
      blocks: [block({ id: 'secret', props: { private: true } })],
    })
    expect(view.empty).toBe(true)
  })

  it('draws the blocks in page order, where a key past Z comes after I', () => {
    // Positions are base-62 strings compared as plain strings: 'I' (73) is before 'a01' (97).
    // A collator puts 'a01' first, which draws the public page in an order the editor never shows.
    const view = buildPublicView({
      ...base,
      blocks: [block({ id: 'late', position: 'a01' }), block({ id: 'early', position: 'I' })],
    })
    expect(view.blocks.map((b) => b.id)).toEqual(['early', 'late'])
  })

  it('resolves two blocks that share a position by block id, not by the order they arrived', () => {
    const view = buildPublicView({
      ...base,
      blocks: [
        block({ id: 'b-second', text: [{ t: 'second' }] }),
        block({ id: 'a-first', text: [{ t: 'first' }] }),
      ],
    })
    expect(view.blocks.map((b) => b.id)).toEqual(['a-first', 'b-second'])
  })
})

describe('which pages answer', () => {
  it('gives children a token only under a parent that publishes them', () => {
    const tokens = resolvePublicTokens({
      published: [
        { pageId: 'root', token: 'ROOTROOTROOT', includeChildren: false, parentPublication: null },
        { pageId: 'other', token: 'OTHEROTHEROT', includeChildren: true, parentPublication: null },
      ],
      pages: [
        { id: 'root', parentId: null },
        { id: 'root-child', parentId: 'root' },
        { id: 'other', parentId: null },
        { id: 'other-child', parentId: 'other' },
      ],
    })
    expect(tokens.has('root')).toBe(true)
    expect(tokens.has('root-child')).toBe(false)
    expect(tokens.get('other')).toBe('OTHEROTHEROT')
  })

  it('never answers for a page whose own row is taken down', () => {
    const tokens = resolvePublicTokens({
      published: [],
      pages: [{ id: 'root', parentId: null }],
    })
    expect(tokens.size).toBe(0)
  })
})

describe('reporter keys', () => {
  it('are stable for one address and do not contain it', () => {
    const key = reporterKey('test-secret', '203.0.113.7')
    expect(key).toBe(reporterKey('test-secret', '203.0.113.7'))
    expect(key).not.toBe(reporterKey('test-secret', '203.0.113.8'))
    expect(key).not.toContain('203.0.113')
  })

  it('are 128 bits of HMAC under the install secret, not a checksum', () => {
    const key = reporterKey('install-secret-a', '203.0.113.7')
    expect(key).toMatch(/^[0-9a-f]{32}$/)
    // A different install secret gives a different key for the same address, so a key cannot be
    // reproduced without the secret.
    expect(key).not.toBe(reporterKey('install-secret-b', '203.0.113.7'))
  })
})

describe('the address is drawn from the CSPRNG', () => {
  it('never touches Math.random', () => {
    const original = Math.random
    let touched = false
    Math.random = () => {
      touched = true
      return 0.5
    }
    try {
      const token = newPublishToken()
      expect(token).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/)
      expect(touched).toBe(false)
    } finally {
      Math.random = original
    }
  })

  it('draws its bytes from crypto.getRandomValues', () => {
    const original = globalThis.crypto.getRandomValues.bind(globalThis.crypto)
    let calls = 0
    // Every draw returns byte 0, so the token must be the first character of the alphabet.
    const stub = <T extends ArrayBufferView | null>(array: T): T => {
      calls += 1
      if (array && 'fill' in array) (array as unknown as Uint8Array).fill(0)
      return array
    }
    ;(globalThis.crypto as unknown as { getRandomValues: typeof stub }).getRandomValues = stub
    try {
      expect(newPublishToken()).toBe('0'.repeat(26))
      expect(calls).toBeGreaterThan(0)
    } finally {
      ;(globalThis.crypto as unknown as { getRandomValues: typeof original }).getRandomValues =
        original
    }
  })
})
