/**
 * The change digest: one count per stored version, and the banner sentence read back from those
 * counts (PGS-500, PGS-503, PGS-505). The rules live in `change-count` and `change-summary`; what
 * this suite pins is the join, because the writer and the reader disagreeing is how a banner ends up
 * saying "3 blocks" about a page nobody touched.
 */
import { describe, expect, it } from 'vitest'
import {
  blockText,
  countsForVersion,
  digestSince,
  editsBetween,
  type VersionDigestEntry,
} from '../src/pages/change-digest'
import type { StoredBlock } from '../src/history/snapshots'

const HOUR = 3_600_000
const block = (id: string, text: string, props: Record<string, unknown> = {}): StoredBlock => ({
  id,
  type: 'paragraph',
  props,
  text: [{ text }],
})

describe('what one version counts', () => {
  it('counts a new block as added, a deleted one as removed and leaves an untouched one alone', () => {
    const counts = countsForVersion({
      previous: [block('a', 'kept'), block('b', 'gone')],
      next: [block('a', 'kept'), block('c', 'new')],
      propsBefore: {},
      propsAfter: {},
      at: 1,
    })
    expect(counts.added).toBe(1)
    expect(counts.removed).toBe(1)
    // Two structure edits, one for the add and one for the remove.
    expect(counts.blocks).toBe(2)
  })

  it('ignores a text edit under five characters and counts one over it', () => {
    const small = countsForVersion({
      previous: [block('a', 'abc')],
      next: [block('a', 'abcd')],
      propsBefore: {},
      propsAfter: {},
      at: 1,
    })
    expect(small.blocks).toBe(0)
    const large = countsForVersion({
      previous: [block('a', 'abc')],
      next: [block('a', 'abcdefgh')],
      propsBefore: {},
      propsAfter: {},
      at: 1,
    })
    expect(large.blocks).toBe(1)
    expect(large.added).toBe(0)
  })

  it('counts a property that moved as a property change, not as a block change', () => {
    const counts = countsForVersion({
      previous: [block('a', 'same')],
      next: [block('a', 'same')],
      propsBefore: { status: 'open' },
      propsAfter: { status: 'done' },
      at: 1,
    })
    expect(counts.properties).toBe(1)
    expect(counts.blocks).toBe(0)
  })

  it('reads a block text from its runs, so Arabic and an empty block both count once', () => {
    expect(blockText(block('a', 'مرحبا'))).toBe('مرحبا')
    expect(blockText({ id: 'b', type: 'divider' })).toBe('')
  })

  it('reports no edits for two identical versions', () => {
    const same = [block('a', 'text')]
    expect(editsBetween(same, same, 1)).toEqual([])
  })
})

const version = (
  version: number,
  createdAt: number,
  counts: VersionDigestEntry['counts'],
  extra: Partial<VersionDigestEntry> = {},
): VersionDigestEntry => ({ version, createdAt, authorId: 'me', title: 'Plan', counts, ...extra })

const counts = (blocks: number, added = 0, removed = 0) => ({
  blocks,
  properties: 0,
  bot: 0,
  added,
  removed,
})

describe('the since-you-last-viewed banner', () => {
  it('says nothing on a first view, because there is no baseline yet', () => {
    const digest = digestSince({
      lastViewedAt: null,
      versions: [version(2, 10, counts(9))],
      currentTitle: 'Plan',
      locale: 'en',
    })
    expect(digest.decision).toEqual({ show: false, reason: 'first-view' })
    expect(digest.summary).toBe('')
  })

  it('shows the sentence once three blocks changed, and names what changed', () => {
    const digest = digestSince({
      lastViewedAt: 100,
      versions: [version(2, 200, counts(3, 2, 1))],
      currentTitle: 'Plan',
      locale: 'en',
    })
    expect(digest.decision).toEqual({ show: true, reason: 'blocks' })
    expect(digest.summary).toContain('Added 2 blocks')
    expect(digest.summary).toContain('Removed 1 block')
  })

  it('stays quiet for one small edit, which is what the threshold is for', () => {
    const digest = digestSince({
      lastViewedAt: 100,
      versions: [version(2, 200, counts(1))],
      currentTitle: 'Plan',
      locale: 'en',
    })
    expect(digest.decision).toEqual({ show: false, reason: 'below-threshold' })
  })

  it('shows a rename even when no block changed', () => {
    const digest = digestSince({
      lastViewedAt: 100,
      versions: [version(2, 200, counts(0), { title: 'Old name' })],
      currentTitle: 'New name',
      locale: 'en',
    })
    expect(digest.decision).toEqual({ show: true, reason: 'heading' })
    expect(digest.summary).toContain('Renamed to New name')
  })

  it('ignores versions at or before the baseline, and reports the ones it could not count', () => {
    const digest = digestSince({
      lastViewedAt: 100,
      versions: [version(1, 50, counts(8)), version(2, 200, counts(2, 2)), version(3, 300, null)],
      currentTitle: 'Plan',
      locale: 'en',
    })
    expect(digest.counts.added).toBe(2)
    expect(digest.uncountedVersions).toBe(1)
    // Two counted blocks plus one version whose counts predate the column.
    expect(digest.decision.show).toBe(false)
  })

  it('counts editors apart from blocks and writes the Arabic sentence in Arabic', () => {
    const digest = digestSince({
      lastViewedAt: 100,
      versions: [
        version(2, 200, counts(3, 3), { authorId: 'a', title: 'الخطة' }),
        version(3, 300, counts(3, 3), { authorId: 'b', title: 'الخطة' }),
      ],
      currentTitle: 'الخطة',
      locale: 'ar',
      arabicIndicDigits: true,
      nameOf: (id) => (id === 'a' ? 'سارة' : null),
    })
    expect(digest.editorCount).toBe(2)
    expect(digest.summary).toContain('أضاف')
    expect(digest.summary).toContain('بواسطة سارة')
  })

  it('hides once dismissed, until something changes again', () => {
    const hidden = digestSince({
      lastViewedAt: 100,
      dismissedAt: 250,
      versions: [version(2, 200, counts(5))],
      currentTitle: 'Plan',
      locale: 'en',
    })
    expect(hidden.decision).toEqual({ show: false, reason: 'dismissed' })
    const again = digestSince({
      lastViewedAt: 100,
      dismissedAt: 250,
      versions: [version(2, 200, counts(5)), version(3, 400, counts(5))],
      currentTitle: 'Plan',
      locale: 'en',
    })
    expect(again.decision.show).toBe(true)
  })

  it('adds up across hours without re-counting a format bucket', () => {
    const digest = digestSince({
      lastViewedAt: 0,
      versions: [version(2, HOUR, counts(2, 2)), version(3, HOUR * 2, counts(1))],
      currentTitle: 'Plan',
      locale: 'en',
    })
    expect(digest.counts.blocks).toBe(3)
    expect(digest.latestChangeAt).toBe(HOUR * 2)
  })
})
