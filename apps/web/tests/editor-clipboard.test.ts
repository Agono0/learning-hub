import { describe, expect, it } from 'vitest'
import { textToRuns, type Block } from '@learning-hub/core/blocks/index'
import { readClipboard } from '@learning-hub/core/blocks/clipboard-bridge'
import {
  copyRows,
  copyText,
  cutMoveOps,
  pasteAfter,
  pasteOps,
} from '../src/components/pages/blocks/block-clipboard'
import { opsForIntent } from '../src/components/pages/blocks/block-editing'
import { invertOps } from '../src/components/pages/blocks/undo'

const block = (id: string, text: string, over: Partial<Block> = {}): Block => ({
  id,
  pageId: 'p',
  parentId: null,
  type: 'paragraph',
  props: {},
  text: textToRuns(text),
  position: id,
  createdAt: 1,
  updatedAt: 1,
  deletedAt: null,
  ...over,
})

const ids = () => {
  let n = 0
  return () => `n${(n += 1)}`
}

describe('copy on the block surface', () => {
  const live = [
    block('a', 'مرحبا', { type: 'toggle', dir: 'rtl' }),
    block('b', 'child', { parentId: 'a' }),
    block('c', 'other'),
  ]
  it('a selected row takes its children along and writes all four formats', () => {
    const out = copyRows(live, ['a'])
    expect(out.internal).toContain('child')
    expect(out.plain).toBe('مرحبا\nchild')
    expect(out.html).toContain('dir="rtl"')
    expect(out.markdown).toContain('مرحبا')
  })
  it('part of one row writes the text formats only and strips direction controls', () => {
    const out = copyText('ab\u202bcd\u202c')
    expect(out.internal).toBeUndefined()
    expect(out.plain).toBe('abcd')
  })
})

describe('paste into a row', () => {
  const live = [block('a', 'hello'), block('b', 'tail')]
  const target = live[0]!

  it('one plain paragraph is typed in at the caret', () => {
    const read = readClipboard({ plain: 'x' })!
    expect(
      pasteOps({ live, target, value: 'hello', selStart: 2, selEnd: 2, read, pageCount: 2 }),
    ).toEqual({
      kind: 'inline',
      text: 'x',
    })
  })

  it('several blocks in the middle of a row split it at the caret', () => {
    const read = readClipboard({ plain: 'one\n\ntwo' })!
    const result = pasteOps({
      live,
      target,
      value: 'hello',
      selStart: 2,
      selEnd: 2,
      read,
      pageCount: 2,
      newId: ids(),
    })
    expect(result.kind).toBe('ops')
    if (result.kind !== 'ops') return
    expect(result.ops.map((o) => o.kind)).toEqual(['update', 'insert', 'insert', 'insert'])
    const inserts = result.ops.filter((o) => o.kind === 'insert') as {
      index: number
      text?: { t: string }[]
    }[]
    expect(inserts.map((o) => o.index)).toEqual([1, 2, 3])
    expect(inserts[2]!.text?.[0]?.t).toBe('llo')
    expect(result.focus).toBe('n2')
  })

  it('into an empty row the pasted blocks replace the row', () => {
    const empty = [block('a', ''), block('b', 'tail')]
    const read = readClipboard({ plain: 'one\n\ntwo' })!
    const result = pasteOps({
      live: empty,
      target: empty[0]!,
      value: '',
      selStart: 0,
      selEnd: 0,
      read,
      pageCount: 2,
      newId: ids(),
    })
    if (result.kind !== 'ops') throw new Error('expected ops')
    expect(result.ops.map((o) => o.kind)).toEqual(['insert', 'insert', 'delete'])
  })

  it('a mixed-direction HTML block keeps its direction as the block override', () => {
    const read = readClipboard({ html: '<p dir="rtl">x</p>' }, [
      { tag: 'p', attrs: { dir: 'rtl' }, children: [{ tag: '#text', text: 'مرحبا hello' }] },
    ])!
    const result = pasteOps({
      live,
      target,
      value: 'hello',
      selStart: 5,
      selEnd: 5,
      read,
      pageCount: 2,
      newId: ids(),
    })
    if (result.kind !== 'ops') throw new Error('expected ops')
    const insert = result.ops.find((o) => o.kind === 'insert') as {
      dir?: string
      text?: { t: string }[]
    }
    expect(insert.dir).toBe('rtl')
    expect(insert.text?.[0]?.t).toBe('مرحبا hello')
  })

  it('is refused whole past the page limit', () => {
    const read = readClipboard({ plain: 'a\n\nb' })!
    expect(
      pasteOps({ live, target, value: 'hello', selStart: 0, selEnd: 0, read, pageCount: 19_999 }),
    ).toMatchObject({ kind: 'refuse', wouldAdd: 2, limit: 20_000 })
  })

  it('rows selected as rows take the paste after the last selected row', () => {
    const read = readClipboard({ markdown: '# Title\n\n- item' })!
    const result = pasteAfter({ live, after: live[0]!, read, pageCount: 2, newId: ids() })
    if (result.kind !== 'ops') throw new Error('expected ops')
    expect(result.ops.map((o) => (o as { type: string }).type)).toEqual([
      'heading',
      'bulleted_list_item',
    ])
    expect(result.ops.map((o) => (o as { index: number }).index)).toEqual([1, 2])
  })
})

describe('cut and paste moves the rows', () => {
  const live = [block('a', 'a'), block('b', 'b'), block('c', 'c'), block('d', 'd')]
  it('moves the cut rows together after the target, each against the list the last move left', () => {
    expect(cutMoveOps(live, ['a', 'b'], live[3]!, 'after')).toEqual([
      { kind: 'move', id: 'a', parentId: null, index: 3 },
      { kind: 'move', id: 'b', parentId: null, index: 3 },
    ])
  })
  it('does nothing when the target is inside the cut rows', () => {
    const tree = [block('a', 'a'), block('b', 'b', { parentId: 'a' })]
    expect(cutMoveOps(tree, ['a'], tree[1]!, 'after')).toEqual([])
  })
})

describe('block direction in operations', () => {
  it('a split copies the direction of the block before it', () => {
    const live = [block('a', 'مرحبا', { dir: 'rtl' })]
    const { ops } = opsForIntent({ kind: 'split', offset: 2 }, live, 'a')
    expect(ops[1]).toMatchObject({ kind: 'insert', dir: 'rtl' })
  })
  it('a direction change undoes to the direction it had', () => {
    const live = [block('a', 'x', { dir: 'ltr' })]
    expect(invertOps(live, [{ kind: 'update', id: 'a', dir: 'rtl' }])).toEqual([
      { kind: 'update', id: 'a', dir: 'ltr' },
    ])
    expect(invertOps([block('a', 'x')], [{ kind: 'update', id: 'a', dir: 'rtl' }])).toEqual([
      { kind: 'update', id: 'a', dir: 'auto' },
    ])
  })
})
