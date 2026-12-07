/**
 * Site navigation, redirects, search index and not-found text (migrations 519 and 520, spec 14.11
 * NAV-001 to NAV-005).
 *
 * Storage only: the tree rules, the one-hop redirect rule and the search matching all live in
 * `@learning-hub/core/sites`, and this file calls them rather than keeping a second copy. The
 * search index is rebuilt from published pages, so what the index holds is what the site serves.
 */
import { randomUUID } from 'node:crypto'
import { and, asc, eq, notLike, sql } from 'drizzle-orm'
import {
  planRename,
  siteSlug,
  validateNavItems,
  type NavItem,
  type SearchDoc,
  type SiteRedirect,
} from '@learning-hub/core/sites'
import { getDb, type LearningHubDB } from '../client'
import {
  pageSearchIndex,
  siteNavItems,
  siteNotFoundPages,
  sitePages,
  siteRedirects,
  siteSearchDocs,
  sites,
} from '../schema'
import { getStoredPage, listStoredPages } from './pages'
import { withTransaction } from '../transaction'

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
  withTransaction((tx) => {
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
  }, db)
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
  withTransaction((tx) => {
    tx.delete(siteRedirects).where(eq(siteRedirects.siteId, siteId)).run()
    for (const redirect of next) {
      tx.insert(siteRedirects)
        .values({ siteId, ...redirect })
        .run()
    }
  }, db)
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
 * The separator an attachment document's slug uses: `<page-slug>#<block-id>`. A site slug is
 * lowercased ASCII with a hash suffix, so `#` cannot occur in one and the split is unambiguous.
 */
const ATTACHMENT_SLUG_SEPARATOR = '#'

/**
 * The rule every page the site already indexes carries, by slug. A rebuild carries a page's rule
 * onto the files attached to it; it never supplies one of its own, because a default here would
 * show a visitor a file the page's own rule keeps back.
 */
function storedAccessRules(siteId: string, db: LearningHubDB): Map<string, string | null> {
  const rules = new Map<string, string | null>()
  for (const row of db
    .select()
    .from(siteSearchDocs)
    .where(eq(siteSearchDocs.siteId, siteId))
    .all()) {
    if (row.slug.includes(ATTACHMENT_SLUG_SEPARATOR)) continue
    rules.set(row.slug, row.accessRule)
  }
  return rules
}

/**
 * The indexed text of the files one page embeds, in block order. The row text starts with the file
 * name, so a reader can find a page by the handout it carries as well as by a word inside it.
 */
function attachmentRows(
  input: { pageId: string; workspaceId: string },
  db: LearningHubDB,
): { blockId: string; text: string }[] {
  return db
    .select()
    .from(pageSearchIndex)
    .where(
      and(
        eq(pageSearchIndex.pageId, input.pageId),
        eq(pageSearchIndex.workspaceId, input.workspaceId),
        eq(pageSearchIndex.kind, 'attachment'),
        eq(pageSearchIndex.trashed, false),
      ),
    )
    .orderBy(asc(pageSearchIndex.blockId))
    .all()
    .map((row) => ({ blockId: row.blockId, text: row.text }))
}

/**
 * Rebuilds the search index from the pages the site publishes now (NAV-002 rules 1 and 8): an
 * unpublished page leaves the index at publish time, not on a later sweep. Returns the page count
 * the index holds, which is what decides whether the site offers a search box; the files attached
 * to those pages ride in the same write but do not count as pages.
 *
 * A page's files are rewritten in the same transaction as the page, so a page that leaves the site
 * takes its file rows with it and a page whose rule tightens carries the new rule to them. There is
 * no second write that could leave a file behind on the old rule.
 */
/** The documents the site's published pages produce now, before any time is stamped on them. */
function buildSearchDocs(
  siteId: string,
  db: LearningHubDB,
): { docs: Omit<typeof siteSearchDocs.$inferInsert, 'updatedAt'>[]; pageCount: number } {
  const site = db.select().from(sites).where(eq(sites.id, siteId)).get()
  if (!site) return { docs: [], pageCount: 0 }
  const rows = db
    .select()
    .from(sitePages)
    .where(eq(sitePages.siteId, siteId))
    .orderBy(asc(sitePages.position))
    .all()
  const stored = new Map(listStoredPages(site.workspaceId, true, db).map((p) => [p.id, p]))
  const rules = storedAccessRules(siteId, db)
  const docs: Omit<typeof siteSearchDocs.$inferInsert, 'updatedAt'>[] = []
  let pageCount = 0
  for (const row of rows) {
    const page = stored.get(row.pageId)
    const title = page?.title ?? ''
    let body = ''
    try {
      const full = getStoredPage(row.pageId, site.workspaceId, db)
      body = full.bodyError === null ? full.markdown : ''
    } catch {
      body = ''
    }
    const slug = siteSlug(title, row.pageId)
    // Copied from the page's own stored rule, never defaulted here.
    const accessRule = rules.get(slug) ?? null
    docs.push({ siteId, slug, title, body, accessRule })
    pageCount += 1
    for (const attached of attachmentRows(
      { pageId: row.pageId, workspaceId: site.workspaceId },
      db,
    )) {
      docs.push({
        siteId,
        slug: `${slug}${ATTACHMENT_SLUG_SEPARATOR}${attached.blockId}`,
        title,
        body: attached.text,
        accessRule,
      })
    }
  }
  return { docs, pageCount }
}

