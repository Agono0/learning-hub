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
