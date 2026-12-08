/**
 * "What I can reach" - a person's own access overview (spec 11.103, PRM-1070 to PRM-1079).
 *
 * The overview answers one question, for one person: which workspaces am I in, with what role, and
 * which items can I actually read? It is a READ of grants, never a new grant: every count and every
 * row here is computed from the same resolver the item itself uses
 * (`./effective-role.ts`), so the overview cannot become a second, more generous answer. PRM-1077
 * says what happens when the two disagree: the item's own check wins, the overview is the bug.
 *
 * Pure: no database handle, no clock, no environment. The repo in
 * `packages/db/src/repos/access-overview.ts` turns rows into the input shapes here, and the caller
 * passes `nowMs` so an expired grant is ignored at read time.
 *
 * Two facts this file refuses to invent:
 *
 * - A count is a number of ITEMS, computed from grants, never from opens (PRM-1070 rule 4). An
 *   item nobody has opened still counts.
 * - A suspended membership hides the count instead of showing zero (PRM-1070 rule 5, PRM-1079 rule
 *   4): zero would read as "you can reach nothing", which is a different statement.
 */
import { CAPABILITIES, roleCan } from '../workspace/capabilities'
import type { BuiltinRole, CapabilityId } from '../workspace/capabilities'
import { roleOrNull, roleRank } from './effective-role'
import type { GrantEffect, GrantScope, PageGrant, PrincipalKind } from './effective-role'

/** The item list is capped, and the cap is shown before an export (PRM-1071 rule 4, PRM-1073 rule 4). */
export const OVERVIEW_ITEM_CAP = 200

/** How long an admin's read of someone's overview stays in the record (PRM-1076 rule 4). */
export const OVERVIEW_RECORD_RETENTION_DAYS = 365

/** Audit actions this slice writes. Stable strings, never reused (same rule as capability names). */
export const OVERVIEW_AUDIT_ACTIONS = {
  readByAdmin: 'overview.read.by_admin',
  exported: 'overview.exported',
  disagreement: 'overview.disagreement',
} as const

export type WorkspaceKind = 'workspace' | 'page-workspace'

/** A workspace is either open or archived; an archived row stays visible and read only (PRM-1078). */
export type WorkspaceState = 'active' | 'archived'

/** How the person stands in the workspace. `guest` is an outsider with rows, not a member (PRM-812). */
export type MembershipState = 'active' | 'invited' | 'suspended' | 'guest'

export interface OverviewWorkspace {
  id: string
  name: string
  kind: WorkspaceKind
  state: WorkspaceState
  membership: MembershipState
  /** The workspace-level role the resolver starts from, or null when the person holds only grants. */
  role: BuiltinRole | null
}

export interface OverviewPage {
  id: string
  title: string
  /** The folder (parent page) the item sits in, or null at the workspace root. */
  parentId: string | null
  kind: 'doc' | 'database' | 'row' | 'layout' | 'template'
  trashed?: boolean
}

export interface OverviewGrant {
  id: string
  pageId: string
  scope: GrantScope
  principalId: string
  principalKind: PrincipalKind
  role: BuiltinRole
  effect: GrantEffect
  expiresAtMs: number | null
  pageTrashed?: boolean
}

export interface OverviewRow {
  workspaceId: string
  name: string
  kind: WorkspaceKind
  state: WorkspaceState
  membership: MembershipState
  role: BuiltinRole | null
  /** True when the person is an outsider holding rows here (PRM-1070 rule 2). */
  guest: boolean
  suspended: boolean
  archived: boolean
  /** Items the person can read. Null means hidden, never zero, when the membership is suspended. */
  reachableCount: number | null
}

/** A page and the role the person holds on it, after the resolver ran. */
export interface PageRole {
  pageId: string
  title: string
  folderId: string | null
  role: BuiltinRole | null
  /** True when the person holds `content.edit` on this item, so they can change it. */
  manageable: boolean
  /** True when the only way in is a link (PRM-1071 rule 5). Wired; no link storage exists yet. */
  linkOnly: boolean
}

export interface ItemGroup {
  folderId: string | null
  folderTitle: string | null
  items: PageRole[]
}

export interface ItemList {
  groups: ItemGroup[]
  /** Items listed after the filter, before the cap. */
  matched: number
  /** True when the cap cut the list, so the screen says so (PRM-1071 rule 4). */
  truncated: boolean
  cap: number
  manageOnly: boolean
}

