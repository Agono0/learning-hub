/**
 * Clip destinations (spec 17.01, CLP-001).
 *
 * The clipper saves a page into a page, a database or the inbox. The choice is remembered: the
 * last destination is preselected, and a per-site memory wins over it (rule 2). A destination
 * that was deleted since the last clip is dropped from the memory with one line (rule 3), and one
 * the account cannot write to stays visible but disabled with its reason (rule 5). Clipping to
 * the inbox needs no choice at all (rule 4).
 *
 * Pure on purpose: the extension popup, the web app and native pass the destinations and the two
 * remembered ids in and get a selection plus the notice to show. Nothing here reads storage.
 */

export type DestinationKind = 'page' | 'database' | 'inbox'

export interface Destination {
  id: string
  kind: DestinationKind
  title: string
  /** The path shown under the title, used by the filter (rule 1). */
  path: string
  /** False when the account cannot write here; the row is shown disabled (rule 5). */
  writable: boolean
  /** Why it cannot be written to, shown with the disabled row. */
  reason: 'read-only' | 'no-access' | null
}

export interface DestinationMemory {
  /** The last destination used anywhere. */
  lastDestinationId: string | null
  /** Per-site choices, keyed by the site's host. */
  bySite: Readonly<Record<string, string>>
}

export interface ResolvedDestination {
  selectedId: string | null
  /** Which memory produced the selection. */
  source: 'site' | 'last' | 'none'
  /** Set when a remembered destination no longer exists, so the popup shows one line (rule 3). */
  notice: { template: 'capture.destination.dropped' } | null
}

const byId = (destinations: readonly Destination[], id: string | null): Destination | undefined =>
  id === null ? undefined : destinations.find((d) => d.id === id)

/**
 * CLP-001 rule 2: the site memory wins over the last destination. Rule 3: a remembered
 * destination that is gone is dropped and reported, rather than silently selecting nothing.
 */
export function resolveDestination(
  destinations: readonly Destination[],
  memory: DestinationMemory,
  site: string,
): ResolvedDestination {
  const siteChoice = memory.bySite[site] ?? null
  const siteHit = byId(destinations, siteChoice)
  if (siteHit) return { selectedId: siteHit.id, source: 'site', notice: null }

  const lastHit = byId(destinations, memory.lastDestinationId)
  const droppedSite = siteChoice !== null
  const droppedLast = siteChoice === null && memory.lastDestinationId !== null && !lastHit
  return {
    selectedId: lastHit ? lastHit.id : null,
    source: lastHit ? 'last' : 'none',
    notice: droppedSite || droppedLast ? { template: 'capture.destination.dropped' } : null,
  }
}

/** CLP-001 rule 4: clipping to the inbox is one action and asks for nothing. */
export function inboxClip(): { kind: DestinationKind; needsChoice: false } {
  return { kind: 'inbox', needsChoice: false }
}

/** CLP-001 rule 1: typing filters by title and by path. */
export function filterDestinations(
  destinations: readonly Destination[],
  query: string,
): readonly Destination[] {
  const q = query.trim().toLowerCase()
  if (q === '') return destinations
  return destinations.filter(
    (d) => d.title.toLowerCase().includes(q) || d.path.toLowerCase().includes(q),
  )
}

/** CLP-001 rule 1: recent destinations come first; the caller passes recency order. */
export function orderDestinations(
  destinations: readonly Destination[],
  recentIds: readonly string[],
): readonly Destination[] {
  const rank = new Map(recentIds.map((id, index) => [id, index]))
  return [...destinations].sort((a, b) => {
    const ra = rank.get(a.id)
    const rb = rank.get(b.id)
    if (ra === undefined && rb === undefined) return 0
    if (ra === undefined) return 1
    if (rb === undefined) return -1
    return ra - rb
  })
}

/** CLP-001 rule 6: the picker opens focused and announces the selected destination. */
export function pickerA11y(selectedId: string | null): {
  opensFocused: true
  announcesSelected: true
  selectedId: string | null
} {
  return { opensFocused: true, announcesSelected: true, selectedId }
}

/** One page of the workspace list a destination row is built from. */
export interface PageForDestinationPath {
  id: string
  title: string
  parentId: string | null
}

/**
 * The path shown under a page destination: the titles of the page's ancestors, outermost first,
 * joined with " / ". The page's own title is left out because it is already the row's title.
 *
 * Every page used to carry the same "/pages", so two pages called "Notes" were indistinguishable
 * in the list and the filter could not reach either by the name of the folder it sits in. A page at
 * the root has no ancestors and keeps the generic path.
 */
export function pageDestinationPath(
  pages: readonly PageForDestinationPath[],
  pageId: string,
  fallback = '/pages',
): string {
  const byId = new Map(pages.map((page) => [page.id, page]))
  const seen = new Set<string>([pageId])
  const ancestors: string[] = []
  let current = byId.get(pageId)?.parentId ?? null
  while (current !== null && !seen.has(current)) {
    seen.add(current)
    const parent = byId.get(current)
    if (!parent) break
    const title = parent.title.trim()
    if (title !== '') ancestors.unshift(title)
    current = parent.parentId
  }
  return ancestors.length === 0 ? fallback : ancestors.join(' / ')
}
