import { describe, expect, it } from 'vitest'
import { textToRuns } from '../src/blocks/text'
import { diffVersions, type StoredBlock } from '../src/history/index'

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
