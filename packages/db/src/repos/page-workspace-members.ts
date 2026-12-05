/**
 * Membership of a page workspace (spec 11 PRM-004, PRM-006).
 *
 * A page workspace is not a tenant `workspaces` row, and `workspace_members.workspace_id` points at
 * the tenant table, so a page workspace had no members: the install owner was the only principal
 * that could reach a page. These rows are the missing half. `principal_id` is an account actor id,
 * the same id `workspace_members.actor_id` carries, so one session resolves to one principal in
 * both worlds.
 *
 * The owner is not stored here. Ownership of a page workspace is the install owner's alone and is
 * decided in `principalActive` (owner-auth), which asks this table only about everyone else.
 */
import { and, eq, isNull } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { pageWorkspaceMembers, pageWorkspaces } from '../schema'
import { revokeMemberSessions } from './member-sessions'

export type PageWorkspaceRole = 'admin' | 'editor' | 'commenter' | 'viewer'

export interface PageWorkspaceMemberRecord {
  workspaceId: string
  principalId: string
  role: PageWorkspaceRole
  state: 'active' | 'suspended'
  addedAt: number
  addedBy: string | null
}

type Opts = { db?: LearningHubDB; now?: number }

const toRecord = (row: typeof pageWorkspaceMembers.$inferSelect): PageWorkspaceMemberRecord => ({
  workspaceId: row.workspaceId,
  principalId: row.principalId,
  role: row.role,
  state: row.state,
  addedAt: row.addedAt,
  addedBy: row.addedBy,
})

/** Add a person to a page workspace, or change the role of one who is already there. */
export function addPageWorkspaceMember(
  input: {
    workspaceId: string
    principalId: string
    role: PageWorkspaceRole
    state?: 'active' | 'suspended'
    addedBy?: string | null
  },
  opts: Opts = {},
): PageWorkspaceMemberRecord {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  db.insert(pageWorkspaceMembers)
    .values({
      workspaceId: input.workspaceId,
      principalId: input.principalId,
      role: input.role,
      state: input.state ?? 'active',
      addedAt: now,
      addedBy: input.addedBy ?? null,
    })
    .onConflictDoUpdate({
      target: [pageWorkspaceMembers.workspaceId, pageWorkspaceMembers.principalId],
      set: { role: input.role, state: input.state ?? 'active' },
    })
    .run()
  const saved = pageWorkspaceMember(input, { db })
  if (!saved) throw new Error('page workspace member upsert returned no row')
  return saved
}

/** One row, whatever its state; null when the person is not in this page workspace. */
export function pageWorkspaceMember(
  input: { workspaceId: string; principalId: string },
  opts: { db?: LearningHubDB } = {},
): PageWorkspaceMemberRecord | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(pageWorkspaceMembers)
    .where(
      and(
        eq(pageWorkspaceMembers.workspaceId, input.workspaceId),
        eq(pageWorkspaceMembers.principalId, input.principalId),
      ),
    )
    .get()
  return row ? toRecord(row) : null
}

/** Everyone in the page workspace, in the order they were added. */
export function listPageWorkspaceMembers(
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
): PageWorkspaceMemberRecord[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(pageWorkspaceMembers)
    .where(eq(pageWorkspaceMembers.workspaceId, workspaceId))
    .all()
    .map(toRecord)
}

export function removePageWorkspaceMember(
  input: { workspaceId: string; principalId: string },
  opts: { db?: LearningHubDB; now?: number } = {},
): boolean {
  const db = opts.db ?? getDb()
  const before = pageWorkspaceMember(input, { db })
  if (!before) return false
  db.delete(pageWorkspaceMembers)
    .where(
      and(
        eq(pageWorkspaceMembers.workspaceId, input.workspaceId),
        eq(pageWorkspaceMembers.principalId, input.principalId),
      ),
    )
    .run()
  // The seat is gone, so the sessions it justified are revoked as well as refused by the seat check.
  revokeMemberSessions(
    { workspaceId: input.workspaceId, actorId: input.principalId },
    { db, now: opts.now },
  )
  return true
}

/** The workspace role this person holds here, or null when they hold no active seat. */
export function pageWorkspaceRoleFor(
  input: { workspaceId: string; principalId: string },
  opts: { db?: LearningHubDB } = {},
): PageWorkspaceRole | null {
  const member = pageWorkspaceMember(input, opts)
  return member && member.state === 'active' ? member.role : null
}

/**
 * True when this person holds an active seat in a live page workspace. This is the admission test
 * `principalActive` asks for a non-owner, and it answers false for a deleted workspace so a
 * removed workspace admits nobody.
 */
export function pageWorkspaceSeats(
  input: { workspaceId: string; principalId: string },
  opts: { db?: LearningHubDB } = {},
): boolean {
  const db = opts.db ?? getDb()
  const workspace = db
    .select({ id: pageWorkspaces.id })
    .from(pageWorkspaces)
    .where(and(eq(pageWorkspaces.id, input.workspaceId), isNull(pageWorkspaces.deletedAt)))
    .get()
  if (!workspace) return false
  return pageWorkspaceRoleFor(input, { db }) !== null
}
