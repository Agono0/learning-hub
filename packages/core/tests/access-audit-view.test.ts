import { describe, expect, it } from 'vitest'
import {
  AUDIT_EXPORT_MAX_ROWS,
  AUDIT_VALUE_MAX_CHARS,
  auditActionKey,
  checkExportSize,
  clampRange,
  clampRetentionDays,
  compareAudit,
  decodeCursor,
  emptyKind,
  encodeCursor,
  exportCsv,
  exportJson,
  matchesFilter,
  pageAudit,
  summarizeValue,
  visibleRows,
  type AuditRow,
} from '../src/access'

function row(id: number, at: string, p: Partial<AuditRow> = {}): AuditRow {
  return {
    id,
    workspaceId: 'w',
    actor: 'a1',
    action: 'member.role.changed',
    target: 'm1',
    oldValue: 'viewer',
    newValue: 'editor',
    at,
    ...p,
  }
}
const DAY = 86_400_000
const NOW = Date.parse('2026-06-30T12:00:00.000Z')

describe('retention and range (PRM-041, PRM-045)', () => {
  it('clamps retention to 30..730 and defaults to 90', () => {
    expect(clampRetentionDays(undefined)).toBe(90)
    expect(clampRetentionDays(NaN)).toBe(90)
    expect(clampRetentionDays(1)).toBe(30)
    expect(clampRetentionDays(9999)).toBe(730)
    expect(clampRetentionDays(120.4)).toBe(120)
  })
  it('clamps a range older than retention and reports it', () => {
    const r = clampRange('2020-01-01T00:00:00Z', undefined, 90, NOW)
    expect(r.clamped).toBe(true)
    expect(Date.parse(r.from)).toBe(NOW - 90 * DAY)
    expect(r.to).toBe(new Date(NOW).toISOString())
  })
  it('does not clamp a range inside the window and flags an inverted one without swapping', () => {
    const ok = clampRange('2026-06-01T00:00:00Z', '2026-06-20T00:00:00Z', 90, NOW)
    expect(ok.clamped).toBe(false)
    expect(ok.inverted).toBe(false)
    const bad = clampRange('2026-06-20T00:00:00Z', '2026-06-01T00:00:00Z', 90, NOW)
    expect(bad.inverted).toBe(true)
    expect(bad.from > bad.to).toBe(true)
  })
  it('falls back to the window for unparseable bounds', () => {
    const r = clampRange('nonsense', 'also nonsense', 90, NOW)
    expect(Date.parse(r.from)).toBe(NOW - 90 * DAY)
    expect(r.to).toBe(new Date(NOW).toISOString())
  })
})

describe('filter, order and paging (PRM-045)', () => {
  const rows = [
    row(1, '2026-06-01T10:00:00.000Z', { actor: 'a1', action: 'invite.created', target: 'i1' }),
    row(2, '2026-06-02T10:00:00.000Z', { actor: 'a2', action: 'member.removed', target: 'm2' }),
    row(3, '2026-06-02T10:00:00.000Z', {
      actor: 'a1',
      action: 'member.role.changed',
      target: 'm2',
    }),
    row(4, '2026-06-03T10:00:00.000Z', { actor: 'a2', action: 'invite.created', target: 'i2' }),
  ]
  it('combines filters with AND and accepts several values per filter', () => {
    expect(matchesFilter(rows[0]!, { actors: ['a1'], actions: ['invite.created', 'x'] })).toBe(true)
    expect(matchesFilter(rows[0]!, { actors: ['a2'] })).toBe(false)
    expect(matchesFilter(rows[2]!, { target: 'm2', actors: ['a1'] })).toBe(true)
    expect(matchesFilter(rows[2]!, { target: 'm2', actors: ['a2'] })).toBe(false)
    expect(matchesFilter(rows[0]!, {})).toBe(true)
  })
  it('applies inclusive date bounds', () => {
    const f = { from: '2026-06-02T10:00:00.000Z', to: '2026-06-02T10:00:00.000Z' }
    expect(rows.filter((r) => matchesFilter(r, f)).map((r) => r.id)).toEqual([2, 3])
  })
  it('orders newest first and breaks ties by id descending', () => {
    expect([...rows].sort(compareAudit).map((r) => r.id)).toEqual([4, 3, 2, 1])
  })
  it('pages by keyset so a new newer event does not shift later pages', () => {
    const sorted = [...rows].sort(compareAudit)
    const p1 = pageAudit(sorted, undefined, 2)
    expect(p1.rows.map((r) => r.id)).toEqual([4, 3])
    expect(p1.nextCursor).toBe(encodeCursor(rows[2]!))
    const withNew = [row(5, '2026-06-04T10:00:00.000Z'), ...sorted]
    const p2 = pageAudit(withNew, p1.nextCursor!, 2)
    expect(p2.rows.map((r) => r.id)).toEqual([2, 1])
    expect(p2.nextCursor).toBeNull()
  })
  it('clamps page size and survives a bad cursor', () => {
    const sorted = [...rows].sort(compareAudit)
    expect(pageAudit(sorted, undefined, 0).rows.length).toBeGreaterThan(0)
    expect(pageAudit(sorted, undefined, 99999).rows).toHaveLength(4)
    expect(decodeCursor('garbage')).toBeNull()
    expect(decodeCursor('2026-06-01T00:00:00Z|x')).toBeNull()
    expect(pageAudit(sorted, 'garbage', 2).rows.map((r) => r.id)).toEqual([4, 3])
    expect(pageAudit(sorted, '2020-01-01T00:00:00.000Z|1', 2).rows).toEqual([])
  })
})

