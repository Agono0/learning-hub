/**
 * The workspace access revision (spec 11 PRM-102 rule 2): one counter per workspace, bumped in the
 * database so two writers cannot both believe they produced the same number.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import {
  acceptInvite,
  bumpWorkspaceAccessRevision,
  changeMemberRole,
  createInvite,
  createWorkspace,
  initDb,
  listMembers,
  memberRowForActor,
  readWorkspaceAccessRevision,
  removeMember,
  setDb,
  workspaceMembers,
  workspaces,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-access-rev-')), 'db.sqlite') })
  setDb(db)
})

function seedWorkspace(): string {
  const id = `ws-${Math.random().toString(36).slice(2, 8)}`
  db.insert(workspaces)
    .values({
      id,
      name: 'Studio',
      slug: id,
      createdBy: 'actor-1',
      createdWith: {},
      createdAt: '2026-01-01T00:00:00.000Z',
    })
    .run()
  return id
}

describe('workspace access revision', () => {
  it('starts at zero, so a workspace that never bumped has invalidated nothing', () => {
    const id = seedWorkspace()
    expect(readWorkspaceAccessRevision(id, { db })).toBe(0)
  })

  it('bumps by one and answers the value the write produced', () => {
    const id = seedWorkspace()
    expect(bumpWorkspaceAccessRevision(id, { db })).toBe(1)
    expect(bumpWorkspaceAccessRevision(id, { db })).toBe(2)
    expect(readWorkspaceAccessRevision(id, { db })).toBe(2)
  })

  it('answers null for a workspace that does not exist', () => {
    expect(readWorkspaceAccessRevision('nope', { db })).toBeNull()
    expect(bumpWorkspaceAccessRevision('nope', { db })).toBeNull()
  })

  it('keeps one workspace out of another', () => {
    const a = seedWorkspace()
    const b = seedWorkspace()
    bumpWorkspaceAccessRevision(a, { db })
    bumpWorkspaceAccessRevision(a, { db })
    expect(readWorkspaceAccessRevision(a, { db })).toBe(2)
    expect(readWorkspaceAccessRevision(b, { db })).toBe(0)
  })
})

/** A real workspace with an owner member row, so the role writes below have something to write. */
function seedTeam(): { workspaceId: string; ownerMemberId: string; creatorId: string } {
  const creatorId = `actor-${Math.random().toString(36).slice(2, 8)}`
  const created = createWorkspace(
    {
      name: 'Team',
      slug: `team-${Math.random().toString(36).slice(2, 8)}`,
      creatorId,
      creatorEmail: 'owner@example.test',
      creatorLanguage: 'en',
    },
    { db },
  )
  const owner = memberRowForActor(created.workspaceId, creatorId, { db })
  if (!owner) throw new Error('createWorkspace left no owner row')
  return { workspaceId: created.workspaceId, ownerMemberId: owner.id, creatorId }
}

/** A second member, through the real invite path, so the row is one the product would make. */
function addMember(
  workspaceId: string,
  ownerMemberId: string,
  email: string,
  role: string,
): string {
  const invite = createInvite({ workspaceId, actorId: ownerMemberId, email, role }, { db })
  const joined = acceptInvite(
    { token: invite.token, signedInEmail: email, acceptedBy: email },
    { db },
  )
  return joined.memberId
}

describe('role writes bump the revision (PRM-102 rule 2)', () => {
  it('bumps when a member role changes, and moves the row stamp the cache is keyed by', async () => {
    const team = seedTeam()
    const memberId = addMember(team.workspaceId, team.ownerMemberId, 'mate@example.test', 'viewer')
    const before = readWorkspaceAccessRevision(team.workspaceId, { db })!
    const rowBefore = db
      .select()
      .from(workspaceMembers)
      .where(eq(workspaceMembers.id, memberId))
      .get()!

    await new Promise((resolve) => setTimeout(resolve, 5))
    changeMemberRole(
      {
        workspaceId: team.workspaceId,
        actorId: team.ownerMemberId,
        memberId,
        newRole: 'editor',
      },
      { db },
    )

    expect(readWorkspaceAccessRevision(team.workspaceId, { db })).toBe(before + 1)
    const rowAfter = db
      .select()
      .from(workspaceMembers)
      .where(eq(workspaceMembers.id, memberId))
      .get()!
    expect(rowAfter.role).toBe('editor')
    expect(rowAfter.updatedAt).toBeGreaterThan(rowBefore.updatedAt)
  })

  it('bumps when a member is removed', () => {
    const team = seedTeam()
    const memberId = addMember(team.workspaceId, team.ownerMemberId, 'gone@example.test', 'viewer')
    const before = readWorkspaceAccessRevision(team.workspaceId, { db })!
    removeMember(
      { workspaceId: team.workspaceId, actorId: team.ownerMemberId, memberId, branch: 'archive' },
      { db },
    )
    expect(readWorkspaceAccessRevision(team.workspaceId, { db })).toBe(before + 1)
    // A removed row is no longer a member of anything, so nothing resolves for them.
    expect(listMembers(team.workspaceId, { db }).some((row) => row.id === memberId)).toBe(false)
  })

  it('bumps when an invite is accepted, because that is a new seat', () => {
    const team = seedTeam()
    const before = readWorkspaceAccessRevision(team.workspaceId, { db })!
    addMember(team.workspaceId, team.ownerMemberId, 'joiner@example.test', 'viewer')
    expect(readWorkspaceAccessRevision(team.workspaceId, { db })).toBe(before + 1)
  })

  it('bumps nothing when the write is refused, because the transaction rolled back', () => {
    const team = seedTeam()
    const before = readWorkspaceAccessRevision(team.workspaceId, { db })!
    expect(() =>
      changeMemberRole(
        {
          workspaceId: team.workspaceId,
          actorId: team.ownerMemberId,
          memberId: team.ownerMemberId,
          newRole: 'viewer',
        },
        { db },
      ),
    ).toThrow()
    expect(readWorkspaceAccessRevision(team.workspaceId, { db })).toBe(before)
  })
})
