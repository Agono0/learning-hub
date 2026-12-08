/**
 * Graph insight cards (spec 05 KNW-208, KNW-209).
 *
 * GET /api/pages/graph/insights?workspaceId=
 *   Cards built from the stored link graph: a broken link, a page with no links, a bridge page
 *   and a pair of pages that share neighbours without linking. The core decides the card text,
 *   the small workspace rule and the order; this route only supplies the numbers. The same
 *   numbers are exported as a file by /api/pages/graph/export.
 */
import { storedOutgoingLinks } from '@learning-hub/db/repos/page-graph'
import { listStoredPages } from '@learning-hub/db/repos/pages'
import {
  buildInsightCards,
  type CardCandidate,
  type InsightCard,
} from '@learning-hub/core/knowledge-graph/insights'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const BRIDGE_MIN = 3
const PAIR_SHARED_MIN = 3

export interface GraphFacts {
  pages: { id: string; title: string }[]
  outgoing: Map<string, string[]>
  broken: Map<string, number>
  incoming: Map<string, Set<string>>
}

/** One pass over the stored link rows: resolved links, broken links and who links to whom. */
export function graphFacts(workspaceId: string): GraphFacts {
  const pages = listStoredPages(workspaceId).map((p) => ({ id: p.id, title: p.title }))
  const ids = new Set(pages.map((p) => p.id))
  const outgoing = new Map<string, string[]>()
  const broken = new Map<string, number>()
  const incoming = new Map<string, Set<string>>()
  for (const page of pages) {
    const links = storedOutgoingLinks(page.id, workspaceId)
    const resolved = links
      .map((l) => l.targetPageId)
      .filter((id): id is string => typeof id === 'string' && ids.has(id) && id !== page.id)
    outgoing.set(page.id, resolved)
    const brokenCount = links.filter((l) => !l.targetPageId).length
    if (brokenCount > 0) broken.set(page.id, brokenCount)
    for (const target of resolved) {
      const set = incoming.get(target) ?? new Set<string>()
      set.add(page.id)
      incoming.set(target, set)
    }
  }
  return { pages, outgoing, broken, incoming }
}

function candidatesFor(
  workspaceId: string,
  facts: GraphFacts,
  computedAt: number,
): CardCandidate[] {
  const candidates: CardCandidate[] = []
  for (const page of facts.pages) {
    const out = facts.outgoing.get(page.id) ?? []
    const into = facts.incoming.get(page.id) ?? new Set<string>()
    const broken = facts.broken.get(page.id) ?? 0
    if (broken > 0) {
      candidates.push({
        type: 'broken-link',
        pageId: page.id,
        number: broken,
        reportRoute: `graph/broken-links`,
        computedAt,
        stale: false,
        params: { title: page.title },
      })
    }
    if (out.length === 0 && into.size === 0) {
      candidates.push({
        type: 'page-with-no-links',
        pageId: page.id,
        number: 0,
        reportRoute: 'graph/orphans',
        computedAt,
        stale: false,
        params: { title: page.title },
      })
    }
    if (out.length >= BRIDGE_MIN && into.size >= BRIDGE_MIN) {
      candidates.push({
        type: 'bridge-page',
        pageId: page.id,
        number: into.size + out.length,
        reportRoute: 'graph/bridges',
        computedAt,
        stale: false,
        params: { title: page.title, in: into.size, out: out.length },
      })
    }
  }
  // A pair that shares neighbours but does not link each other, one card per pair.
  const pairs: { a: string; b: string; shared: number }[] = []
  for (const page of facts.pages) {
    const neighbours = new Set([
      ...(facts.outgoing.get(page.id) ?? []),
      ...(facts.incoming.get(page.id) ?? []),
    ])
    for (const other of facts.pages) {
      if (other.id <= page.id) continue
      const otherNeighbours = new Set([
        ...(facts.outgoing.get(other.id) ?? []),
        ...(facts.incoming.get(other.id) ?? []),
      ])
      const linked =
        (facts.outgoing.get(page.id) ?? []).includes(other.id) ||
        (facts.outgoing.get(other.id) ?? []).includes(page.id)
      if (linked) continue
      let shared = 0
      for (const id of neighbours) if (otherNeighbours.has(id)) shared++
      if (shared >= PAIR_SHARED_MIN) pairs.push({ a: page.id, b: other.id, shared })
    }
  }
  for (const pair of pairs.slice(0, 5)) {
    candidates.push({
      type: 'pair-to-connect',
      pageId: pair.a,
      number: pair.shared,
      reportRoute: 'graph/pairs',
      computedAt,
      stale: false,
      params: { other: pair.b },
    })
  }
  return candidates
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const computedAt = Date.now()
  const facts = graphFacts(workspaceId)
  const cards: InsightCard[] = buildInsightCards({
    workspaceId,
    pageCount: facts.pages.length,
    candidates: candidatesFor(workspaceId, facts, computedAt),
    canRead: (id) => facts.pages.some((p) => p.id === id),
  })
  return Response.json({
    computedAt,
    pages: facts.pages.length,
    minPages: 10,
    cards,
  })
})
