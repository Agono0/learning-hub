/**
 * One pass that produces the workspace link health counts (spec 05.17, KNW-314).
 *
 * The panel asks for four numbers. Three of them come from scans that already
 * exist: broken links from the link checker, orphans from `findOrphans`, dead
 * ends from `findDeadEnds`, unlinked mentions from `scanUnlinkedMentions`. This
 * joins them into one stamped result so the panel never mixes compute times.
 */
import { findDeadEnds } from './dead-ends'
import type { DeadEndLinkFacts, DeadEndPageFacts } from './dead-ends'
import { linkHealthRows } from './link-health'
import type { LinkHealthInput, LinkHealthRow } from './link-health'
import { findOrphans } from './orphans'
import type { LinkFacts, PageFacts } from './orphans'

export interface LinkHealthScanInput {
  pages: (PageFacts & DeadEndPageFacts)[]
  links: LinkFacts & DeadEndLinkFacts
  /** Broken links the link checker already found. */
  brokenLinks: number
  /** Unlinked mentions `scanUnlinkedMentions` already found (KNW-310). */
  unlinkedMentions: number
  now: number
  targets?: LinkHealthInput['targets']
}

export interface LinkHealthScanResult {
  rows: LinkHealthRow[]
  /** The same stamp on every row, so a panel reads as one computation. */
  computedAt: number
}

/** Run the scans the panel needs and return its four stamped rows. */
export function scanLinkHealth(input: LinkHealthScanInput): LinkHealthScanResult {
  const orphans = findOrphans(input.pages, input.links, input.now)
  const deadEnds = findDeadEnds(input.pages, input.links, input.now)
  const rows = linkHealthRows({
    counts: {
      brokenLinks: input.brokenLinks,
      orphans: orphans.orphans.length,
      deadEnds: deadEnds.deadEnds.length,
      unlinkedMentions: input.unlinkedMentions,
    },
    computedAt: input.now,
    targets: input.targets,
  })
  return { rows, computedAt: input.now }
}
