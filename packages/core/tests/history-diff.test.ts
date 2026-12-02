import { describe, expect, it } from 'vitest'
import { textToRuns } from '../src/blocks/text'
import { MAX_REIDENTIFIED_MOVES, diffVersions, type StoredBlock } from '../src/history/index'

function block(
  id: string,
  text: string,
  position: string,
  extra: Partial<StoredBlock> = {},
): StoredBlock {
  return {
    id,
    pageId: 'p',
    parentId: null,
    type: 'paragraph',
    props: {},
    text: textToRuns(text),
    position,
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
    ...extra,
  }
}

describe('diffVersions (by block id)', () => {
  const older = [
    block('keep', 'same', '1'),
    block('edit', 'before', '2'),
    block('move', 'mover', '3'),
    block('gone', 'removed text', '4'),
  ]
  const newer = [
    block('keep', 'same', '1', { updatedAt: 500 }),
    block('edit', 'after', '2'),
    block('move', 'mover', '0'),
    block('new', 'added text', '5'),
  ]

  it('reports added, removed, moved, changed and unchanged by id', () => {
    const d = diffVersions(older, newer)
    expect(d.added.map((e) => [e.id, e.after])).toEqual([['new', 'added text']])
    expect(d.removed.map((e) => [e.id, e.before])).toEqual([['gone', 'removed text']])
    expect(d.changed.map((e) => [e.id, e.before, e.after])).toEqual([['edit', 'before', 'after']])
    expect(d.moved.map((e) => e.id)).toEqual(['move'])
    expect(d.unchanged).toBe(1)
  })

  it('lists a block that moved and changed in both lists', () => {
    const d = diffVersions([block('a', 'x', '1')], [block('a', 'y', '2')])
    expect(d.moved.map((e) => e.id)).toEqual(['a'])
    expect(d.changed.map((e) => e.id)).toEqual(['a'])
    expect(d.unchanged).toBe(0)
  })

  it('shows an edit that gets a new id as one removed plus one added block', () => {
    const d = diffVersions([block('old', 'hello', '1')], [block('fresh', 'hello world', '1')])
    expect(d.removed.map((e) => e.id)).toEqual(['old'])
    expect(d.added.map((e) => e.id)).toEqual(['fresh'])
    expect(d.changed).toEqual([])
  })

  it('ignores soft-deleted blocks on both sides', () => {
    const d = diffVersions(
      [block('a', 'x', '1'), block('b', 'y', '2', { deletedAt: 9 })],
      [block('a', 'x', '1'), block('b', 'y', '2')],
    )
    expect(d.added.map((e) => e.id)).toEqual(['b'])
    expect(d.removed).toEqual([])
  })

  it('cuts long text in the preview and gives equal versions no differences', () => {
    const long = 'x'.repeat(500)
    const d = diffVersions([], [block('a', long, '1')])
    expect(d.added[0].after!.length).toBe(203)
    const same = diffVersions(newer, newer)
    expect([same.added, same.removed, same.moved, same.changed].map((l) => l.length)).toEqual([
      0, 0, 0, 0,
    ])
    expect(same.unchanged).toBe(4)
  })
})

describe('re-identified moves (HIS-025 rule 2)', () => {
  it('reports a removed and an added block of identical content as one move', () => {
    const older = [block('old-id', 'the same paragraph', '1'), block('keep', 'other', '2')]
    const newer = [block('new-id', 'the same paragraph', '1'), block('keep', 'other', '2')]
    const d = diffVersions(older, newer)
    expect(d.added).toEqual([])
    expect(d.removed).toEqual([])
    expect(d.moved.map((e) => [e.reidentifiedFrom, e.id, e.after])).toEqual([
      ['old-id', 'new-id', 'the same paragraph'],
    ])
  })

  it('keeps them as removals and additions once the pairs go past the limit', () => {
    const many = (prefix: string) =>
      Array.from({ length: MAX_REIDENTIFIED_MOVES + 1 }, (_, i) =>
        block(`${prefix}-${i}`, `paragraph ${i}`, String(i)),
      )
    const d = diffVersions(many('old'), many('new'))
    expect(d.moved).toEqual([])
    expect(d.removed).toHaveLength(MAX_REIDENTIFIED_MOVES + 1)
    expect(d.added).toHaveLength(MAX_REIDENTIFIED_MOVES + 1)
  })

  it('does not pair blocks whose text differs', () => {
    const older = [block('a', 'first wording', '1')]
    const newer = [block('b', 'second wording', '1')]
    const d = diffVersions(older, newer)
    expect(d.moved).toEqual([])
    expect(d.removed.map((e) => e.id)).toEqual(['a'])
    expect(d.added.map((e) => e.id)).toEqual(['b'])
  })
})
