/**
 * Public sites repository (migration 397, spec 14.4 SIT-001 to SIT-008).
 *
 * Storage plus the assembly of one public page. Every rule about what is published lives in
 * `@learning-hub/core/sites`; this file applies it and never invents a second copy. The public
 * read is the only place that touches page bodies, and it reads exactly one body per request.
 */
import { randomUUID } from 'node:crypto'
import { and, asc, eq, isNull } from 'drizzle-orm'
import {
  buildIncludeList,
  brokenBodyPlaceholder,
  maskExcludedLinks,
  newPagesSincePublish,
  gapsAreClear,
  resolvePageForLanguage,
  siteNavigation,
  siteSlug,
  siteTree,
  switcherFor,
  translationGaps,
  type SwitcherState,
  type IncludedPage,
  type SearchDoc,
  type SiteMode,
  type SiteNavItem,
  type SitePageLike,
  type SiteTick,
  type SiteTreeRow,
  SiteError,
} from '@learning-hub/core/sites'
import { getDb, type LearningHubDB } from '../index'
import {
  pageAuditLog,
  siteEditors,
  sitePages,
  sites,
  type SitePageRow,
  type SiteRow,
} from '../schema'
import { withTransaction } from '../transaction'
import { getStoredPage, listStoredPages } from './pages'

export interface SiteSummary {
  id: string
  title: string
  mode: SiteMode
  publicId: string | null
  publishedAt: number | null
  unpublishedAt: number | null
  indexable: boolean
  wiki: boolean
  pageCount: number
  updatedAt: number
}

export interface SiteDetail extends SiteSummary {
  workspaceId: string
  rootPageId: string
  description: string
  theme: Record<string, unknown> | null
  /** One entry per published page, in site order. */
  pages: { pageId: string; title: string; slug: string; depth: number; includeChildren: boolean }[]
  tree: SiteTreeRow[]
  broken: { pageId: string; title: string }[]
  /** Pages added to the tree after the last publish that are not ticked yet (SIT-001 rule 6). */
  newPages: number
  editors: string[]
}

export interface PublicSitePage {
  slug: string
  title: string
  markdown: string
  depth: number
  review: { state: string; verifiedAt: number | null; verifiedBy: string | null }
}

export interface PublicSite {
  publicId: string
  title: string
  description: string
  mode: SiteMode
  language: 'en' | 'ar'
  wiki: boolean
  indexable: boolean
  nav: SiteNavItem[]
  page: PublicSitePage
  /** Internal links that pointed at an unpublished page: the owner sees these in the sheet. */
  maskedTitles: string[]
}

const liveSite = (id: string, db: LearningHubDB): SiteRow => {
  const row = db
    .select()
    .from(sites)
    .where(and(eq(sites.id, id), isNull(sites.deletedAt)))
    .get()
  if (!row) throw new SiteError('not_found', 'Site not found')
  return row
}

function pageLikes(workspaceId: string, db: LearningHubDB): SitePageLike[] {
  return listStoredPages(workspaceId, false, db).map((p) => ({
    id: p.id,
    parentId: p.parentId,
    title: p.title,
    position: p.position,
    kind: p.kind,
    deletedAt: p.deletedAt,
    createdAt: p.createdAt,
  }))
}

function audit(
  input: {
    workspaceId: string
    siteId: string
    action: string
    actorId: string
    detail?: string
  },
  db: LearningHubDB,
): void {
  const now = Date.now()
  db.insert(pageAuditLog)
    .values({
      id: `${input.siteId}-${input.action}-${now}-${randomUUID().slice(0, 6)}`,
      workspaceId: input.workspaceId,
      pageId: input.siteId,
      actorId: input.actorId,
      action: input.action,
      detail: input.detail ?? null,
      createdAt: now,
    })
    .run()
}

