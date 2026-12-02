/**
 * Deep links inside the app (spec 16.29 PAL-007). Pure.
 *
 * Rules applied here:
 * - A link carries the item's id, never its title (rule 1).
 * - A link to an item that is gone says so and offers search; a link to an item the person may not
 *   open says they may not have access, and does not confirm the item exists (rules 2 and 3).
 * - A link preview names the kind of item and nothing else, so a private title cannot leak (rule 4).
 * - A link opens the right pane when it carries a known pane for that kind (rule 5).
 * - Copy link builds the same string the parser reads back (rule 6).
 */
export type DeepLinkKind = 'page' | 'course' | 'lesson' | 'bank'

interface KindSpec {
  path: string
  param: string
  panes: readonly string[]
}

/** The routes that open one item, and the pane values each accepts. */
export const DEEP_LINK_KINDS: Readonly<Record<DeepLinkKind, KindSpec>> = {
  page: { path: '/p', param: 'pageId', panes: ['comments', 'history', 'outline'] },
  course: { path: '/courses/course', param: 'id', panes: ['outline', 'members'] },
  lesson: { path: '/courses/lesson', param: 'id', panes: ['notes'] },
  bank: { path: '/courses/bank', param: 'id', panes: [] },
}

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/

export interface DeepLink {
  kind: DeepLinkKind
  id: string
  pane?: string
}

/** Build the link for an item, or null when the id could not be put in a link safely. */
export function buildDeepLink(link: DeepLink): string | null {
  const spec = DEEP_LINK_KINDS[link.kind]
  if (!spec || !ID_PATTERN.test(link.id)) return null
  const query = new URLSearchParams()
  query.set(spec.param, link.id)
  if (link.pane !== undefined && spec.panes.includes(link.pane)) query.set('pane', link.pane)
  return `${spec.path}?${query.toString()}`
}

/** Read a link back. An unknown pane is dropped; an unknown route or a bad id gives null. */
export function parseDeepLink(href: string): DeepLink | null {
  if (typeof href !== 'string' || href[0] !== '/' || href[1] === '/') return null
  const at = href.indexOf('?')
  const path = at < 0 ? href : href.slice(0, at)
  const params = new URLSearchParams(at < 0 ? '' : href.slice(at + 1))
  for (const kind of Object.keys(DEEP_LINK_KINDS) as DeepLinkKind[]) {
    const spec = DEEP_LINK_KINDS[kind]
    if (spec.path !== path) continue
    const id = params.get(spec.param)
    if (id === null || !ID_PATTERN.test(id)) return null
    const pane = params.get('pane')
    return pane !== null && spec.panes.includes(pane) ? { kind, id, pane } : { kind, id }
  }
  return null
}

export type LinkOutcome = 'open' | 'not-found' | 'no-access'

export interface LinkNotice {
  outcome: LinkOutcome
  /** Catalog key for the sentence to show. */
  messageKey: string
  /** Whether the screen offers a search box (a missing item does, rule 2). */
  offerSearch: boolean
}

/** What to show for a link, from what the lookup found. A denied lookup never says "not found". */
export function noticeFor(found: 'found' | 'missing' | 'denied'): LinkNotice {
  if (found === 'found') return { outcome: 'open', messageKey: '', offerSearch: false }
  if (found === 'denied') {
    return { outcome: 'no-access', messageKey: 'nav.link.noAccess', offerSearch: false }
  }
  return { outcome: 'not-found', messageKey: 'nav.link.notFound', offerSearch: true }
}

/** Preview text for a link: the kind only. Never a title (rule 4). */
export function previewLabelKey(kind: DeepLinkKind): string {
  return `nav.link.kind.${kind}`
}