const READ: CapabilityId = 'content.read'
const MANAGE: CapabilityId = 'content.edit'

/** Capabilities an archived workspace keeps: the read powers only (PRM-1078 rule 4). */
const ARCHIVED_KEPT: readonly CapabilityId[] = [
  'content.read',
  'members.read',
  'audit.read',
  'billing.view',
]

/**
 * The ancestor chain of a page, nearest first, inside the same workspace. A missing parent or a
 * cycle stops the walk, and the resolver's own depth guard stays the authority on what that means.
 */
export function ancestorIdsOf(
  pageId: string,
  pages: ReadonlyMap<string, OverviewPage>,
  maxDepth = 64,
): string[] {
  const out: string[] = []
  const seen = new Set<string>([pageId])
  let current = pages.get(pageId)?.parentId ?? null
  while (current !== null && out.length <= maxDepth) {
    if (seen.has(current)) break
    const page = pages.get(current)
    if (!page) break
    seen.add(current)
    out.push(current)
    current = page.parentId
  }
  return out
}

/** The role the person holds on one page, through the same resolver the item uses. */
export function roleOnPage(input: {
  pageId: string
  pages: ReadonlyMap<string, OverviewPage>
  grants: readonly OverviewGrant[]
  workspaceRole: BuiltinRole | null
  principalId: string
  groupIds?: readonly string[]
  nowMs: number
}): BuiltinRole | null {
  const ancestorIds = ancestorIdsOf(input.pageId, input.pages)
  const grants: PageGrant[] = input.grants.map((g) => ({
    id: g.id,
    scope: g.scope,
    pageId: g.pageId,
    principalKind: g.principalKind,
    principalId: g.principalId,
    role: g.role,
    effect: g.effect,
    expiresAtMs: g.expiresAtMs,
    pageTrashed: g.pageTrashed,
  }))
  return roleOrNull({
    principalId: input.principalId,
    groupIds: input.groupIds ?? [],
    workspaceRole: input.workspaceRole,
    pageId: input.pageId,
    ancestorIds,
    grants,
    nowMs: input.nowMs,
  })
}

/**
 * Every live page in one workspace with the person's role on it. Unreadable pages are dropped here
 * and nowhere else, so no later step can list an item the person cannot open (PRM-1071 rule 6).
 */
export function pageRoles(input: {
  pages: readonly OverviewPage[]
  grants: readonly OverviewGrant[]
  workspaceRole: BuiltinRole | null
  principalId: string
  groupIds?: readonly string[]
  nowMs: number
  linkOnlyPageIds?: readonly string[]
}): PageRole[] {
  const byId = new Map(input.pages.map((p) => [p.id, p]))
  const linkOnly = new Set(input.linkOnlyPageIds ?? [])
  const out: PageRole[] = []
  for (const page of input.pages) {
    if (page.trashed) continue
    const role = roleOnPage({
      pageId: page.id,
      pages: byId,
      grants: input.grants,
      workspaceRole: input.workspaceRole,
      principalId: input.principalId,
      groupIds: input.groupIds,
      nowMs: input.nowMs,
    })
    if (role === null) continue
    out.push({
      pageId: page.id,
      title: page.title,
      folderId: page.parentId,
      role,
      manageable: roleCan({ baseRole: role }, MANAGE),
      linkOnly: linkOnly.has(page.id),
    })
  }
  return out
}

/**
 * The overview: one row per workspace, with the three facts PRM-1070 rule 1 asks for (name, role,
 * count). A suspended membership keeps its row and hides the count; an archived workspace keeps its
 * count because its items are still readable (PRM-1078 rule 2).
 */