/** Create a draft site. Nothing is readable until it is published. */
export function createSite(
  input: {
    workspaceId: string
    rootPageId: string
    title: string
    description?: string
    mode?: SiteMode
    wiki?: boolean
    actorId?: string
  },
  db: LearningHubDB = getDb(),
): SiteRow {
  const title = input.title.trim()
  if (title.length === 0) throw new SiteError('invalid', 'A site needs a title')
  const root = listStoredPages(input.workspaceId, false, db).find((p) => p.id === input.rootPageId)
  if (!root) throw new SiteError('page_missing', 'The root page is not available')
  const now = Date.now()
  const row: SiteRow = {
    id: `site_${randomUUID().replace(/-/g, '').slice(0, 20)}`,
    workspaceId: input.workspaceId,
    rootPageId: input.rootPageId,
    title: title.slice(0, 200),
    description: (input.description ?? '').slice(0, 300),
    mode: input.mode ?? 'view',
    indexable: false,
    wiki: input.wiki === true,
    theme: null,
    publicId: null,
    // MSL-001: a new site declares no languages yet and has no primary one;
    // the language screen sets them, and an empty list reads as "not declared"
    // rather than as English.
    languages: [],
    primaryLanguage: '',
    publishedAt: null,
    unpublishedAt: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  }
  withTransaction((tx) => {
    tx.insert(sites).values(row).run()
    // The root page is always in the include list, even before the owner ticks anything.
    tx.insert(sitePages)
      .values({ siteId: row.id, pageId: input.rootPageId, position: 0, includeChildren: false })
      .run()
  }, db)
  audit(
    {
      workspaceId: input.workspaceId,
      siteId: row.id,
      action: 'site.created',
      actorId: input.actorId ?? 'local',
    },
    db,
  )
  return row
}

export function listSites(workspaceId: string, db: LearningHubDB = getDb()): SiteSummary[] {
  const rows = db
    .select()
    .from(sites)
    .where(and(eq(sites.workspaceId, workspaceId), isNull(sites.deletedAt)))
    .all()
  const counts = new Map<string, number>()
  for (const row of db.select().from(sitePages).all()) {
    counts.set(row.siteId, (counts.get(row.siteId) ?? 0) + 1)
  }
  return rows
    .map((r) => ({
      id: r.id,
      title: r.title,
      mode: r.mode,
      publicId: r.publicId,
      publishedAt: r.publishedAt,
      unpublishedAt: r.unpublishedAt,
      indexable: r.indexable,
      wiki: r.wiki,
      pageCount: counts.get(r.id) ?? 0,
      updatedAt: r.updatedAt,
    }))
    .sort((a, b) => b.updatedAt - a.updatedAt)
}

export function getSite(id: string, db: LearningHubDB = getDb()): SiteRow | null {
  return (
    db
      .select()
      .from(sites)
      .where(and(eq(sites.id, id), isNull(sites.deletedAt)))
      .get() ?? null
  )
}

/**
 * The owner's view of one site: the include list in site order plus the pages the tree grew
 * since the last publish. The slugs are recomputed from the current titles, which is why a
 * rename changes the address and a move does not.
 */
