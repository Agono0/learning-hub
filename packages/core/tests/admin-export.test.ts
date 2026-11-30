import { describe, expect, it } from 'vitest'
import {
  AUDIT_COLUMNS,
  AUDIT_MAX_ROWS,
  AUDIT_PAYLOAD_FIELDS,
  AdminExportError,
  ROSTER_COLUMNS,
  ROSTER_FORBIDDEN_COLUMNS,
  auditCsv,
  generateExportPassword,
  resolveAuditRange,
  rosterCsv,
  scopeRoster,
  unwrapExport,
  wrapExport,
  type RosterMember,
} from '../src/admin-export'

const members: RosterMember[] = [
  {
    id: 'm1',
    email: 'owner@x.test',
    displayName: 'Owner, The',
    role: 'owner',
    state: 'active',
    joinedAt: '2026-01-02T10:00:00Z',
  },
  {
    id: 'm2',
    email: 'sara@x.test',
    displayName: 'سارة',
    role: 'editor',
    state: 'active',
    joinedAt: '2026-02-03T10:00:00Z',
  },
]

describe('roster CSV (MEX-001, MEX-002)', () => {
  const csv = rosterCsv({
    workspaceName: 'Team',
    exportedAt: '2026-11-30T06:00:00Z',
    exportedBy: 'Owner',
    members,
    invites: [{ email: 'new@x.test', role: 'viewer', invitedAt: '2026-11-01T00:00:00Z' }],
  })
  it('names workspace, date and exporter on its first lines', () => {
    const lines = csv.replace('\uFEFF', '').split('\r\n')
    expect(lines.slice(0, 3)).toEqual([
      '# workspace: Team',
      '# exported_at: 2026-11-30T06:00:00Z',
      '# exported_by: Owner',
    ])
  })
  it('has the fixed column set and starts with a BOM', () => {
    expect(csv.startsWith('\uFEFF')).toBe(true)
    expect(csv).toContain(ROSTER_COLUMNS.join(','))
  })
  it('keeps Arabic names and quotes commas', () => {
    expect(csv).toContain('سارة')
    expect(csv).toContain('"Owner, The"')
  })
  it('marks pending invitations as their own rows', () => {
    expect(csv).toContain(',new@x.test,viewer,pending,,2026-11-01')
  })
  it('never carries a forbidden column (MEX-002 rule 5)', () => {
    for (const bad of ROSTER_FORBIDDEN_COLUMNS)
      expect((ROSTER_COLUMNS as readonly string[]).includes(bad)).toBe(false)
  })
  it('scopes by role (MEX-001 rule 5)', () => {
    const inv = [{ email: 'new@x.test', role: 'viewer', invitedAt: '2026-11-01T00:00:00Z' }]
    expect(scopeRoster({ id: 'm1', role: 'owner' }, members, inv).members).toHaveLength(2)
    expect(scopeRoster({ id: 'm9', role: 'admin' }, members, inv).invites).toHaveLength(1)
    const own = scopeRoster({ id: 'm2', role: 'editor' }, members, inv)
    expect(own.members.map((m) => m.id)).toEqual(['m2'])
    expect(own.invites).toEqual([])
  })
})

describe('audit range (AEX-001)', () => {
  it('is inclusive of the last day', () => {
    const r = resolveAuditRange({ from: '2026-01-01', to: '2026-01-01' })
    expect(r).toEqual({
      startIso: '2026-01-01T00:00:00.000Z',
      endIso: '2026-01-02T00:00:00.000Z',
      days: 1,
    })
  })
  it('shifts by the stated offset', () => {
    expect(
      resolveAuditRange({ from: '2026-01-01', to: '2026-01-01', utcOffsetMinutes: 120 }).startIso,
    ).toBe('2025-12-31T22:00:00.000Z')
  })
  it('refuses a span over a year, bad days and reversed ranges', () => {
    expect(() => resolveAuditRange({ from: '2025-01-01', to: '2026-06-01' })).toThrow(/at most/)
    expect(() => resolveAuditRange({ from: 'x', to: '2026-01-01' })).toThrow(AdminExportError)
    expect(() => resolveAuditRange({ from: '2026-02-01', to: '2026-01-01' })).toThrow(/before/)
    expect(() => resolveAuditRange({ from: '2026-02-30', to: '2026-03-01' })).toThrow(
      AdminExportError,
    )
  })
  it('allows exactly a year (366 days)', () => {
    expect(resolveAuditRange({ from: '2026-01-01', to: '2026-12-31' }).days).toBe(365)
  })
})

