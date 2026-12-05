/**
 * Page permission settings (spec 04 PGS-321, PGS-322): inheritance and the link row. The rules
 * live in `@learning-hub/core/pages/share-inheritance` and `link-access`; this file stores them.
 */
import { grantRoleForLevel, type GrantRole } from '@learning-hub/core/access/grant-role'
import { decideInheritedGrant, PageGrantRefused } from '@learning-hub/core/access/inheritance'
import { and, asc, desc, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { getOwnerActorId } from './owner-auth'
import {
  pageGrantChanges,
  pagePermissionSettings,
  pageShareGrants,
  workspacePages,
  type PageGrantChangeRow,
} from '../schema'
import { inheritedRoleFor } from './page-access'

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

export interface PageGrantRecord {
  pageId: string
  principalId: string
  level: 'full' | 'edit' | 'comment' | 'view'
  /** The role this row gives. Derived from `level` on rows written before migration 504. */
  role: GrantRole
  scope: 'page' | 'tree'
  effect: 'allow' | 'deny'
  principalKind: 'user' | 'group'
  /** Epoch ms when a temporary grant ends; null on a permanent one (spec 09 COL-1170). */
  expiresAt: number | null
  createdAt: number
}

const toGrant = (row: typeof pageShareGrants.$inferSelect): PageGrantRecord => ({
  pageId: row.pageId,
  principalId: row.principalId,
  level: row.level,
  role: row.role ?? grantRoleForLevel(row.level),
  scope: row.scope,
  effect: row.effect,
  principalKind: row.principalKind,
  expiresAt: row.expiresAt ?? null,
  createdAt: row.createdAt,
})

/** Direct rows of a page, oldest first so the dialog keeps a stable order. */
export function listPageGrants(
  pageId: string,
  opts: { db?: LearningHubDB } = {},
): PageGrantRecord[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(pageShareGrants)
    .where(eq(pageShareGrants.pageId, pageId))
    .orderBy(asc(pageShareGrants.createdAt))
    .all()
    .map(toGrant)
}

/** One person's direct level, or null when they only reach the page another way. */
export function getPageGrant(
  input: { pageId: string; principalId: string },
  opts: { db?: LearningHubDB } = {},
): PageGrantRecord | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(pageShareGrants)
    .where(
      and(
        eq(pageShareGrants.pageId, input.pageId),
        eq(pageShareGrants.principalId, input.principalId),
      ),
    )
    .all()[0]
  return row ? toGrant(row) : null
}

/** Adding someone or changing their level is one upsert; the row keeps its first createdAt. */
export function setPageGrant(
  input: {
    pageId: string
    principalId: string
    level: PageGrantRecord['level']
    /** Defaults to the role `level` names, so a dialog write and a resolver read agree. */
    role?: PageGrantRecord['role']
    scope?: PageGrantRecord['scope']
    effect?: PageGrantRecord['effect']
    principalKind?: PageGrantRecord['principalKind']
    expiresAt?: number | null
  },
  opts: { db?: LearningHubDB; now?: number } = {},
): PageGrantRecord {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  // A deny row that names the install owner would lock them out of a page in their own install, so
  // it is never stored. The read path ignores such a row anyway (page-access); this is the half
  // that tells whoever tried.
  if ((input.effect ?? 'allow') === 'deny' && input.principalId === getOwnerActorId({ db }))
    throw new Error('The install owner cannot be denied a page')
  const row = {
    pageId: input.pageId,
    principalId: input.principalId,
    level: input.level,
    role: input.role ?? grantRoleForLevel(input.level),
    scope: input.scope ?? 'page',
    effect: input.effect ?? 'allow',
    principalKind: input.principalKind ?? 'user',
    expiresAt: input.expiresAt ?? null,
  }
  // PRM-084: a page may narrow within what the page above gives and may not widen past it. The
  // ceiling is what THIS principal inherits from above, so sharing a page with someone new whose
  // parent is shared with nobody is allowed. Enforced here, at the one write, so every caller -
  // the dialog, an access request, a future route - gets the same answer.
  const page = db
    .select({ workspaceId: workspacePages.workspaceId })
    .from(workspacePages)
    .where(eq(workspacePages.id, input.pageId))
    .get()
  if (page) {
    const inherited = inheritedRoleFor(
      {
        pageId: input.pageId,
        workspaceId: page.workspaceId,
        principalId: input.principalId,
        nowMs: now,
      },
      { db },
    )
    const decision = decideInheritedGrant({
      inheritedRole: inherited.role,
      inheritedDenied: inherited.denied,
      requestedRole: row.role,
      requestedEffect: row.effect,
      requestedScope: row.scope,
    })
    if (!decision.ok)
      throw new PageGrantRefused(decision.code, decision.parentRole, inherited.parentPageId)
  }
  db.insert(pageShareGrants)
    .values({ ...row, createdAt: now })
    .onConflictDoUpdate({
      target: [pageShareGrants.pageId, pageShareGrants.principalId],
      set: {
        level: row.level,
        role: row.role,
        scope: row.scope,
        effect: row.effect,
        principalKind: row.principalKind,
        expiresAt: row.expiresAt,
      },
    })
    .run()
  const saved = getPageGrant(input, { db })
  if (!saved) throw new Error('grant upsert returned no row')
  return saved
}