export function buildOverview(input: {
  workspaces: readonly OverviewWorkspace[]
  pagesByWorkspace: ReadonlyMap<string, readonly OverviewPage[]>
  grantsByWorkspace: ReadonlyMap<string, readonly OverviewGrant[]>
  principalId: string
  groupIds?: readonly string[]
  nowMs: number
  linkOnlyPageIds?: readonly string[]
}): OverviewRow[] {
  const rows: OverviewRow[] = []
  for (const ws of input.workspaces) {
    const pages = input.pagesByWorkspace.get(ws.id) ?? []
    const grants = input.grantsByWorkspace.get(ws.id) ?? []
    const suspended = ws.membership === 'suspended'
    const reachable = suspended
      ? null
      : pageRoles({
          pages,
          grants,
          workspaceRole: ws.role,
          principalId: input.principalId,
          groupIds: input.groupIds,
          nowMs: input.nowMs,
          linkOnlyPageIds: input.linkOnlyPageIds,
        }).length
    rows.push({
      workspaceId: ws.id,
      name: ws.name,
      kind: ws.kind,
      state: ws.state,
      membership: ws.membership,
      role: ws.role,
      guest: ws.membership === 'guest',
      suspended,
      archived: ws.state === 'archived',
      reachableCount: reachable,
    })
  }
  // Stable, useful order: open workspaces first, then by name. Never ranked by count (that would
  // make an access overview a leaderboard of who has more).
  return rows.sort((a, b) => {
    if (a.archived !== b.archived) return a.archived ? 1 : -1
    return a.name.localeCompare(b.name)
  })
}

/** Group the person's readable items by folder, with the manage filter and the cap (PRM-1071). */
export function buildItemList(input: {
  roles: readonly PageRole[]
  pages: readonly OverviewPage[]
  manageOnly?: boolean
  cap?: number
}): ItemList {
  const cap = Math.max(1, Math.floor(input.cap ?? OVERVIEW_ITEM_CAP))
  const manageOnly = input.manageOnly === true
  const titles = new Map(input.pages.map((p) => [p.id, p.title]))
  const matched = input.roles
    .filter((r) => (manageOnly ? r.manageable : true))
    .slice()
    .sort((a, b) => {
      const fa = a.folderId ?? ''
      const fb = b.folderId ?? ''
      if (fa !== fb) return fa < fb ? -1 : 1
      return a.title.localeCompare(b.title)
    })
  const truncated = matched.length > cap
  const listed = matched.slice(0, cap)
  const groups: ItemGroup[] = []
  for (const item of listed) {
    const last = groups[groups.length - 1]
    if (last && last.folderId === item.folderId) last.items.push(item)
    else
      groups.push({
        folderId: item.folderId,
        folderTitle: item.folderId === null ? null : (titles.get(item.folderId) ?? null),
        items: [item],
      })
  }
  return { groups, matched: matched.length, truncated, cap, manageOnly }
}

export interface PowersView {
  /** Capabilities the person holds here, in plain words through {@link CAPABILITIES} labels. */
  held: CapabilityId[]
  /** The first power they do not hold, so a gap is one visible line (PRM-1072 rule 2). */
  missing: CapabilityId[]
  /** The two owner-only powers, named as the owner's (PRM-1072 rule 4, PRM-1005). */
  ownerExclusive: CapabilityId[]
  /** True when the workspace is archived and the write powers were dropped (PRM-1078 rule 4). */
  readOnly: boolean
}

/**
 * What a role can do, in the same words the check uses (PRM-1072 rule 1). The list is generated
 * from the capability table, never hand-written, so a power cannot appear here that the server does
 * not enforce; a test asserts the listed set equals `roleCan` over every capability.
 */
export function powersFor(input: { role: BuiltinRole | null; archived?: boolean }): PowersView {
  const role = input.role
  const held: CapabilityId[] = []
  // Only a labelled capability is listed. A capability with no label is one no person is asked to
  // grant (see `CapabilityDef.label`), so listing it showed a raw id on a screen that promises
  // plain words, and `missing` named a power nobody can hand over. The six unlabelled ids stay in
  // the catalog and stay held through `ALL`; they are just not described to a person (#2736).
  for (const cap of CAPABILITIES) {
    if (!('label' in cap)) continue
    const can = role !== null && roleCan({ baseRole: role }, cap.id)
    if (!can) continue
    if (input.archived && !ARCHIVED_KEPT.includes(cap.id)) continue
    held.push(cap.id)
  }
  const missing = CAPABILITIES.filter(
    (cap) => 'label' in cap && !held.includes(cap.id) && !isOwnerExclusive(cap.id),
  ).map((cap) => cap.id)
  return {
    held,
    missing,
    ownerExclusive: CAPABILITIES.filter((cap) => isOwnerExclusive(cap.id)).map((cap) => cap.id),
    readOnly: input.archived === true,
  }
}