describe('audit CSV (AEX-001 to AEX-003)', () => {
  const rows = [
    { at: '2026-03-02T10:00:00.000Z', actor: 'm1', action: 'member.role.changed', target: 'm2' },
    { at: '2026-03-01T09:00:00.000Z', actor: 'm1', action: 'invite.created', target: 'i1' },
  ]
  const out = auditCsv({
    workspaceId: 'ws1',
    range: { from: '2026-03-01', to: '2026-03-31' },
    runAt: '2026-11-30T06:00:00Z',
    rows,
  })
  it('is complete for the rows given, in time order, with the run time inside', () => {
    expect(out.rowCount).toBe(2)
    expect(out.csv).toContain('# exported_at: 2026-11-30T06:00:00Z')
    expect(out.csv).toContain('# rows: 2')
    const body = out.csv
      .replace('\uFEFF', '')
      .split('\r\n')
      .filter((l) => !l.startsWith('#') && l.length > 0)
    expect(body[0]).toBe(AUDIT_COLUMNS.join(','))
    expect(body[1]).toBe('2026-03-01T09:00:00.000Z,m1,invite.created,invite,i1,ok')
    expect(body[2]).toBe('2026-03-02T10:00:00.000Z,m1,member.role.changed,member,m2,ok')
  })
  it('has stated UTC range lines', () => {
    expect(out.csv).toContain('# range_from_utc: 2026-03-01T00:00:00.000Z')
    expect(out.csv).toContain('# range_to_utc_exclusive: 2026-04-01T00:00:00.000Z')
  })
  it('carries no payload fields even if the caller passes them', () => {
    const dirty = [{ ...rows[0]!, oldValue: 'SECRET-OLD', newValue: 'SECRET-NEW' }]
    const res = auditCsv({
      workspaceId: 'ws1',
      range: { from: '2026-03-01', to: '2026-03-31' },
      runAt: 'x',
      rows: dirty,
    })
    expect(res.csv).not.toContain('SECRET')
    expect(AUDIT_PAYLOAD_FIELDS).toContain('oldValue')
  })
  it('fails loudly instead of truncating', () => {
    const many = Array.from({ length: AUDIT_MAX_ROWS + 1 }, (_, i) => ({
      at: `2026-03-01T00:00:${String(i % 60).padStart(2, '0')}.000Z`,
      actor: 'a',
      action: 'x.y',
      target: String(i),
    }))
    expect(() =>
      auditCsv({
        workspaceId: 'w',
        range: { from: '2026-03-01', to: '2026-03-31' },
        runAt: 'x',
        rows: many,
      }),
    ).toThrow(/Choose a shorter range/)
  })
})

describe('export encryption (XEN-001)', () => {
  it('round-trips and stores only salt and kdf facts', async () => {
    const pw = generateExportPassword()
    const { envelope, facts } = await wrapExport('a,b\r\n1,2\r\n', pw, { iterations: 10_000 })
    expect(Object.keys(facts).sort()).toEqual(['enabled', 'iterations', 'kdf', 'salt'])
    expect(JSON.stringify(envelope)).not.toContain(pw)
    expect(await unwrapExport(envelope, pw)).toBe('a,b\r\n1,2\r\n')
  })
  it('gives one plain message for a wrong password', async () => {
    const { envelope } = await wrapExport('data', 'correct-horse-1', { iterations: 10_000 })
    await expect(unwrapExport(envelope, 'wrong-password-1')).rejects.toThrow(
      'Wrong password or damaged file.',
    )
    await expect(unwrapExport({ nope: true }, 'wrong-password-1')).rejects.toThrow(
      'Wrong password or damaged file.',
    )
  })
  it('refuses empty and short passwords', async () => {
    await expect(wrapExport('x', '')).rejects.toMatchObject({ code: 'password_required' })
    await expect(wrapExport('x', 'short')).rejects.toMatchObject({ code: 'password_too_short' })
  })
  it('generates grouped passwords without look-alike characters', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 50; i++) {
      const p = generateExportPassword()
      expect(p).toMatch(/^[A-Za-z2-9]{5}(-[A-Za-z2-9]{5}){3}$/)
      expect(p).not.toMatch(/[0OIl1]/)
      seen.add(p)
    }
    expect(seen.size).toBe(50)
  })
})