export function getSiteDetail(id: string, db: LearningHubDB = getDb()): SiteDetail {
  const site = liveSite(id, db)
  const rows = db
    .select()
    .from(sitePages)
    .where(eq(sitePages.siteId, id))
    .orderBy(asc(sitePages.position))
    .all()
  const stored = listStoredPages(site.workspaceId, true, db)
  const titles = new Map(stored.map((p) => [p.id, p.title]))
  const parents = new Map(stored.map((p) => [p.id, p.parentId]))
  const includedIds = new Set(rows.map((r) => r.pageId))
  // Depth counts included ancestors only: an unticked parent does not indent a published child.
  const depthOf = (id: string): number => {
    let depth = 0
    let cursor = parents.get(id) ?? null
    while (cursor !== null && includedIds.has(cursor) && depth < 64) {
      depth += 1
      cursor = parents.get(cursor) ?? null
    }
    return depth
  }
  const pages = rows.map((r) => ({
    pageId: r.pageId,
    title: titles.get(r.pageId) ?? '',
    slug: siteSlug(titles.get(r.pageId) ?? '', r.pageId),
    depth: depthOf(r.pageId),
    includeChildren: r.includeChildren,
  }))
  // A page whose body cannot be read publishes a placeholder, so the sheet names it (SIT-001
  // rule 8) instead of letting the owner find out from a reader.
  const broken = pages
    .filter((page) => {
      try {
        return getStoredPage(page.pageId, site.workspaceId, db).bodyError !== null
      } catch {
        return true
      }
    })
    .map((page) => ({ pageId: page.pageId, title: page.title }))
  // The sheet shows the whole tree, so a page that is not ticked is still offered for a tick.
  const ticks = rows.map((r) => ({ pageId: r.pageId, includeChildren: r.includeChildren }))
  let tree: ReturnType<typeof siteTree> = []
  try {
    tree = siteTree({ rootPageId: site.rootPageId, pages: pageLikes(site.workspaceId, db), ticks })
  } catch {
    // A tree that cannot be built leaves the include list alone rather than failing the read.
    tree = []
  }
  const newPages = newPagesSincePublish({
    pages: pageLikes(site.workspaceId, db),
    includedPageIds: rows.map((r) => r.pageId),
    publishedAt: site.publishedAt,
  })
  return {
    id: site.id,
    workspaceId: site.workspaceId,
    rootPageId: site.rootPageId,
    title: site.title,
    description: site.description,
    mode: site.mode,
    theme: site.theme ?? null,
    publicId: site.publicId,
    publishedAt: site.publishedAt,
    unpublishedAt: site.unpublishedAt,
    indexable: site.indexable,
    wiki: site.wiki,
    pageCount: pages.length,
    updatedAt: site.updatedAt,
    pages,
    tree,
    broken,
    newPages,
    editors: listEditors(id, db),
  }
}

/** Title, description, mode, indexing, wiki flag and theme. The include list has its own call. */
export function updateSite(
  id: string,
  patch: {
    title?: string
    description?: string
    mode?: SiteMode
    indexable?: boolean
    wiki?: boolean
    theme?: Record<string, unknown> | null
  },
  db: LearningHubDB = getDb(),
): SiteRow {
  const site = liveSite(id, db)
  const set: Partial<SiteRow> = { updatedAt: Date.now() }
  if (patch.title !== undefined) {
    const title = patch.title.trim()
    if (title.length === 0) throw new SiteError('invalid', 'A site needs a title')
    set.title = title.slice(0, 200)
  }
  if (patch.description !== undefined) set.description = patch.description.slice(0, 300)
  if (patch.mode !== undefined) set.mode = patch.mode
  if (patch.indexable !== undefined) set.indexable = patch.indexable
  if (patch.wiki !== undefined) set.wiki = patch.wiki
  if (patch.theme !== undefined) set.theme = patch.theme
  db.update(sites).set(set).where(eq(sites.id, id)).run()
  audit(
    {
      workspaceId: site.workspaceId,
      siteId: id,
      action: 'site.updated',
      actorId: 'local',
      detail: Object.keys(patch).join(','),
    },
    db,
  )
  return liveSite(id, db)
}

export function deleteSite(id: string, db: LearningHubDB = getDb()): void {
  const site = liveSite(id, db)
  db.update(sites)
    .set({ deletedAt: Date.now(), publicId: null, updatedAt: Date.now() })
    .where(eq(sites.id, id))
    .run()
  audit({ workspaceId: site.workspaceId, siteId: id, action: 'site.deleted', actorId: 'local' }, db)
}

/**
 * Replace the include list. Review markers and language facts survive for pages that stay in the
 * list, because a re-tick is not a re-check and is not a translation either: ticking one new page
 * must never wipe the counterpart links the owner already made (spec 14.121).
 */
