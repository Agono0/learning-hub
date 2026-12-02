/** DBS-305 frontmatter values: list items, inline arrays, and when quotes come off. */
import { expect, it } from 'vitest'
import { parseFrontmatter } from '../src/databases/import-markdown'

const entries = (text: string) => parseFrontmatter(text).entries

it('reads a key with no value as the list items under it', () => {
  expect(entries('---\ntags:\n  - a\n  - "b"\nnext: x\n---\n')).toEqual([
    { key: 'tags', value: ['a', 'b'] },
    { key: 'next', value: 'x' },
  ])
})

it('reads a key with no value and no items as an empty string, not an empty list', () => {
  expect(entries('---\nempty:\nnext: y\n---\n')).toEqual([
    { key: 'empty', value: '' },
    { key: 'next', value: 'y' },
  ])
})

it('splits an inline array on commas and drops empty elements', () => {
  expect(entries('---\ntags: [a, b]\nnone: []\ngaps: [a, , b]\n---\n')).toEqual([
    { key: 'tags', value: ['a', 'b'] },
    { key: 'none', value: [] },
    { key: 'gaps', value: ['a', 'b'] },
  ])
})

it('treats a half-open bracket as plain text, not as an array', () => {
  expect(entries('---\nnote: [not a list\n---\n')).toEqual([{ key: 'note', value: '[not a list' }])
})

it('strips a matching pair of quotes only, and leaves a mismatched or single quote alone', () => {
  expect(entries('---\nd: "done"\ns: \'done\'\nm: "done\'\nq: "\n---\n')).toEqual([
    { key: 'd', value: 'done' },
    { key: 's', value: 'done' },
    { key: 'm', value: '"done\'' },
    { key: 'q', value: '"' },
  ])
})

it('skips a line with no colon instead of failing the file', () => {
  expect(entries('---\nno colon here\nStatus: ok\n---\n')).toEqual([{ key: 'Status', value: 'ok' }])
})
