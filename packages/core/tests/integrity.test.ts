/**
 * Link index integrity (spec 05.28, KNW-420).
 */
import { describe, expect, it } from 'vitest'
import {
  INTEGRITY_EXAMPLES,
  INTEGRITY_FRESH_MS,
  REBUILD_BATCH,
  REPAIR_UNDO_MS,
  checkLinkIndex,
  describeIntegrity,
  linksInText,
  planRebuild,
  planRepair,
} from '../src/links/integrity'

describe('linksInText', () => {
  it('reads plain, aliased, anchored and embedded links once each', () => {
    const text = 'a [[One]] b [[One]] c [[Two|alias]] d [[Three#Part]] e ![[Four]]'
    expect(linksInText(text)).toEqual(['One', 'Two', 'Three', 'Four'])
  })

  it('ignores text that is not a link', () => {
    expect(linksInText('no links here [brackets] [^note]')).toEqual([])
  })

  it('keeps the constants where the spec puts them', () => {
    expect(INTEGRITY_EXAMPLES).toBe(50)
    expect(INTEGRITY_FRESH_MS).toBe(60_000)
  })
})

describe('checkLinkIndex', () => {
  const now = 1_700_000_000_000
  const old = now - 10 * 60_000

  it('finds a link with no row and a row with no link', () => {
    const report = checkLinkIndex({
      pages: [{ id: 'p1', text: 'see [[A]] and [[B]]', editedAt: old }],
      indexRows: [
        { pageId: 'p1', target: 'A' },
        { pageId: 'p1', target: 'Gone' },
      ],
      now,
    })
    expect(report.missing).toEqual([{ pageId: 'p1', target: 'B' }])
    expect(report.stale).toEqual([{ pageId: 'p1', target: 'Gone' }])
    expect(report.counts).toEqual({ missing: 1, stale: 1, parseErrors: 0 })
    expect(report.pagesChecked).toBe(1)
    expect(report.checkedAt).toBe(now)
  })

  it('compares the targets a structured caller passes instead of parsing its text', () => {
    const report = checkLinkIndex({
      // This app stores a link as a run ref, so its plain text carries the target's title and no
      // brackets at all (#4859). The caller passes what its own extractor produced.
      pages: [
        {
          id: 'p1',
          text: 'the powerhouse of the cell',
          editedAt: old,
          targets: ['Mitochondria', 'Ribosome'],
        },
      ],
      indexRows: [{ pageId: 'p1', target: 'Mitochondria' }],
      now,
    })
    expect(report.missing).toEqual([{ pageId: 'p1', target: 'Ribosome' }])
    expect(report.stale).toEqual([])
    expect(report.counts).toEqual({ missing: 1, stale: 0, parseErrors: 0 })
  })

  it('reads an empty target list as a page with no links, not as no answer', () => {
    const report = checkLinkIndex({
      pages: [{ id: 'p1', text: 'see [[A]]', editedAt: old, targets: [] }],
      indexRows: [{ pageId: 'p1', target: 'A' }],
      now,
    })
    expect(report.missing).toEqual([])
    expect(report.stale).toEqual([{ pageId: 'p1', target: 'A' }])
  })

  it('skips a page edited in the last minute', () => {
    const report = checkLinkIndex({
      pages: [{ id: 'p1', text: 'see [[A]]', editedAt: now - 30_000 }],
      indexRows: [],
      now,
    })
    expect(report.pagesChecked).toBe(0)
    expect(report.skippedFresh).toBe(1)
    expect(report.counts.missing).toBe(0)
  })

  it('lists a page that fails to parse and does not call its rows stale', () => {
    const report = checkLinkIndex({
      pages: [{ id: 'bad', text: 'x', editedAt: old }],
      indexRows: [{ pageId: 'bad', target: 'A' }],
      now,
      parse: () => {
        throw new Error('unbalanced brackets')
      },
    })
    expect(report.parseErrors).toEqual([{ pageId: 'bad', message: 'unbalanced brackets' }])
    expect(report.counts).toEqual({ missing: 0, stale: 0, parseErrors: 1 })
  })

  it('keeps counts exact and examples capped at fifty', () => {
    const text = Array.from({ length: 80 }, (_, i) => `[[T${i}]]`).join(' ')
    const report = checkLinkIndex({
      pages: [{ id: 'p1', text, editedAt: old }],
      indexRows: [],
      now,
    })
    expect(report.missing).toHaveLength(INTEGRITY_EXAMPLES)
    expect(report.counts.missing).toBe(80)
  })
})