function isOwnerExclusive(id: CapabilityId): boolean {
  return id === 'danger.transfer-ownership' || id === 'danger.delete-workspace'
}

/** The plain-words label of a capability, from the one table (PRM-1072 rule 1). */
export function capabilityLabel(id: CapabilityId): string {
  const cap = CAPABILITIES.find((c) => c.id === id)
  // An unlabelled capability has no words to show, so the id is the honest fallback (#2736).
  return cap && 'label' in cap ? cap.label : id
}

export interface OverviewExport {
  csv: string
  /** Workspace rows plus item rows (PRM-1073 rule 1). */
  rowCount: number
  /** True when the item cap cut the export, which the screen says before exporting (rule 4). */
  capped: boolean
  cap: number
}

const EXPORT_COLUMNS = ['kind', 'workspace', 'state', 'role', 'folder', 'item'] as const

function csvCell(raw: string): string {
  const guarded = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded
}

/**
 * The person's own overview as a table: one row per workspace, one row per item, and no other
 * person's name anywhere (PRM-1073 rule 2). The export is the person's own choice, so the caller
 * is always the person; an admin cannot export someone else's (PRM-1075 rule 5).
 */
export function buildExport(input: {
  rows: readonly OverviewRow[]
  itemsByWorkspace: ReadonlyMap<string, readonly PageRole[]>
  pagesByWorkspace: ReadonlyMap<string, readonly OverviewPage[]>
  cap?: number
}): OverviewExport {
  const cap = Math.max(1, Math.floor(input.cap ?? OVERVIEW_ITEM_CAP))
  const lines = [EXPORT_COLUMNS.join(',')]
  let rowCount = 0
  let capped = false
  for (const row of input.rows) {
    lines.push(['workspace', row.name, row.state, row.role ?? '', '', ''].map(csvCell).join(','))
    rowCount += 1
    if (row.suspended) continue
    const titles = new Map(
      (input.pagesByWorkspace.get(row.workspaceId) ?? []).map((p) => [p.id, p.title]),
    )
    const items = (input.itemsByWorkspace.get(row.workspaceId) ?? []).slice(0, cap)
    if ((input.itemsByWorkspace.get(row.workspaceId) ?? []).length > cap) capped = true
    for (const item of items) {
      lines.push(
        [
          'item',
          row.name,
          row.state,
          item.role ?? '',
          item.folderId === null ? '' : (titles.get(item.folderId) ?? ''),
          item.title,
        ]
          .map(csvCell)
          .join(','),
      )
      rowCount += 1
    }
  }
  return { csv: `\uFEFF${lines.join('\r\n')}\r\n`, rowCount, capped, cap }
}

export interface EmptyOverview {
  kind: 'empty'
  /** The workspace where they last had access, when the caller knows it (PRM-1074 rule 1). */
  lastWorkspaceName: string | null
  removedByName: string | null
  /** The path that asks for access again (rule 2). */
  requestPath: string
  /** An empty overview is a real state, not an error: no error styling (rule 6). */
  tone: 'neutral'
}

export function emptyOverview(input: {
  lastWorkspaceName?: string | null
  removedByName?: string | null
  requestPath?: string
}): EmptyOverview {
  return {
    kind: 'empty',
    lastWorkspaceName: input.lastWorkspaceName ?? null,
    removedByName: input.removedByName ?? null,
    requestPath: input.requestPath ?? '/settings?tab=access',
    tone: 'neutral',
  }
}

export interface AdminReadDecision {
  ok: boolean
  reason?: 'no_capability' | 'same_person'
  /** Written before the view renders (PRM-1075 rule 4). */
  auditAction: typeof OVERVIEW_AUDIT_ACTIONS.readByAdmin
  record?: OverviewReadRecord
  /** An admin cannot export someone else's overview (PRM-1075 rule 5). */
  exportAllowed: false
  notify?: OverviewReadNotice
}

export interface OverviewReadRecord {
  adminId: string
  memberId: string
  at: string
}

export interface OverviewReadNotice {
  adminName: string
  at: string
  /** One line per read, not per load: the caller drops a repeat inside the same minute. */
  dedupeKey: string
}

