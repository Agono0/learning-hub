/**
 * Checklist blocks (spec 06.97, DSG-9700..DSG-9704).
 *
 * The rules worth a test are the ones a reader would notice: items keep their order, the block
 * refuses item 101, one press ticks one item (one undo step), words stay editable after a tick
 * without losing it, return in an item makes the next one, and an item carries a tick and
 * nothing that would make it a task.
 */
import { describe, expect, it } from 'vitest'
import {
  CHECKLIST_MAX_ITEMS,
  CHECKLIST_TYPE,
  ChecklistLimitError,
  appendChecklistItem,
  canAppendChecklistItem,
  checklistEnter,
  checklistItemCount,
  checklistItems,
  setChecklistItemChecked,
  toggleChecklistItem,
} from '../src/blocks/checklist'
import { BUILTIN_SPECS } from '../src/blocks/specs'
import { createRegistry } from '../src/blocks/registry'
import { defaultRegistry } from '../src/blocks'
import { insertBlock, toBlockMap, updateBlock, type BlockMap } from '../src/blocks/tree'
import { newBlockId, resetBlockIdState } from '../src/blocks/ids'
import { textToRuns } from '../src/blocks/text'
import { exportMarkdown, importMarkdown } from '../src/blocks/markdown'

const PAGE = 'page-checklist'
const NOW = 1_800_000_000_000

function fresh() {
  const r = createRegistry()
  for (const s of BUILTIN_SPECS) r.register(s)
  return r
}

/** A checklist with the given item words. */
function withItems(words: readonly string[], text = 'List') {
  resetBlockIdState()
  const registry = fresh()
  const checklistId = newBlockId(NOW)
  let blocks: BlockMap = insertBlock(registry, toBlockMap([]), {
    id: checklistId,
    pageId: PAGE,
    type: CHECKLIST_TYPE,
    text: textToRuns(text),
    now: NOW,
  }).blocks
  const ids: string[] = []
  for (const word of words) {
    const id = newBlockId(NOW)
    blocks = appendChecklistItem(registry, blocks, {
      id,
      pageId: PAGE,
      checklistId,
      text: textToRuns(word),
      now: NOW,
    }).blocks
    ids.push(id)
  }
  return { registry, blocks, checklistId, ids }
}

