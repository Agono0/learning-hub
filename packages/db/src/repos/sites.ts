/**
 * Public sites repository (migration 397, spec 14.4 SIT-001 to SIT-008).
 *
 * Storage plus the assembly of one public page. Every rule about what is published lives in
 * `@learning-hub/core/sites`; this file applies it and never invents a second copy. The public
 * read is the only place that touches page bodies, and it reads exactly one body per request.
 */
import { createHash, randomUUID } from 'node:crypto'
import { and, asc, eq, isNull } from 'drizzle-orm'
import {
  assertPublishableAsset,
  assertPublishableDatabase,
  buildIncludeList,
  buildPublishedTable,
  brokenBodyPlaceholder,
  maskExcludedLinks,
  newPagesSincePublish,
  gapsAreClear,
  resetOnEdit,
  resolvePageForLanguage,
  rewriteSiteImages,
  siteAssetPath,
  siteDatabaseWarnings,
  siteNavigation,
  siteSlug,
  siteTree,
  switcherFor,
  thirdPartyRequests,
  translationGaps,
  type SwitcherState,
  type IncludedPage,
  type SearchDoc,
  type PublishedTable,
  type SiteDatabaseConfig,
  type SiteDatabaseWarning,
  type SiteMode,
  type SiteNavItem,
  type SitePageLike,
  type SiteTick,
  type SiteTreeRow,
  SiteError,
} from '@learning-hub/core/sites'
import { getDb, type LearningHubDB } from '../client'
import {
  databases,
  pageAuditLog,
  siteAssetBlobs,
  siteAssets,
  siteDatabases,
  siteEditors,
  sitePages,
  siteSearchDocs,
  sites,
  type SiteAssetRow,
  type SiteDatabaseRow,
  type SitePageRow,
  type SiteRow,
} from '../schema'
import { withTransaction } from '../transaction'
import { getStoredDatabase } from './databases'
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
  /** Third-party origins the owner opted into (SIT-004 rule 5). */
  embedDomains: string[]
  /** Every third-party domain the included pages would contact, with its opt-in state (rule 5). */
  thirdParty: { domain: string; allowed: boolean }[]
  /** One sheet entry per included database page (SIT-003). */
  databases: SiteDatabaseSheet[]
  /** The site's own assets (SIT-004). */
  assets: SiteAssetRow[]
}

/** The publish sheet's view of one database page: the views to pick, the columns to tick. */
export interface SiteDatabaseSheet {
  databaseId: string
  pageId: string
  title: string
  views: { id: string; name: string }[]
  columns: { id: string; name: string; type: string }[]
  published: { viewId: string; columns: string[]; maxRows: number } | null
  warnings: SiteDatabaseWarning[]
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
  /** Owner-opted-in third-party origins; the route puts them in the CSP (SIT-004 rule 5). */
  embedDomains: string[]
  /** External images the page dropped because their domain was not opted in (rule 5). */
  blockedEmbeds: string[]
  /** The published table when the page is a database published through SIT-003, else null. */
  database: { databaseId: string; table: PublishedTable } | null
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
    embedDomains: null,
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
  // The SIT-004 line of the sheet: every domain a published page would contact. The owner ticks
  // the ones a page may load; everything else publishes as text.
  const embedDomains = site.embedDomains ?? []
  const domains = new Map<string, { domain: string; allowed: boolean }>()
  for (const page of pages) {
    try {
      const stored = getStoredPage(page.pageId, site.workspaceId, db)
      if (stored.bodyError !== null) continue
      for (const req of thirdPartyRequests(stored.markdown))
        if (!domains.has(req.domain))
          domains.set(req.domain, {
            domain: req.domain,
            allowed: embedDomains.some((d) => d.toLowerCase() === req.domain.toLowerCase()),
          })
    } catch {
      // An unreadable page is already listed as broken; it contributes no domains.
    }
  }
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
    embedDomains,
    thirdParty: [...domains.values()].sort((a, b) => a.domain.localeCompare(b.domain)),
    databases: siteDatabaseSheets(site, db),
    assets: listSiteAssets(id, db),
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
    embedDomains?: string[] | null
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
  if (patch.embedDomains !== undefined) set.embedDomains = patch.embedDomains ?? null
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

/**
 * Change a site's one access mode (SIT-002). The write and its audit row share one transaction, so
 * a failed audit leaves the mode as it was instead of a change nobody can account for. A switch to
 * the mode the site already has writes nothing and says so (`changed: false`).
 */
export function setSiteMode(
  id: string,
  mode: SiteMode,
  actorId: string,
  db: LearningHubDB = getDb(),
): { site: SiteRow; previous: SiteMode; changed: boolean } {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const site = liveSite(id, handle)
    const previous = site.mode
    if (previous === mode) return { site, previous, changed: false }
    handle.update(sites).set({ mode, updatedAt: Date.now() }).where(eq(sites.id, id)).run()
    audit(
      {
        workspaceId: site.workspaceId,
        siteId: id,
        action: 'site.mode.changed',
        actorId,
        detail: `${previous}->${mode}`,
      },
      handle,
    )
    return { site: liveSite(id, handle), previous, changed: true }
  }, db)
}

