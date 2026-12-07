/**
 * Read and rename a workspace's identity (WIC-001, spec 15.56).
 *
 * The display name lives on `workspaces.name`. A rename needs the `settings.workspace` capability, never
 * touches the slug, and writes one `workspace.identity.changed` audit entry with the old and new name in the
 * same transaction. A rename to the current name writes nothing.
 */
import { and, eq, or } from 'drizzle-orm'
import {
  captureCheckDisplayName,
  roleCan,
  captureWorkspaceIdentity,
  type CaptureWorkspaceIdentity,
} from '@learning-hub/core/workspace'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import { workspaceAuditLog, workspaceMembers, workspaces } from '../schema'
import { withTransaction } from '../transaction'

function loadWorkspace(db: LearningHubDB, workspaceId: string) {
  const ws = db.select().from(workspaces).where(eq(workspaces.id, workspaceId)).get()
  if (!ws) throw new ValidationError(`no workspace ${workspaceId}`)
  return ws
}

export function readIdentity(
  input: { workspaceId: string },
  opts: { db?: LearningHubDB } = {},
): CaptureWorkspaceIdentity {
  const ws = loadWorkspace(opts.db ?? getDb(), input.workspaceId)
  return captureWorkspaceIdentity({ name: ws.name, slug: ws.slug })
}

export function renameWorkspace(
  input: { workspaceId: string; actorId: string; name: unknown },
  opts: { db?: LearningHubDB; now?: string } = {},
): { identity: CaptureWorkspaceIdentity; changed: boolean } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const checked = captureCheckDisplayName(input.name)
  if (!checked.ok) throw new ValidationError(checked.reason)
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const ws = loadWorkspace(t, input.workspaceId)
    // The actor arrives as the session's ACCOUNT actor id, the value the other workspace repos take;
    // `workspace_members.id` is a different column, so resolving by id alone found no row and every
    // rename answered 400 (#4862). Either column matches, the way `principalLookup` resolves its
    // principal, so a caller that already passes a member row id keeps working.
    const actor = t
      .select()
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.workspaceId, input.workspaceId),
          or(
            eq(workspaceMembers.actorId, input.actorId),
            eq(workspaceMembers.id, input.actorId),
          ),
        ),
      )
      .get()
    if (!actor)
      throw new ValidationError(`no member ${input.actorId} in workspace ${input.workspaceId}`)
    if (actor.state !== 'active')
      throw new ValidationError('a suspended or removed member cannot act')
    if (!roleCan({ baseRole: actor.role as never }, 'settings.workspace')) {
      throw new ValidationError('your role does not include "settings.workspace"')
    }
    if (ws.name === checked.name) {
      return {
        identity: captureWorkspaceIdentity({ name: ws.name, slug: ws.slug }),
        changed: false,
      }
    }
    t.update(workspaces).set({ name: checked.name }).where(eq(workspaces.id, ws.id)).run()
    t.insert(workspaceAuditLog)
      .values({
        workspaceId: ws.id,
        actor: input.actorId,
        action: 'workspace.identity.changed',
        target: ws.id,
        oldValue: { displayName: ws.name },
        newValue: { displayName: checked.name },
        at: now,
      })
      .run()
    return {
      identity: captureWorkspaceIdentity({ name: checked.name, slug: ws.slug }),
      changed: true,
    }
  }, db)
}
