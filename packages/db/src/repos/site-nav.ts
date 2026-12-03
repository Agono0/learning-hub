/**
 * Site navigation, redirects, search index and not-found text (migrations 519 and 520, spec 14.11
 * NAV-001 to NAV-005).
 *
 * Storage only: the tree rules, the one-hop redirect rule and the search matching all live in
 * `@learning-hub/core/sites`, and this file calls them rather than keeping a second copy. The
 * search index is rebuilt from published pages, so what the index holds is what the site serves.
 */
import { randomUUID } from 'node:crypto'
import { and, asc, eq } from 'drizzle-orm'
import {
  planRename,
  siteSlug,
  validateNavItems,
  type NavItem,
  type SearchDoc,
  type SiteRedirect,
} from '@learning-hub/core/sites'
import { getDb, type LearningHubDB } from '../index'
import {
  siteNavItems,
  siteNotFoundPages,
  sitePages,
  siteRedirects,
  siteSearchDocs,
  sites,
} from '../schema'
import { getStoredPage, listStoredPages } from './pages'

/** The site's stored menu for one language, in stored order. */
export function listNavItems(
  siteId: string,
  language: string,
  db: LearningHubDB = getDb(),
): NavItem[] {
  return db
    .select()
    .from(siteNavItems)
    .where(and(eq(siteNavItems.siteId, siteId), eq(siteNavItems.language, language)))
    .orderBy(asc(siteNavItems.position))
    .all()
    .map((row) => ({
      id: row.id,
      parentId: row.parentId,
      kind: row.kind,
      target: row.target,
      label: row.label,
      position: row.position,
      language: row.language,
    }))
}

/** Every stored item for the site, every language: the editor's read. */
export function listAllNavItems(siteId: string, db: LearningHubDB = getDb()): NavItem[] {
  return db
    .select()
    .from(siteNavItems)
    .where(eq(siteNavItems.siteId, siteId))
    .orderBy(asc(siteNavItems.language), asc(siteNavItems.position))
    .all()
    .map((row) => ({
      id: row.id,
      parentId: row.parentId,
      kind: row.kind,
      target: row.target,
      label: row.label,
      position: row.position,
      language: row.language,
    }))
}

/**
 * Replaces one language's menu. The whole set is validated first (cycle, depth, targets), so a
 * refused save leaves the stored menu untouched rather than half written.
 */
export function setNavItems(
  siteId: string,
  language: string,
  items: readonly Omit<NavItem, 'language'>[],
  db: LearningHubDB = getDb(),
): NavItem[] {
  const scoped: NavItem[] = items.map((item, index) => ({
    ...item,
    id: item.id.length > 0 ? item.id : `nav_${randomUUID()}`,
    position: item.position ?? index,
    language,
  }))
  validateNavItems(scoped)
  db.transaction((tx) => {
    tx.delete(siteNavItems)
      .where(and(eq(siteNavItems.siteId, siteId), eq(siteNavItems.language, language)))
      .run()
    for (const item of scoped) {
      tx.insert(siteNavItems)
        .values({
          id: item.id,
          siteId,
          parentId: item.parentId,
          kind: item.kind,
          target: item.target,
          label: item.label,
          position: item.position,
          language,
        })
        .run()
    }
  })
  return listNavItems(siteId, language, db)
}

/** Rule 8: an item whose page left the site goes with it, and the caller reports what went. */
export function removeNavItemsForPages(
  siteId: string,
  pageIds: readonly string[],
  db: LearningHubDB = getDb(),
): NavItem[] {
  const removed: NavItem[] = []
  for (const pageId of pageIds) {
    const rows = db
      .select()
      .from(siteNavItems)
      .where(and(eq(siteNavItems.siteId, siteId), eq(siteNavItems.target, pageId)))
      .all()
    for (const row of rows) {
      removed.push({
        id: row.id,
        parentId: row.parentId,
        kind: row.kind,
        target: row.target,
        label: row.label,
        position: row.position,
        language: row.language,
      })
      db.delete(siteNavItems).where(eq(siteNavItems.id, row.id)).run()
    }
  }
  return removed
}

export function listRedirects(siteId: string, db: LearningHubDB = getDb()): SiteRedirect[] {
  return db
    .select()
    .from(siteRedirects)
    .where(eq(siteRedirects.siteId, siteId))
    .all()
    .map((row) => ({
      fromPath: row.fromPath,
      toPath: row.toPath,
      createdAt: row.createdAt,
      reason: row.reason,
    }))
}

