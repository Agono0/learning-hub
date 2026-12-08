/**
 * GET /api/pages/dead-ends?workspaceId=  the dead end list (spec 05.17, KNW-313).
 *
 * The rules are the core's: `findDeadEnds` decides what a dead end is, what is exempt and why, and
 * the sort; `attachSuggestions` caps the suggester picks at five. This route only gathers the
 * facts: the workspace's pages with their word counts, the link index's outgoing edges and
 * incoming counts, the caller's readable set, and the unlinked-mention scan (KNW-310) as the
 * suggester, so a suggestion is always a page the dead end already names by title.
 */
import { inArray } from 'drizzle-orm'
import { getDb } from '@learning-hub/db/client'
import { readablePageIds } from '@learning-hub/db/repos/page-access'
import { readStoredPageBlocks } from '@learning-hub/db/repos/page-body'
import { listStoredPages } from '@learning-hub/db/repos/pages'
import { workspacePageLinks } from '@learning-hub/db/schema/24-plans-and-usage-bundle-9-slice-9e-spec-15-2-'
import { toPlainText } from '@learning-hub/core/blocks/text'
import { countText } from '@learning-hub/core/pages/counts'
import {
  attachSuggestions,
  findDeadEnds,
  type DeadEndRow,
} from '@learning-hub/core/links/dead-ends'
import { scanUnlinkedMentions } from '@learning-hub/core/links/unlinked-scan'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  return pageAction(() => deadEnds(req, principal.actorId))
})

function deadEnds(req: Request, actorId: string) {
  const workspaceId = pageScope(req, 'content.read')
  const db = getDb()
  // Trashed pages are gathered too: they land in the exempt group with their reason (rule 7).
  const pages = listStoredPages(workspaceId, true)
  const readable = readablePageIds({
    workspaceId,
    pageIds: pages.map((p) => p.id),
    principalId: actorId,
  })
  const pageIds = new Set(pages.map((p) => p.id))
  if (pageIds.size === 0) return Response.json({ deadEnds: [], exempt: [] })
  const links = db
    .select()
    .from(workspacePageLinks)
    .where(inArray(workspacePageLinks.sourcePageId, [...pageIds]))
    .all()
  const outgoing = new Set<string>()
  const incoming = new Map<string, Set<string>>()
  for (const row of links) {
    if (row.targetPageId === null) continue
    // A page's link to itself is not an outgoing edge for this list, nor an incoming one.
    if (row.targetPageId === row.sourcePageId) continue
    outgoing.add(row.sourcePageId)
    const set = incoming.get(row.targetPageId) ?? new Set<string>()
    set.add(row.sourcePageId)
    incoming.set(row.targetPageId, set)
  }
  const plainByPage = new Map<string, string>()
  const plainText = (pageId: string) => {
    if (!plainByPage.has(pageId)) {
      plainByPage.set(
        pageId,
        readStoredPageBlocks(db, pageId)
          .filter((b) => b.deletedAt === null)
          .map((b) => toPlainText(b.text))
          .join('\n'),
      )
    }
    return plainByPage.get(pageId) ?? ''
  }
  const list = findDeadEnds(
    pages.map((p) => ({
      id: p.id,
      title: p.title,
      spaceId: typeof p.properties.spaceId === 'string' ? p.properties.spaceId : '',
      createdAt: p.createdAt,
      // The same segmentation the editor's counter uses (PGS-370), so the stub line matches it.
      wordCount: countText(plainText(p.id)).words,
      trashedAt: p.deletedAt,
      readable: readable.has(p.id),
    })),
    {
      outgoing,
      incomingCount: [...incoming.entries()].map(
        ([id, sources]) => [id, sources.size] as [string, number],
      ),
    },
  )
  // The suggester (KNW-070): pages a dead end names by title or alias but never links, so the
  // pick is a link the writer already half wrote.
  const mentionPages = pages
    .filter((p) => p.deletedAt === null && readable.has(p.id))
    .map((p) => ({
      id: p.id,
      title: p.title,
      aliases: Array.isArray(p.properties.aliases)
        ? (p.properties.aliases as unknown[]).filter((a): a is string => typeof a === 'string')
        : [],
      deletedAt: p.deletedAt,
    }))
  const suggest = (row: DeadEndRow) => {
    const blocks = readStoredPageBlocks(db, row.id)
    const scan = scanUnlinkedMentions(mentionPages, blocks)
    const seen = new Set<string>()
    const picks: { id: string; title: string }[] = []
    for (const finding of scan.findings) {
      for (const candidate of finding.candidates) {
        if (candidate.pageId === row.id || seen.has(candidate.pageId)) continue
        seen.add(candidate.pageId)
        picks.push({ id: candidate.pageId, title: candidate.title })
      }
    }
    return picks
  }
  return Response.json({
    deadEnds: attachSuggestions(list.deadEnds, suggest),
    exempt: list.exempt,
  })
}
