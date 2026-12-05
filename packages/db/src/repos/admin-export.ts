/**
 * Reads and the one write behind the admin exports (spec 15.42 roster, 15.89 audit log).
 *
 * Both functions only SELECT what an export may carry. The audit read does not even ask the
 * store for the old and new value columns, so a payload cannot leak by a later edit to the
 * CSV builder (AEX-002 rule 3). The one write is the self-audit row of an audit export
 * (AEX-003): it goes in through the same insert as every other audit event, after the file
 * is built, so the file reflects the log as of run time and the next export lists this one.
 */
import { and, asc, eq, gte, isNull, lt } from 'drizzle-orm'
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
import { appendAuditEvent } from './workspace-audit-trail'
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

/**
 * What the Exports tab's pickers need: tenant workspaces with their active members. Id,
 * display name and role only; nothing about activity or contact data.
 */
export function listExportContext(opts: Opts = {}) {
  const db = opts.db ?? getDb()
  const wss = db.select().from(workspaces).where(isNull(workspaces.deletedAt)).all()
  const members = db
    .select({
      id: workspaceMembers.id,
      workspaceId: workspaceMembers.workspaceId,
      displayName: workspaceMembers.displayName,
      role: workspaceMembers.role,
      state: workspaceMembers.state,
    })
    .from(workspaceMembers)
    .where(isNull(workspaceMembers.removedAt))
    .all()
  return wss.map((w) => ({
    id: w.id,
    name: w.name,
    members: members
      .filter((m) => m.workspaceId === w.id && m.state === 'active')
      .map((m) => ({ id: m.id, displayName: m.displayName, role: m.role })),
  }))
}