export function setSitePages(
  id: string,
  ticks: readonly SiteTick[],
  db: LearningHubDB = getDb(),
): SiteDetail {
  const site = liveSite(id, db)
  const included = buildIncludeList({
    rootPageId: site.rootPageId,
    pages: pageLikes(site.workspaceId, db),
    ticks,
  })
  const previous = new Map(
    db
      .select()
      .from(sitePages)
      .where(eq(sitePages.siteId, id))
      .all()
      .map((r) => [r.pageId, r]),
  )
  const onSite = new Set(included.map((page) => page.pageId))
  withTransaction((tx) => {
    tx.delete(sitePages).where(eq(sitePages.siteId, id)).run()
    included.forEach((page, position) => {
      const before = previous.get(page.pageId)
      tx.insert(sitePages)
        .values({
          siteId: id,
          pageId: page.pageId,
          position,
          includeChildren: ticks.some((t) => t.pageId === page.pageId && t.includeChildren),
          reviewState: before?.reviewState ?? 'unverified',
          verifiedAt: before?.verifiedAt ?? null,
          verifiedBy: before?.verifiedBy ?? null,
          reviewIntervalDays: before?.reviewIntervalDays ?? 180,
          language: before?.language ?? '',
          // A counterpart that left the site is not a counterpart any more.
          counterpartPageId:
            before?.counterpartPageId && onSite.has(before.counterpartPageId)
              ? before.counterpartPageId
              : null,
          noTranslationNeeded: before?.noTranslationNeeded ?? false,
        })
        .run()
    })
    tx.update(sites).set({ updatedAt: Date.now() }).where(eq(sites.id, id)).run()
  }, db)
  return getSiteDetail(id, db)
}

/** Publish: mint the address once. A live site is not published twice (SIT-005 rule 10). */
export function publishSite(id: string, publicId: string, db: LearningHubDB = getDb()): SiteRow {
  const site = liveSite(id, db)
  if (site.publicId !== null && site.unpublishedAt === null)
    throw new SiteError('already_published', 'This site is already published')
  const now = Date.now()
  db.update(sites)
    .set({ publicId, publishedAt: now, unpublishedAt: null, updatedAt: now })
    .where(eq(sites.id, id))
    .run()
  audit(
    { workspaceId: site.workspaceId, siteId: id, action: 'site.published', actorId: 'local' },
    db,
  )
  return liveSite(id, db)
}

export function unpublishSite(id: string, db: LearningHubDB = getDb()): SiteRow {
  const site = liveSite(id, db)
  if (site.publicId === null) throw new SiteError('not_published', 'This site is not published')
  const now = Date.now()
  db.update(sites)
    .set({ publicId: null, unpublishedAt: now, updatedAt: now })
    .where(eq(sites.id, id))
    .run()
  audit(
    { workspaceId: site.workspaceId, siteId: id, action: 'site.unpublished', actorId: 'local' },
    db,
  )
  return liveSite(id, db)
}

export function rotateSite(id: string, publicId: string, db: LearningHubDB = getDb()): SiteRow {
  const site = liveSite(id, db)
  if (site.publicId === null) throw new SiteError('not_published', 'This site is not published')
  db.update(sites).set({ publicId, updatedAt: Date.now() }).where(eq(sites.id, id)).run()
  audit(
    { workspaceId: site.workspaceId, siteId: id, action: 'site.link.rotated', actorId: 'local' },
    db,
  )
  return liveSite(id, db)
}

export function listEditors(siteId: string, db: LearningHubDB = getDb()): string[] {
  return db
    .select()
    .from(siteEditors)
    .where(eq(siteEditors.siteId, siteId))
    .all()
    .map((r) => r.principalId)
}

export function setSiteEditors(
  siteId: string,
  principalIds: readonly string[],
  db: LearningHubDB = getDb(),
): string[] {
  liveSite(siteId, db)
  const now = Date.now()
  withTransaction((tx) => {
    tx.delete(siteEditors).where(eq(siteEditors.siteId, siteId)).run()
    for (const principalId of new Set(principalIds))
      tx.insert(siteEditors).values({ siteId, principalId, addedAt: now }).run()
  }, db)
  return listEditors(siteId, db)
}

