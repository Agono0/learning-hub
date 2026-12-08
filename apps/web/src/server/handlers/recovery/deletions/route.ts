/**
 * /api/recovery/deletions — the deletion log (spec 12-history-sync HIS-073).
 *
 * GET returns the last 30 days of deletions, newest first, optionally filtered by title with
 * ?q=. ?format=csv exports the same rows as UTF-8 CSV with a byte order mark (rule 4). Rows
 * carry type, title, time and whether a restorable trash entry exists: never content (rule 6).
 */
import { deletionsToCsv, listDeletions } from '@learning-hub/db/deletion-log'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const q = url.searchParams.get('q') ?? undefined
  const rows = listDeletions({ q })

  if (url.searchParams.get('format') === 'csv') {
    return new Response(deletionsToCsv(rows), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="deletion-log.csv"',
      },
    })
  }

  return Response.json({ ok: true, deletions: rows })
})
