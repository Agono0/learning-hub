/** DBS-305 Notion links: which ones become wiki links and which stay as written. */
import { expect, it } from 'vitest'
import { convertNotionFiles } from '../src/databases/import-notion'

const ID_A = 'a1b2c3d4e5f60718293a4b5c6d7e8f90'
const ID_B = '0123456789abcdef0123456789abcdef'
const ID_C = 'fedcba9876543210fedcba9876543210'

const page = (path: string, title: string, body = 'body') => ({
  name: path,
  text: `# ${title}\n\n${body}\n`,
})

const fixture = () => [
  page(`Export/Sub/Page ${ID_A}.md`, 'Alpha'),
  page(`Export/X/Page ${ID_A}.md`, 'Beta'),
  page(`Export/Other page ${ID_A}.md`, 'Other page'),
  page(`Export/Note ${ID_B}.markdown`, 'Note'),
  page(
    `Export/Index ${ID_C}.md`,
    'Index',
    [
      `[a](Sub/Page%20${ID_A}.md)`,
      `[o](Other%20page%20${ID_A}.md)`,
      `[n](Note%20${ID_B}.markdown)`,
      `[w](https://example.com/Other%20page%20${ID_A}.md)`,
    ].join('\n\n'),
  ),
]

const indexText = () =>
  convertNotionFiles(fixture()).find((f) => f.name === 'Export/Index.md')!.text

it('resolves a folder suffix to the page in that folder when the file name is ambiguous', () => {
  const text = indexText()
  expect(text).toContain('[[Alpha]]')
  expect(text).not.toContain('[[Beta]]')
})

it('resolves a link to a uniquely named page', () => {
  expect(indexText()).toContain('[[Other page]]')
})

it('leaves a link to a .markdown page as written', () => {
  expect(indexText()).toContain(`[n](Note%20${ID_B}.markdown)`)
  expect(indexText()).not.toContain('[[Note]]')
})

it('leaves an absolute URL alone even when its path names an imported page', () => {
  expect(indexText()).toContain(`[w](https://example.com/Other%20page%20${ID_A}.md)`)
})
