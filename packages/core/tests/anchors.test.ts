import { describe, expect, it } from 'vitest'
import {
  MAX_ANCHORS_PER_NOTE,
  anchorFor,
  anchorHref,
  anchorIdFor,
  anchorLinkText,
  assignAnchors,
  renameAnchor,
  resolveAnchor,
  slugFor,
  type HeadingBlock,
} from '../src/knowledge/anchors'

const heading = (blockId: string, text: string, level = 2): HeadingBlock => ({
  blockId,
  text,
  level,
})

describe('heading anchors', () => {
  it('derives an id from the block id and a slug from the text', () => {
    const anchor = anchorFor(heading('blk-1', 'Getting Started'))
    expect(anchor.anchorId).toBe(anchorIdFor('blk-1'))
    expect(anchor.anchorId).toMatch(/^h-[0-9a-f]{6}$/)
    expect(anchor.slug).toBe('getting-started')
    expect(anchor.text).toBe('Getting Started')
  })

  it('keeps the id when the heading is renamed', () => {
    const before = anchorFor(heading('blk-1', 'Getting Started'))
    const after = renameAnchor(before, 'Getting Going')
    expect(after.anchorId).toBe(before.anchorId)
    expect(after.slug).toBe('getting-going')
    expect(anchorLinkText(after)).toBe('Getting Going')
  })

  it('gives duplicate heading text different anchors', () => {
    const a = anchorFor(heading('blk-a', 'Notes'))
    const b = anchorFor(heading('blk-b', 'Notes'))
    expect(a.slug).toBe(b.slug)
    expect(a.anchorId).not.toBe(b.anchorId)
  })

  it('keeps Arabic letters in the slug and drops the punctuation', () => {
    expect(slugFor('الفكرة الأساسية')).toBe('الفكرة-الأساسية')
    expect(slugFor('  Part 1: the start!  ')).toBe('part-1-the-start')
  })

  it('collapses runs and never leaves a leading or trailing dash', () => {
    expect(slugFor('a -- b')).toBe('a-b')
    expect(slugFor('---')).toBe('')
  })

  it('builds a href that carries both the slug and the id', () => {
    expect(anchorHref(heading('blk-1', 'Getting Started'))).toBe(
      `#getting-started-${anchorIdFor('blk-1')}`,
    )
    expect(anchorHref(heading('blk-2', '***'))).toBe(`#${anchorIdFor('blk-2')}`)
  })

  it('resolves an anchor by id or by slug plus id', () => {
    const anchor = anchorFor(heading('blk-1', 'Getting Started'))
    expect(resolveAnchor([anchor], anchor.anchorId)?.blockId).toBe('blk-1')
    expect(resolveAnchor([anchor], `getting-started-${anchor.anchorId}`)?.blockId).toBe('blk-1')
    expect(resolveAnchor([anchor], 'nope')).toBe(null)
  })

  it('creates an anchor on demand and never twice for one block', () => {
    const first = assignAnchors([heading('blk-1', 'One')])
    const again = assignAnchors([heading('blk-1', 'One')], first.anchors)
    expect(again.anchors).toHaveLength(1)
    expect(again.refused).toEqual([])
  })

  it('refuses the 201st anchor instead of truncating silently', () => {
    const headings = Array.from({ length: MAX_ANCHORS_PER_NOTE + 1 }, (_, i) =>
      heading(`blk-${i}`, `Heading ${i}`),
    )
    const { anchors, refused } = assignAnchors(headings)
    expect(anchors).toHaveLength(MAX_ANCHORS_PER_NOTE)
    expect(refused).toEqual([`blk-${MAX_ANCHORS_PER_NOTE}`])
  })

  it('counts anchors already on the note against the cap', () => {
    const existing = Array.from({ length: MAX_ANCHORS_PER_NOTE }, (_, i) =>
      anchorFor(heading(`old-${i}`, `Old ${i}`)),
    )
    const { anchors, refused } = assignAnchors([heading('new-1', 'New')], existing)
    expect(anchors).toHaveLength(MAX_ANCHORS_PER_NOTE)
    expect(refused).toEqual(['new-1'])
  })

  it('keeps the heading level for the reader', () => {
    expect(anchorFor(heading('blk-1', 'Deep', 4)).level).toBe(4)
  })

  it('does not touch the note text: the anchor is a value about the block', () => {
    const anchor = anchorFor(heading('blk-1', 'Getting Started'))
    expect(Object.keys(anchor).sort()).toEqual(
      ['anchorId', 'blockId', 'level', 'slug', 'text'].sort(),
    )
  })
})
