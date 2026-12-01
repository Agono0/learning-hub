import { describe, expect, it } from 'vitest'
import {
  MEMBER_USAGE_COLUMNS,
  MEMBER_USAGE_FORBIDDEN_COLUMNS,
  MEMBER_USAGE_NOTES,
  buildMemberUsageView,
  memberUsageCsv,
  periodReadable,
  type MemberUsageMember,
} from '../src/admin/member-usage'
import { METERS } from '../src/usage/meter'
import { getLimit } from '../src/plans/limits'
import { windowFor } from '../src/usage/window'

const NOW = '2026-12-01T10:00:00.000Z'
const members: MemberUsageMember[] = [
  { id: 'o', displayName: 'Owner', email: 'o@x.test', role: 'owner', departed: false },
  { id: 'z', displayName: 'Zed', email: 'z@x.test', role: 'editor', departed: false },
  { id: 'g', displayName: 'Gone', email: 'g@x.test', role: 'editor', departed: true },
  { id: 'q', displayName: 'Quiet', email: 'q@x.test', role: 'viewer', departed: true },
]
const windows = new Map(
  MEMBER_USAGE_COLUMNS.map((k) => {
    const spec = METERS.find((m) => m.limitKey === k)!
    return [k, windowFor({ kind: spec.window, rollingDays: spec.rollingDays }, 'UTC', NOW)]
  }),
)
const first = MEMBER_USAGE_COLUMNS[0]!
const build = (viewerId: string, all: boolean) =>
  buildMemberUsageView({
    workspaceId: 'w1',
    viewerId,
    viewerCanSeeAll: all,
    members,
    memberValues: new Map([
      [`${first}:z`, 7],
      [`${first}:g`, 3],
      [`${first}:o`, 1],
    ]),
    totals: new Map([[first, 11]]),
    windows,
    computedAt: NOW,
  })

describe('member usage columns (USG-002 rules 1 and 2)', () => {
  it('are exactly the per-member plan-limited meters and nothing else', () => {
    expect(MEMBER_USAGE_COLUMNS).toEqual(METERS.filter((m) => m.perMember).map((m) => m.limitKey))
    for (const key of MEMBER_USAGE_COLUMNS) expect(getLimit(key)).not.toBeNull()
    for (const bad of MEMBER_USAGE_FORBIDDEN_COLUMNS) {
      expect(MEMBER_USAGE_COLUMNS).not.toContain(bad)
    }
  })
  it('states the purpose, the scope, the logged reads and the order', () => {
    expect(MEMBER_USAGE_NOTES.purpose).toMatch(/not a scoreboard/)
    expect(MEMBER_USAGE_NOTES.reads).toMatch(/audit log/)
    expect(MEMBER_USAGE_NOTES.order).toMatch(/not ranked/)
  })
})

describe('buildMemberUsageView', () => {
  it('lists counts with the total and the reset date for an all-rows viewer', () => {
    const v = build('o', true)
    expect(v.scope).toBe('all')
    const zed = v.rows.find((r) => r.memberId === 'z')!
    expect(zed.cells[0]).toMatchObject({ limitKey: first, count: 7, workspaceTotal: 11 })
    expect(v.periods[0]).toMatchObject({ limitKey: first, timeZone: 'UTC' })
    expect(v.computedAt).toBe(NOW)
  })
  it('keeps member order and never ranks by count', () => {
    expect(build('o', true).rows.map((r) => r.memberId)).toEqual(['o', 'z', 'g'])
  })
  it('keeps a departed member with usage, marked, and drops one with none', () => {
    const rows = build('o', true).rows
    expect(rows.find((r) => r.memberId === 'g')?.departed).toBe(true)
    expect(rows.find((r) => r.memberId === 'q')).toBeUndefined()
  })
  it('shows a member only their own row', () => {
    expect(build('z', false).rows.map((r) => r.memberId)).toEqual(['z'])
    expect(build('z', false).scope).toBe('self')
  })
  it('says not measured instead of a zero', () => {
    const row = build('o', true).rows.find((r) => r.memberId === 'o')!
    expect(row.cells.slice(1).every((c) => c.count === null)).toBe(MEMBER_USAGE_COLUMNS.length > 1)
  })
})

describe('memberUsageCsv (USG-003 rule 1)', () => {
  it('names workspace and period first, has a BOM, and follows the role scope', () => {
    const all = memberUsageCsv(build('o', true))
    expect(all.startsWith('\uFEFF# workspace,w1')).toBe(true)
    expect(all).toContain('# computed_at_utc,2026-12-01T10:00:00.000Z')
    expect(all).toContain(`# period_${first}`)
    expect(all).toContain('member_id,name,role,departed,')
    expect(all).toContain('Zed')
    const self = memberUsageCsv(build('z', false))
    expect(self).toContain('Zed')
    expect(self).not.toContain('Owner')
    expect(self).not.toContain('Gone')
  })
})

describe('retention (USG-003 rule 4)', () => {
  it('reads recent periods and refuses very old ones', () => {
    expect(periodReadable('2026-11-01T00:00:00.000Z', NOW)).toBe(true)
    expect(periodReadable('2024-01-01T00:00:00.000Z', NOW)).toBe(false)
  })
})