/**
 * The redirect list after a rename, stored. `planRename` decides what the list becomes (one hop,
 * loop refusal); this writes the difference, so a rename never leaves a stale row behind.
 */
export function renameSitePath(
  siteId: string,
  input: { fromPath: string; toPath: string; now: number; reason?: string },
  db: LearningHubDB = getDb(),
): SiteRedirect[] {
  const next = planRename(listRedirects(siteId, db), input)
  db.transaction((tx) => {
    tx.delete(siteRedirects).where(eq(siteRedirects.siteId, siteId)).run()
    for (const redirect of next) {
      tx.insert(siteRedirects)
        .values({ siteId, ...redirect })
        .run()
    }
  })
  return next
}

export function deleteRedirect(
  siteId: string,
  fromPath: string,
  db: LearningHubDB = getDb(),
): boolean {
  const existing = db
    .select()
    .from(siteRedirects)
    .where(and(eq(siteRedirects.siteId, siteId), eq(siteRedirects.fromPath, fromPath)))
    .get()
  if (!existing) return false
  db.delete(siteRedirects)
    .where(and(eq(siteRedirects.siteId, siteId), eq(siteRedirects.fromPath, fromPath)))
    .run()
  return true
}

/**
 * Rebuilds the search index from the pages the site publishes now (NAV-002 rules 1 and 8): an
 * unpublished page leaves the index at publish time, not on a later sweep. Returns the page count
 * the index holds, which is what decides whether the site offers a search box.
 */
export function rebuildSearchIndex(
  siteId: string,
  now: number,
  db: LearningHubDB = getDb(),
): number {
  const site = db.select().from(sites).where(eq(sites.id, siteId)).get()
  if (!site) return 0
  const rows = db
    .select()
    .from(sitePages)
    .where(eq(sitePages.siteId, siteId))
    .orderBy(asc(sitePages.position))
    .all()
  const stored = new Map(listStoredPages(site.workspaceId, true, db).map((p) => [p.id, p]))
  const docs = rows.map((row) => {
    const page = stored.get(row.pageId)
    const title = page?.title ?? ''
    let body = ''
    try {
      const full = getStoredPage(row.pageId, site.workspaceId, db)
      body = full.bodyError === null ? full.markdown : ''
    } catch {
      body = ''
    }
    return {
      siteId,
      slug: siteSlug(title, row.pageId),
      title,
      body,
      accessRule: null as string | null,
      updatedAt: now,
    }
  })
  db.transaction((tx) => {
    tx.delete(siteSearchDocs).where(eq(siteSearchDocs.siteId, siteId)).run()
    for (const doc of docs) tx.insert(siteSearchDocs).values(doc).run()
  })
  return docs.length
}

export function listSearchDocs(siteId: string, db: LearningHubDB = getDb()): SearchDoc[] {
  return db
    .select()
    .from(siteSearchDocs)
    .where(eq(siteSearchDocs.siteId, siteId))
    .all()
    .map((row) => ({
      slug: row.slug,
      title: row.title,
      body: row.body,
      accessRule: row.accessRule,
    }))
}

/** The owner-written text a missing path shows, or null when the owner never wrote one. */
export function readNotFoundText(siteId: string, db: LearningHubDB = getDb()): string | null {
  return (
    db.select().from(siteNotFoundPages).where(eq(siteNotFoundPages.siteId, siteId)).get()?.body ??
    null
  )
}

export function setNotFoundText(
  siteId: string,
  body: string,
  now: number,
  db: LearningHubDB = getDb(),
): void {
  db.insert(siteNotFoundPages)
    .values({ siteId, body, updatedAt: now })
    .onConflictDoUpdate({
      target: siteNotFoundPages.siteId,
      set: { body, updatedAt: now },
    })
    .run()
}

/** Published page id → its public slug, which is what the menu needs to link a page item. */
export function publishedSlugMap(
  siteId: string,
  db: LearningHubDB = getDb(),
): Record<string, string> {
  const site = db.select().from(sites).where(eq(sites.id, siteId)).get()
  if (!site) return {}
  const titles = new Map(listStoredPages(site.workspaceId, true, db).map((p) => [p.id, p.title]))
  const out: Record<string, string> = {}
  for (const row of db
    .select()
    .from(sitePages)
    .where(eq(sitePages.siteId, siteId))
    .orderBy(asc(sitePages.position))
    .all()) {
    out[row.pageId] = siteSlug(titles.get(row.pageId) ?? '', row.pageId)
  }
  return out
}
