/**
 * Hub page rules (spec 05.34, KNW-481 and KNW-482).
 *
 * A hub is a page that gathers links to pages on one topic: manual sections, and
 * an optional automatic section built from a saved search. These functions are
 * the rules for that: what a hub may link to, which hubs list a page, how an
 * automatic section is capped and sorted, and what a candidate list may show.
 */

/** Most pages an automatic section lists (KNW-481 rule 3). */
export const HUB_AUTO_MAX = 100

/** Candidates shown at a time (KNW-482 rule 5). */
export const HUB_CANDIDATE_PAGE_SIZE = 20

export interface HubSection {
  id: string
  title: string
  /** Links this section lists by hand. */
  links: string[]
  /** Present when the section also lists pages from a saved search. */
  automatic?: { query: string; sort: 'title' | 'updated' }
}

export interface HubPage {
  id: string
  /** The Hub flag (KNW-481 rule 1). */
  isHub: boolean
  sections: HubSection[]
}

/**
 * A hub may not link to itself (KNW-481 rule 7). This is the guard a link
 * writer runs before it appends, so the rule lives where the link is made.
 */
export function canLinkHubTo(hubId: string, targetId: string): boolean {
  return hubId !== targetId
}

/** Turn the Hub flag off and keep every section and link (KNW-481 rule 8). */
export function clearHubFlag(hub: HubPage): HubPage {
  return {
    ...hub,
    isHub: false,
    sections: hub.sections.map((s) => ({ ...s, links: [...s.links] })),
  }
}

/**
 * The hubs that list `pageId`, from manual links only. An automatic section's
 * membership depends on the pages it currently matches, so the caller passes
 * those in when it wants them counted.
 */
export function hubsListing(pageId: string, hubs: Iterable<HubPage>): string[] {
  const out: string[] = []
  for (const hub of hubs) {
    if (!hub.isHub) continue
    if (hub.sections.some((s) => s.links.includes(pageId))) out.push(hub.id)
  }
  return out
}

/** A page an automatic section may list. */
export interface HubMemberPage {
  id: string
  title: string
  /** ISO timestamp of the last edit. */
  updatedAt: string
  archived?: boolean
  /** False when the reader may not open the page (KNW-482 rule 7). */
  readable?: boolean
}

/**
 * The pages an automatic section lists, given the pages its saved search
 * matched: sorted by title or by most recently updated, and capped at 100
 * (KNW-481 rule 3). A manual section has no automatic part and lists nothing here.
 */
export function autoSectionPages(section: HubSection, matches: HubMemberPage[]): string[] {
  if (!section.automatic) return []
  const sort = section.automatic.sort
  const sorted = [...matches].sort((a, b) => {
    if (sort === 'updated') return b.updatedAt.localeCompare(a.updatedAt)
    return a.title.localeCompare(b.title)
  })
  return sorted.slice(0, HUB_AUTO_MAX).map((p) => p.id)
}

/** Pages and sections a hub holds, counted the way the badge shows them (KNW-481 rule 5). */
export function hubCounts(
  hub: HubPage,
  autoMatches: Record<string, HubMemberPage[]> = {},
): { pages: number; sections: number } {
  const pages = new Set<string>()
  for (const section of hub.sections) {
    for (const link of section.links) pages.add(link)
    for (const id of autoSectionPages(section, autoMatches[section.id] ?? [])) pages.add(id)
  }
  return { pages: pages.size, sections: hub.sections.length }
}

/** One page of hub candidates (KNW-482 rule 5). */
export interface CandidatePage {
  items: HubMemberPage[]
  /** Offset for the next page, or null when this is the last one. */
  nextOffset: number | null
}

/**
 * Pages a hub could add: matched by its topic, not already listed, archived
 * pages out, unreadable pages hidden (KNW-482 rules 1, 2, 6 and 7), twenty at a
 * time. The order is by title so paging is stable between calls.
 */
export function hubCandidates(
  hub: HubPage,
  matched: HubMemberPage[],
  alreadyListed: Iterable<string> = [],
  offset = 0,
): CandidatePage {
  const listed = new Set<string>(alreadyListed)
  for (const section of hub.sections) for (const link of section.links) listed.add(link)
  const candidates = matched
    .filter((p) => !p.archived && p.readable !== false && !listed.has(p.id))
    .sort((a, b) => a.title.localeCompare(b.title))
  const start = Math.max(0, Math.floor(offset))
  const items = candidates.slice(start, start + HUB_CANDIDATE_PAGE_SIZE)
  const next = start + HUB_CANDIDATE_PAGE_SIZE
  return { items, nextOffset: next < candidates.length ? next : null }
}
