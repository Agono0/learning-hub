/**
 * Page permission settings (spec 04 PGS-321, PGS-322): inheritance and the link row. The rules
 * live in `@learning-hub/core/pages/share-inheritance` and `link-access`; this file stores them.
 */
import { eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../index'
import { pagePermissionSettings } from '../schema'

export interface PagePermissionRecord {
  pageId: string
  inheritPermissions: boolean
  linkState: 'off' | 'workspace' | 'anyone'
  linkLevel: 'view' | 'comment'
  linkAddress: string | null
  updatedAt: number
}

const toRecord = (row: typeof pagePermissionSettings.$inferSelect): PagePermissionRecord => ({
  pageId: row.pageId,
  inheritPermissions: row.inheritPermissions,
  linkState: row.linkState,
  linkLevel: row.linkLevel,
  linkAddress: row.linkAddress,
  updatedAt: row.updatedAt,
})

/** Settings for a page, with the defaults when the row does not exist yet. */
export function getPagePermissionSettings(
  pageId: string,
  opts: { db?: LearningHubDB } = {},
): PagePermissionRecord {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(pagePermissionSettings)
    .where(eq(pagePermissionSettings.pageId, pageId))
    .all()[0]
  if (row) return toRecord(row)
  return {
    pageId,
    inheritPermissions: true,
    linkState: 'off',
    linkLevel: 'view',
    linkAddress: null,
    updatedAt: 0,
  }
}

function upsert(
  pageId: string,
  patch: Partial<Omit<PagePermissionRecord, 'pageId'>>,
  opts: { db?: LearningHubDB; now?: number },
): PagePermissionRecord {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const current = getPagePermissionSettings(pageId, { db })
  const next = { ...current, ...patch, pageId, updatedAt: now }
  db.insert(pagePermissionSettings)
    .values({
      pageId,
      inheritPermissions: next.inheritPermissions,
      linkState: next.linkState,
      linkLevel: next.linkLevel,
      linkAddress: next.linkAddress,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: pagePermissionSettings.pageId,
      set: {
        inheritPermissions: next.inheritPermissions,
        linkState: next.linkState,
        linkLevel: next.linkLevel,
        linkAddress: next.linkAddress,
        updatedAt: now,
      },
    })
    .run()
  return next
}

/** Break inheritance: the page stops following its parent. */
export function setPageInheritance(
  input: { pageId: string; inherit: boolean },
  opts: { db?: LearningHubDB; now?: number } = {},
): PagePermissionRecord {
  return upsert(input.pageId, { inheritPermissions: input.inherit }, opts)
}

/** The link row: state and level, with a fresh address the first time a link is turned on. */
export function setPageLinkAccess(
  input: {
    pageId: string
    state: 'off' | 'workspace' | 'anyone'
    level: 'view' | 'comment'
    address?: string | null
  },
  opts: { db?: LearningHubDB; now?: number } = {},
): PagePermissionRecord {
  const current = getPagePermissionSettings(input.pageId, opts)
  const address =
    input.state === 'off' ? current.linkAddress : (input.address ?? current.linkAddress)
  return upsert(
    input.pageId,
    { linkState: input.state, linkLevel: input.level, linkAddress: address },
    opts,
  )
}

/** Revoking makes a new address, so the old link stops working. */
export function rotatePageLink(
  input: { pageId: string; address: string },
  opts: { db?: LearningHubDB; now?: number } = {},
): PagePermissionRecord {
  return upsert(input.pageId, { linkAddress: input.address }, opts)
}
