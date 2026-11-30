import { expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { createDatabase, addProperty } from '../src/databases/operations'
import { newBlockId } from '../src/blocks/ids'
import {
  convertNotionFiles,
  notionDate,
  readNotionZip,
  stripNotionId,
} from '../src/databases/import-notion'
import { planMarkdownImport } from '../src/databases/import-markdown'

const ID_A = 'a1b2c3d4e5f60718293a4b5c6d7e8f90'
const ID_B = '0123456789abcdef0123456789abcdef'

function setup() {
  let state = createDatabase({
    id: newBlockId(),
    workspaceId: newBlockId(),
    pageId: newBlockId(),
    title: 'Notion',
    titlePropertyId: newBlockId(),
    viewId: newBlockId(),
  })
  state = addProperty(state, { id: newBlockId(), name: 'Due', type: 'date' })
  state = addProperty(state, { id: newBlockId(), name: 'Status', type: 'text' })
  return state
}
const fixture = [
  {
    name: `Export/Tasks ${ID_A}/Write plan ${ID_B}.md`,
    text: `# Write plan\n\nStatus: Done\nDue: @November 2, 2023\nTags: a, b\n\nSee [the other](Other%20page%20${ID_A}.md) and [web](https://example.com).\n`,
  },
  {
    name: `Export/Tasks ${ID_A}/Other page ${ID_A}.md`,
    text: `# صفحة أخرى\n\nNo properties here.\n`,
  },
  { name: `Export/Tasks ${ID_A}/pic.png`, text: 'x' },
]

it('strips the trailing id from names and leaves other text alone', () => {
  expect(stripNotionId(`Plan ${ID_A}`)).toBe('Plan')
  expect(stripNotionId('Plan v2')).toBe('Plan v2')
  expect(stripNotionId(`${ID_A}`)).toBe(ID_A)
})

it('converts Notion dates and leaves other text unchanged', () => {
  expect(notionDate('@November 2, 2023')).toBe('2023-11-02')
  expect(notionDate('November 2, 2023 10:30 PM')).toBe('2023-11-02T22:30')
  expect(notionDate('next week')).toBe('next week')
})

it('turns properties into frontmatter, titles from the heading, and links into wiki links', () => {
  const files = convertNotionFiles(fixture, setup())
  expect(files.map((f) => f.name)).toEqual([
    'Export/Tasks/Write plan.md',
    'Export/Tasks/صفحة أخرى.md',
  ])
  expect(files[0].text).toContain('Due: 2023-11-02')
  expect(files[0].text).toContain('[[صفحة أخرى]]')
  expect(files[0].text).toContain('[web](https://example.com)')
  const plan = planMarkdownImport(setup(), files)
  expect(plan.rows.map((r) => r.title)).toEqual(['Write plan', 'صفحة أخرى'])
  // Ids differ per setup(), so check the typed value against one state.
  const state = setup()
  const p2 = planMarkdownImport(state, convertNotionFiles(fixture, state))
  expect(p2.rows[0].values[state.properties.find((p) => p.name === 'Due')!.id]).toEqual({
    start: '2023-11-02',
    hasTime: false,
  })
  expect(p2.rows[0].frontmatterText).toContain('Tags: a, b')
})

it('recognises multi-select columns by name and makes a list', () => {
  let state = setup()
  state = addProperty(state, {
    id: newBlockId(),
    name: 'Tags',
    type: 'multi_select',
    config: { options: [] },
  } as never)
  const out = convertNotionFiles(
    [{ name: `T ${ID_A}.md`, text: '# T\n\nTags: a, b\n\nbody' }],
    state,
  )
  expect(out[0].text).toContain('Tags:\n  - a\n  - b')
})

it('reads a zip, counts CSV and assets, opens a nested zip and rejects junk', () => {
  const inner = zipSync({
    [`Part/Page ${ID_A}.md`]: strToU8('# Page\n\ntext'),
    'Part/data.csv': strToU8('a,b'),
  })
  const zip = zipSync({
    'Export-1.zip': inner,
    'top/Home.md': strToU8('# Home'),
    'top/image.png': strToU8('x'),
  })
  const r = readNotionZip(zip)
  expect(r.files.map((f) => f.name).sort()).toEqual([`Part/Page ${ID_A}.md`, 'top/Home.md'])
  expect(r.csvFiles).toBe(1)
  expect(r.assets).toBe(1)
  expect(() => readNotionZip(strToU8('nope'))).toThrow(/Notion export/)
  expect(() => readNotionZip(zipSync({ 'a.png': strToU8('x') }))).toThrow(/No Markdown/)
})
