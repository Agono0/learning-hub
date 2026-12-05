/** DBS-467: bulk writes staged against required, unique and rule checks before commit. */
import { describe, expect, it } from 'vitest'
import {
  addProperty,
  addRow,
  createDatabase,
  stageBatch,
  stageRow,
  violationsCsv,
  type DatabaseState,
} from '../src/databases/index'

const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`

function seed(): DatabaseState {
  let s = createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'Customers',
    titlePropertyId: id(4),
    viewId: id(5),
  })
  s = addProperty(s, { id: id(6), name: 'Code', type: 'text', config: { unique: true } })
  s = addProperty(s, {
    id: id(7),
    name: 'Total',
    type: 'number',
    config: { rules: [{ kind: 'min', value: 0 }] },
  })
  s = addProperty(s, { id: id(8), name: 'Owner', type: 'text', config: { required: true } })
  s = addRow(
    s,
    { id: id(20), pageId: id(30), title: 'Ada', values: { [id(6)]: 'A-1', [id(8)]: 'x' } },
    1,
  )
  return s
}

const ok = { title: 'New', values: { [id(6)]: 'B-1', [id(7)]: 5, [id(8)]: 'me' } }

describe('staging bulk writes (DBS-467)', () => {
  it('passes a clean row with no violations', () => {
    const s = seed()
    expect(stageRow(s.properties, ok, 1, s.rows)).toEqual([])
  })

  it('reports required, unique and rule violations per cell', () => {
    const s = seed()
    const bad = { title: 'Bad', values: { [id(6)]: ' a-1 ', [id(7)]: -3 } }
    const kinds = stageRow(s.properties, bad, 2, s.rows).map((v) => `${v.kind}:${v.propertyId}`)
    expect(kinds).toContain(`required:${id(8)}`)
    expect(kinds).toContain(`unique:${id(6)}`)
    expect(kinds).toContain(`rule:${id(7)}`)
  })

  it('skip mode leaves violating rows out and keeps the rest whole', () => {
    const s = seed()
    const bad = { title: 'Bad', values: { [id(6)]: 'A-1', [id(8)]: 'me' } }
    const r = stageBatch(s.properties, [ok, bad], s.rows, 'skip')
    expect(r.accepted).toEqual([1])
    expect(r.skipped).toEqual([2])
    expect(r.aborted).toBe(false)
  })

  it('abort mode commits nothing when any row violates', () => {
    const s = seed()
    const bad = { title: 'Bad', values: { [id(6)]: 'A-1', [id(8)]: 'me' } }
    const r = stageBatch(s.properties, [ok, bad], s.rows, 'abort')
    expect(r.aborted).toBe(true)
    expect(r.accepted).toEqual([])
    expect(r.skipped).toEqual([1, 2])
  })

  it('import_anyway keeps soft violations but still refuses hard ones', () => {
    const s = seed()
    const soft = { title: 'Soft', values: { [id(6)]: 'C-1', [id(7)]: -1, [id(8)]: 'me' } }
    const hard = { title: 'Hard', values: { [id(6)]: 'A-1', [id(8)]: 'me' } }
    const r = stageBatch(s.properties, [soft, hard], s.rows, 'import_anyway')
    expect(r.accepted).toEqual([1])
    expect(r.skipped).toEqual([2])
  })

  it('collides two staged rows that share a unique value', () => {
    const s = seed()
    const a = { title: 'A', values: { [id(6)]: 'Z-9', [id(8)]: 'me' } }
    const b = { title: 'B', values: { [id(6)]: 'z-9', [id(8)]: 'me' } }
    const r = stageBatch(s.properties, [a, b], s.rows, 'skip')
    expect(r.accepted).toEqual([1])
    expect(r.violations.some((v) => v.index === 2 && v.kind === 'unique')).toBe(true)
  })

  it('writes a CSV report with row, property, message and value', () => {
    const s = seed()
    const bad = { title: 'Bad', values: { [id(6)]: 'A-1', [id(8)]: 'me' } }
    const r = stageBatch(s.properties, [bad], s.rows, 'skip')
    const csv = violationsCsv(r.violations, (pid) => s.properties.find((p) => p.id === pid)!.name)
    expect(csv.split('\n')[0]).toBe('row,property,message,value')
    expect(csv).toContain('1,Code,')
  })
})
