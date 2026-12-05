/** DBS-305 Markdown import refusals: the file count, the total size and the per-file size. */
import { expect, it } from 'vitest'
import { createDatabase, addProperty } from '../src/databases/operations'
import { newBlockId } from '../src/blocks/ids'
import { MARKDOWN_IMPORT_LIMITS, planMarkdownImport } from '../src/databases/import-markdown'

function setup() {
  let state = createDatabase({
    id: newBlockId(),
    workspaceId: newBlockId(),
    pageId: newBlockId(),
    title: 'Notes',
    titlePropertyId: newBlockId(),
    viewId: newBlockId(),
  })
  state = addProperty(state, { id: newBlockId(), name: 'Status', type: 'text' })
  return state
}

const codeOf = (fn: () => unknown): string => {
  try {
    fn()
  } catch (e) {
    return (e as { code?: string }).code ?? 'no_code'
  }
  return 'no_throw'
}

it('accepts the file count limit itself and refuses one more', () => {
  const state = setup()
  const atLimit = Array.from({ length: MARKDOWN_IMPORT_LIMITS.files }, (_, i) => ({
    name: `n${i}.md`,
    text: 'x',
  }))
  expect(planMarkdownImport(state, atLimit).rows).toHaveLength(MARKDOWN_IMPORT_LIMITS.files)
  expect(
    codeOf(() => planMarkdownImport(state, [...atLimit, { name: 'over.md', text: 'x' }])),
  ).toBe('row_limit')
})

it('accepts the total size limit itself and refuses one byte more', () => {
  const state = setup()
  const atLimit = Array.from({ length: 8 }, (_, i) => ({
    name: `big${i}.md`,
    text: 'x'.repeat(MARKDOWN_IMPORT_LIMITS.fileBytes),
  }))
  expect(8 * MARKDOWN_IMPORT_LIMITS.fileBytes).toBe(MARKDOWN_IMPORT_LIMITS.totalBytes)
  expect(planMarkdownImport(state, atLimit).rows).toHaveLength(8)
  expect(codeOf(() => planMarkdownImport(state, [...atLimit, { name: 'one.md', text: 'y' }]))).toBe(
    'cell_limit',
  )
})

it('accepts a file at the per-file limit and reports one byte more as too large', () => {
  const state = setup()
  const atLimit = planMarkdownImport(state, [
    { name: 'exact.md', text: 'x'.repeat(MARKDOWN_IMPORT_LIMITS.fileBytes) },
  ])
  expect(atLimit.rows).toHaveLength(1)
  expect(atLimit.issues).toEqual([])
  const over = planMarkdownImport(state, [
    { name: 'over.md', text: 'x'.repeat(MARKDOWN_IMPORT_LIMITS.fileBytes + 1) },
    { name: 'fine.md', text: 'x' },
  ])
  expect(over.issues).toEqual([{ file: 'over.md', reason: 'too_large' }])
  expect(over.rows.map((r) => r.file)).toEqual(['fine.md'])
})
