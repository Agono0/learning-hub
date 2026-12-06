/**
 * Reads and the one write behind the admin exports (spec 15.42 roster, 15.89 audit log).
 *
 * Both functions only SELECT what an export may carry. The audit read does not even ask the
 * store for the old and new value columns, so a payload cannot leak by a later edit to the
 * CSV builder (AEX-002 rule 3). The one write is the self-audit row of an audit export
 * (AEX-003): it goes in through the same insert as every other audit event, after the file
 * is built, so the file reflects the log as of run time and the next export lists this one.
 */
import { and, asc, eq, gte, inArray, isNotNull, isNull, lt } from 'drizzle-orm'
import {
  AUDIT_MAX_ROWS,
  AdminExportError,
  auditCsv,
  resolveAuditRange,
  rosterCsv,
  scopeRoster,
  type AuditRange,
  type AuditRow,
} from '@learning-hub/core/admin-export'
import { ValidationError } from '../review-service'
import { getDb, type LearningHubDB } from '../client'
import { appendAuditEvent, loadMemberCapabilities } from './workspace-audit-trail'
import { workspaceAuditLog, workspaceInvites, workspaceMembers, workspaces } from '../schema'

type Opts = { db?: LearningHubDB; now?: string }

/** The acting member, active and in this workspace, or a plain refusal. */
function requireActor(db: LearningHubDB, workspaceId: string, actorId: string) {
  const actor = db
    .select()
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.id, actorId)))
    .get()
  if (!actor) throw new ValidationError(`no member ${actorId} in workspace ${workspaceId}`)
  if (actor.state !== 'active' || actor.removedAt !== null) {
    throw new ValidationError('a suspended or removed member cannot export')
  }
  return actor
}

/**
 * The roster CSV for one viewer (MEX-001). Owners and admins get everyone plus pending
 * invitations; anyone else gets their own row. Not audited: a roster export has no event
 * (MEX-001, "API and events: none").
 */
export function exportRoster(
  workspaceId: string,
  actorId: string,
  opts: Opts = {},
): { csv: string; rowCount: number } {
  const db = opts.db ?? getDb()
  const actor = requireActor(db, workspaceId, actorId)
  const ws = db.select().from(workspaces).where(eq(workspaces.id, workspaceId)).get()
  if (!ws) throw new ValidationError(`no workspace ${workspaceId}`)
  const members = db
    .select()
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), isNull(workspaceMembers.removedAt)))
    .all()
    .map((m) => ({
      id: m.id,
      email: m.email,
      displayName: m.displayName,
      role: m.role,
      state: m.state,
      joinedAt: m.joinedAt,
    }))
  const invites = db
    .select()
    .from(workspaceInvites)
    .where(
      and(
        eq(workspaceInvites.workspaceId, workspaceId),
        isNull(workspaceInvites.acceptedAt),
        isNull(workspaceInvites.revokedAt),
      ),
    )
    .all()
    .map((i) => ({ email: i.email, role: i.role, invitedAt: i.createdAt }))
  const scoped = scopeRoster({ id: actor.id, role: actor.role }, members, invites)
  const csv = rosterCsv({
    workspaceName: ws.name,
    exportedAt: opts.now ?? new Date().toISOString(),
    exportedBy: actor.displayName,
    members: scoped.members,
    invites: scoped.invites,
  })
  return { csv, rowCount: scoped.members.length + scoped.invites.length }
}

/**
 * The audit CSV for one range (AEX-001). Owner only (rule 4): the log names every actor and
 * every act. Reads one row past the cap so an oversized range fails loudly instead of
 * shipping a file with a missing middle (rule 2).
 */
export function exportAuditLog(
  workspaceId: string,
  actorId: string,
  range: AuditRange,
  opts: Opts = {},
): { csv: string; rowCount: number } {
  const db = opts.db ?? getDb()
  const actor = requireActor(db, workspaceId, actorId)
  if (actor.role !== 'owner') {
    throw new AdminExportError('not_owner', 'Only the workspace owner can export the audit log.')
  }
  const { startIso, endIso } = resolveAuditRange(range)
  const runAt = opts.now ?? new Date().toISOString()
  const rows: AuditRow[] = db
    .select({
      at: workspaceAuditLog.at,
      actor: workspaceAuditLog.actor,
      action: workspaceAuditLog.action,
      target: workspaceAuditLog.target,
    })
    .from(workspaceAuditLog)
    .where(
      and(
        eq(workspaceAuditLog.workspaceId, workspaceId),
        gte(workspaceAuditLog.at, startIso),
        lt(workspaceAuditLog.at, endIso),
      ),
    )
    .orderBy(asc(workspaceAuditLog.at), asc(workspaceAuditLog.id))
    .limit(AUDIT_MAX_ROWS + 1)
    .all()
  const out = auditCsv({ workspaceId, range, runAt, rows })
  // The self-audit row (AEX-003): range and row count, never the file.
  appendAuditEvent(db, {
    workspaceId,
    actor: actor.id,
    action: 'audit.exported',
    target: workspaceId,
    oldValue: null,
    newValue: { from: range.from, to: range.to, rows: out.rowCount },
    at: runAt,
  })
  return out
}

