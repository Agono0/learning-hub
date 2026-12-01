/**
 * A published site is a page tree with an explicit include list (spec 14.4 SIT-001).
 *
 * The root page is always in; every other page is opt-in, default off. Navigation is the tree
 * order (fractional `position`), never the order the owner ticked, so a reader sees the same
 * shape as the workspace tree. Every URL is `title + page id`, so a page that moves in the tree
 * keeps the address it already had.
 */
import { sortSiblings } from '../blocks/order'
import { SiteError } from './errors'

/** Ceilings for one site. A site is a reading surface, not a second workspace. */
export const SITE_LIMITS = {
  pagesPerSite: 500,
  titleChars: 200,
  descriptionChars: 300,
  /** SIT-006 rule 5: the preview description is capped and truncated, never silently cut. */
  previewDescriptionChars: 160,
  slugChars: 60,
} as const

/** The page facts the include list needs. Anything else about a page is not read here. */
export interface SitePageLike {
  id: string
  parentId: string | null
  title: string
  position: string
  kind: string
  deletedAt: number | null
  createdAt?: number
}

/** One owner tick in the publish sheet. `includeChildren` publishes the subtree beneath it. */
export interface SiteTick {
  pageId: string
  includeChildren: boolean
}

export interface IncludedPage {
  pageId: string
  parentId: string | null
  title: string
  slug: string
  /** Nesting depth inside the site, 0 for the root. Only included ancestors count. */
  depth: number
}

export interface SiteNavItem extends IncludedPage {
  children: SiteNavItem[]
}

/** FNV-1a, 8 hex characters. A stable suffix for slugs; not a security primitive. */
function fnv1a(text: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

/**
 * ASCII slug for one page: the title's Latin letters plus six characters derived from the page
 * id. A non-Latin title gives `page-xxxxxx`; slugs stay left to right on purpose (SIT-001 Arabic
 * note), and the id suffix keeps two same-titled pages apart.
 */
export function siteSlug(title: string, pageId: string): string {
  const base = title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, SITE_LIMITS.slugChars)
    .replace(/-+$/g, '')
  const suffix = fnv1a(pageId).slice(0, 6)
  return base.length > 0 ? `${base}-${suffix}` : `page-${suffix}`
}

/**
 * Resolve the owner's ticks into the ordered include list.
 *
 * Refusals: a missing or deleted root, a tick naming a page that is not in this tree, and a site
 * over {@link SITE_LIMITS.pagesPerSite}. A tick whose page is already included by an ancestor's
 * `includeChildren` is not duplicated.
 */
export function buildIncludeList(input: {
  rootPageId: string
  pages: readonly SitePageLike[]
  ticks: readonly SiteTick[]
}): IncludedPage[] {
  const live = new Map<string, SitePageLike>()
  for (const page of input.pages) if (page.deletedAt === null) live.set(page.id, page)
  const root = live.get(input.rootPageId)
  if (!root) throw new SiteError('page_missing', 'The root page is not available')

  const children = new Map<string | null, SitePageLike[]>()
  for (const page of live.values()) {
    const list = children.get(page.parentId) ?? []
    list.push(page)
    children.set(page.parentId, list)
  }
  for (const [parent, list] of children) children.set(parent, sortSiblings(list))

  const ticked = new Set<string>()
  const subtrees = new Set<string>()
  for (const tick of input.ticks) {
    const page = live.get(tick.pageId)
    if (!page) throw new SiteError('page_missing', 'A ticked page is not available')
    ticked.add(page.id)
    if (tick.includeChildren) subtrees.add(page.id)
  }

  const included = new Set<string>([root.id, ...ticked])
  // A subtree tick only reaches pages below it, never the parent chain.
  const addSubtree = (id: string) => {
    for (const child of children.get(id) ?? []) {
      included.add(child.id)
      addSubtree(child.id)
    }
  }
  for (const id of subtrees) addSubtree(id)

  if (included.size > SITE_LIMITS.pagesPerSite)
    throw new SiteError('limit', `A site can publish at most ${SITE_LIMITS.pagesPerSite} pages`)

  const out: IncludedPage[] = []
  const walk = (page: SitePageLike, depth: number) => {
    out.push({
      pageId: page.id,
      parentId: page.parentId,
      title: page.title,
      slug: siteSlug(page.title, page.id),
      depth,
    })
    for (const child of children.get(page.id) ?? [])
      if (included.has(child.id)) walk(child, depth + 1)
  }
  walk(root, 0)
  return out
}

