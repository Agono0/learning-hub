/**
 * Page slugs and their redirects (spec 04 PGS-364 to PGS-366).
 *
 * A page has at most one live slug. Setting a new slug retires the old one instead of deleting it,
 * so a link shared before the rename still resolves to the same page, and the resolver says whether
 * the slug it matched is the live one or a redirect.
 */
import { and, asc, eq, isNull } from 'drizzle-orm'
import { allocateSlug } from '@learning-hub/core/pages/slug'
import { getDb, type LearningHubDB } from '../client'
import { pageSlugs, workspacePages } from '../schema'

export interface StoredSlug {
  slug: string
  createdAt: number
  retiredAt: number | null
}

function rowsOf(db: LearningHubDB, pageId: string) {
  return db
    .select()
    .from(pageSlugs)
    .where(eq(pageSlugs.pageId, pageId))
    .orderBy(asc(pageSlugs.createdAt))
    .all()
}

/** Every slug of the page, the live one and the redirects, oldest first. */
export function listStoredPageSlugs(pageId: string, db: LearningHubDB = getDb()): StoredSlug[] {
  return rowsOf(db, pageId).map((r) => ({
    slug: r.slug,
    createdAt: r.createdAt,
    retiredAt: r.retiredAt,
  }))
}

/**
 * Give the page a slug. Without a wanted slug the title decides one. The page's live slug is
 * retired in the same transaction, and slugs already used in the workspace are never handed out.
 */
export function setStoredPageSlug(
  pageId: string,
  workspaceId: string,
  wanted: string | null,
  db: LearningHubDB = getDb(),
): { slug: string; retired: string | null } {
  const page = db
    .select()
    .from(workspacePages)
    .where(and(eq(workspacePages.id, pageId), eq(workspacePages.workspaceId, workspaceId)))
    .get()
  if (!page) throw new Error('page not found in this workspace')
  const used = db
    .select()
    .from(pageSlugs)
    .where(eq(pageSlugs.workspaceId, workspaceId))
    .all()
    .map((r) => r.slug)
  const wantedClean = wanted
    ?.trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-|-$/g, '')
  const slug = wantedClean ? allocateSlug(wantedClean, used) : allocateSlug(page.title, used)
  if (slug === null) throw new Error('this title cannot have a slug')
  const current = rowsOf(db, pageId).find((r) => r.retiredAt === null) ?? null
  const now = Date.now()
  if (current && current.slug !== slug)
    db.update(pageSlugs).set({ retiredAt: now }).where(eq(pageSlugs.id, current.id)).run()
  db.insert(pageSlugs)
    .values({
      id: `${pageId}-${slug}`,
      workspaceId,
      pageId,
      slug,
      createdAt: now,
      retiredAt: null,
    })
    .run()
  return { slug, retired: current && current.slug !== slug ? current.slug : null }
}

/** Which page a slug lands on, and whether the slug is the live one or a redirect. */
export function resolveStoredPageSlug(
  workspaceId: string,
  slug: string,
  db: LearningHubDB = getDb(),
): { pageId: string; redirect: boolean } | null {
  const row = db
    .select()
    .from(pageSlugs)
    .where(and(eq(pageSlugs.workspaceId, workspaceId), eq(pageSlugs.slug, slug)))
    .get()
  if (!row) return null
  return { pageId: row.pageId, redirect: row.retiredAt !== null }
}

/** The live slug of a page, or null when it has none. */
export function liveStoredPageSlug(pageId: string, db: LearningHubDB = getDb()): string | null {
  const row = db
    .select()
    .from(pageSlugs)
    .where(and(eq(pageSlugs.pageId, pageId), isNull(pageSlugs.retiredAt)))
    .get()
  return row?.slug ?? null
}

/** The slug a title would get, without writing it, so the UI can show it first. */
export function previewStoredPageSlug(
  pageId: string,
  workspaceId: string,
  title: string,
  db: LearningHubDB = getDb(),
): string | null {
  const used = db
    .select()
    .from(pageSlugs)
    .where(eq(pageSlugs.workspaceId, workspaceId))
    .all()
    .map((r) => r.slug)
  return allocateSlug(title, used)
}
