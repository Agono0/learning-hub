import { expect, it } from 'vitest'
import { defaultRegistry, insertBlock, textToRuns, updateBlock, type BlockMap } from '../src/blocks'
import { copyBlockTree, copyPageChoices } from '../src/blocks/copy'
it('copies the entire live tree with fresh ids and frozen checklist ticks; source is untouched', () => {
  const r = defaultRegistry
  let source: BlockMap = insertBlock(r, new Map(), {
    id: 'root',
    pageId: 'one',
    type: 'checklist',
    props: { surface: 'raised', padding: 'medium' },
  }).blocks
  source = insertBlock(r, source, {
    id: 'item',
    pageId: 'one',
    parentId: 'root',
    type: 'to_do',
    text: textToRuns('Read'),
    props: { checked: true },
  }).blocks
  const before = JSON.stringify([...source])
  let n = 0
  const result = copyBlockTree(r, source, source, {
    rootId: 'root',
    targetPageId: 'one',
    newId: () => `copy${++n}`,
    now: 42,
  })
  expect(JSON.stringify([...source])).toBe(before)
  expect(result.blocks.get('copy1')?.props.surface).toBe('raised')
  expect(result.blocks.get('copy2')?.parentId).toBe('copy1')
  expect(result.blocks.get('copy2')?.props.checked).toBe(true)
  expect(result.blocks.get('copy2')?.createdAt).toBe(42)
  const edited = updateBlock(r, result.blocks, 'copy2', { props: { checked: false } })
  expect(edited.blocks.get('item')?.props.checked).toBe(true)
  const second = copyBlockTree(r, source, edited.blocks, {
    rootId: 'root',
    targetPageId: 'one',
    newId: () => `copy${++n}`,
  })
  expect(second.blocks.size).toBe(6)
})
it('offers only editable targets by name prefix, with eight recents before search', () => {
  const pages = Array.from({ length: 12 }, (_, i) => ({
    id: `${i}`,
    title: `Page ${i}`,
    editable: i !== 11,
    lastOpenedAt: i,
  }))
  expect(copyPageChoices(pages, '')).toHaveLength(8)
  expect(copyPageChoices(pages, '')[0].id).toBe('10')
  expect(copyPageChoices(pages, 'Page 1').map((p) => p.id)).toEqual(['10', '1'])
  expect(copyPageChoices(pages, 'age')).toEqual([])
})
