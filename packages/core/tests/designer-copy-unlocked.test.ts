import { expect, it } from 'vitest'
import { defaultRegistry, insertBlock, textToRuns } from '../src/blocks'
import { copyBlockTree } from '../src/blocks/copy'

it('a copy of a locked block lands unlocked and the source stays locked (DSG-15001.6)', () => {
  const source = insertBlock(defaultRegistry, new Map(), {
    id: 'a',
    pageId: 'one',
    type: 'paragraph',
    text: textToRuns('Keep'),
    props: { locked: true },
  }).blocks
  const result = copyBlockTree(defaultRegistry, source, new Map(), {
    rootId: 'a',
    targetPageId: 'two',
    newId: () => 'copy1',
  })
  const copy = result.blocks.get('copy1')
  expect(copy?.props.locked).toBeUndefined()
  expect(copy?.text).toEqual(textToRuns('Keep'))
  expect(source.get('a')?.props.locked).toBe(true)
})
