import { expect, it } from 'vitest'
import { createDatabase, addProperty } from '../src/databases/operations'
import { newBlockId } from '../src/blocks/ids'
import {
  parseDatabaseDelimited,
  planDatabaseImport,
  inferImportType,
  TRANSFER_LIMITS,
  type DatabaseImportInput,
} from '../src/databases/csv-import'
import { importDuplicateKey } from '../src/databases/import-duplicates'
import { importReportCsv } from '../src/databases/import-report'
function setup() {
  let state = createDatabase({
    id: newBlockId(),
    workspaceId: newBlockId(),
    pageId: newBlockId(),
    title: 'Import',
    titlePropertyId: newBlockId(),
    viewId: newBlockId(),
  })
  for (const type of ['number', 'checkbox', 'select'] as const)
    state = addProperty(state, { id: newBlockId(), name: type, type })
  return state
}
const input = (state: ReturnType<typeof setup>, source: string): DatabaseImportInput => ({
  source,
  header: true,
  mapping: state.properties.map((p) => p.id),
  locale: { decimal: '.', dateOrder: 'iso' },
  onDuplicate: 'skip',
  createOptions: false,
})
it('parses BOM, quoted delimiters, doubled quotes, newlines, no-header and TSV', () => {
  const p = parseDatabaseDelimited('\uFEFFTitle,Note\r\n"عربي,Title","a""b\nc"\r\n', {
    header: true,
  })
  expect(p.delimiter).toBe(',')
  expect(p.rows[0]).toEqual({ row: 2, cells: ['عربي,Title', 'a"b\nc'] })
  expect(parseDatabaseDelimited('a\tb\n1\t2', { header: false }).header).toEqual([
    'Column 1',
    'Column 2',
  ])
  expect(parseDatabaseDelimited('a;b\n1;2', { header: true }).delimiter).toBe(';')
  for (const text of ['a,b\n"unclosed,x', 'a,b\n"x"oops,y', 'a,b\nx"y,z'])
    expect(() => parseDatabaseDelimited(text, { header: true, delimiter: ',' })).toThrow()
})
it('refuses byte/row/column/cell limits without truncation', () => {
  for (const text of [
    'a'.repeat(TRANSFER_LIMITS.bytes + 1),
    Array(5002).fill('a').join('\n'),
    Array(101).fill('a').join(','),
    'a\n' + 'x'.repeat(10001),
  ])
    expect(() => parseDatabaseDelimited(text, { header: true, delimiter: ',' })).toThrow()
})
it('skips whole invalid rows, reports all errors and creates no options for skipped rows', () => {
  const state = setup(),
    options = input(state, 'Title,N,B,S\nGood,42,true,New\nBad,no,maybe,Unused')
  options.createOptions = true
  const plan = planDatabaseImport(state, options)
  expect(plan.rows).toHaveLength(1)
  expect(plan.issues.map((i) => i.reason)).toEqual(['bad_number', 'bad_checkbox'])
  expect(plan.options.map((o) => o.label)).toEqual(['New'])
  expect(plan.skippedRows[0].cells[0]).toBe('Bad')
  expect(importReportCsv(plan.header, plan.skippedRows, plan.issues)).toContain('bad_number')
  expect(planDatabaseImport(state, options).fingerprint).toBe(plan.fingerprint)
  expect(state.properties[3].config.options).toEqual([])
})
it('detects duplicates in the file, keeps skip/copy explicit and Arabic letters distinct', () => {
  const state = setup(),
    options = input(state, 'T,N,B,S\nأمل,1,true,\nأمل,2,false,\nامل,3,true,')
  options.keyPropertyId = state.properties[0].id
  const plan = planDatabaseImport(state, options)
  expect(plan.rows).toHaveLength(2)
  expect(plan.duplicateCount).toBe(1)
  expect(planDatabaseImport(state, { ...options, onDuplicate: 'copy' }).rows).toHaveLength(3)
  expect(importDuplicateKey(' A ', state.properties[0])).toBe(
    importDuplicateKey('a', state.properties[0]),
  )
  expect(inferImportType(['١٢', '43.5'], options.locale)).toBe('number')
  expect(inferImportType(['2026-02-30'], options.locale)).toBe('text')
})
it('rejects repeated mapping, computed mapping, missing duplicate key mapping and option ambiguity', () => {
  const state = setup(),
    options = input(state, 'T,N,B,S\nA,1,true,New')
  expect(() =>
    planDatabaseImport(state, {
      ...options,
      mapping: [state.properties[0].id, state.properties[0].id, null, null],
    }),
  ).toThrow()
  expect(() =>
    planDatabaseImport(state, {
      ...options,
      keyPropertyId: state.properties[1].id,
      mapping: [state.properties[0].id, null, null, null],
    }),
  ).toThrow()
  expect(planDatabaseImport(state, options).issues[0].reason).toBe('unknown_option_policy')
})