describe('checklist items (DSG-9700)', () => {
  it('keeps items in the order they were added and appends at the end', () => {
    const { blocks, checklistId } = withItems(['first', 'second', 'third'])
    expect(checklistItems(blocks, checklistId).map((i) => i.plain)).toEqual([
      'first',
      'second',
      'third',
    ])
  })

  it('holds at most a hundred items and refuses the next one in one line', () => {
    const { registry, blocks: start, checklistId } = withItems([])
    let blocks = start
    for (let i = 0; i < CHECKLIST_MAX_ITEMS; i++) {
      blocks = appendChecklistItem(registry, blocks, {
        id: newBlockId(NOW),
        pageId: PAGE,
        checklistId,
        text: textToRuns(`item ${i}`),
        now: NOW,
      }).blocks
    }
    expect(checklistItemCount(blocks, checklistId)).toBe(100)
    expect(canAppendChecklistItem(blocks, checklistId)).toBe(false)
    expect(() =>
      appendChecklistItem(registry, blocks, {
        id: newBlockId(NOW),
        pageId: PAGE,
        checklistId,
        text: textToRuns('one too many'),
        now: NOW,
      }),
    ).toThrow(ChecklistLimitError)
  })

  it('ticks one item in one write, so one press is one undo step', () => {
    const { registry, blocks, ids } = withItems(['one', 'two'])
    const result = toggleChecklistItem(registry, blocks, ids[0], NOW)
    expect(result.changed).toHaveLength(1)
    expect(result.changed[0].id).toBe(ids[0])
    expect(result.changed[0].props.checked).toBe(true)
    // The neighbour is untouched, so a second press is its own step.
    expect(result.blocks.get(ids[1])?.props.checked).toBe(false)
    const back = toggleChecklistItem(registry, result.blocks, ids[0], NOW + 1)
    expect(back.changed).toHaveLength(1)
    expect(back.blocks.get(ids[0])?.props.checked).toBe(false)
  })

  it('keeps the tick when the words are edited afterwards', () => {
    const { registry, blocks, ids } = withItems(['one'])
    const ticked = setChecklistItemChecked(registry, blocks, ids[0], true, NOW)
    const edited = updateBlock(
      registry,
      ticked.blocks,
      ids[0],
      { text: textToRuns('one, edited') },
      NOW + 1,
    )
    expect(edited.blocks.get(ids[0])?.props.checked).toBe(true)
    expect(edited.blocks.get(ids[0])?.text).toEqual(textToRuns('one, edited'))
  })

  it('makes the next item on return and ends the list on an empty item', () => {
    const { registry, blocks, ids } = withItems(['one', 'two'])
    const next = checklistEnter(registry, blocks, {
      itemId: ids[0],
      newItemId: newBlockId(NOW),
      now: NOW,
    })
    expect(next.kind).toBe('append')
    if (next.kind !== 'append') throw new Error('unreachable')
    const after = checklistItems(next.result.blocks, blocks.get(ids[0])!.parentId!)
    expect(after.map((i) => i.plain)).toEqual(['one', '', 'two'])

    // Return in the empty item the first return made ends the list and changes nothing.
    const empty = checklistEnter(registry, next.result.blocks, {
      itemId: next.itemId,
      newItemId: newBlockId(NOW + 1),
      now: NOW + 1,
    })
    expect(empty).toEqual({ kind: 'end' })
  })

  it('holds a tick and words on an item and nothing else (DSG-9704)', () => {
    const spec = defaultRegistry.get('to_do')!
    expect(Object.keys(spec.propsSchema.shape).sort()).toEqual(['checked'])
    const checklist = defaultRegistry.get(CHECKLIST_TYPE)!
    expect(checklist.allowedChildren).toEqual(['to_do'])
    // A checklist takes items, not arbitrary blocks: a paragraph is refused by the registry.
    const { registry, blocks, checklistId } = withItems([])
    expect(() =>
      insertBlock(registry, blocks, {
        id: newBlockId(NOW),
        pageId: PAGE,
        type: 'paragraph',
        parentId: checklistId,
        text: textToRuns('not an item'),
        now: NOW,
      }),
    ).toThrow(/nest-denied|cannot nest/)
  })

  it('never sorts ticked items to the bottom', () => {
    const { registry, blocks, checklistId, ids } = withItems(['one', 'two', 'three'])
    const ticked = setChecklistItemChecked(registry, blocks, ids[1], true, NOW)
    expect(checklistItems(ticked.blocks, checklistId).map((i) => i.plain)).toEqual([
      'one',
      'two',
      'three',
    ])
  })
})

describe('checklist in Markdown (DSG-9700)', () => {
  it('exports its items as task lines and reads the container back', () => {
    const { registry, blocks, checklistId, ids } = withItems(['first', 'second'])
    const ticked = setChecklistItemChecked(registry, blocks, ids[1], true, NOW)
    const md = exportMarkdown(registry, ticked.blocks)
    expect(md).toContain('- [ ] first')
    expect(md).toContain('- [x] second')

    const back = importMarkdown(registry, md, { pageId: PAGE, newId: () => newBlockId(NOW) })
    const container = back.blocks.find((b) => b.type === CHECKLIST_TYPE)
    expect(container).toBeDefined()
    const items = checklistItems(toBlockMap(back.blocks), container!.id)
    expect(items.map((i) => i.plain)).toEqual(['first', 'second'])
    expect(items.map((i) => i.checked)).toEqual([false, true])
    expect(checklistId).toBeTruthy()
  })
})