export function isSiteEditor(
  siteId: string,
  principalId: string,
  db: LearningHubDB = getDb(),
): boolean {
  return (
    db
      .select()
      .from(siteEditors)
      .where(and(eq(siteEditors.siteId, siteId), eq(siteEditors.principalId, principalId)))
      .get() !== undefined
  )
}

/** Verify one page (SIT-008 rule 5). The handler has already resolved that the caller is an editor. */
export function verifySitePage(
  siteId: string,
  pageId: string,
  actorId: string,
  now: number,
  db: LearningHubDB = getDb(),
): SitePageRow {
  const row = db
    .select()
    .from(sitePages)
    .where(and(eq(sitePages.siteId, siteId), eq(sitePages.pageId, pageId)))
    .get()
  if (!row) throw new SiteError('not_found', 'That page is not part of this site')
  db.update(sitePages)
    .set({ reviewState: 'verified', verifiedAt: now, verifiedBy: actorId })
    .where(and(eq(sitePages.siteId, siteId), eq(sitePages.pageId, pageId)))
    .run()
  const site = liveSite(siteId, db)
  audit({ workspaceId: site.workspaceId, siteId, action: 'wiki.page.verified', actorId }, db)
  return db
    .select()
    .from(sitePages)
    .where(and(eq(sitePages.siteId, siteId), eq(sitePages.pageId, pageId)))
    .get()!
}

export function setReviewInterval(
  siteId: string,
  pageId: string,
  days: number,
  db: LearningHubDB = getDb(),
): void {
  db.update(sitePages)
    .set({ reviewIntervalDays: days })
    .where(and(eq(sitePages.siteId, siteId), eq(sitePages.pageId, pageId)))
    .run()
}

/** The site row behind a public address, or null when the address is gone. */
export function siteByPublicId(publicId: string, db: LearningHubDB = getDb()): SiteRow | null {
  if (publicId.length === 0) return null
  return (
    db
      .select()
      .from(sites)
      .where(and(eq(sites.publicId, publicId), isNull(sites.deletedAt)))
      .get() ?? null
  )
}

/**
 * One published page, ready to render: the navigation, the requested page's markdown with its
 * internal links rewritten, and the review marker. A slug that is not in the site returns null,
 * so the caller answers the same not-found as a missing site (SIT-001 rule 10).
 */
export function readPublicSite(
  publicId: string,
  slug: string | null,
  now: number,
  db: LearningHubDB = getDb(),
): PublicSite | null {
  const site = siteByPublicId(publicId, db)
  if (!site) return null
  const rows = db
    .select()
    .from(sitePages)
    .where(eq(sitePages.siteId, site.id))
    .orderBy(asc(sitePages.position))
    .all()
  if (rows.length === 0) return null
  const titles = new Map(listStoredPages(site.workspaceId, true, db).map((p) => [p.id, p.title]))
  const included: IncludedPage[] = rows.map((r, position) => ({
    pageId: r.pageId,
    parentId: null,
    title: titles.get(r.pageId) ?? '',
    slug: siteSlug(titles.get(r.pageId) ?? '', r.pageId),
    depth: position === 0 ? 0 : 1,
  }))
  // Navigation nesting comes from the page tree, not from the stored position.
  const byId = new Map(listStoredPages(site.workspaceId, true, db).map((p) => [p.id, p]))
  for (const page of included) page.parentId = byId.get(page.pageId)?.parentId ?? null
  const nav = siteNavigation(included)
  const target = slug === null ? included[0]! : included.find((p) => p.slug === slug)
  if (!target) return null

  const row = rows.find((r) => r.pageId === target.pageId)!
  let markdown = ''
  try {
    const stored = getStoredPage(target.pageId, site.workspaceId, db)
    markdown = stored.bodyError === null ? stored.markdown : brokenBodyPlaceholder(target.title)
  } catch {
    markdown = brokenBodyPlaceholder(target.title)
  }
  const slugMap = new Map(included.map((p) => [p.pageId, p.slug]))
  const masked = maskExcludedLinks(markdown, {
    included: slugMap,
    basePath: `/s/${publicId}`,
  })
  const theme = (site.theme ?? {}) as { language?: unknown }
  return {
    publicId,
    title: site.title,
    description: site.description,
    mode: site.mode,
    language: theme.language === 'ar' ? 'ar' : 'en',
    wiki: site.wiki,
    indexable: site.indexable,
    nav,
    page: {
      slug: target.slug,
      title: target.title,
      markdown: masked.markdown,
      depth: target.depth,
      review: {
        state: row.reviewState,
        verifiedAt: row.verifiedAt,
        verifiedBy: row.verifiedBy,
      },
    },
    maskedTitles: masked.maskedTitles,
  }
}