/** Past audit exports, newest first, for the "who took the log out" view (AEX-003 rule 3). */
export function listAuditExports(workspaceId: string, opts: Opts = {}) {
  const db = opts.db ?? getDb()
  return db
    .select({
      at: workspaceAuditLog.at,
      actor: workspaceAuditLog.actor,
      range: workspaceAuditLog.newValue,
    })
    .from(workspaceAuditLog)
    .where(
      and(
        eq(workspaceAuditLog.workspaceId, workspaceId),
        eq(workspaceAuditLog.action, 'audit.exported'),
      ),
    )
    .orderBy(asc(workspaceAuditLog.at))
    .all()
    .reverse()
}

/** One workspace of the Exports picker, with the active members an export may act as. */
export interface ExportContextWorkspace {
  id: string
  name: string
  members: { id: string; displayName: string; role: string }[]
}

/**
 * What the Exports tab's pickers need: the workspaces this caller may export from, with the
 * members an export may act as. Id, display name and role only; nothing about activity or
 * contact data.
 *
 * Scoped in the query, not filtered after it: a member's workspaces come from their own live
 * seat, so a workspace they hold no seat in is never read, and a deleted workspace is not read at
 * all. `members.read` is the capability the roster export itself needs, and the install owner
 * holds every capability and is seated in every live workspace, so their set is the live
 * workspaces.
 *
 * The member list follows the same rule the roster export applies (`scopeRoster` in
 * `@learning-hub/core/admin-export`): a workspace's whole roster is offered only to an owner or
 * admin, and everyone else is offered only their own row. `members.read` is not the same thing as
 * the roster, and this route does not treat it as one: it decides which workspaces the caller may
 * pick, and `scopeRoster` decides how much of each roster they may see.
 *
 * The previous version took no caller at all and returned every live workspace with every active
 * member's id, display name and role to whoever reached the route.
 */
export function listExportContext(
  input: { actorId: string; isOwner: boolean },
  opts: Opts = {},
): ExportContextWorkspace[] {
  const db = opts.db ?? getDb()
  const live = isNull(workspaces.deletedAt)
  const rows: { id: string; name: string; wholeRoster: boolean; selfId: string | null }[] =
    input.isOwner
      ? db
          .select({ id: workspaces.id, name: workspaces.name })
          .from(workspaces)
          .where(live)
          .all()
          .map((r) => ({ ...r, wholeRoster: true, selfId: null }))
      : db
          .select({
            id: workspaces.id,
            name: workspaces.name,
            memberId: workspaceMembers.id,
            role: workspaceMembers.role,
          })
          .from(workspaces)
          .innerJoin(
            workspaceMembers,
            and(
              eq(workspaceMembers.workspaceId, workspaces.id),
              eq(workspaceMembers.actorId, input.actorId),
              eq(workspaceMembers.state, 'active'),
              isNull(workspaceMembers.removedAt),
            ),
          )
          .where(live)
          .all()
          .filter((row) =>
            loadMemberCapabilities(row.id, row.memberId, { db }).capabilities.includes(
              'members.read',
            ),
          )
          .map((row) => ({
            id: row.id,
            name: row.name,
            wholeRoster: row.role === 'owner' || row.role === 'admin',
            selfId: row.memberId,
          }))
  if (rows.length === 0) return []
  const members = db
    .select({
      id: workspaceMembers.id,
      workspaceId: workspaceMembers.workspaceId,
      displayName: workspaceMembers.displayName,
      role: workspaceMembers.role,
    })
    .from(workspaceMembers)
    .where(
      and(
        isNull(workspaceMembers.removedAt),
        eq(workspaceMembers.state, 'active'),
        isNotNull(workspaceMembers.actorId),
        inArray(
          workspaceMembers.workspaceId,
          rows.map((r) => r.id),
        ),
      ),
    )
    .all()
  return rows
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((w) => ({
      id: w.id,
      name: w.name,
      members: members
        .filter((m) => m.workspaceId === w.id && (w.wholeRoster || m.id === w.selfId))
        .map((m) => ({ id: m.id, displayName: m.displayName, role: m.role })),
    }))
}
