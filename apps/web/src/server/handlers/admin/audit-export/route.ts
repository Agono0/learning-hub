/**
 * /api/admin/audit-export (spec 15.89, 15.94).
 *
 * POST: the owner exports the audit log for a stated range as a CSV, optionally wrapped in
 *   a password envelope (XEN-001). The password arrives in the request, is used to encrypt,
 *   and is never stored or logged; only the envelope (salt, kdf, iterations, ciphertext)
 *   leaves this route. The export is audited by the repo in the same call (AEX-003).
 * GET: the owner's list of past audit exports (who took the log out, when, which range).
 */
import { UTC_OFFSET_MAX, UTC_OFFSET_MIN } from '@learning-hub/core/platform-api-envelope'
import { z } from 'zod'
import {
  exportAuditLog,
  listAuditExports,
  listExportContext,
} from '@learning-hub/db/repos/admin-export'
import { wrapExport } from '@learning-hub/core/admin-export'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { assertMemberClaim, requirePrincipal } from '@/lib/auth'
import { l7Guard } from '../../l7-errors'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'audit.read',
} as const

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

const postSchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  actorId: z.string().trim().min(1).max(200),
  from: day,
  to: day,
  utcOffsetMinutes: z.number().int().min(UTC_OFFSET_MIN).max(UTC_OFFSET_MAX).default(0),
  /** Present when the owner chose to encrypt; the dialog collected or generated it. */
  password: z.string().min(1).max(200).optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const b = await readJson(req, postSchema)
  assertMemberClaim(principal, b.workspaceId, b.actorId)
  // The audit log leaving the install is the `audit.read` act the console asks for everywhere else
  // (`admin/workspaces`, `admin/audit`). Asked for after the body is parsed, like its siblings: an
  // anonymous caller is judged by its identity before its parameters are read (#4793).
  requirePrincipal(req, { capability: 'audit.read', workspaceId: b.workspaceId })
  const out = l7Guard(() =>
    exportAuditLog(b.workspaceId, b.actorId, {
      from: b.from,
      to: b.to,
      utcOffsetMinutes: b.utcOffsetMinutes,
    }),
  )
  const base = `audit-${b.from}-to-${b.to}`
  if (b.password === undefined) {
    return new Response(out.csv, {
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': `attachment; filename="${base}.csv"`,
        'cache-control': 'no-store',
        'x-row-count': String(out.rowCount),
      },
    })
  }
  // wrapExport throws AdminExportError for a short password; map it like the rest.
  const wrapped = await wrapExport(out.csv, b.password).catch((err: unknown) => {
    l7Guard(() => {
      throw err
    })
    throw err
  })
  return new Response(JSON.stringify(wrapped.envelope), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'content-disposition': `attachment; filename="${base}.csv.enc.json"`,
      'cache-control': 'no-store',
      'x-row-count': String(out.rowCount),
    },
  })
})

const getSchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const { workspaceId } = readQuery(req, getSchema)
  // Who took the log out, when and over which range is audit data, not a listing a key may read
  // (#4793): `audit.read` is the capability the rest of the console asks for, and no scope grants it.
  requirePrincipal(req, { capability: 'audit.read', workspaceId })
  // Only a workspace this caller may export from answers; the list holds facts (who, when,
  // range), never files. Scoped through the same picker the Exports tab reads, so a caller
  // outside a workspace gets an empty list rather than a confirmation that it exists.
  const known = listExportContext({
    actorId: principal.actorId,
    isOwner: principal.isOwner,
  }).some((w) => w.id === workspaceId)
  return Response.json({ exports: known ? listAuditExports(workspaceId) : [] })
})
