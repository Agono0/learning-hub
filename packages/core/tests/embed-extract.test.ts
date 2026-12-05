import { expect, it } from 'vitest'
import { extractEmbedMarkdown, EMBED_MAX_LINES } from '../src/blocks/embed-extract'

const ID = '01ARZ3NDEKTSV4RRFFQ69G5FAV'
const md = [
  '# Top',
  'intro',
  '## A',
  'a body',
  '### A1',
  'deep',
  '## B',
  `b line ^${ID}`,
  'tail',
].join('\n')

it('cuts a heading section at the next heading of the same or a higher level', () => {
  expect(extractEmbedMarkdown(md, { heading: 'a' })?.markdown).toBe('## A\na body\n### A1\ndeep')
  expect(extractEmbedMarkdown(md, { heading: 'B' })?.markdown).toBe('## B\nb line\ntail')
})

it('takes one block by id and removes the id token', () => {
  expect(extractEmbedMarkdown(md, { blockId: ID.toLowerCase() })?.markdown).toBe('b line')
})

it('returns null for a heading or block that is not there', () => {
  expect(extractEmbedMarkdown(md, { heading: 'Nope' })).toBeNull()
  expect(extractEmbedMarkdown(md, { blockId: '01ARZ3NDEKTSV4RRFFQ69G5FAW' })).toBeNull()
})

it('embeds a whole page and cuts it at the line limit', () => {
  const long = Array.from({ length: EMBED_MAX_LINES + 5 }, (_, i) => `line ${i}`).join('\n')
  const r = extractEmbedMarkdown(long, {})!
  expect(r.truncated).toBe(true)
  expect(r.markdown.split('\n')).toHaveLength(EMBED_MAX_LINES)
  expect(extractEmbedMarkdown('short', {})).toEqual({ markdown: 'short', truncated: false })
})
