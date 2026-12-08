/**
 * GET /api/access/overview - a person's own access overview (spec 11.103, PRM-1070 to PRM-1079).
 *
 * The viewer is the verified session's actor (`principal.actorId`), never a query field, so the
 * overview is always the person's own (PRM-1070 rule 6). `?workspaceId=` adds that workspace's item
 * list, grouped by folder, with `?manageOnly=1` narrowing it to the items the person can change.
 *
 * Two other modes, both with their own guard:
 *
 * - `?forMember=<id>&workspaceId=<id>` is an admin reading someone else's overview. It needs a
 *   member-management capability (PRM-1075 rule 1), writes the read record BEFORE the view is
 *   returned (rule 4), and carries the one line the person is told (rule 2).
 * - `?format=csv` is the person's own export (PRM-1073). An admin cannot export another person's
 *   overview, so a request with both `forMember` and `format=csv` is refused (PRM-1075 rule 5).
 */
import { z } from 'zod'
import * as accessOverviewRepo from '@learning-hub/db/repos/access-overview'
import {
  OVERVIEW_LIMIT_KEYS,
  adminOverviewRead,
  buildExport,
  buildItemList,
  powersFor,
  type OverviewRow,
} from '@learning-hub/core/access/overview'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

export const access = { public: false, scope: 'workspace-member' } as const

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200).optional(),
  forMember: z.string().trim().min(1).max(200).optional(),
  manageOnly: z.enum(['0', '1']).default('0'),
  format: z.enum(['json', 'csv']).default('json'),
})

const ADMIN_CAPABILITIES = ['members.role', 'members.remove', 'members.invite'] as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const q = readQuery(req, querySchema)
  // A workspace named in the query is a claim: prove the seat before the overview answers for it.
  if (q.workspaceId) requireWorkspaceMember(principal, q.workspaceId)
  const now = new Date().toISOString()

  if (q.forMember) {
    if (q.format === 'csv') {
      throw new ApiError(
        403,
        'an admin cannot export another person’s overview',
        undefined,
        'export_not_allowed',
      )
    }
    if (!q.workspaceId) {
      throw new ApiError(
        400,
        'workspaceId is required for an admin read',
        undefined,
        'missing_workspace',
      )
    }
    const capabilities = principal.capabilities ?? []
    if (!ADMIN_CAPABILITIES.some((cap) => capabilities.includes(cap))) {
      throw new ApiError(403, 'Not allowed', undefined, 'capability_missing')
    }
    const decision = adminOverviewRead({
      adminId: principal.actorId,
      adminName: principal.actorId,
      adminCapabilities: capabilities,
      memberId: q.forMember,
      at: now,
    })
    if (!decision.ok) {
      throw new ApiError(403, 'Not allowed', undefined, decision.reason ?? 'refused')
    }
    // The record is written before the view is built, so a read that happened is never missing.
    accessOverviewRepo.recordOverviewRead({
      workspaceId: q.workspaceId,
      adminId: principal.actorId,
      memberId: q.forMember,
      at: now,
    })
    const read = accessOverviewRepo.readAccessOverview({ principalId: q.forMember })
    const row = read.rows.find((r) => r.workspaceId === q.workspaceId)
    return Response.json(
      {
        ok: true,
        rows: read.rows,
        limitKeys: OVERVIEW_LIMIT_KEYS,
        notice: decision.notify,
        detail: row ? detailFor(read, row, q.manageOnly === '1') : null,
        exportAllowed: false,
      },
      { headers: { 'cache-control': 'no-store' } },
    )
  }

  const read = accessOverviewRepo.readAccessOverview({ principalId: principal.actorId })

  if (q.format === 'csv') {
    const out = buildExport({
      rows: read.rows,
      itemsByWorkspace: read.items,
      pagesByWorkspace: read.pages,
    })
    const firstWorkspace = read.rows[0]?.workspaceId
    if (firstWorkspace) {
      accessOverviewRepo.recordOverviewExport({
        workspaceId: firstWorkspace,
        memberId: principal.actorId,
        rows: out.rowCount,
        at: now,
      })
    }
    return new Response(out.csv, {
      headers: {
        'cache-control': 'no-store',
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': 'attachment; filename="my-access.csv"',
      },
    })
  }

  const selected = q.workspaceId
    ? read.rows.find((r) => r.workspaceId === q.workspaceId)
    : undefined
  return Response.json(
    {
      ok: true,
      rows: read.rows,
      limitKeys: OVERVIEW_LIMIT_KEYS,
      detail: selected ? detailFor(read, selected, q.manageOnly === '1') : null,
    },
    { headers: { 'cache-control': 'no-store' } },
  )
})

function detailFor(
  read: ReturnType<typeof accessOverviewRepo.readAccessOverview>,
  row: OverviewRow,
  manageOnly: boolean,
) {
  const items = read.items.get(row.workspaceId) ?? []
  const pages = read.pages.get(row.workspaceId) ?? []
  return {
    workspaceId: row.workspaceId,
    powers: powersFor({ role: row.role, archived: row.archived }),
    list: buildItemList({ roles: items, pages, manageOnly }),
  }
}
