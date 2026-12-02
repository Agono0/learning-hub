import { describe, expect, it } from 'vitest'
import { textToRuns, type Block } from '@learning-hub/core/blocks/index'
import {
  intentFor,
  liveBlocks,
  opsForIntent,
  previousSibling,
} from '../src/components/pages/blocks/block-editing'

const block = (
  id: string,
  parentId: string | null,
  position: string,
  text: string,
  type = 'paragraph',
  props: Record<string, unknown> = {},
  deletedAt: number | null = null,
): Block =>
  ({
    id,
    pageId: 'p',
    parentId,
    type,
    text: textToRuns(text),
    props,
    position,
    createdAt: 1,
    updatedAt: 1,
    deletedAt,
  }) as unknown as Block

const tree: Block[] = [
  block('a', null, 'a0', 'first'),
  block('b', null, 'a1', 'second'),
  block('c', 'b', 'a0', 'child of second'),
  block('e', 'b', 'a1', 'second child of second'),
  block('d', null, 'a2', 'gone', 'paragraph', {}, 5),
]

describe('block editing surface', () => {
  it('walks live blocks in tree order and drops tombstones', () => {
    expect(liveBlocks(tree).map((b) => b.id)).toEqual(['a', 'b', 'c', 'e'])
    expect(previousSibling(tree, 'e')!.id).toBe('c')
    expect(previousSibling(tree, 'c')).toBeNull()
    expect(previousSibling(tree, 'a')).toBeNull()
  })

  it('maps keys to intents only when the caret allows it', () => {
    const base = { offset: 0, textLength: 3, hasPrevious: true, canIndent: true, canOutdent: false }
    expect(intentFor({ key: 'Enter' }, { ...base, offset: 2 })).toEqual({
      kind: 'split',
      offset: 2,
    })
    expect(intentFor({ key: 'Backspace' }, base)).toEqual({ kind: 'merge-back' })
    expect(intentFor({ key: 'Backspace' }, { ...base, textLength: 0 })).toEqual({ kind: 'delete' })
    expect(intentFor({ key: 'Backspace' }, { ...base, hasPrevious: false })).toBeNull()
    expect(intentFor({ key: 'Tab' }, base)).toEqual({ kind: 'indent' })
    expect(intentFor({ key: 'Tab' }, { ...base, canOutdent: true })).toEqual({ kind: 'indent' })
    expect(intentFor({ key: 'Tab', shiftKey: true }, { ...base, canOutdent: true })).toEqual({
      kind: 'outdent',
    })
    expect(intentFor({ key: 'Tab', shiftKey: true }, base)).toBeNull()
    expect(intentFor({ key: '1', metaKey: true }, base)).toEqual({
      kind: 'convert',
      type: 'heading',
    })
    expect(intentFor({ key: 'x' }, base)).toBeNull()
  })

  it('splits a block into itself and the next sibling', () => {
    const { ops } = opsForIntent({ kind: 'split', offset: 2 }, tree, 'a')
    expect(ops).toHaveLength(2)
    expect(ops[0]).toMatchObject({ kind: 'update', id: 'a' })
    expect(ops[1]).toMatchObject({ kind: 'insert', parentId: null, index: 1, type: 'paragraph' })
  })

  it('merges back into the previous sibling and deletes the empty block', () => {
    const { ops, focus } = opsForIntent({ kind: 'merge-back' }, tree, 'e')
    expect(focus).toBe('c')
    expect(ops[0]).toMatchObject({ kind: 'update', id: 'c' })
    expect(ops[1]).toEqual({ kind: 'delete', id: 'e' })
  })

  it('indents under the previous sibling and outdents to the grandparent', () => {
    const indent = opsForIntent({ kind: 'indent' }, tree, 'b')
    expect(indent.ops[0]).toMatchObject({ kind: 'move', id: 'b', parentId: 'a', index: 0 })
    const outdent = opsForIntent({ kind: 'outdent' }, tree, 'c')
    expect(outdent.ops[0]).toMatchObject({ kind: 'move', id: 'c', parentId: null, index: 2 })
  })

  it('refuses to turn a parent into a heading', () => {
    expect(opsForIntent({ kind: 'convert', type: 'heading' }, tree, 'b').ops).toEqual([])
    expect(opsForIntent({ kind: 'convert', type: 'heading' }, tree, 'a').ops).toEqual([
      { kind: 'convert', id: 'a', type: 'heading' },
    ])
  })

  it('moves focus without touching the server', () => {
    expect(opsForIntent({ kind: 'focus-next' }, tree, 'a')).toEqual({ ops: [], focus: 'b' })
    expect(opsForIntent({ kind: 'focus-prev' }, tree, 'a')).toEqual({ ops: [], focus: null })
  })
})