/** One row of the publish sheet's tree: every page in the workspace tree, ticked or not. */
export interface SiteTreeRow {
  pageId: string
  title: string
  /** Nesting depth in the whole tree, so an unticked page still sits where it belongs. */
  depth: number
  /** In the include list now. The root is always in, and it is never untickable. */
  included: boolean
  /** This page's own tick publishes the subtree beneath it. */
  includeChildren: boolean
  /** An included ancestor's `includeChildren` already covers it, so its own tick is redundant. */
  coveredByAncestor: boolean
}

/**
 * The whole page tree with the include state on each row (SIT-001 rule 1 and rule 4).
 *
 * The publish sheet shows every page, because a page that is not offered cannot be ticked, and a
 * page that is absent from the list reads as deleted. Order is the tree order the navigation uses.
 */
export function siteTree(input: {
  rootPageId: string
  pages: readonly SitePageLike[]
  ticks: readonly SiteTick[]
}): SiteTreeRow[] {
  const live = new Map<string, SitePageLike>()
  for (const page of input.pages) if (page.deletedAt === null) live.set(page.id, page)
  const root = live.get(input.rootPageId)
  if (!root) return []

  const children = new Map<string | null, SitePageLike[]>()
  for (const page of live.values()) {
    const list = children.get(page.parentId) ?? []
    list.push(page)
    children.set(page.parentId, list)
  }
  for (const [parent, list] of children) children.set(parent, sortSiblings(list))

  const included = new Set<string>(buildIncludeList(input).map((p) => p.pageId))
  const subtree = new Set(input.ticks.filter((t) => t.includeChildren).map((t) => t.pageId))

  const out: SiteTreeRow[] = []
  const walk = (page: SitePageLike, depth: number, covered: boolean) => {
    out.push({
      pageId: page.id,
      title: page.title,
      depth,
      included: included.has(page.id),
      includeChildren: subtree.has(page.id),
      coveredByAncestor: covered,
    })
    const coversBelow = covered || subtree.has(page.id)
    for (const child of children.get(page.id) ?? []) walk(child, depth + 1, coversBelow)
  }
  walk(root, 0, false)
  return out
}

/** The same list as a nested navigation tree, in include order. */
export function siteNavigation(pages: readonly IncludedPage[]): SiteNavItem[] {
  const items = new Map<string, SiteNavItem>()
  for (const page of pages) items.set(page.pageId, { ...page, children: [] })
  const roots: SiteNavItem[] = []
  for (const page of pages) {
    const item = items.get(page.pageId)!
    const parent = page.parentId === null ? undefined : items.get(page.parentId)
    if (parent) parent.children.push(item)
    else roots.push(item)
  }
  return roots
}

const INTERNAL_LINK = /\[([^\]]*)\]\(([^)\s]+)\)/g

/**
 * Rewrite the markdown of one published page (SIT-001 rule 2).
 *
 * An internal page link whose target is published becomes a site address. A link to an excluded
 * page loses its link and keeps its words, so the title is the only thing that leaks. Anything
 * that is not an internal page link is left byte for byte.
 */
export function maskExcludedLinks(
  markdown: string,
  opts: { included: ReadonlyMap<string, string>; basePath: string },
): { markdown: string; maskedTitles: string[] } {
  const masked: string[] = []
  const out = markdown.replace(INTERNAL_LINK, (whole, text: string, target: string) => {
    const id = internalPageId(target)
    if (id === null) return whole
    const slug = opts.included.get(id)
    if (slug === undefined) {
      if (!masked.includes(text)) masked.push(text)
      return text
    }
    return `[${text}](${opts.basePath.replace(/\/$/, '')}/${slug})`
  })
  return { markdown: out, maskedTitles: masked }
}

/** The page id an internal link points at, or null when the link is external. */
export function internalPageId(target: string): string | null {
  const query = /[?&]page=([A-Za-z0-9_-]{1,64})/.exec(target)
  if (query) return query[1]!
  const scheme = /^lh:\/\/page\/([A-Za-z0-9_-]{1,64})$/.exec(target)
  if (scheme) return scheme[1]!
  return null
}

/**
 * Pages added to the workspace tree after the last publish that the owner has not ticked yet
 * (SIT-001 rule 6). The publish sheet shows this count, and nothing here publishes them.
 */
export function newPagesSincePublish(input: {
  pages: readonly SitePageLike[]
  includedPageIds: readonly string[]
  publishedAt: number | null
}): number {
  if (input.publishedAt === null) return 0
  const publishedAt = input.publishedAt
  const included = new Set(input.includedPageIds)
  return input.pages.filter(
    (p) => p.deletedAt === null && !included.has(p.id) && (p.createdAt ?? 0) > publishedAt,
  ).length
}

/**
 * A block that could not be rendered publishes as this line instead of a blank gap
 * (SIT-001 rule 8), and the publish sheet lists the page.
 */
export function brokenBodyPlaceholder(pageTitle: string): string {
  return `_This part of "${pageTitle}" could not be published._`
}
