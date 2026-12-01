/**
 * Link counters (spec 05 KNW-700, KNW-701, KNW-702). Pure rules over the page list and the link
 * rows: incoming counts distinct live source pages, outgoing counts distinct live target pages,
 * self links and trashed or unresolved ends never count, and each kind (link, embed, mention) is
 * counted by itself next to the total. The same inputs feed the backlinks panel, so the numbers match it.
 */
import type { StatLink, StatPage } from '../knowledge-graph/link-stats'

export const COUNT_DISPLAY_MAX = 999

export interface KindCounts {
  link: number
  embed: number
  mention: number
}

export interface LinkCounts {
  pageId: string
  /** Distinct live pages that link here, any kind. */
  in: number
  /** Distinct live pages this page links to, any kind. */
  out: number
  inByKind: KindCounts
  outByKind: KindCounts
}

type Kind = 'link' | 'embed' | 'mention'
interface Sets {
  all: Set<string>
  kind: Record<Kind, Set<string>>
}

/** Counts for every id in `pageIds`, in that order. An id with no live page gets zeros. */
export function computeLinkCounts(
  pageIds: readonly string[],
  pages: readonly StatPage[],
  links: readonly StatLink[],
): LinkCounts[] {
  const live = new Set(pages.filter((p) => p.deletedAt === null).map((p) => p.id))
  const want = new Set(pageIds)
  const incoming = new Map<string, Sets>()
  const outgoing = new Map<string, Sets>()
  const bucket = (m: Map<string, Sets>, id: string): Sets => {
    let s = m.get(id)
    if (!s) {
      s = { all: new Set(), kind: { link: new Set(), embed: new Set(), mention: new Set() } }
      m.set(id, s)
    }
    return s
  }
  for (const link of links) {
    const { sourcePageId: from, targetPageId: to } = link
    if (link.unresolved || !to || from === to) continue
    if (!live.has(from) || !live.has(to)) continue
    if (want.has(to)) {
      const s = bucket(incoming, to)
      s.all.add(from)
      s.kind[link.linkType].add(from)
    }
    if (want.has(from)) {
      const s = bucket(outgoing, from)
      s.all.add(to)
      s.kind[link.linkType].add(to)
    }
  }
  const sizes = (s: Sets | undefined): [number, KindCounts] => [
    s?.all.size ?? 0,
    {
      link: s?.kind.link.size ?? 0,
      embed: s?.kind.embed.size ?? 0,
      mention: s?.kind.mention.size ?? 0,
    },
  ]
  return pageIds.map((pageId) => {
    const isLive = live.has(pageId)
    const [inN, inByKind] = sizes(isLive ? incoming.get(pageId) : undefined)
    const [outN, outByKind] = sizes(isLive ? outgoing.get(pageId) : undefined)
    return { pageId, in: inN, out: outN, inByKind, outByKind }
  })
}

/** What a list cell shows (KNW-701 rules 3 and 4): a dash for zero, `999+` above 999. */
export function countCell(n: number): string {
  if (n <= 0) return '–'
  return n > COUNT_DISPLAY_MAX ? `${COUNT_DISPLAY_MAX}+` : String(n)
}

/** The header badge shows only when something links in (KNW-702 rule 3). */
export function badgeText(incoming: number): string | null {
  return incoming > 0 ? countCell(incoming) : null
}

/** Sort rows by incoming count, highest first, ties by title (KNW-701 rule 5). */
export function sortByIncoming<T extends { title: string; in: number }>(rows: readonly T[]): T[] {
  return [...rows].sort((a, b) => b.in - a.in || a.title.localeCompare(b.title))
}
