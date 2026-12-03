/**
 * Orphan pages (spec 05.17, KNW-312).
 *
 * An orphan is a page with no incoming links: no typed link, block reference or
 * database relation from a page the reader can open. A parent page does not
 * rescue it, because the rule is about links, and a page that links out but has
 * nothing linking in is still an orphan.
 */

/** A page created this recently is exempt (KNW-312 rule 4). */
export const ORPHAN_GRACE_MS = 24 * 60 * 60 * 1000

export interface PageFacts {
  id: string
  title: string
  spaceId: string
  /** Creation time, in epoch milliseconds. */
  createdAt: number
  /** Daily pages and templates are exempt (rule 3). */
  kind?: 'page' | 'daily' | 'template'
  trashedAt?: number | null
  /** Present when the page sits under another page; it does not rescue the page. */
  parentId?: string | null
  /** False when the reader may not open it, so it is never shown (KNW-310 rule 8). */
  readable?: boolean
}

/** What the link index says about each page. */
export interface LinkFacts {
  /** Pages with at least one incoming typed link, block reference or relation. */
  incoming: Iterable<string>
  /** Pages with at least one outgoing edge. Kept so callers cannot confuse the two. */
  outgoing?: Iterable<string>
}

export type OrphanExemption = 'daily' | 'template' | 'trashed' | 'new' | 'unreadable'

export interface OrphanRow {
  id: string
  title: string
  spaceId: string
  createdAt: number
}

export interface OrphanList {
  /** Oldest first (KNW-312 rule 5). */
  orphans: OrphanRow[]
  /** Pages left out, with the reason, so a count can explain itself. */
  exempt: (OrphanRow & { reason: OrphanExemption })[]
}

/**
 * The orphan list for a workspace: pages nothing links to, oldest first, with
 * daily pages, templates, trashed pages, pages under a day old and pages the
 * reader cannot open left out and their reason kept.
 */
export function findOrphans(pages: PageFacts[], links: LinkFacts, now: number): OrphanList {
  const incoming = new Set<string>(links.incoming)
  const orphans: OrphanRow[] = []
  const exempt: (OrphanRow & { reason: OrphanExemption })[] = []
  for (const page of pages) {
    const row = { id: page.id, title: page.title, spaceId: page.spaceId, createdAt: page.createdAt }
    const reason = exemptionReason(page, now)
    if (reason) {
      exempt.push({ ...row, reason })
      continue
    }
    if (!incoming.has(page.id)) orphans.push(row)
  }
  orphans.sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id))
  exempt.sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id))
  return { orphans, exempt }
}

/** Why a page is left out of the orphan list, or null when it may appear. */
export function exemptionReason(page: PageFacts, now: number): OrphanExemption | null {
  if (page.readable === false) return 'unreadable'
  if (page.trashedAt != null) return 'trashed'
  if (page.kind === 'daily') return 'daily'
  if (page.kind === 'template') return 'template'
  if (now - page.createdAt < ORPHAN_GRACE_MS) return 'new'
  return null
}