/**
 * The slugs whose index row carries an access rule. No page-level rule exists in the first
 * release (SIT-002 rule 4), so this is empty today. It is the one place the public page read asks,
 * so a rule written by a later feature hides the page from every public surface at once.
 */
export function restrictedSlugs(siteId: string, db: LearningHubDB = getDb()): Set<string> {
  return new Set(
    db
      .select({ slug: siteSearchDocs.slug, accessRule: siteSearchDocs.accessRule })
      .from(siteSearchDocs)
      .where(eq(siteSearchDocs.siteId, siteId))
      .all()
      .filter((row) => row.accessRule !== null)
      .map((row) => row.slug),
  )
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

/**
 * Every page's stored review marker, in site order (SIT-008). The owner's queue is ranked by
 * `pagesNeedingReview` in `@learning-hub/core/sites`, so this read only reports what is stored and
 * the queue and the reader's badge cannot disagree about what "stale" means.
 */
export interface SitePageReviewMark {
  pageId: string
  title: string
  state: SitePageRow['reviewState']
  verifiedAt: number | null
  verifiedBy: string | null
  intervalDays: number
}

export function siteReviewMarks(siteId: string, db: LearningHubDB = getDb()): SitePageReviewMark[] {
  const site = liveSite(siteId, db)
  const stored = new Map(listStoredPages(site.workspaceId, true, db).map((p) => [p.id, p]))
  return db
    .select()
    .from(sitePages)
    .where(eq(sitePages.siteId, siteId))
    .orderBy(asc(sitePages.position))
    .all()
    .map((row) => {
      const mark = {
        state: row.reviewState,
        verifiedAt: row.verifiedAt,
        verifiedBy: row.verifiedBy,
        intervalDays: row.reviewIntervalDays,
      }
      // SIT-008 rule 9: an edit after the check is what makes a checked page owe another one. The
      // page row's `updatedAt` is the signal, because both content writers move it - a Markdown save
      // stamps it in `patchPage` (`@learning-hub/core/pages/operations`) and a block batch stamps it
      // in `repos/blocks.ts`. The reset is computed here rather than written into those two paths,
      // so there is one definition of the marker and no second copy of the rule. A title, icon or
      // cover edit moves the same stamp, so this over-flags a renamed page rather than letting it
      // keep a check it no longer deserves.
      const page = stored.get(row.pageId)
      const editedAfterCheck =
        mark.state === 'verified' &&
        mark.verifiedAt !== null &&
        page !== undefined &&
        page.updatedAt > mark.verifiedAt
      const effective = editedAfterCheck ? resetOnEdit(mark) : mark
      return {
        pageId: row.pageId,
        title: page?.title ?? '',
        state: effective.state,
        verifiedAt: effective.verifiedAt,
        verifiedBy: effective.verifiedBy,
        intervalDays: effective.intervalDays,
      }
    })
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
  // An anonymous visitor satisfies no access rule, so a page whose index row carries one is not
  // served, listed in the menu or reachable as the home page (SIT-002 rule 4: none exist yet).
  const restricted = restrictedSlugs(site.id, db)
  const included: IncludedPage[] = rows
    .map((r, position) => ({
      pageId: r.pageId,
      parentId: null as string | null,
      title: titles.get(r.pageId) ?? '',
      slug: siteSlug(titles.get(r.pageId) ?? '', r.pageId),
      depth: position === 0 ? 0 : 1,
    }))
    .filter((page) => !restricted.has(page.slug))
  if (included.length === 0) return null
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
  // SIT-004: workspace images the owner added to the site serve from the site's own address;
  // external images load only when their domain was opted in, everything else becomes its alt
  // text in place of the picture (rules 1, 5 and 7).
  const embedDomains = site.embedDomains ?? []
  const assetSources = new Map(
    db
      .select()
      .from(siteAssets)
      .where(eq(siteAssets.siteId, site.id))
      .all()
      .flatMap((a) =>
        a.source !== null && a.source.startsWith('/api/') ? [[a.source, a.path] as const] : [],
      ),
  )
  const images = rewriteSiteImages(masked.markdown, {
    assets: assetSources,
    basePath: `/s/${publicId}`,
    allowedDomains: embedDomains,
  })
  // SIT-003: a database page publishes its table through the site, or nothing of it at all.
  const table = readPublicTableForPage(site, target.pageId, { now }, db)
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
      markdown: images.markdown,
      depth: target.depth,
      review: {
        state: row.reviewState,
        verifiedAt: row.verifiedAt,
        verifiedBy: row.verifiedBy,
      },
    },
    maskedTitles: masked.maskedTitles,
    embedDomains,
    blockedEmbeds: images.blocked,
    database: table,
  }
}

