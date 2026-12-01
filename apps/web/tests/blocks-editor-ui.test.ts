import { describe, expect, it } from 'vitest'
import { textToRuns, type Block } from '@learning-hub/core/blocks/index'
import {
  deleteSelectionOps,
  depthOf,
  dropOps,
  dropPlace,
  duplicateOps,
  numberFor,
  rangeBetween,
  visibleBlocks,
} from '../src/components/pages/blocks/block-view'
import {
  emptyHistory,
  invertOps,
  recordStep,
  settleStep,
  takeStep,
  withInsertIds,
} from '../src/components/pages/blocks/undo'

const block = (
  id: string,
  parentId: string | null,
  position: string,
  text = id,
  type = 'paragraph',
  props: Record<string, unknown> = {},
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
    deletedAt: null,
  }) as unknown as Block

describe('block view rules', () => {
  const tree = [
    block('a', null, 'V', 'a', 'toggle', { open: false }),
    block('W', 'a', 'V'),
    block('b', null, 'W', 'b', 'toggle', { open: true }),
    block('b1', 'b', 'V'),
    block('c', null, 'X'),
  ]

  it('hides what sits under a closed toggle and keeps the toggle', () => {
    expect(visibleBlocks(tree).map((b) => b.id)).toEqual(['a', 'b', 'b1', 'c'])
  })

  it('counts depth from the top level', () => {
    expect(depthOf(tree, 'a')).toBe(0)
    expect(depthOf(tree, 'b1')).toBe(1)
  })

  it('numbers runs of numbered siblings and restarts after another type', () => {
    const list = [
      block('1', null, 'V', 'x', 'numbered_list_item'),
      block('2', null, 'W', 'x', 'numbered_list_item'),
      block('p', null, 'X'),
      block('3', null, 'Y', 'x', 'numbered_list_item'),
      block('n', '2', 'V', 'x', 'numbered_list_item'),
    ]
    const n = numberFor(list)
    expect([n.get('1'), n.get('2'), n.get('3'), n.get('n')]).toEqual([1, 2, 1, 1])
  })

  it('turns a drop into one move that counts siblings without the dragged block', () => {
    const rows = [block('a', null, 'V'), block('b', null, 'W'), block('c', null, 'X')]
    expect(dropOps(rows, 'a', 'c', 'after')).toEqual([
      { kind: 'move', id: 'a', parentId: null, index: 2 },
    ])
    expect(dropOps(rows, 'c', 'a', 'before')).toEqual([
      { kind: 'move', id: 'c', parentId: null, index: 0 },
    ])
    expect(dropOps(rows, 'a', 'a', 'after')).toEqual([])
    expect(dropOps(rows, 'a', 'b', 'before')).toEqual([])
  })

  it("refuses a drop inside the dragged block's own subtree", () => {
    expect(dropOps(tree, 'b', 'b1', 'after')).toEqual([])
  })

  it('drops into a parent when the target is a child', () => {
    expect(dropOps(tree, 'c', 'b1', 'before')).toEqual([
      { kind: 'move', id: 'c', parentId: 'b', index: 0 },
    ])
  })

  it('reads the pointer half', () => {
    expect(dropPlace(2, 20)).toBe('before')
    expect(dropPlace(15, 20)).toBe('after')
  })

  it('duplicates after the block with its words and props', () => {
    const ops = duplicateOps([block('a', null, 'V', 'hi', 'to_do', { checked: true })], 'a')
    expect(ops[0]).toMatchObject({
      kind: 'insert',
      index: 1,
      type: 'to_do',
      props: { checked: true },
    })
  })

  it('selects a range in either direction and skips children of a selected block', () => {
    const rows = visibleBlocks(tree)
    expect(rangeBetween(rows, 'c', 'a')).toEqual(['a', 'b', 'b1', 'c'])
    expect(deleteSelectionOps(tree, ['b', 'b1', 'c'])).toEqual([
      { kind: 'delete', id: 'b' },
      { kind: 'delete', id: 'c' },
    ])
  })
})

describe('undo steps', () => {
  const rows = [block('a', null, 'V', 'one'), block('b', null, 'W', 'two')]

  it('inverts an update with the old words and props', () => {
    const ops = [{ kind: 'update' as const, id: 'a', text: textToRuns('changed') }]
    expect(invertOps(rows, ops)).toEqual([{ kind: 'update', id: 'a', text: textToRuns('one') }])
  })

  it('unwinds a split: the inserted block is deleted and the edit is put back', () => {
    const ops = withInsertIds([
      { kind: 'update', id: 'a', text: textToRuns('o') },
      { kind: 'insert', parentId: null, index: 1, type: 'paragraph', text: textToRuns('ne') },
    ])
    const undo = invertOps(rows, ops)
    expect(undo.map((o) => o.kind)).toEqual(['delete', 'update'])
    expect(undo[1]).toMatchObject({ id: 'a', text: textToRuns('one') })
  })

  it('inverts delete to restore, restore to delete and convert to the old type', () => {
    expect(invertOps(rows, [{ kind: 'delete', id: 'a' }])).toEqual([{ kind: 'restore', id: 'a' }])
    expect(
      invertOps(rows, [{ kind: 'convert', id: 'a', type: 'heading', props: { level: 2 } }]),
    ).toEqual([{ kind: 'convert', id: 'a', type: 'paragraph', props: {} }])
  })

  it('inverts a move to the old parent and index', () => {
    expect(invertOps(rows, [{ kind: 'move', id: 'a', parentId: null, index: 1 }])).toEqual([
      { kind: 'move', id: 'a', parentId: null, index: 0 },
    ])
  })

  it('skips an op the model refuses so the step holds only what changed', () => {
    expect(invertOps(rows, [{ kind: 'update', id: 'nope', text: textToRuns('x') }])).toEqual([])
  })

  it('moves a step between the stacks and forgets redo after a new action', () => {
    const step = [{ kind: 'restore' as const, id: 'a' }]
    let h = recordStep(emptyHistory(), step)
    const taken = takeStep(h, 'undo')!
    expect(taken.step).toEqual(step)
    h = settleStep(taken.rest, 'undo', [{ kind: 'delete', id: 'a' }])
    expect(h.undo).toEqual([])
    expect(h.redo).toHaveLength(1)
    expect(recordStep(h, step).redo).toEqual([])
    expect(takeStep(emptyHistory(), 'undo')).toBeNull()
  })
})