/**
 * An admin reading a person's overview. Needs the member management grant (rule 1), writes the
 * record before the view renders (rule 4), and tells the person once (rule 2). The person can read
 * the record about themselves (rule 6, PRM-1076 rule 2).
 */
export function adminOverviewRead(input: {
  adminId: string
  adminName: string
  adminCapabilities: readonly string[]
  memberId: string
  at: string
}): AdminReadDecision {
  if (input.adminId === input.memberId) {
    return {
      ok: false,
      reason: 'same_person',
      auditAction: OVERVIEW_AUDIT_ACTIONS.readByAdmin,
      exportAllowed: false,
    }
  }
  const can =
    input.adminCapabilities.includes('members.role') ||
    input.adminCapabilities.includes('members.remove') ||
    input.adminCapabilities.includes('members.invite')
  if (!can) {
    return {
      ok: false,
      reason: 'no_capability',
      auditAction: OVERVIEW_AUDIT_ACTIONS.readByAdmin,
      exportAllowed: false,
    }
  }
  const minute = input.at.slice(0, 16)
  return {
    ok: true,
    auditAction: OVERVIEW_AUDIT_ACTIONS.readByAdmin,
    record: { adminId: input.adminId, memberId: input.memberId, at: input.at },
    exportAllowed: false,
    notify: {
      adminName: input.adminName,
      at: input.at,
      dedupeKey: `${input.adminId}:${input.memberId}:${minute}`,
    },
  }
}

/** Who may read a record row: the person, the admin who read it, and the workspace's admins. */
export function canReadReadRecord(
  record: OverviewReadRecord,
  viewer: { memberId: string | null; canReadAll: boolean },
): boolean {
  if (viewer.canReadAll) return true
  if (viewer.memberId === null) return false
  return viewer.memberId === record.memberId || viewer.memberId === record.adminId
}

/** The record holds who, whom and when, and no item names (PRM-1076 rule 1). */
export function readRecordRows(records: readonly OverviewReadRecord[]): OverviewReadRecord[] {
  return records.map((r) => ({ adminId: r.adminId, memberId: r.memberId, at: r.at }))
}

export interface OverviewDisagreement {
  /** The item's own check wins, always (PRM-1077 rule 1). */
  itemWins: true
  pageId: string
  principalId: string
  /** The defect record holds ids and no item content (rule 5). */
  defect: { pageId: string; principalId: string }
  auditAction: typeof OVERVIEW_AUDIT_ACTIONS.disagreement
}

/**
 * When the overview and the item disagree, the item's answer is the answer and the overview is
 * reported as a defect. There is deliberately no refresh button (rule 6): a refresh on a permission
 * is a false comfort, and the count recomputes on the next load anyway (rule 4).
 */
export function disagreement(input: {
  pageId: string
  principalId: string
  overviewRole: BuiltinRole | null
  itemRole: BuiltinRole | null
}): OverviewDisagreement | null {
  if (roleRank(input.overviewRole ?? '') === roleRank(input.itemRole ?? '')) return null
  return {
    itemWins: true,
    pageId: input.pageId,
    principalId: input.principalId,
    defect: { pageId: input.pageId, principalId: input.principalId },
    auditAction: OVERVIEW_AUDIT_ACTIONS.disagreement,
  }
}

/** There is no refresh control on this screen, by design (PRM-1077 rule 6). */
export const OVERVIEW_OFFERS_REFRESH = false

/**
 * The limits, one sentence each so the list survives translation in order (PRM-1079, and the
 * "Arabic and RTL" note: each limit is its own sentence). The text lives in the i18n lane
 * `l5-access-overview`; this table is the one place the list is defined.
 */
export const OVERVIEW_LIMIT_KEYS = [
  'access.overview.limit.link',
  'access.overview.limit.audience',
  'access.overview.limit.check',
  'access.overview.limit.suspended',
  'access.overview.limit.export',
  'access.overview.limit.activity',
  'access.overview.limit.security',
] as const

export type OverviewLimitKey = (typeof OVERVIEW_LIMIT_KEYS)[number]

/** The role a row is shown with: a guest with no role is still a guest row, never "no access". */
export function rowRoleLabel(row: OverviewRow): BuiltinRole | 'guest' | 'suspended' | 'none' {
  if (row.suspended) return 'suspended'
  if (row.role !== null) return row.role
  return row.guest ? 'guest' : 'none'
}
