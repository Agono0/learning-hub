/**
 * The reproducing case for the COL-010 data loss: a remote op on a row that is not rendered.
 *
 * State: page open, row b7 exists and its saved text is "hello". Sequence: another person's op
 * merges into b7 producing "hello world" while b7 has no field on screen. Before the fix the handler
 * returned on the missing field, so nothing was written and nothing was persisted. The plan below is
 * what the handler now follows, and the first case is the one that used to be a silent drop.
 */
import { describe, expect, it } from 'vitest'
import { visibleBlocks } from '@learning-hub/core/blocks/hidden'
import type { Block } from '@learning-hub/core/blocks/tree'
import { planRemoteText } from '../src/components/collab/remote-text'

const block = (id: string, text: string, over: Partial<Block> = {}): Block => ({
  id,
  pageId: 'p1',
  parentId: null,
  type: 'paragraph',
  props: {},
  text: [{ t: text }],
  position: 'a0',
  createdAt: 1,
  updatedAt: 1,
  deletedAt: null,
  ...over,
})

describe('planRemoteText', () => {
  it('persists the merged text for a row with no field on screen', () => {
    const plan = planRemoteText({
      hasField: false,
      currentText: 'hello',
      mergedText: 'hello world',
    })
    expect(plan.persistText).toBe('hello world')
    expect(plan.fieldWrite).toBeNull()
  })

  it('writes and persists when the row is rendered', () => {
    const plan = planRemoteText({
      hasField: true,
      fieldValue: 'hello',
      currentText: 'hello',
      mergedText: 'hello world',
    })
    expect(plan.fieldWrite).toBe('hello world')
    expect(plan.persistText).toBe('hello world')
  })

  it('does nothing when the row already holds the merged text', () => {
    expect(
      planRemoteText({ hasField: false, currentText: 'hello world', mergedText: 'hello world' }),
    ).toEqual({ fieldWrite: null, persistText: null })
    expect(
      planRemoteText({
        hasField: true,
        fieldValue: 'hello world',
        currentText: 'hello',
        mergedText: 'hello world',
      }),
    ).toEqual({ fieldWrite: null, persistText: null })
  })

  it('persists a deletion of the whole row text, not an empty no-op', () => {
    const plan = planRemoteText({ hasField: false, currentText: 'hello', mergedText: '' })
    expect(plan.persistText).toBe('')
  })

  it('is reached by hiding a row: visibleBlocks leaves it out, so it has no field and is persisted', () => {
    // The real path: the editor draws visibleBlocks(live), so a hidden row is the row without a
    // field. Built through hideBlock and visibleBlocks rather than by asserting the condition.
    const live = [block('b7', 'hello'), block('b8', 'other')]
    const hidden: Block = { ...live[0]!, props: { ...live[0]!.props, hidden: true } }
    const shown = visibleBlocks([hidden, live[1]!])
    expect(shown.map((b) => b.id)).toEqual(['b8'])
    const rendered = new Set(shown.map((b) => b.id))
    const plan = planRemoteText({
      hasField: rendered.has('b7'),
      fieldValue: null,
      currentText: 'hello',
      mergedText: 'hello world',
    })
    expect(plan.persistText).toBe('hello world')
  })
})