describe('planRebuild', () => {
  it('lets an editor rebuild one page and an admin rebuild the workspace', () => {
    expect(planRebuild({ pageCount: 120, scope: 'page', role: 'editor' })).toMatchObject({
      allowed: true,
      batchSize: 120,
      batches: 1,
      resumable: false,
      estimatedSeconds: 1,
    })
    expect(planRebuild({ pageCount: 120, scope: 'workspace', role: 'admin' }).allowed).toBe(true)
  })

  it('refuses a workspace rebuild for an editor and any rebuild for a viewer', () => {
    expect(planRebuild({ pageCount: 10, scope: 'workspace', role: 'editor' })).toMatchObject({
      allowed: false,
      refusal: 'needs-admin',
    })
    expect(planRebuild({ pageCount: 10, scope: 'page', role: 'viewer' })).toMatchObject({
      allowed: false,
      refusal: 'needs-edit-rights',
    })
  })

  it('batches over ten thousand pages and resumes from the cursor', () => {
    const plan = planRebuild({ pageCount: 12_000, scope: 'space', role: 'admin', cursor: 1000 })
    expect(plan).toMatchObject({
      allowed: true,
      batchSize: REBUILD_BATCH,
      batches: Math.ceil(11_000 / REBUILD_BATCH),
      resumable: true,
      start: 1000,
    })
  })

  it('has nothing to do when the cursor is at the end', () => {
    expect(planRebuild({ pageCount: 10, scope: 'page', role: 'admin', cursor: 10 })).toMatchObject({
      allowed: false,
      refusal: 'nothing-to-do',
    })
  })
})

describe('planRepair', () => {
  const report = checkLinkIndex({
    pages: [{ id: 'p1', text: 'see [[A]]', editedAt: 0 }],
    indexRows: [{ pageId: 'p1', target: 'Gone' }],
    now: 10 * 60_000,
  })

  it('plans nothing without a confirm', () => {
    const plan = planRepair(report, 'both')
    expect(plan).toMatchObject({ add: [], remove: [], confirmed: false, undoUntil: null })
  })

  it('adds missing rows, removes stale rows, or both', () => {
    expect(planRepair(report, 'missing', { confirmed: true }).add).toEqual([
      { pageId: 'p1', target: 'A' },
    ])
    expect(planRepair(report, 'missing', { confirmed: true }).remove).toEqual([])
    expect(planRepair(report, 'stale', { confirmed: true }).remove).toEqual([
      { pageId: 'p1', target: 'Gone' },
    ])
    const both = planRepair(report, 'both', { confirmed: true, now: 1000 })
    expect(both.add).toHaveLength(1)
    expect(both.remove).toHaveLength(1)
    expect(both.undoUntil).toBe(1000 + REPAIR_UNDO_MS)
  })

  it('asks for a typed confirm over a thousand rows', () => {
    const text = Array.from({ length: 1200 }, (_, i) => `[[T${i}]]`).join(' ')
    const big = checkLinkIndex({
      pages: [{ id: 'p', text, editedAt: 0 }],
      indexRows: [],
      now: 10 * 60_000,
    })
    expect(planRepair(big, 'missing').needsTypedConfirm).toBe(true)
    expect(planRepair(report, 'missing').needsTypedConfirm).toBe(false)
  })
})

describe('describeIntegrity', () => {
  it('names the time and the page count when the result is clean', () => {
    const report = checkLinkIndex({
      pages: [{ id: 'p1', text: 'see [[A]]', editedAt: 0 }],
      indexRows: [{ pageId: 'p1', target: 'A' }],
      now: Date.UTC(2026, 11, 2, 0, 12),
    })
    expect(describeIntegrity(report)).toBe('clean: 1 pages checked at 2026-12-02T00:12:00.000Z')
  })

  it('leads with the counts when there are findings', () => {
    const report = checkLinkIndex({
      pages: [{ id: 'p1', text: 'see [[A]]', editedAt: 0 }],
      indexRows: [{ pageId: 'p1', target: 'Gone' }],
      now: 10 * 60_000,
    })
    expect(describeIntegrity(report)).toBe(
      '1 missing, 1 stale, 0 parse errors across 1 pages checked at 1970-01-01T00:10:00.000Z',
    )
  })
})
