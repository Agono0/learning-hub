/**
 * Graph export (spec 05 KNW-210).
 *
 * GET /api/pages/graph/export?workspaceId=&format=csv|markdown
 *   The same numbers the insight cards are built from, as a file: one row per page with its
 *   outgoing, incoming and broken link counts, under the core export header lines so the sheet
 *   says when it was made. GET so the client downloads it through the transport seam.
 */
import { z } from 'zod'
import { getLinkIndexState } from '@learning-hub/db/repos/link-index'
import {
  csvDocument,
  exportHeaderLines,
  pageLink,
} from '@learning-hub/core/knowledge-graph/insight-export'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../_collab'
import { graphFacts } from '../insights/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const querySchema = z
  .object({ workspaceId: z.string().optional(), format: z.enum(['csv', 'markdown']) })
  .strict()

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const workspaceId = pageScope(req, 'content.read')
  const { format } = readQuery(req, querySchema)
  const computedAt = Date.now()
  const facts = graphFacts(workspaceId)
  const state = getLinkIndexState(workspaceId)
  const header = exportHeaderLines({
    scope: { kind: 'workspace' },
    graphVersion: state.builtAt ?? 0,
    computedAt,
    stale: false,
    readableScoped: true,
  })
  const columns = ['title', 'outgoing', 'incoming', 'broken']
  const rows = facts.pages.map((page) => [
    page.title,
    String((facts.outgoing.get(page.id) ?? []).length),
    String((facts.incoming.get(page.id) ?? new Set()).size),
    String(facts.broken.get(page.id) ?? 0),
  ])
  const body =
    format === 'csv'
      ? csvDocument(header, columns, rows)
      : [
          ...header.map((line) => `- ${line}`),
          '',
          `| ${columns.join(' | ')} |`,
          `| ${columns.map(() => '---').join(' | ')} |`,
          ...rows.map((row) => `| ${pageLink(row[0])} | ${row.slice(1).join(' | ')} |`),
        ].join('\n')
  return new Response(body, {
    headers: {
      'content-type': format === 'csv' ? 'text/csv; charset=utf-8' : 'text/markdown; charset=utf-8',
      'content-disposition': `attachment; filename="graph-export.${format === 'csv' ? 'csv' : 'md'}"`,
      'cache-control': 'no-store',
    },
  })
})