export function removePageGrant(
  input: { pageId: string; principalId: string },
  opts: { db?: LearningHubDB } = {},
): boolean {
  const db = opts.db ?? getDb()
  const result = db
    .delete(pageShareGrants)
    .where(
      and(
        eq(pageShareGrants.pageId, input.pageId),
        eq(pageShareGrants.principalId, input.principalId),
      ),
    )
    .run()
  return result.changes > 0
}

/** The grants on a page that still give access at one instant. */
export function listActivePageGrants(
  pageId: string,
  nowMs: number,
  opts: { db?: LearningHubDB } = {},
): PageGrantRecord[] {
  return listPageGrants(pageId, opts).filter(
    (grant) => grant.expiresAt === null || grant.expiresAt > nowMs,
  )
}

/** How many grants a person holds across a workspace, counting only the ones still live. */
export function countActiveGrantsForPrincipal(
  input: { workspaceId: string; principalId: string; nowMs: number },
  opts: { db?: LearningHubDB } = {},
): number {
  const db = opts.db ?? getDb()
  const rows = db
    .select({ pageId: pageShareGrants.pageId, expiresAt: pageShareGrants.expiresAt })
    .from(pageShareGrants)
    .innerJoin(workspacePages, eq(workspacePages.id, pageShareGrants.pageId))
    .where(
      and(
        eq(pageShareGrants.principalId, input.principalId),
        eq(workspacePages.workspaceId, input.workspaceId),
      ),
    )
    .all()
  return rows.filter((row) => row.expiresAt === null || row.expiresAt > input.nowMs).length
}

/** Extend or end a grant, keeping the old and the new end for the log. */
export function changePageGrant(
  input: {
    pageId: string
    principalId: string
    actorId: string
    kind: 'extended' | 'ended'
    newEndMs: number | null
    nowMs: number
  },
  opts: { db?: LearningHubDB } = {},
): { grant: PageGrantRecord; change: PageGrantChangeRow } {
  const db = opts.db ?? getDb()
  const current = getPageGrant({ pageId: input.pageId, principalId: input.principalId }, { db })
  if (!current) throw new Error('grant not found')
  db.update(pageShareGrants)
    .set({ expiresAt: input.newEndMs })
    .where(
      and(
        eq(pageShareGrants.pageId, input.pageId),
        eq(pageShareGrants.principalId, input.principalId),
      ),
    )
    .run()
  const change: PageGrantChangeRow = {
    id: `grantchange-${input.pageId}-${input.principalId}-${input.nowMs}`,
    pageId: input.pageId,
    principalId: input.principalId,
    actorId: input.actorId,
    kind: input.kind,
    oldEnd: current.expiresAt,
    newEnd: input.newEndMs,
    at: input.nowMs,
  }
  db.insert(pageGrantChanges).values(change).run()
  const saved = getPageGrant({ pageId: input.pageId, principalId: input.principalId }, { db })
  if (!saved) throw new Error('grant update returned no row')
  return { grant: saved, change }
}

/** The extension and early-end history of a page, newest first. */
export function listPageGrantChanges(
  pageId: string,
  opts: { db?: LearningHubDB } = {},
): PageGrantChangeRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(pageGrantChanges)
    .where(eq(pageGrantChanges.pageId, pageId))
    .orderBy(desc(pageGrantChanges.at))
    .all()
}