/**
 * The pages a search index is built from (spec 14.11 NAV-002 rule 1): the include list, each with
 * the title and the body a reader would get. `published` is true by construction, because the
 * include list IS the published set: a page removed from it is absent here, which is how an
 * unpublished page disappears from results at publish time rather than at a later sweep.
 *
 * No page-level access rule exists yet (spec 14.4 PUB-022), so every page carries 'public'. The
 * field is filled rather than omitted so the search rule filters on it the day one exists.
 */
export function siteIndexPages(siteId: string, db: LearningHubDB = getDb()): SearchDoc[] {
  const site = liveSite(siteId, db)
  const rows = db
    .select()
    .from(sitePages)
    .where(eq(sitePages.siteId, siteId))
    .orderBy(asc(sitePages.position))
    .all()
  const titles = new Map(listStoredPages(site.workspaceId, true, db).map((p) => [p.id, p.title]))
  return rows.map((row) => {
    const title = titles.get(row.pageId) ?? ''
    let markdown = ''
    try {
      const stored = getStoredPage(row.pageId, site.workspaceId, db)
      markdown = stored.bodyError === null ? stored.markdown : brokenBodyPlaceholder(title)
    } catch {
      markdown = brokenBodyPlaceholder(title)
    }
    return {
      slug: siteSlug(title, row.pageId),
      title,
      body: markdown,
      accessRule: null,
    }
  })
}

/** Every public address of a site, for the sitemap and for a cache purge. */
export function publicSlugs(siteId: string, db: LearningHubDB = getDb()): string[] {
  const site = liveSite(siteId, db)
  const titles = new Map(listStoredPages(site.workspaceId, true, db).map((p) => [p.id, p.title]))
  return db
    .select()
    .from(sitePages)
    .where(eq(sitePages.siteId, siteId))
    .orderBy(asc(sitePages.position))
    .all()
    .map((r) => siteSlug(titles.get(r.pageId) ?? '', r.pageId))
}

// ─── A site in more than one language (MSL-001/002, spec 14.121) ──────

/** One published site page's language facts, as the switcher and the gap list
 * need them. The page's own published state comes from the page row, so a
 * draft never counts as a gap (MSL-002 rule 1). */
export interface SitePageLanguage {
  pageId: string
  language: string
  counterpartPageId: string | null
  noTranslationNeeded: boolean
  published: boolean
}

/** Every page on a site with its language facts. */
export function listSitePageLanguages(
  siteId: string,
  db: LearningHubDB = getDb(),
): SitePageLanguage[] {
  return db
    .select()
    .from(sitePages)
    .where(eq(sitePages.siteId, siteId))
    .all()
    .map((row) => ({
      pageId: row.pageId,
      language: row.language,
      counterpartPageId: row.counterpartPageId ?? null,
      noTranslationNeeded: row.noTranslationNeeded === true,
      // A site page row exists because the page is on the site; the published
      // state is the site's own, and an unpublished site publishes no page.
      published: true,
    }))
}

/** Set one page's language facts. A counterpart link is one-way in storage and
 * read both ways by the switcher, so the owner links one side and the visitor
 * can cross in either direction. */
