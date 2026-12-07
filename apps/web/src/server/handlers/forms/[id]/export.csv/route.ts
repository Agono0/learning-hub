/**
 * GET /api/forms/:id/export.csv — response export (FRS-007, spec 14.3).
 *
 * Streams nothing clever: it pages through the inbox with the same keyset
 * query the inbox uses (bounded, API-003) up to a hard row cap, then builds
 * the file with the shared core serializer (BOM, RFC 4180 quoting, stated
 * multi-value separator). The optional `status` filter is honored and named
 * in both the header comment and the filename (rule 5).
 */
import { z } from 'zod'
import {
  countSubmissions,
  listFormFields,
  listSubmissions,
} from '@learning-hub/db/repos/forms'
import { responsesToCsv, type ExportRow } from '@learning-hub/core/forms'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { formParams, getOwnedForm, notFound } from '../../guard'

/** Hard cap so a huge form cannot exhaust memory in one request. */
const MAX_EXPORT_ROWS = 10000

const querySchema = z.object({
  status: z.enum(['new', 'read', 'archived']).optional(),
  includeVersion: z.enum(['0', '1']).optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const { id } = formParams(req)
  const form = getOwnedForm(principal, id)
  if (!form) return notFound()
  const { status, includeVersion } = readQuery(req, querySchema)
  const rows: ExportRow[] = []
  let cursor: string | undefined
  // EMB-004 rule 9 and FAN-003 rule 7: a single-question answer is not a row of
  // the export, because a row here means a whole response. The count of what
  // was left out travels in the file's own note, so the numbers add up.
  const partialCount = countSubmissions(id, { partial: 'only' })
  while (rows.length < MAX_EXPORT_ROWS) {
    const page = listSubmissions(id, { status, cursor, limit: 200, partial: 'exclude' })
    for (const r of page.rows)
      rows.push({
        values: r.values,
        createdAt: r.createdAt,
        status: r.status,
        formVersionId: r.formVersionId,
        prefill: r.prefill ?? null,
      })
    if (!page.nextCursor) break
    cursor = page.nextCursor
  }
  // FPF-002 rule 7: a column per allow-listed field, so the marks stay readable.
  const fields = listFormFields(id).map((f) => ({
    id: f.id,
    label: f.label,
    prefillable: f.rules.prefill === true && !f.readOnly,
  }))
  const notes = [
    ...(status ? [`status=${status}`] : []),
    ...(partialCount > 0 ? [`single-question responses excluded: ${partialCount}`] : []),
  ]
  const body = responsesToCsv(fields, rows, {
    filterNote: notes.length > 0 ? notes.join('; ') : undefined,
    includeVersion: includeVersion === '1',
  })
  const name = `form-${id}-responses${status ? `-${status}` : ''}.csv`
  return new Response(body, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="${name}"`,
    },
  })
})
