/**
 * Admin export repo guarantees (spec 15.42, 15.89): completeness against stored events,
 * owner-only audit export, no payload in the file, the self-audit row and role scoping of
 * the roster.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import {
  adminExportRepo,
  createInvite,
  createWorkspace,
  initDb,
  workspaceAuditLog,
  workspaceMembers,
  workspaceRoles,
  workspaces,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
const NOW = '2026-03-10T12:00:00.000Z'

function setup() {
  const created = createWorkspace(
    {
      name: 'Team, Inc',
      slug: `team-${Math.random().toString(36).slice(2, 8)}`,
      creatorId: `u-${Math.random().toString(36).slice(2, 8)}`,
      creatorEmail: 'owner@team.com',
      creatorLanguage: 'en',
    },
    { db, now: NOW },
  )
  const owner = db
    .select()
    .from(workspaceMembers)
    .all()
    .find((m) => m.workspaceId === created.workspaceId)!
  // A second, ordinary member inserted directly: the roster only reads member rows.
  db.insert(workspaceMembers)
    .values({
      id: `m-${created.workspaceId}`,
      workspaceId: created.workspaceId,
      email: 'sara@team.com',
      displayName: 'سارة',
      role: 'editor',
      state: 'active',
      joinedAt: '2026-02-01T00:00:00.000Z',
    })
    .run()
  return { ws: created.workspaceId, owner, editorId: `m-${created.workspaceId}` }
}

function seedAudit(ws: string, n: number, day: string) {
  for (let i = 0; i < n; i++) {
    db.insert(workspaceAuditLog)
      .values({
        workspaceId: ws,
        actor: 'm1',
        action: 'member.role.changed',
        target: `t${i}`,
        oldValue: 'PAYLOAD-OLD',
        newValue: 'PAYLOAD-NEW',
        at: `${day}T10:${String(i).padStart(2, '0')}:00.000Z`,
      })
      .run()
  }
}

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-l7-export-')), 'x.db') })
})

describe('audit export (AEX-001 to AEX-003)', () => {
  it('is complete for the range: every stored event in, none outside', () => {
    const { ws, owner } = setup()
    seedAudit(ws, 7, '2026-03-05')
    seedAudit(ws, 3, '2026-04-20') // outside the range
    const out = adminExportRepo.exportAuditLog(
      ws,
      owner.id,
      { from: '2026-03-01', to: '2026-03-31' },
      { db, now: NOW },
    )
    // 7 seeded + the creation event the workspace wrote itself (2026-03-10).
    expect(out.rowCount).toBe(8)
    expect(out.csv).toContain('# exported_at: 2026-03-10T12:00:00.000Z')
    expect(out.csv).toContain('# rows: 8')
    expect(out.csv).not.toContain('2026-04-20')
  })

  it('carries no payload content', () => {
    const { ws, owner } = setup()
    seedAudit(ws, 2, '2026-03-05')
    const out = adminExportRepo.exportAuditLog(
      ws,
      owner.id,
      { from: '2026-03-01', to: '2026-03-31' },
      { db, now: NOW },
    )
    expect(out.csv).not.toContain('PAYLOAD')
  })

  it('is owner only', () => {
    const { ws, editorId } = setup()
    expect(() =>
      adminExportRepo.exportAuditLog(
        ws,
        editorId,
        { from: '2026-03-01', to: '2026-03-31' },
        { db },
      ),
    ).toThrow(/Only the workspace owner/)
  })

  it('refuses a range over a year', () => {
    const { ws, owner } = setup()
    expect(() =>
      adminExportRepo.exportAuditLog(
        ws,
        owner.id,
        { from: '2024-01-01', to: '2026-03-31' },
        { db },
      ),
    ).toThrow(/at most/)
  })

  it('audits itself with range and row count, and lists past exports', () => {
    const { ws, owner } = setup()
    adminExportRepo.exportAuditLog(
      ws,
      owner.id,
      { from: '2026-03-01', to: '2026-03-31' },
      { db, now: NOW },
    )
    const past = adminExportRepo.listAuditExports(ws, { db })
    expect(past).toHaveLength(1)
    expect(past[0]).toMatchObject({
      actor: owner.id,
      range: { from: '2026-03-01', to: '2026-03-31', rows: 1 },
    })
    // The next export lists the first one as an event.
    const second = adminExportRepo.exportAuditLog(
      ws,
      owner.id,
      { from: '2026-03-01', to: '2026-03-31' },
      { db, now: '2026-03-10T13:00:00.000Z' },
    )
    expect(second.csv).toContain('audit.exported')
  })
})

describe('roster export (MEX-001)', () => {
  it('gives the owner everyone and a plain member only their own row', () => {
    const { ws, owner, editorId } = setup()
    createInvite(
      { workspaceId: ws, actorId: owner.id, email: 'new@team.com', role: 'viewer' },
      { db, now: NOW },
    )
    const full = adminExportRepo.exportRoster(ws, owner.id, { db, now: NOW })
    expect(full.csv).toContain('# workspace: Team, Inc')
    expect(full.csv).toContain('sara@team.com')
    expect(full.csv).toContain('new@team.com,viewer,pending')
    const own = adminExportRepo.exportRoster(ws, editorId, { db, now: NOW })
    expect(own.rowCount).toBe(1)
    expect(own.csv).toContain('sara@team.com')
    expect(own.csv).not.toContain('owner@team.com')
    expect(own.csv).not.toContain('new@team.com')
  })
})

describe('the export context picker (spec 15.42, the Exports tab)', () => {
  const seat = (ws: string, handle: string, role: string, actorId: string) => {
    const id = `${handle}-${ws}`
    db.insert(workspaceMembers)
      .values({
        id,
        workspaceId: ws,
        email: `${handle}@team.com`,
        displayName: handle,
        role,
        actorId,
        state: 'active',
      })
      .run()
    return id
  }

  it('gives the owner every live workspace, and per member only id, name and role', () => {
    const { ws, editorId } = setup()
    const list = adminExportRepo.listExportContext(
      { actorId: 'actor-install-owner', isOwner: true },
      { db },
    )
    const mine = list.find((w) => w.id === ws)!
    expect(Object.keys(mine).sort()).toEqual(['id', 'members', 'name'])
    expect(mine.members.map((m) => m.id)).toContain(editorId)
    expect(Object.keys(mine.members[0]!).sort()).toEqual(['displayName', 'id', 'role'])
  })

  it('gives a member their workspaces, and only the roster they may act on', () => {
    const { ws } = setup()
    seat(ws, 'ctx-admin', 'admin', 'actor-ctx-admin')
    const editorId = seat(ws, 'ctx-editor', 'editor', 'actor-ctx-editor')
    seat(ws, 'ctx-viewer', 'viewer', 'actor-ctx-viewer')
    // A custom role, narrowed from admin to the member-list read alone. Custom capabilities can
    // only narrow the base role, so this is the one way a seat holds `members.read` without being
    // a built-in owner or admin, which is what gives the narrowing below something to prove.
    const rosterRole = `ctx-roster-${ws}`
    db.insert(workspaceRoles)
      .values({
        id: rosterRole,
        workspaceId: ws,
        name: 'Roster reader',
        baseRole: 'admin',
        capabilities: ['members.read'],
        createdBy: 'owner@team.com',
      })
      .run()
    const rosterId = seat(ws, 'ctx-roster', rosterRole, 'actor-ctx-roster')

    // Owner-level role: the workspace is offered with its whole roster.
    const admin = adminExportRepo.listExportContext(
      { actorId: 'actor-ctx-admin', isOwner: false },
      { db },
    )
    expect(admin.find((w) => w.id === ws)!.members.map((m) => m.id)).toContain(editorId)

    // Holds `members.read` through a custom role but is not an owner or admin: the workspace is
    // theirs to pick, the roster is not. Their own row only, which is the rule `scopeRoster`
    // applies to the roster export itself.
    const roster = adminExportRepo.listExportContext(
      { actorId: 'actor-ctx-roster', isOwner: false },
      { db },
    )
    expect(roster.find((w) => w.id === ws)!.members.map((m) => m.id)).toEqual([rosterId])

    // Holds no `members.read`: no workspace at all.
    const viewer = adminExportRepo.listExportContext(
      { actorId: 'actor-ctx-viewer', isOwner: false },
      { db },
    )
    expect(viewer).toEqual([])

    // `editor` is deliberately not asserted here. Whether an editor may read a member list is a
    // permissions decision that lives in `BUILTIN_ROLE_CAPABILITIES`, and this block asserts the
    // rule - holds the read, gets the workspace - not one role's place in that table. As of
    // #2913 an editor holds no `members.read` and therefore gets nothing.
  })

  it('does not offer a deleted workspace, or its members', () => {
    const { ws } = setup()
    db.update(workspaces)
      .set({ deletedAt: '2026-03-11T00:00:00.000Z' })
      .where(eq(workspaces.id, ws))
      .run()
    const list = adminExportRepo.listExportContext(
      { actorId: 'actor-install-owner', isOwner: true },
      { db },
    )
    expect(list.map((w) => w.id)).not.toContain(ws)
  })
})