/**
 * The page ids a site holds, in order, without reading any page body. The published-pages level
 * needs ids (a page that is both published alone and inside a site is one hosted page), and
 * `siteIndexPages` rebuilds markdown for every page, which a quota check must not do.
 */
export function sitePageIds(siteId: string, db: LearningHubDB = getDb()): string[] {
  return db
    .select({ pageId: sitePages.pageId })
    .from(sitePages)
    .where(eq(sitePages.siteId, siteId))
    .orderBy(asc(sitePages.position))
    .all()
    .map((row) => row.pageId)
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

// ─── Published databases (SIT-003) ──────────────────────────────────────────

/** The publish sheet's database section: one entry per included database page. */
function siteDatabaseSheets(site: SiteRow, db: LearningHubDB): SiteDatabaseSheet[] {
  const out: SiteDatabaseSheet[] = []
  const included = db
    .select()
    .from(sitePages)
    .where(eq(sitePages.siteId, site.id))
    .orderBy(asc(sitePages.position))
    .all()
  const kinds = new Map(listStoredPages(site.workspaceId, true, db).map((p) => [p.id, p]))
  for (const row of included) {
    if (kinds.get(row.pageId)?.kind !== 'database') continue
    const stored = db.select().from(databases).where(eq(databases.pageId, row.pageId)).get()
    if (!stored) continue
    const publishedRow = db
      .select()
      .from(siteDatabases)
      .where(and(eq(siteDatabases.siteId, site.id), eq(siteDatabases.databaseId, stored.id)))
      .get()
    let views: SiteDatabaseSheet['views'] = []
    let columns: SiteDatabaseSheet['columns'] = []
    let warnings: SiteDatabaseWarning[] = []
    try {
      const state = getStoredDatabase(stored.id, site.workspaceId, db)
      views = state.views.map((v) => ({ id: v.id, name: v.name }))
      columns = state.properties
        .filter((p) => p.deletedAt === null)
        .sort((a, b) => (a.position < b.position ? -1 : a.position > b.position ? 1 : 0))
        .map((p) => ({ id: p.id, name: p.name, type: p.type }))
      if (publishedRow)
        warnings = siteDatabaseWarnings(state, {
          databaseId: stored.id,
          viewId: publishedRow.viewId,
          columns: publishedRow.columns,
          maxRows: publishedRow.maxRows,
        })
    } catch {
      warnings = [{ code: 'view_missing' }]
    }
    out.push({
      databaseId: stored.id,
      pageId: row.pageId,
      title: kinds.get(row.pageId)?.title ?? '',
      views,
      columns,
      published: publishedRow
        ? {
            viewId: publishedRow.viewId,
            columns: publishedRow.columns,
            maxRows: publishedRow.maxRows,
          }
        : null,
      warnings,
    })
  }
  return out
}

export function listSiteDatabases(siteId: string, db: LearningHubDB = getDb()): SiteDatabaseRow[] {
  return db.select().from(siteDatabases).where(eq(siteDatabases.siteId, siteId)).all()
}

/**
 * Publish one database through a site (SIT-003): the view, the ticked columns, the row cap. The
 * database's page must be in the include list, because a database not linked into a published
 * page publishes nothing (SIT-001 rule 3). Replaces any previous choice for the same database.
 */
export function setSiteDatabase(
  siteId: string,
  config: SiteDatabaseConfig,
  db: LearningHubDB = getDb(),
): SiteDatabaseRow {
  const site = liveSite(siteId, db)
  const stored = db.select().from(databases).where(eq(databases.id, config.databaseId)).get()
  if (!stored || stored.workspaceId !== site.workspaceId)
    throw new SiteError('not_found', 'Database not found')
  const linked = db
    .select()
    .from(sitePages)
    .where(and(eq(sitePages.siteId, siteId), eq(sitePages.pageId, stored.pageId)))
    .get()
  if (!linked) throw new SiteError('page_missing', 'That database is not part of this site')
  const state = getStoredDatabase(config.databaseId, site.workspaceId, db)
  assertPublishableDatabase(state, config)
  const now = Date.now()
  db.insert(siteDatabases)
    .values({
      siteId,
      databaseId: config.databaseId,
      viewId: config.viewId,
      columns: [...config.columns],
      maxRows: config.maxRows ?? 5000,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [siteDatabases.siteId, siteDatabases.databaseId],
      set: {
        viewId: config.viewId,
        columns: [...config.columns],
        maxRows: config.maxRows ?? 5000,
        updatedAt: now,
      },
    })
    .run()
  audit(
    { workspaceId: site.workspaceId, siteId, action: 'site.database.published', actorId: 'local' },
    db,
  )
  return db
    .select()
    .from(siteDatabases)
    .where(and(eq(siteDatabases.siteId, siteId), eq(siteDatabases.databaseId, config.databaseId)))
    .get()!
}

/** Take one database off a site. The page stays; only the table stops publishing. */
export function removeSiteDatabase(
  siteId: string,
  databaseId: string,
  db: LearningHubDB = getDb(),
): void {
  const site = liveSite(siteId, db)
  const row = db
    .select()
    .from(siteDatabases)
    .where(and(eq(siteDatabases.siteId, siteId), eq(siteDatabases.databaseId, databaseId)))
    .get()
  if (!row) throw new SiteError('not_found', 'That database is not published on this site')
  db.delete(siteDatabases)
    .where(and(eq(siteDatabases.siteId, siteId), eq(siteDatabases.databaseId, databaseId)))
    .run()
  audit(
    {
      workspaceId: site.workspaceId,
      siteId,
      action: 'site.database.unpublished',
      actorId: 'local',
    },
    db,
  )
}

/**
 * The published table for one database page, for the public read. A database page the owner
 * never configured, or whose choice no longer validates, publishes no table at all (rule 3);
 * the page itself still renders.
 */
function readPublicTableForPage(
  site: SiteRow,
  pageId: string,
  opts: { now: number },
  db: LearningHubDB,
): { databaseId: string; table: PublishedTable } | null {
  const stored = db.select().from(databases).where(eq(databases.pageId, pageId)).get()
  if (!stored) return null
  const row = db
    .select()
    .from(siteDatabases)
    .where(and(eq(siteDatabases.siteId, site.id), eq(siteDatabases.databaseId, stored.id)))
    .get()
  if (!row) return null
  try {
    const state = getStoredDatabase(stored.id, site.workspaceId, db)
    return {
      databaseId: stored.id,
      table: buildPublishedTable(
        state,
        { databaseId: stored.id, viewId: row.viewId, columns: row.columns, maxRows: row.maxRows },
        { offset: 0, now: opts.now },
      ),
    }
  } catch {
    return null
  }
}

/**
 * One page of a published table, for the public pagination and search route. The address is the
 * capability, as with pages; the route decides whether search is allowed in the site's mode.
 */
export function readPublicDatabase(
  publicId: string,
  databaseId: string,
  opts: { offset?: number; search?: string; locale?: string },
  db: LearningHubDB = getDb(),
): PublishedTable | null {
  const site = siteByPublicId(publicId, db)
  if (!site) return null
  const row = db
    .select()
    .from(siteDatabases)
    .where(and(eq(siteDatabases.siteId, site.id), eq(siteDatabases.databaseId, databaseId)))
    .get()
  if (!row) return null
  const stored = db.select().from(databases).where(eq(databases.id, databaseId)).get()
  if (!stored || stored.workspaceId !== site.workspaceId) return null
  const state = getStoredDatabase(databaseId, site.workspaceId, db)
  return buildPublishedTable(
    state,
    { databaseId, viewId: row.viewId, columns: row.columns, maxRows: row.maxRows },
    opts,
  )
}

// ─── Site assets (SIT-004) ──────────────────────────────────────────────────

export function listSiteAssets(siteId: string, db: LearningHubDB = getDb()): SiteAssetRow[] {
  return db.select().from(siteAssets).where(eq(siteAssets.siteId, siteId)).all()
}

/**
 * Add one asset to a site. The core rules run first (type, size cap naming the file, font
 * licence), so a refusal leaves nothing stored. The bytes go in by content hash, once across
 * every site (rule 9).
 */
export function addSiteAsset(
  siteId: string,
  input: {
    filename: string
    mime: string
    base64: string
    licence?: string | null
    /** Where the bytes came from, for the settings list: an upload, or `/api/images/:id`. */
    source?: string | null
  },
  db: LearningHubDB = getDb(),
): SiteAssetRow {
  const site = liveSite(siteId, db)
  const bytes = Buffer.from(input.base64, 'base64')
  const kind = assertPublishableAsset({
    filename: input.filename,
    mime: input.mime,
    bytes: bytes.length,
    licence: input.licence ?? null,
  })
  const hash = createHash('sha256').update(bytes).digest('hex')
  const now = Date.now()
  const row: SiteAssetRow = {
    siteId,
    assetId: `sa_${randomUUID().replace(/-/g, '').slice(0, 16)}`,
    kind,
    path: siteAssetPath(hash, input.filename),
    filename: input.filename.slice(0, 120),
    mime: input.mime,
    bytes: bytes.length,
    hash,
    licence: input.licence ?? null,
    source: input.source ?? null,
    createdAt: now,
  }
  withTransaction((tx) => {
    const seen = tx.select().from(siteAssetBlobs).where(eq(siteAssetBlobs.hash, hash)).get()
    if (!seen)
      tx.insert(siteAssetBlobs)
        .values({
          hash,
          mime: input.mime,
          bytes: bytes.length,
          dataBase64: input.base64,
          createdAt: now,
        })
        .run()
    tx.insert(siteAssets).values(row).run()
  }, db)
  audit(
    { workspaceId: site.workspaceId, siteId, action: 'site.asset.published', actorId: 'local' },
    db,
  )
  return row
}

/**
 * Remove one asset. While the site is live the removal is refused and the refusal names the
 * site (rule 10): a published page must never lose a file it references.
 */
export function removeSiteAsset(
  siteId: string,
  assetId: string,
  db: LearningHubDB = getDb(),
): void {
  const site = liveSite(siteId, db)
  const row = db
    .select()
    .from(siteAssets)
    .where(and(eq(siteAssets.siteId, siteId), eq(siteAssets.assetId, assetId)))
    .get()
  if (!row) throw new SiteError('not_found', 'That asset is not part of this site')
  if (site.publicId !== null && site.unpublishedAt === null)
    throw new SiteError(
      'conflict',
      `"${row.filename}" is served by the published site "${site.title}". Unpublish the site first.`,
    )
  db.delete(siteAssets)
    .where(and(eq(siteAssets.siteId, siteId), eq(siteAssets.assetId, assetId)))
    .run()
  audit(
    { workspaceId: site.workspaceId, siteId, action: 'site.asset.removed', actorId: 'local' },
    db,
  )
}

/** The bytes behind one public asset address, or null when the site or the path is gone. */
export function readSiteAssetByPath(
  publicId: string,
  path: string,
  db: LearningHubDB = getDb(),
): { asset: SiteAssetRow; base64: string } | null {
  const site = siteByPublicId(publicId, db)
  if (!site) return null
  const asset = db
    .select()
    .from(siteAssets)
    .where(and(eq(siteAssets.siteId, site.id), eq(siteAssets.path, path)))
    .get()
  if (!asset) return null
  const blob = db.select().from(siteAssetBlobs).where(eq(siteAssetBlobs.hash, asset.hash)).get()
  if (!blob) return null
  return { asset, base64: blob.dataBase64 }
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