export function rebuildSearchIndex(
  siteId: string,
  now: number,
  db: LearningHubDB = getDb(),
): number {
  const site = db.select().from(sites).where(eq(sites.id, siteId)).get()
  if (!site) return 0
  const { docs, pageCount } = buildSearchDocs(siteId, db)
  withTransaction((tx) => {
    tx.delete(siteSearchDocs).where(eq(siteSearchDocs.siteId, siteId)).run()
    for (const doc of docs)
      tx.insert(siteSearchDocs)
        .values({ ...doc, updatedAt: now })
        .run()
  }, db)
  return pageCount
}

/**
 * NAV-002 rule 8's second half: a page edited after it was published is searched as it reads now,
 * not as it read at the last publish. The comparison is over the documents the site would produce
 * now against the rows it holds - slug, title and text - and deliberately ignores the access rule
 * and the timestamp: a rule is carried onto the index at publish time from the page's own stored
 * rule, so comparing it here would rebuild on every request.
 */
export function searchIndexIsFresh(siteId: string, db: LearningHubDB = getDb()): boolean {
  const { docs } = buildSearchDocs(siteId, db)
  const stored = db.select().from(siteSearchDocs).where(eq(siteSearchDocs.siteId, siteId)).all()
  if (stored.length !== docs.length) return false
  const bySlug = new Map(stored.map((row) => [row.slug, row]))
  for (const doc of docs) {
    const row = bySlug.get(doc.slug)
    if (!row || row.title !== doc.title || row.body !== doc.body) return false
  }
  return true
}

/**
 * Rebuilds the index only when a document actually differs, so a search never answers from text a
 * page no longer has, and never rewrites the index for nothing. Returns whether it rebuilt.
 */
export function ensureSearchIndexFresh(
  siteId: string,
  now: number,
  db: LearningHubDB = getDb(),
): boolean {
  if (searchIndexIsFresh(siteId, db)) return false
  rebuildSearchIndex(siteId, now, db)
  return true
}

/** What the index holds: pages, and the files whose text it carries beside them. */
export function siteSearchCounts(
  siteId: string,
  db: LearningHubDB = getDb(),
): { pageCount: number; attachmentCount: number } {
  let pageCount = 0
  let attachmentCount = 0
  for (const row of db
    .select()
    .from(siteSearchDocs)
    .where(eq(siteSearchDocs.siteId, siteId))
    .all()) {
    if (row.slug.includes(ATTACHMENT_SLUG_SEPARATOR)) attachmentCount += 1
    else pageCount += 1
  }
  return { pageCount, attachmentCount }
}

/**
 * What the site's index holds and when it last read the pages (NAV-002 rule 8). `lastIndexedAt` is
 * the newest write to any of the site's documents, so an editor can say when the index was last
 * rebuilt without a second table to keep in step with this one.
 */
export function siteIndexSummary(
  siteId: string,
  db: LearningHubDB = getDb(),
): { pageCount: number; attachmentCount: number; lastIndexedAt: number | null } {
  const rows = db.select().from(siteSearchDocs).where(eq(siteSearchDocs.siteId, siteId)).all()
  let pageCount = 0
  let attachmentCount = 0
  let lastIndexedAt: number | null = null
  for (const row of rows) {
    if (row.slug.includes(ATTACHMENT_SLUG_SEPARATOR)) attachmentCount += 1
    else pageCount += 1
    if (lastIndexedAt === null || row.updatedAt > lastIndexedAt) lastIndexedAt = row.updatedAt
  }
  return { pageCount, attachmentCount, lastIndexedAt }
}

/** The first line of an attachment row's text, which is the file name the row was written with. */
function attachmentNameOf(body: string): string {
  const end = body.indexOf('\n')
  const name = (end < 0 ? body : body.slice(0, end)).trim()
  return name.length > 0 ? name : body.slice(0, 80).trim()
}

/**
 * How many page documents the site's search index holds, counted in the database (#2391).
 *
 * `listSearchDocs` reads every document's body, which is the whole site's text; asking it how many
 * pages there are, on every anonymous page view, made a page view cost the size of the workspace.
 * Attachment rows are excluded exactly as `pageDocCount` excludes them: a slug carrying the
 * separator names the page it hangs off.
 */
export function countSearchPageDocs(siteId: string, db: LearningHubDB = getDb()): number {
  const row = db
    .select({ n: sql<number>`count(*)` })
    .from(siteSearchDocs)
    .where(
      and(
        eq(siteSearchDocs.siteId, siteId),
        notLike(siteSearchDocs.slug, `%${ATTACHMENT_SLUG_SEPARATOR}%`),
      ),
    )
    .get()
  return row?.n ?? 0
}

/**
 * The documents the site search answers from: one per published page, and one per file attached to
 * one. The attachment's slug names its page and the block it is shown in, so a result can open the
 * page at the file rather than at the top.
 */
export function listSearchDocs(siteId: string, db: LearningHubDB = getDb()): SearchDoc[] {
  return db
    .select()
    .from(siteSearchDocs)
    .where(eq(siteSearchDocs.siteId, siteId))
    .all()
    .map((row) => {
      const at = row.slug.indexOf(ATTACHMENT_SLUG_SEPARATOR)
      if (at < 0) {
        return { slug: row.slug, title: row.title, body: row.body, accessRule: row.accessRule }
      }
      return {
        slug: row.slug,
        title: row.title,
        body: row.body,
        accessRule: row.accessRule,
        kind: 'attachment' as const,
        pageSlug: row.slug.slice(0, at),
        anchor: row.slug.slice(at + 1),
        attachmentName: attachmentNameOf(row.body),
      }
    })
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