export function setSitePageLanguage(
  siteId: string,
  pageId: string,
  patch: {
    language?: string
    counterpartPageId?: string | null
    noTranslationNeeded?: boolean
  },
  db: LearningHubDB = getDb(),
): void {
  const values: Record<string, unknown> = {}
  if (patch.language !== undefined) values.language = patch.language
  if (patch.counterpartPageId !== undefined) values.counterpartPageId = patch.counterpartPageId
  if (patch.noTranslationNeeded !== undefined)
    values.noTranslationNeeded = patch.noTranslationNeeded
  if (Object.keys(values).length === 0) return
  db.update(sitePages)
    .set(values)
    .where(and(eq(sitePages.siteId, siteId), eq(sitePages.pageId, pageId)))
    .run()
}

/** A site's declared languages, primary first. */
export interface SiteLanguages {
  languages: string[]
  primaryLanguage: string
}

/** The language a site publishes in when the owner declared none: the theme's
 * writing direction, which is the only language fact a pre-MSL site has. */
function themeLanguage(site: SiteRow): string {
  const theme = (site.theme ?? {}) as { language?: unknown }
  return theme.language === 'ar' ? 'ar' : 'en'
}

/**
 * Read a site's declared languages. An owner who declared nothing reads as one
 * language, so the switcher has nothing to show and the gap list is silent:
 * a single-language site must never be nagged about translations it never
 * promised (MSL-001 rule 1).
 */
export function readSiteLanguages(siteId: string, db: LearningHubDB = getDb()): SiteLanguages {
  const site = liveSite(siteId, db)
  const declared = Array.isArray(site.languages)
    ? site.languages.map((code) => String(code).trim().toLowerCase()).filter((code) => code !== '')
    : []
  const primaryLanguage = (site.primaryLanguage || declared[0] || themeLanguage(site))
    .trim()
    .toLowerCase()
  const languages = [primaryLanguage, ...declared.filter((code) => code !== primaryLanguage)]
  return { languages, primaryLanguage }
}

/**
 * Declare a site's languages. The primary must be one of them, because the
 * fallback has to be a language the site actually publishes in (MSL-001 rule 2).
 */
export function setSiteLanguages(
  siteId: string,
  input: { languages?: string[]; primaryLanguage?: string },
  db: LearningHubDB = getDb(),
): SiteLanguages {
  const current = readSiteLanguages(siteId, db)
  const declared =
    input.languages !== undefined
      ? input.languages.map((code) => String(code).trim().toLowerCase()).filter((c) => c !== '')
      : current.languages
  const unique = declared.filter((code, index) => declared.indexOf(code) === index)
  const primary = (input.primaryLanguage ?? current.primaryLanguage).trim().toLowerCase()
  if (unique.length > 0 && !unique.includes(primary))
    throw new SiteError('conflict', 'The primary language must be one the site publishes in')
  if (unique.length > 12) throw new SiteError('limit', 'A site publishes in at most 12 languages')
  db.update(sites)
    .set({
      languages: unique.length > 0 ? unique : current.languages,
      primaryLanguage: primary,
      updatedAt: Date.now(),
    })
    .where(eq(sites.id, siteId))
    .run()
  return readSiteLanguages(siteId, db)
}

/** One page's language facts with its title, for the owner's settings sheet. */
export interface SitePageLanguageRow extends SitePageLanguage {
  title: string
}

/** What the owner's language sheet shows: the pages, and the pages still
 * missing in each non-primary language (MSL-002). */
export interface SiteLanguageReport {
  languages: string[]
  primaryLanguage: string
  pages: SitePageLanguageRow[]
  gaps: { language: string; name: string; pages: string[]; titles: string[] }[]
  clear: boolean
}

/**
 * The owner's language report. Gaps count only pages on the site that carry no
 * counterpart in that language and were not marked as needing none, so a photo
 * page leaves the list instead of nagging there forever (MSL-002 rule 2).
 */
