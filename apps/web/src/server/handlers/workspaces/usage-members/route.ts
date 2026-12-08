/**
 * GET /api/workspaces/usage-members?workspaceId=&tz=&at=&format=csv (spec 15.38, USG-001 to USG-003).
 *
 * Per-member counts of each plan-limited quantity, beside the workspace total. The viewer is the verified
 * session's member (`principal.actorId`), never a query field: billing managers see every row, anyone else
 * sees their own row only. A read by someone who sees every row is written to the audit log. The view is
 * never mailed, digested or handed to an automation.
 */
import { z } from 'zod'
import * as memberUsageRepo from '@learning-hub/db/repos/member-usage'
import { memberUsageCsv } from '@learning-hub/core/admin/member-usage'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'billing.view' } as const

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  tz: z.string().trim().min(1).max(64).default('UTC'),
  at: z.string().datetime().optional(),
  format: z.enum(['json', 'csv']).default('json'),
})

function validTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const q = readQuery(req, querySchema)
  requirePrincipal(req, { workspaceId: q.workspaceId })
  requireKeyHolds(principal, 'billing.view')
  if (!validTimeZone(q.tz)) throw new ApiError(400, `invalid timezone "${q.tz}"`)
  const view = memberUsageRepo.readMemberUsage({
    workspaceId: q.workspaceId,
    viewerId: principal.actorId,
    timeZone: q.tz,
    at: q.at,
    exported: q.format === 'csv',
  })
  const headers = { 'cache-control': 'no-store' }
  if (q.format === 'csv') {
    return new Response(memberUsageCsv(view), {
      headers: {
        ...headers,
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': 'attachment; filename="member-usage.csv"',
      },
    })
  }
  return Response.json({ ok: true, view }, { headers })
})
