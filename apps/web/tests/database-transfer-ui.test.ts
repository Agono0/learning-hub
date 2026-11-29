/** DBS-305: pasted cells become an import input; large pastes fall back to CSV. */
import { expect, it } from 'vitest'
import type { DatabaseState } from '@learning-hub/core/databases/types'
import { autoMapping, pasteToImport, whenLabel } from '@/lib/database-transfer-ui'

const prop = (id: string, name: string, type = 'text') => ({ id, name, type, deletedAt: null })
const db = {
  properties: [
    prop('p1', 'Name', 'title'),
    prop('p2', 'Status'),
    prop('p3', 'Made', 'created_time'),
  ],
} as unknown as DatabaseState

it('maps headers to properties by name, skipping ties and computed types', () => {
  expect(autoMapping(db, ['name', ' STATUS ', 'Made', 'Other'])).toEqual(['p1', 'p2', null, null])
})
it('turns a pasted range into a tab separated import input', () => {
  const out = pasteToImport(db, 'Name\tStatus\nA\tOpen\nB\tDone')
  expect(out.kind).toBe('input')
  if (out.kind === 'input') {
    expect(out.input.delimiter).toBe('\t')
    expect(out.input.header).toBe(true)
    expect(out.input.mapping).toEqual(['p1', 'p2'])
  }
})
it('refuses a single cell and offers CSV above the row limit', () => {
  expect(pasteToImport(db, 'just one cell').kind).toBe('not-table')
  const big = 'Name\tStatus\n' + Array.from({ length: 1100 }, (_, i) => `r${i}\tx`).join('\n')
  const out = pasteToImport(db, big)
  expect(out.kind).toBe('large')
  if (out.kind === 'large') expect(out.csv).toContain('Name,Status')
})
it('formats history dates with Latin digits in Arabic', () => {
  expect(whenLabel(0, 'ar')).toMatch(/1970/)
})