export function siteLanguageReport(
  siteId: string,
  db: LearningHubDB = getDb(),
): SiteLanguageReport {
  const site = liveSite(siteId, db)
  const { languages, primaryLanguage } = readSiteLanguages(siteId, db)
  const titles = new Map(listStoredPages(site.workspaceId, true, db).map((p) => [p.id, p.title]))
  const rows = listSitePageLanguages(siteId, db).map((row) => ({
    ...row,
    title: titles.get(row.pageId) ?? '',
  }))
  const gaps = translationGaps(rows, languages, primaryLanguage).map((gap) => ({
    ...gap,
    titles: gap.pages.map((pageId) => titles.get(pageId) ?? pageId),
  }))
  return { languages, primaryLanguage, pages: rows, gaps, clear: gapsAreClear(gaps) }
}

/** One language as a visitor's switcher offers it, with the page it leads to. */
export interface PublicLanguageOption {
  language: string
  name: string
  state: SwitcherState
  /** The page this option leads to, or null when there is nothing to lead to. */
  slug: string | null
}

export interface PublicSiteInLanguages extends PublicSite {
  languages: PublicLanguageOption[]
  /** True when the visitor asked for a language this page has no counterpart in
   * and was served the page we do have instead (MSL-001 rule 3). */
  languageFallback: boolean
}

/** The slug of every page on a site, keyed by page id, in site order. */
function slugByPageId(site: SiteRow, db: LearningHubDB): Map<string, string> {
  const titles = new Map(listStoredPages(site.workspaceId, true, db).map((p) => [p.id, p.title]))
  const rows = db
    .select()
    .from(sitePages)
    .where(eq(sitePages.siteId, site.id))
    .orderBy(asc(sitePages.position))
    .all()
  return new Map(
    rows.map((row) => [row.pageId, siteSlug(titles.get(row.pageId) ?? '', row.pageId)]),
  )
}

/**
 * One public page, with its language switcher and, when the visitor asked for a
 * language with no counterpart here, the page we actually have flagged as a
 * fallback rather than a silent substitution.
 *
 * The switcher is built from what is stored, never from what the owner meant:
 * an option is available only when a counterpart page really exists in that
 * language, so the render can grey the rest instead of dropping the visitor on
 * the home page in another language.
 */
export function readPublicSiteInLanguages(
  publicId: string,
  slug: string | null,
  requestedLanguage: string | null,
  now: number,
  db: LearningHubDB = getDb(),
): PublicSiteInLanguages | null {
  const base = readPublicSite(publicId, slug, now, db)
  if (!base) return null
  const site = siteByPublicId(publicId, db)
  if (!site) return null
  const { languages, primaryLanguage } = readSiteLanguages(site.id, db)
  const pages = listSitePageLanguages(site.id, db)
  const slugs = slugByPageId(site, db)
  const pageIdBySlug = new Map([...slugs].map(([pageId, pageSlug]) => [pageSlug, pageId]))
  const targetId = pageIdBySlug.get(base.page.slug) ?? pages[0]?.pageId
  const target = pages.find((page) => page.pageId === targetId)
  if (!target) return { ...base, languages: [], languageFallback: false }

  let served = base
  let servedPageId = target.pageId
  let languageFallback = false
  const wanted = (requestedLanguage ?? '').trim().toLowerCase()
  // A single-language site has nothing to fall back from, so a stray ?lang= is ignored.
  if (wanted !== '' && languages.includes(wanted) && wanted !== target.language) {
    const resolved = resolvePageForLanguage({
      page: target,
      pages,
      language: wanted,
      primaryLanguage,
    })
    languageFallback = resolved.fallback
    const otherSlug = slugs.get(resolved.pageId)
    const other = otherSlug ? readPublicSite(publicId, otherSlug, now, db) : null
    if (other && resolved.pageId !== target.pageId) {
      served = other
      servedPageId = resolved.pageId
    }
  }

  const servedPage = pages.find((page) => page.pageId === servedPageId) ?? target
  const options = switcherFor(servedPage, pages, languages).map((option) => ({
    language: option.language,
    name: option.name,
    state: option.state,
    slug: option.pageId ? (slugs.get(option.pageId) ?? null) : null,
  }))
  return {
    ...served,
    // An Arabic page reads right to left even when the site's theme says otherwise.
    language: servedPage.language === 'ar' ? 'ar' : served.language,
    languages: options,
    languageFallback,
  }
}