describe('who sees which rows (PRM-046)', () => {
  const rows = [
    row(1, '2026-06-01T00:00:00.000Z', { actor: 'me', target: 'x' }),
    row(2, '2026-06-02T00:00:00.000Z', { actor: 'other', target: 'me' }),
    row(3, '2026-06-03T00:00:00.000Z', { actor: 'other', target: 'x' }),
  ]
  it('gives admins everything', () => {
    expect(visibleRows(rows, { memberId: 'adm', canReadAll: true })).toHaveLength(3)
  })
  it('gives a member only rows where they are actor or target', () => {
    expect(visibleRows(rows, { memberId: 'me', canReadAll: false }).map((r) => r.id)).toEqual([
      1, 2,
    ])
  })
  it('gives a member with no matches an empty list, not a refusal', () => {
    expect(visibleRows(rows, { memberId: 'nobody', canReadAll: false })).toEqual([])
  })
  it('gives a guest nothing, even if a row names them', () => {
    expect(visibleRows(rows, { memberId: null, canReadAll: false })).toEqual([])
  })
  it('does not mutate the input', () => {
    const copy = [...rows]
    visibleRows(rows, { memberId: 'adm', canReadAll: true }).pop()
    expect(rows).toEqual(copy)
  })
})

describe('empty states and values', () => {
  it('tells apart no events from filters excluding everything', () => {
    expect(emptyKind(3, 3)).toBeNull()
    expect(emptyKind(0, 0)).toBe('none_in_range')
    expect(emptyKind(0, 7)).toBe('filters_exclude')
  })
  it('caps a value at 200 characters and never expands objects', () => {
    expect(summarizeValue(null)).toBe('')
    expect(summarizeValue('editor')).toBe('editor')
    expect(summarizeValue({ a: 1 })).toBe('{"a":1}')
    const long = summarizeValue('x'.repeat(500))
    expect(long.length).toBe(AUDIT_VALUE_MAX_CHARS)
    expect(long.endsWith('…')).toBe(true)
  })
  it('maps known actions to keys and unknown ones to one fallback key', () => {
    expect(auditActionKey('member.removed', ['member.removed'])).toBe('audit.action.member.removed')
    expect(auditActionKey('future.thing', ['member.removed'])).toBe('audit.action.unknown')
  })
})

describe('export (PRM-041)', () => {
  it('writes a BOM, a header and ISO times in CSV', () => {
    const csv = exportCsv([row(1, '2026-06-01T10:00:00.000Z')])
    expect(csv.startsWith('\uFEFF')).toBe(true)
    const lines = csv.slice(1).split('\r\n')
    expect(lines[0]).toBe(
      'id,at,actor,actor_type,surface,action,target,target_title,old_value,new_value',
    )
    expect(lines[1]).toBe(
      '1,2026-06-01T10:00:00.000Z,a1,principal,web,member.role.changed,m1,,viewer,editor',
    )
  })
  it('quotes commas, quotes and newlines and guards formula cells', () => {
    const csv = exportCsv([
      row(1, '2026-06-01T10:00:00.000Z', {
        actor: '=cmd|calc',
        target: 'a,b',
        oldValue: 'say "hi"',
        newValue: 'line1\nline2',
      }),
    ])
    const body = csv.slice(1).split('\r\n')[1]!
    expect(body).toContain("'=cmd|calc")
    expect(body).toContain('"a,b"')
    expect(body).toContain('"say ""hi"""')
    expect(body).toContain('"line1\nline2"')
    for (const c of ['+1', '-1', '@x']) {
      expect(exportCsv([row(1, '2026-06-01T10:00:00.000Z', { target: c })])).toContain(`'${c}`)
    }
  })
  it('carries a schema version in JSON and the same fields as CSV', () => {
    const json = JSON.parse(
      exportJson([row(1, '2026-06-01T10:00:00.000Z')], '2026-06-30T00:00:00Z'),
    )
    expect(json.schemaVersion).toBe(2)
    expect(Object.keys(json.rows[0])).toEqual([
      'id',
      'at',
      'actor',
      'actorType',
      'surface',
      'action',
      'target',
      'targetTitle',
      'oldValue',
      'newValue',
    ])
  })
  it('refuses a range over the row cap and states the maximum', () => {
    expect(checkExportSize(AUDIT_EXPORT_MAX_ROWS)).toEqual({ ok: true })
    expect(checkExportSize(AUDIT_EXPORT_MAX_ROWS + 1)).toEqual({
      ok: false,
      error: 'range_too_large',
      max: 100_000,
    })
  })
})
