/**
 * Inheritance display and break (spec PGS-321).
 *
 * A page inherits access from its parent. The dialog says Inherited from and
 * names the parent page or space. Breaking inheritance copies the current
 * effective permissions as direct rows and stops following the parent; after
 * that the dialog says the parent no longer reaches this page. Restoring
 * inheritance removes the direct rows the parent already grants, keeps the extra
 * ones, and confirms the count first. A broken page carries a small badge in the
 * tree, only a person with full access may break or restore, a child of a broken
 * page inherits from the broken page, and both moves are logged.
 */
import { levelRank, type ShareLevel, type ShareRow } from './share-levels'

export type InheritanceAuditKind = 'page.permissions.broken' | 'page.permissions.restored'

export interface InheritanceAudit {
  kind: InheritanceAuditKind
  pageId: string
  actorId: string
  at: number
  changedRows: number
}

/** The parent a row inherits from, or null for a direct row. */
export function inheritedFrom(
  row: ShareRow,
): { kind: 'page' | 'space'; id: string; title: string } | null {
  return row.source.kind === 'inherited' ? row.source.from : null
}

/** Only full access may break or restore inheritance. */
export function canManageInheritance(input: { level: ShareLevel | null }): boolean {
  return input.level === 'full'
}

/**
 * The caller's level on one page, derived rather than claimed: the owner holds full access, and
 * anyone else holds the level of their own direct grant, or nothing when they have none. A route
 * that passes a literal to `canManageInheritance` cannot be refused, so the level has to come from
 * the rows the page actually has.
 */
export function levelOnPage(input: {
  isOwner: boolean
  actorId: string
  grants: readonly { principalId: string; level: ShareLevel }[]
}): ShareLevel | null {
  if (input.isOwner) return 'full'
  const own = input.grants.find((grant) => grant.principalId === input.actorId)
  return own?.level ?? null
}

export type BreakResult =
  | { ok: true; rows: ShareRow[]; audit: InheritanceAudit }
  | { ok: false; key: 'share.inheritance.forbidden' | 'share.inheritance.already-broken' }

/** Break: every inherited row becomes a direct row with the level it already had. */
export function breakInheritance(input: {
  pageId: string
  rows: readonly ShareRow[]
  actorId: string
  at: number
  level: ShareLevel | null
}): BreakResult {
  if (!canManageInheritance({ level: input.level })) {
    return { ok: false, key: 'share.inheritance.forbidden' }
  }
  const inherited = input.rows.filter((row) => row.source.kind === 'inherited')
  if (inherited.length === 0) return { ok: false, key: 'share.inheritance.already-broken' }
  const rows = input.rows.map((row) =>
    row.source.kind === 'inherited' ? { ...row, source: { kind: 'direct' as const } } : row,
  )
  return {
    ok: true,
    rows,
    audit: {
      kind: 'page.permissions.broken',
      pageId: input.pageId,
      actorId: input.actorId,
      at: input.at,
      changedRows: inherited.length,
    },
  }
}

export interface RestoreConfirm {
  count: number
  key: 'share.inheritance.restore.confirm'
  params: { count: number }
}

export type RestoreResult =
  | { needsConfirm: true; confirm: RestoreConfirm }
  | {
      ok: true
      rows: ShareRow[]
      removed: number
      kept: number
      audit: InheritanceAudit
    }
  | { ok: false; key: 'share.inheritance.forbidden' }

/**
 * Restore: a direct row the parent already grants at the same or a wider level
 * goes away, and every other direct row stays. The count is confirmed first.
 */
export function restoreInheritance(input: {
  pageId: string
  rows: readonly ShareRow[]
  parentRows: readonly ShareRow[]
  actorId: string
  at: number
  level: ShareLevel | null
  confirmed: boolean
}): RestoreResult {
  if (!canManageInheritance({ level: input.level })) {
    return { ok: false, key: 'share.inheritance.forbidden' }
  }
  const parentLevels = new Map<string, ShareLevel>()
  for (const row of input.parentRows) {
    const current = parentLevels.get(row.id)
    if (!current || levelRank(row.level) > levelRank(current)) parentLevels.set(row.id, row.level)
  }
  const removable = new Set<string>()
  for (const row of input.rows) {
    if (row.isOwner || row.source.kind !== 'direct') continue
    const parentLevel = parentLevels.get(row.id)
    if (parentLevel && levelRank(parentLevel) >= levelRank(row.level)) removable.add(row.id)
  }
  if (!input.confirmed) {
    return {
      needsConfirm: true,
      confirm: {
        count: removable.size,
        key: 'share.inheritance.restore.confirm',
        params: { count: removable.size },
      },
    }
  }
  const rows = input.rows.filter((row) => !removable.has(row.id))
  return {
    ok: true,
    rows,
    removed: removable.size,
    kept: input.rows.length - removable.size,
    audit: {
      kind: 'page.permissions.restored',
      pageId: input.pageId,
      actorId: input.actorId,
      at: input.at,
      changedRows: removable.size,
    },
  }
}

/** The tree shows a badge on a page that stopped following its parent. */
export function brokenBadge(page: { inheritsPermissions: boolean }): boolean {
  return !page.inheritsPermissions
}

/** One line in the dialog saying the parent no longer reaches this page. */
export function brokenLine(broken: boolean): { key: 'share.inheritance.broken-line' } | null {
  return broken ? { key: 'share.inheritance.broken-line' } : null
}
