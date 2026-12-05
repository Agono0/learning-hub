/**
 * The public menu (spec 14.11 NAV-001). A site's navigation is its own tree: the owner orders and
 * names it, and it is stored apart from the page tree so moving a page never moves the menu.
 *
 * Two rules are enforced here rather than in the editor, because the menu is the thing the public
 * renders: depth is capped at two levels, and a cycle cannot be built at all.
 */
import { SiteError } from './errors'

export type NavKind = 'page' | 'external' | 'group'

export interface NavItem {
  id: string
  parentId: string | null
  kind: NavKind
  /** Page id for `page`, a URL for `external`, null for `group`. */
  target: string | null
  label: string
  position: number
  language: string
}

/** A rendered entry. `hidden` marks a page target that is not published (rule 3). */
export interface NavMenuEntry {
  id: string
  kind: NavKind
  label: string
  href: string | null
  hidden: boolean
  children: NavMenuEntry[]
}

/** Rule 4: a deeper menu is a symptom, so the tree refuses a third level. */
export const MAX_NAV_DEPTH = 2

/** Rule 7: an item cannot contain itself, directly or through a chain of parents. */
export function assertNoCycle(items: readonly NavItem[]): void {
  const byId = new Map(items.map((i) => [i.id, i]))
  for (const item of items) {
    const seen = new Set<string>([item.id])
    let parentId = item.parentId
    while (parentId) {
      if (seen.has(parentId)) {
        throw new SiteError('nav_cycle', `navigation item ${item.id} contains itself`)
      }
      seen.add(parentId)
      parentId = byId.get(parentId)?.parentId ?? null
    }
  }
}

/** Rule 4: depth is counted from the roots, and a third level is refused by name. */
export function assertNavDepth(items: readonly NavItem[]): void {
  const byId = new Map(items.map((i) => [i.id, i]))
  for (const item of items) {
    let depth = 1
    let parentId = item.parentId
    while (parentId) {
      depth += 1
      if (depth > MAX_NAV_DEPTH) {
        throw new SiteError('nav_depth', `navigation item ${item.id} is deeper than two levels`)
      }
      parentId = byId.get(parentId)?.parentId ?? null
    }
  }
}

/** Rule 1: a page and an external item must have a target, and a group must not. */
export function assertNavTargets(items: readonly NavItem[]): void {
  for (const item of items) {
    if (item.kind === 'group' && item.target !== null) {
      throw new SiteError('invalid', `group ${item.id} cannot have a target`)
    }
    if (item.kind !== 'group' && (item.target === null || item.target.length === 0)) {
      throw new SiteError('invalid', `${item.kind} ${item.id} needs a target`)
    }
  }
}

export function validateNavItems(items: readonly NavItem[]): void {
  assertNavTargets(items)
  assertNoCycle(items)
  assertNavDepth(items)
}

export interface BuildNavOptions {
  language: string
  /** Published page id -> its public slug. A page missing here is unpublished (rule 3). */
  publishedSlugs: ReadonlyMap<string, string>
  /** Page id -> title, for the label default (rule 6). */
  pageTitles?: ReadonlyMap<string, string>
}

/**
 * Renders the menu for one language in the owner's order (rule 2). An unpublished page target is
 * hidden from the public menu and reported as `hidden`, so the editor can flag it; a group whose
 * children are all hidden disappears with them, because an empty menu section is noise.
 */
export function buildNavMenu(items: readonly NavItem[], opts: BuildNavOptions): NavMenuEntry[] {
  const scoped = items.filter((i) => i.language === opts.language)
  const ordered = [...scoped].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id))
  const childrenOf = new Map<string | null, NavItem[]>()
  for (const item of ordered) {
    const list = childrenOf.get(item.parentId) ?? []
    list.push(item)
    childrenOf.set(item.parentId, list)
  }
  const render = (item: NavItem): NavMenuEntry => {
    const slug = item.kind === 'page' && item.target ? opts.publishedSlugs.get(item.target) : null
    const hidden = item.kind === 'page' && slug === undefined
    const label =
      item.label.length > 0
        ? item.label
        : item.kind === 'page' && item.target
          ? (opts.pageTitles?.get(item.target) ?? item.target)
          : (item.target ?? '')
    const href =
      item.kind === 'page' ? (slug ?? null) : item.kind === 'external' ? item.target : null
    return {
      id: item.id,
      kind: item.kind,
      label,
      href,
      hidden,
      children: (childrenOf.get(item.id) ?? []).map(render),
    }
  }
  return (childrenOf.get(null) ?? [])
    .map(render)
    .filter((entry) => !entry.hidden)
    .filter((entry) => entry.kind !== 'group' || entry.children.some((c) => !c.hidden))
    .map((entry) => ({ ...entry, children: entry.children.filter((c) => !c.hidden) }))
}

/** Rule 3, editor side: the items whose page target is not published, so the editor flags them. */
export function hiddenNavItems(
  items: readonly NavItem[],
  publishedSlugs: ReadonlyMap<string, string>,
): NavItem[] {
  return items.filter(
    (i) => i.kind === 'page' && i.target !== null && !publishedSlugs.has(i.target),
  )
}

/** Rule 9: the document order the public list renders is the order a keyboard user walks. */
export function navLinkOrder(menu: readonly NavMenuEntry[]): string[] {
  const out: string[] = []
  for (const entry of menu) {
    if (entry.hidden) continue
    if (entry.href) out.push(entry.href)
    for (const child of entry.children) {
      if (!child.hidden && child.href) out.push(child.href)
    }
  }
  return out
}

/** Rule 8: removing a page removes its items, and the editor is told which ones went. */
export function itemsForRemovedPages(
  items: readonly NavItem[],
  removedPageIds: ReadonlySet<string>,
): NavItem[] {
  return items.filter((i) => i.kind === 'page' && i.target !== null && removedPageIds.has(i.target))
}
