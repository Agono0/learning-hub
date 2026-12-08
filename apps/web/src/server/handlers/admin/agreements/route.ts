/**
 * GET /api/admin/agreements?workspaceId= — the accepted agreement version, its history
 * and the signed-copy link (DPA-001, DPA-002, spec 15.09).
 *
 * POST /api/admin/agreements — accept one version. Acceptance happens once and is never
 * backdated or re-attributed (DPA-001 rule 2), so a second acceptance is refused with the
 * record it would have replaced. The write goes through the settings registry, which
 * validates the record and audits old and new values.
 */
import { z } from 'zod'
import {
  getWorkspaceSettings,
  listMembers,
  memberIdForActor,
  setWorkspaceSetting,
} from '@learning-hub/db/repos/workspace-admin'
import {
  AGREEMENT_LATEST_VERSION,
  AGREEMENT_VERSIONS,
  acceptAgreement,
  agreementRow,
  type AgreementAcceptance,
} from '@learning-hub/core/admin/agreements'
import { workspaceNameOf } from '@/server/admin-console'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { assertHostedWorkAllowed } from '@/server/workspace-rules'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['members.read', 'settings.workspace'],
} as const

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  version: z.number().int().min(1),
})

interface StoredAgreement {
  version: number
  acceptedAt: string | null
  acceptedBy: string | null
  acceptedByName: string | null
}

/** The stored record, rebuilt into the shape the agreement module reads. */
function storedAcceptance(workspaceId: string): AgreementAcceptance | null {
  const stored = getWorkspaceSettings(workspaceId).find((row) => row.key === 'admin.agreement')
    ?.value as StoredAgreement | undefined
  if (!stored || !stored.version || !stored.acceptedAt) return null
  const versionDate = AGREEMENT_VERSIONS.find((v) => v.version === stored.version)?.date ?? ''
  return {
    version: stored.version,
    versionDate,
    memberId: stored.acceptedBy ?? '',
    memberName: stored.acceptedByName ?? stored.acceptedBy ?? '',
    acceptedAt: stored.acceptedAt,
    workspaceName: workspaceNameOf(workspaceId),
  }
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { workspaceId } = readQuery(req, querySchema)
  // Reading the record names who accepted it, which is a member's name, not public data.
  requirePrincipal(req, { capability: 'members.read', workspaceId })
  const acceptance = storedAcceptance(workspaceId)
  return Response.json({
    row: agreementRow(acceptance),
    acceptance,
    latest: AGREEMENT_LATEST_VERSION,
    versions: AGREEMENT_VERSIONS,
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  // Accepting writes the workspace setting, which is a settings.workspace act, not a read.
  requirePrincipal(req, { capability: 'settings.workspace', workspaceId: body.workspaceId })
  // Agreeing the workspace's terms is a change to the workspace itself: new hosted work (SUS-001 rule 2).
  assertHostedWorkAllowed(body.workspaceId)

  const memberId = memberIdForActor(body.workspaceId, principal.actorId)
  if (!memberId)
    return Response.json(
      { error: 'You hold no seat in this workspace, so there is nobody to accept it as.' },
      { status: 403 },
    )
  const member = listMembers(body.workspaceId).find((m) => m.id === memberId)
  const version = AGREEMENT_VERSIONS.find((v) => v.version === body.version)
  if (!version) return Response.json({ error: `No version ${body.version}.` }, { status: 400 })

  const decision = acceptAgreement({
    existing: storedAcceptance(body.workspaceId),
    version: version.version,
    versionDate: version.date,
    memberId,
    memberName: member?.displayName ?? principal.actorId,
    acceptedAt: new Date().toISOString(),
    workspaceName: workspaceNameOf(body.workspaceId),
  })
  if (!decision.ok) return Response.json({ error: decision.reason }, { status: 409 })

  const written = setWorkspaceSetting({
    workspaceId: body.workspaceId,
    // The repository's actor is the member row, which is the id the audit records.
    actorId: memberId,
    key: 'admin.agreement',
    value: {
      version: decision.acceptance.version,
      acceptedAt: decision.acceptance.acceptedAt,
      acceptedBy: decision.acceptance.memberId,
      acceptedByName: decision.acceptance.memberName,
    },
  })
  return Response.json({
    row: agreementRow(decision.acceptance),
    acceptance: decision.acceptance,
    written,
  })
})
