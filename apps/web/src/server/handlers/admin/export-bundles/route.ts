/**
 * /api/admin/export-bundles : GET lists the workspace's bundles (newest first, at most 20,
 * expired ones kept as records without bytes), POST makes one now ("Run an export now").
 * Owner only; the repo enforces it, so a non-owner gets the stable `not_owner` answer.
 */
import { z } from 'zod'
import * as exportBundlesRepo from '@learning-hub/db/repos/export-bundles'
import { workspaceStorageBytes } from '@learning-hub/db/repos/storage-usage'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { assertMemberClaim, requirePrincipal } from '@/lib/auth'
import { guardHostedWrite } from '@/server/plan-guard'
import { l7Guard } from '../../l7-errors'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'audit.read',
} as const

const idPart = z.string().trim().min(1).max(200)
const querySchema = z.object({ workspaceId: idPart, actorId: idPart })

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { workspaceId, actorId } = readQuery(req, querySchema)
  // Identity comes from the verified session, never the payload: the client-sent actorId is only a
  // claim, and it names a workspace MEMBER row (the id the repo checks), so the session must be the
  // actor that row is linked to; the principal must also belong to this workspace.
  const principal = requirePrincipal(req)
  requirePrincipal(req, { workspaceId: workspaceId })
  // A bundle is the whole-workspace export and it carries the audit log, so listing bundles asks for
  // `audit.read` - the capability that covers reading and exporting the audit log (#4870). The
  // owner-role check inside the repo stays: a capability says what the caller may do, the role check
  // says whose bundles these are.
  requirePrincipal(req, { capability: 'audit.read', workspaceId: workspaceId })
  assertMemberClaim(principal, workspaceId, actorId)
  const bundles = l7Guard(() => exportBundlesRepo.listBundles(workspaceId, actorId))
  return Response.json({ bundles })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const b = await readJson(req, querySchema)
  // Identity comes from the verified session, never the payload: the client-sent actorId is only a
  // claim, and it names a workspace MEMBER row (the id the repo checks), so the session must be the
  // actor that row is linked to; the principal must also belong to this workspace.
  const principal = requirePrincipal(req)
  requirePrincipal(req, { workspaceId: b.workspaceId })
  // Making a bundle asks for `audit.read`, the capability that covers exporting the audit log
  // (#4870); the repo's owner-role check still decides whose bundles these are.
  requirePrincipal(req, { capability: 'audit.read', workspaceId: b.workspaceId })
  assertMemberClaim(principal, b.workspaceId, b.actorId)
  // A bundle is stored bytes like any other hosted write and the storage level counts it
  // (storage-usage.ts:53-56), so the cap is checked with the bundle's own size before the row is
  // written. The guard runs from inside the build, where that size first exists, and a refusal
  // leaves no bundle behind (#2889).
  const bundle = l7Guard(() =>
    exportBundlesRepo.createBundle(b.workspaceId, b.actorId, {
      beforeWrite: (sizeBytes) =>
        guardHostedWrite({
          workspaceId: b.workspaceId,
          limitKey: 'hosted_storage_bytes',
          usage: workspaceStorageBytes(b.workspaceId),
          pending: sizeBytes,
          now: new Date().toISOString(),
        }),
    }),
  )
  return Response.json({ bundle }, { status: 201 })
})
