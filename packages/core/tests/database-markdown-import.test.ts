import { expect, it } from 'vitest'
import { createDatabase, addProperty } from '../src/databases/operations'
import { newBlockId } from '../src/blocks/ids'
import { planMarkdownImport, parseFrontmatter } from '../src/databases/import-markdown'

function setup() {
  let state = createDatabase({
    id: newBlockId(),
    workspaceId: newBlockId(),
    pageId: newBlockId(),
    title: 'Notes',
    titlePropertyId: newBlockId(),
    viewId: newBlockId(),
  })
  for (const [name, type] of [
    ['Status', 'text'],
    ['Pages', 'number'],
  ] as const)
    state = addProperty(state, { id: newBlockId(), name, type })
  return state
}

it('parses a frontmatter block and leaves the body', () => {
  const r = parseFrontmatter('---\nStatus: done\ntags: [a, b]\n---\nHello')
  expect(r.closed).toBe(true)
  expect(r.body).toBe('Hello')
  expect(r.entries.map((e) => e.key)).toEqual(['Status', 'tags'])
})

it('titles from the file name, handles Arabic names and folders', () => {
  const plan = planMarkdownImport(setup(), [
    { name: 'vault/دروس/ملاحظة.md', text: '# مرحبا' },
    { name: 'plain.markdown', text: 'x' },
  ])
  expect(plan.rows.map((r) => r.title)).toEqual(['ملاحظة', 'plain'])
  expect(plan.issues).toEqual([])
})

it('fills known keys, keeps unknown keys and bad values in Frontmatter', () => {
  const state = setup()
  const plan = planMarkdownImport(state, [
    { name: 'a.md', text: '---\nStatus: done\nPages: abc\nmood: happy\n---\nbody' },
  ])
  const statusId = state.properties.find((p) => p.name === 'Status')!.id
  expect(plan.rows[0].values[statusId]).toBe('done')
  expect(plan.rows[0].frontmatterText).toContain('mood: happy')
  expect(plan.rows[0].frontmatterText).toContain('Pages: abc')
  expect(plan.needsFrontmatterProperty).toBe(true)
  expect(plan.issues.map((i) => i.reason).sort()).toEqual(['bad_value', 'unmapped_key'])
})

it('imports an unclosed frontmatter as body text and reports it', () => {
  const plan = planMarkdownImport(setup(), [{ name: 'b.md', text: '---\nStatus: x\nno end' }])
  expect(plan.rows[0].body).toContain('no end')
  expect(plan.issues[0].reason).toBe('frontmatter_unclosed')
})

it('skips non-Markdown files and has a stable fingerprint', () => {
  const state = setup()
  const files = [
    { name: 'a.md', text: 'x' },
    { name: 'pic.png', text: 'x' },
  ]
  const a = planMarkdownImport(state, files)
  expect(a.rows).toHaveLength(1)
  expect(a.issues[0].reason).toBe('not_markdown')
  expect(planMarkdownImport(state, files).fingerprint).toBe(a.fingerprint)
  expect(planMarkdownImport(state, [files[0], { name: 'c.md', text: 'y' }]).fingerprint).not.toBe(
    a.fingerprint,
  )
})
