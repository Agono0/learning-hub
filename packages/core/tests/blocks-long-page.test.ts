import { expect, it } from 'vitest'
import { defaultRegistry, insertBlock, textToRuns } from '../src/blocks'
import { blockWindow, estimateBlockHeight, findPageWords } from '../src/blocks/long-page'
it('draws only nearby rows and preserves the total spacer height', () => {
  const heights = Array(1000).fill(60)
  const range = blockWindow(heights, 30000, 600, 120)
  expect(range.end - range.start).toBeLessThan(20)
  expect(range.before + range.after + (range.end - range.start) * 60).toBe(60000)
})
it('finds checked item words but never link destinations, hidden blocks or images', () => {
  let blocks = insertBlock(defaultRegistry, new Map(), {
    id: 'one',
    pageId: 'p',
    type: 'to_do',
    props: { checked: true },
    text: textToRuns('Read the notes'),
  }).blocks
  blocks = insertBlock(defaultRegistry, blocks, {
    id: 'two',
    pageId: 'p',
    type: 'paragraph',
    text: [{ t: 'Source', m: { href: 'https://example.com/notes' } }],
  }).blocks
  blocks = insertBlock(defaultRegistry, blocks, {
    id: 'hidden',
    pageId: 'p',
    type: 'paragraph',
    props: { hidden: true },
    text: textToRuns('notes'),
  }).blocks
  expect(findPageWords([...blocks.values()], 'notes')).toEqual([
    { blockId: 'one', start: 9, end: 14 },
  ])
  expect(estimateBlockHeight(blocks.get('one')!, 350)).toBeGreaterThan(0)
})
