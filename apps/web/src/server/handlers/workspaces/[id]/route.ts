/**
 * /api/workspaces/[id] (spec 04 PGS-007 rules 4 and 5), page workspaces.
 *
 * PATCH  { name?, icon?, guestSessions? }  rename, re-icon (icon null clears it), or turn the guest
 *                             switch for shared links on or off
 * DELETE { confirm }          soft delete; `confirm` must equal the workspace name. The pages stay
 *                             for 30 days and `recoverUntil` says until when.
 * POST   { action: 'restore' } bring a deleted workspace back inside the 30 days
 * All three need the settings.workspace capability on that workspace.
 */
import { z } from 'zod'
import {
  assertStoredWorkspace,
  deletePageWorkspace,
  restorePageWorkspace,
  updatePageWorkspace,
} from '@learning-hub/db/repos/workspaces'
import { appendAuditEvent } from '@learning-hub/db/repos/workspace-audit-trail'
import { withTransaction } from '@learning-hub/db/transaction'
import type { LearningHubDB } from '@learning-hub/db/client'
import { renameWorkspace } from '@learning-hub/core/workspaces/identity'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction } from '../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'settings.workspace',
} as const

type Context = { params: Promise<{ id: string }> }

const patch = z
  .object({
    name: z.string().max(400).optional(),
    icon: z.string().max(64).nullable().optional(),
    /** The guest switch (PRO-002): whether a shared link opens a guest session for a reader with no seat. */
    guestSessions: z.boolean().optional(),
  })
  .strict()
  .refine((b) => b.name !== undefined || b.icon !== undefined || b.guestSessions !== undefined, {
    message: 'nothing to update',
  })
const del = z.object({ confirm: z.string().max(400) }).strict()
const post = z.object({ action: z.literal('restore') }).strict()

export const PATCH = withRoute(async (req: Request, ctx: Context) => {
  const { id } = await ctx.params
  const actor = requirePrincipal(req, {
    capability: 'settings.workspace',
    workspaceId: id,
    allowMember: true,
  }).actorId
  const body = await readJson(req, patch)
  return pageAction(() => {
    const before = assertStoredWorkspace(id)
    const at = new Date().toISOString()
    // The name rule and the audit payload it carries live in `renameWorkspace`, so this route
    // records the change in the shape that module already states rather than a second one.
    const renamed =
      body.name === undefined
        ? null
        : renameWorkspace({
            // The gate above asked for `settings.workspace` and admitted a member seat, so the answer
            // is the gate's, not a hardcoded yes (#8315).
            canRename: true,
            actorId: actor,
            at,
            current: { name: before.name, slug: '', iconUrl: before.icon ?? null },
            name: body.name,
          })
    const fields = [
      ...(renamed?.ok ? renamed.audit.fields : []),
      ...(body.icon === undefined ? [] : ['icon']),
    ]
    // A workspace's name, icon and guest switch are what a reader sees and who a shared link
    // opens a session for, so the log records them in the same transaction as the row.
    const workspace = withTransaction((tx) => {
      const db = tx as unknown as LearningHubDB
      const written = updatePageWorkspace(
        id,
        {
          name: body.name,
          icon: body.icon,
          guestSessionsEnabled: body.guestSessions,
        },
        db,
      )
      if (fields.length > 0) {
        appendAuditEvent(db, {
          workspaceId: id,
          actor,
          action: 'workspace.identity.changed',
          target: id,
          oldValue: { name: before.name, icon: before.icon },
          newValue: { name: written.name, icon: written.icon, fields },
          at,
        })
      }
      if (body.guestSessions !== undefined) {
        appendAuditEvent(db, {
          workspaceId: id,
          actor,
          action: 'workspace.settings.changed',
          target: 'workspace.guest_sessions',
          oldValue: { enabled: before.guestSessionsEnabled },
          newValue: { enabled: written.guestSessionsEnabled },
          at,
        })
      }
      return written
    })
    return Response.json({ workspace })
  })
})

export const DELETE = withRoute(async (req: Request, ctx: Context) => {
  const { id } = await ctx.params
  requirePrincipal(req, { capability: 'settings.workspace', workspaceId: id })
  const actor = requirePrincipal(req, { capability: 'settings.workspace', workspaceId: id }).actorId
  const body = await readJson(req, del)
  return pageAction(() => {
    const before = assertStoredWorkspace(id)
    // A deleted workspace is recoverable for 30 days, which is what "scheduled" means here: the
    // log records when it went and until when it can come back.
    const deleted = withTransaction((tx) => {
      const db = tx as unknown as LearningHubDB
      const gone = deletePageWorkspace(id, body.confirm, { db })
      appendAuditEvent(db, {
        workspaceId: id,
        actor,
        action: 'workspace.delete.scheduled',
        target: id,
        oldValue: { name: before.name, deletedAt: null },
        newValue: { deletedAt: gone.deletedAt, recoverUntil: gone.recoverUntil },
      })
      return gone
    })
    return Response.json({ ok: true, ...deleted })
  })
})

export const POST = withRoute(async (req: Request, ctx: Context) => {
  const { id } = await ctx.params
  requirePrincipal(req, { capability: 'settings.workspace', workspaceId: id })
  const actor = requirePrincipal(req, { capability: 'settings.workspace', workspaceId: id }).actorId
  await readJson(req, post)
  return pageAction(() => {
    const restored = withTransaction((tx) => {
      const db = tx as unknown as LearningHubDB
      const workspace = restorePageWorkspace(id, { db })
      appendAuditEvent(db, {
        workspaceId: id,
        actor,
        action: 'workspace.restored',
        target: id,
        newValue: { deletedAt: null },
      })
      return workspace
    })
    return Response.json({ workspace: restored })
  })
})
