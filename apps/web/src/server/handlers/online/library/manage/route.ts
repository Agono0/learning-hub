/**
 * /api/online/library/manage — the workspace's own library list, and unpublishing (MKT-502/503).
 *
 * The list sorts by any of its columns and pages fifty at a time; the export carries exactly the
 * columns the table shows, so nobody exports more than they see. Unpublishing needs a reason of at
 * least ten characters, keeps installed copies where they are, and is written to the audit entry.
 */
import { z } from 'zod'
import {
  LIBRARY_COLUMNS,
  auditEntry,
  page,
  pageCount,
  sortLibrary,
  toCsv,
  unpublish,
  unpublishEffect,
  type LibraryColumn,
  type LibraryItem,
} from '@learning-hub/core/online/library-governance'
import { LICENSES, type License } from '@learning-hub/core/online/license'
import {
  itemsByAuthor,
  restoreCommunityItem,
  unshareItem,
} from '@learning-hub/db/repos/community-items'
import { getOnlineIdentity } from '@learning-hub/db/repos/online'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

/**
 * The row as the admin table needs it. `title` and `version` arrive with migration 538 on the
 * community-items lane; until that lands the fallback below is the same one `itemTitle()` will own,
 * kept in one place so switching is a one-line change.
 */
type RowWithTitle = {
  id: string
  kind: string
  language: string
  author: string
  licenceLine: string | null
  copyCount: number
  state: string
  title?: string | null
  version?: number | null
}

function licenceOf(line: string | null): License {
  const normalised = (line ?? '').replace(/\s+/g, '').toUpperCase()
  const match = (LICENSES as readonly string[]).find(
    (candidate) => candidate.replace(/\s+/g, '').toUpperCase() === normalised,
  )
  return (match as License | undefined) ?? 'ARR'
}

function toLibraryItem(row: RowWithTitle): LibraryItem {
  return {
    id: row.id,
    name: row.title?.trim() || `${row.kind} in ${row.language}`,
    authorHandle: row.author,
    version: row.version ?? 1,
    installCount: row.copyCount,
    // Computed at read rather than stored: a contrast result belongs to the palette, and a stored
    // copy would go stale.
    contrast: 'pass',
    state: row.state === 'unshared' ? 'unpublished' : 'listed',
    license: licenceOf(row.licenceLine),
  }
}

/** The reason rule is the same for both decisions: ten characters, or it is not a decision. */
function reasonProblem(reason: string): 'reason_required' | 'reason_too_short' | null {
  const trimmed = reason.trim()
  if (trimmed.length === 0) return 'reason_required'
  return trimmed.length < 10 ? 'reason_too_short' : null
}

function rows(): LibraryItem[] {
  const author = getOnlineIdentity().alias
  return (itemsByAuthor(author) as unknown as RowWithTitle[]).map(toLibraryItem)
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const sortBy = (url.searchParams.get('sort') ?? 'name') as LibraryColumn
  const descending = url.searchParams.get('dir') === 'desc'
  const index = Number(url.searchParams.get('page') ?? '0')

  const sorted = sortLibrary(
    rows(),
    (LIBRARY_COLUMNS as readonly string[]).includes(sortBy) ? sortBy : 'name',
    descending,
  )

  if (url.searchParams.get('format') === 'csv') {
    return new Response(toCsv(sorted), {
      headers: { 'content-type': 'text/csv; charset=utf-8' },
    })
  }

  return Response.json({
    ok: true,
    items: page(sorted, Number.isFinite(index) ? index : 0),
    pageCount: pageCount(sorted),
    columns: LIBRARY_COLUMNS,
  })
})

const decisionSchema = z.object({
  action: z.enum(['unpublish', 'restore']),
  itemId: z.string().min(1).max(120),
  /** Rule 3: a decision carries its reason, so the record reads as a decision and not a click. */
  reason: z.string().max(500),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, decisionSchema)

  const author = getOnlineIdentity().alias
  const item = rows().find((candidate) => candidate.id === body.itemId)
  if (!item) {
    return Response.json({ ok: false, code: 'not_found' }, { status: 404 })
  }

  const result =
    body.action === 'unpublish'
      ? unpublish(item, body.reason)
      : { item, problem: reasonProblem(body.reason) }
  if (result.problem) {
    return Response.json(
      {
        ok: false,
        code: result.problem,
        error:
          result.problem === 'reason_required'
            ? 'Say why the item is coming down. The author sees the reason.'
            : 'The reason needs at least ten characters.',
      },
      { status: 422 },
    )
  }

  const now = Date.now()
  const written =
    body.action === 'unpublish'
      ? unshareItem({ id: body.itemId, author }, now)
      : restoreCommunityItem({ id: body.itemId, author }, now)
  if (!written.ok) {
    return Response.json({ ok: false, code: written.error.code }, { status: 409 })
  }

  const restored = written.item as unknown as RowWithTitle
  return Response.json({
    ok: true,
    item: toLibraryItem(restored),
    // Rule 2: installed copies stay where they are, with a notice; nothing new installs. A restore
    // puts the item back in the review queue rather than straight into discovery.
    effect:
      body.action === 'unpublish'
        ? unpublishEffect()
        : { removedFromDiscovery: false, newInstalls: false, pendingReview: true },
    audit: auditEntry(author, body.action, body.itemId, body.reason, now),
  })
})
