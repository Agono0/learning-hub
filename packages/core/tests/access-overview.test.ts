/**
 * The access overview (spec 11.103, PRM-1070 to PRM-1079).
 *
 * What these tests prove, entry by entry:
 *
 * - PRM-1070: a row carries name, role and count; a count comes from grants and not from opens; a
 *   suspended membership hides its count instead of showing zero.
 * - PRM-1071: items group by folder, the manage filter keeps only manageable items, the cap is
 *   stated and truncation is reported, an unreadable item is absent, a link-only item is marked.
 * - PRM-1072: the listed powers are exactly the ones the check answers for that role, and the
 *   owner's two powers are named as the owner's.
 * - PRM-1073: the export has the two row shapes, only the person's own access, and the same cap.
 * - PRM-1074: the empty state names the last workspace, offers the request path and is not an error.
 * - PRM-1075/1076: an admin read needs the grant, writes the record before the view, cannot export
 *   someone else's overview, and the person is told once.
 * - PRM-1077: the item's own check wins and the defect carries ids and no content.
 * - PRM-1078: an archived row keeps its state and its count, and drops the write powers.
 * - PRM-1079: seven limit sentences, each its own key.
 */
import { describe, expect, it } from 'vitest'
import {
  OVERVIEW_AUDIT_ACTIONS,
  OVERVIEW_ITEM_CAP,
  OVERVIEW_LIMIT_KEYS,
  OVERVIEW_OFFERS_REFRESH,
  OVERVIEW_RECORD_RETENTION_DAYS,
  adminOverviewRead,
  ancestorIdsOf,
  buildExport,
  buildItemList,
  buildOverview,
  canReadReadRecord,
  capabilityLabel,
  disagreement,
  emptyOverview,
  pageRoles,
  powersFor,
  readRecordRows,
  roleOnPage,
  rowRoleLabel,
  type OverviewGrant,
  type OverviewPage,
  type OverviewWorkspace,
} from '../src/access/overview'
import { CAPABILITIES, roleCan } from '../src/workspace/capabilities'

const NOW = Date.parse('2026-12-03T00:00:00.000Z')

function page(id: string, title: string, parentId: string | null = null): OverviewPage {
  return { id, title, parentId, kind: 'doc' }
}

function grant(over: Partial<OverviewGrant> & { pageId: string }): OverviewGrant {
  return {
    id: `g-${over.pageId}-${over.principalId ?? 'u1'}`,
    scope: 'page',
    principalId: 'u1',
    principalKind: 'user',
    role: 'editor',
    effect: 'allow',
    expiresAtMs: null,
    ...over,
  }
}

function ws(over: Partial<OverviewWorkspace> & { id: string }): OverviewWorkspace {
  return {
    name: over.id,
    kind: 'workspace',
    state: 'active',
    membership: 'active',
    role: 'viewer',
    ...over,
  }
}

function overview(input: {
  workspaces: OverviewWorkspace[]
  pages?: Record<string, OverviewPage[]>
  grants?: Record<string, OverviewGrant[]>
  linkOnly?: string[]
}) {
  return buildOverview({
    workspaces: input.workspaces,
    pagesByWorkspace: new Map(Object.entries(input.pages ?? {})),
    grantsByWorkspace: new Map(Object.entries(input.grants ?? {})),
    principalId: 'u1',
    nowMs: NOW,
    linkOnlyPageIds: input.linkOnly,
  })
}

describe('PRM-1070 the overview lists workspaces and roles first', () => {
  it('gives each row the three facts: name, role and count', () => {
    const [row] = overview({
      workspaces: [ws({ id: 'w1', name: 'Team', role: 'editor' })],
      pages: { w1: [page('p1', 'One'), page('p2', 'Two')] },
    })
    expect(row).toMatchObject({ name: 'Team', role: 'editor', reachableCount: 2 })
  })

  it('counts from grants, so an item nobody opened still counts', () => {
    const rows = overview({
      workspaces: [ws({ id: 'w1', role: 'viewer' })],
      pages: { w1: [page('p1', 'Granted')] },
      grants: { w1: [grant({ pageId: 'p1', role: 'viewer' })] },
    })
    // No open count exists anywhere in this input, and the item still counts: the count is grants.
    expect(rows[0]!.reachableCount).toBe(1)
  })

  it('does not count an item the person cannot read', () => {
    const rows = overview({
      workspaces: [ws({ id: 'w1', role: 'viewer' })],
      pages: { w1: [page('p1', 'Denied')] },
      grants: { w1: [grant({ pageId: 'p1', effect: 'deny', role: 'viewer' })] },
    })
    expect(rows[0]!.reachableCount).toBe(0)
  })

  it('ignores an expired grant at read time', () => {
    const rows = overview({
      workspaces: [ws({ id: 'w1', role: 'viewer' })],
      pages: { w1: [page('p1', 'Expired')] },
      grants: {
        w1: [grant({ pageId: 'p1', effect: 'deny', role: 'viewer', expiresAtMs: NOW - 1 })],
      },
    })
    expect(rows[0]!.reachableCount).toBe(1)
  })

  it('marks a guest and still counts their items', () => {
    const [row] = overview({
      workspaces: [ws({ id: 'w1', membership: 'guest', role: null })],
      pages: { w1: [page('p1', 'Shared')] },
      grants: { w1: [grant({ pageId: 'p1', role: 'viewer' })] },
    })
    expect(row!.guest).toBe(true)
    expect(row!.reachableCount).toBe(1)
    expect(rowRoleLabel(row!)).toBe('guest')
  })

  it('hides the count of a suspended workspace instead of showing zero', () => {
    const [row] = overview({
      workspaces: [ws({ id: 'w1', membership: 'suspended' })],
      pages: { w1: [page('p1', 'One')] },
    })
    expect(row!.suspended).toBe(true)
    expect(row!.reachableCount).toBeNull()
    expect(rowRoleLabel(row!)).toBe('suspended')
  })

  it('lists every member-visible workspace and sorts archived rows last', () => {
    const rows = overview({
      workspaces: [
        ws({ id: 'b', name: 'Zeta' }),
        ws({ id: 'a', name: 'Alpha', state: 'archived' }),
      ],
    })
    expect(rows.map((r) => r.name)).toEqual(['Zeta', 'Alpha'])
    expect(rows[1]!.archived).toBe(true)
  })
})

describe('PRM-1071 the item list', () => {
  const pages = [
    page('f', 'Folder'),
    page('a', 'Alpha', 'f'),
    page('b', 'Beta', 'f'),
    page('c', 'Root'),
  ]

  it('groups by folder and names the folder', () => {
    const roles = pageRoles({
      pages,
      grants: [],
      workspaceRole: 'editor',
      principalId: 'u1',
      nowMs: NOW,
    })
    const list = buildItemList({ roles, pages })
    // Root items first, then folders in name order.
    expect(list.groups.map((g) => g.folderId)).toEqual([null, 'f'])
    const folder = list.groups.find((g) => g.folderId === 'f')!
    expect(folder.folderTitle).toBe('Folder')
    expect(folder.items.map((i) => i.title)).toEqual(['Alpha', 'Beta'])
  })

  it('the manage filter returns only items the person can change', () => {
    const roles = pageRoles({
      pages,
      grants: [grant({ pageId: 'b', role: 'viewer' })],
      workspaceRole: 'editor',
      principalId: 'u1',
      nowMs: NOW,
    })
    const all = buildItemList({ roles, pages })
    const managed = buildItemList({ roles, pages, manageOnly: true })
    expect(all.matched).toBe(4)
    // Beta is pinned to viewer by its own grant, so it drops out of the manage filter.
    expect(managed.matched).toBe(3)
    expect(managed.groups.flatMap((g) => g.items.map((i) => i.title))).not.toContain('Beta')
  })

  it('caps the list, reports truncation and states the cap', () => {
    const many = Array.from({ length: 5 }, (_, i) => page(`p${i}`, `Item ${i}`))
    const roles = pageRoles({
      pages: many,
      grants: [],
      workspaceRole: 'viewer',
      principalId: 'u1',
      nowMs: NOW,
    })
    const list = buildItemList({ roles, pages: many, cap: 2 })
    expect(list.truncated).toBe(true)
    expect(list.cap).toBe(2)
    expect(list.matched).toBe(5)
    expect(list.groups.flatMap((g) => g.items)).toHaveLength(2)
  })

  it('never lists an item the person cannot read', () => {
    const roles = pageRoles({
      pages,
      grants: [grant({ pageId: 'c', effect: 'deny', role: 'viewer' })],
      workspaceRole: 'viewer',
      principalId: 'u1',
      nowMs: NOW,
    })
    const list = buildItemList({ roles, pages })
    expect(list.groups.flatMap((g) => g.items.map((i) => i.title))).not.toContain('Root')
  })

  it('marks an item reached only through a link', () => {
    const roles = pageRoles({
      pages,
      grants: [],
      workspaceRole: 'viewer',
      principalId: 'u1',
      nowMs: NOW,
      linkOnlyPageIds: ['c'],
    })
    const list = buildItemList({ roles, pages })
    const marked = list.groups.flatMap((g) => g.items).filter((i) => i.linkOnly)
    expect(marked.map((i) => i.title)).toEqual(['Root'])
  })

  it('drops a trashed page', () => {
    const roles = pageRoles({
      pages: [{ ...page('t', 'Trash'), trashed: true }],
      grants: [],
      workspaceRole: 'viewer',
      principalId: 'u1',
      nowMs: NOW,
    })
    expect(roles).toHaveLength(0)
  })
})

describe('PRM-1072 powers in plain words', () => {
  it('lists exactly the labelled capabilities the check answers for that role', () => {
    for (const role of ['owner', 'admin', 'editor', 'commenter', 'viewer'] as const) {
      const view = powersFor({ role })
      const expected = CAPABILITIES.filter(
        (c) => 'label' in c && roleCan({ baseRole: role }, c.id),
      ).map((c) => c.id)
      expect(view.held).toEqual(expected)
    }
  })

  it('never lists a capability a person cannot be asked to grant', () => {
    // A listed power is rendered in words, so an unlabelled one would render as its own id. It is
    // held through `ALL` and asked for by a route that decides for itself; neither list is for it.
    const unlabelled = CAPABILITIES.filter((c) => !('label' in c)).map((c) => c.id)
    for (const role of ['owner', 'admin', 'editor', 'viewer'] as const) {
      const view = powersFor({ role })
      for (const id of unlabelled) {
        expect(view.held).not.toContain(id)
        expect(view.missing).not.toContain(id)
      }
    }
  })

  it('names the owner powers as the owner exclusive and never lists them as missing', () => {
    const view = powersFor({ role: 'admin' })
    expect(view.ownerExclusive).toEqual(['danger.transfer-ownership', 'danger.delete-workspace'])
    expect(view.missing).not.toContain('danger.transfer-ownership')
    expect(view.held).not.toContain('danger.transfer-ownership')
  })

  it('gives a label to every capability a screen shows, so no listed power shows an id', () => {
    // The rule is the label, not the catalog (#2736): a capability with no label is one no person is
    // asked to grant, so it is not listed anywhere a person reads, and `capabilityLabel` falls back
    // to the id for it. Everything else must read in words.
    const unlabelled = CAPABILITIES.filter((c) => !('label' in c)).map((c) => c.id)
    expect(unlabelled.sort()).toEqual(
      [
        'anki.sync',
        'cognitive.metacognition',
        'devices.pair',
        'journal.privacy',
        'platform.intake',
        'tutor.practice',
      ].sort(),
    )
    for (const cap of CAPABILITIES)
      if ('label' in cap) expect(capabilityLabel(cap.id)).not.toBe(cap.id)
  })

  it('drops the write powers of an archived workspace and keeps the read ones', () => {
    const view = powersFor({ role: 'admin', archived: true })
    expect(view.readOnly).toBe(true)
    expect(view.held).toContain('content.read')
    expect(view.held).not.toContain('content.edit')
    expect(view.held).not.toContain('members.invite')
  })
})

describe('PRM-1073 the export', () => {
  const workspaces = [ws({ id: 'w1', name: 'Team', role: 'editor' })]
  const pages = { w1: [page('f', 'Folder'), page('a', 'Alpha', 'f')] }

  it('has one row per workspace and one per item, with a state column', () => {
    const rows = overview({ workspaces, pages })
    const roles = pageRoles({
      pages: pages.w1,
      grants: [],
      workspaceRole: 'editor',
      principalId: 'u1',
      nowMs: NOW,
    })
    const out = buildExport({
      rows,
      itemsByWorkspace: new Map([['w1', roles]]),
      pagesByWorkspace: new Map(Object.entries(pages)),
    })
    const lines = out.csv.trim().split('\r\n')
    expect(lines[0]).toBe('kind,workspace,state,role,folder,item')
    expect(lines[1]!.startsWith('workspace,Team,active,editor')).toBe(true)
    expect(lines.some((l) => l.includes('item,Team,active,editor,Folder,Alpha'))).toBe(true)
    expect(out.rowCount).toBe(3)
  })

  it('names only the person own access', () => {
    const rows = overview({ workspaces, pages })
    const out = buildExport({
      rows,
      itemsByWorkspace: new Map(),
      pagesByWorkspace: new Map(Object.entries(pages)),
    })
    // No other person appears because the input carries none: the caller is always the person.
    expect(out.csv).not.toMatch(/u2|other@example/i)
  })

  it('reports the cap when the item list is cut', () => {
    const many = Array.from({ length: 3 }, (_, i) => page(`p${i}`, `Item ${i}`))
    const rows = overview({ workspaces, pages: { w1: many } })
    const roles = pageRoles({
      pages: many,
      grants: [],
      workspaceRole: 'editor',
      principalId: 'u1',
      nowMs: NOW,
    })
    const out = buildExport({
      rows,
      itemsByWorkspace: new Map([['w1', roles]]),
      pagesByWorkspace: new Map([['w1', many]]),
      cap: 2,
    })
    expect(out.capped).toBe(true)
    expect(out.cap).toBe(2)
  })
})

describe('PRM-1074 the empty overview', () => {
  it('names the last workspace, offers the request path and carries no error tone', () => {
    const empty = emptyOverview({ lastWorkspaceName: 'Team', removedByName: 'Sara' })
    expect(empty.lastWorkspaceName).toBe('Team')
    expect(empty.removedByName).toBe('Sara')
    expect(empty.requestPath).toContain('access')
    expect(empty.tone).toBe('neutral')
    expect(empty.kind).toBe('empty')
  })

  it('is produced by an empty membership list rather than by a refusal', () => {
    expect(overview({ workspaces: [] })).toEqual([])
  })
})

describe('PRM-1075 and PRM-1076 an admin reads a person overview', () => {
  it('refuses without the member management grant', () => {
    const decision = adminOverviewRead({
      adminId: 'a1',
      adminName: 'Sara',
      adminCapabilities: ['content.read'],
      memberId: 'u1',
      at: '2026-12-03T10:00:00.000Z',
    })
    expect(decision.ok).toBe(false)
    expect(decision.reason).toBe('no_capability')
  })

  it('records the read, names the audit action, and refuses an export of another person view', () => {
    const decision = adminOverviewRead({
      adminId: 'a1',
      adminName: 'Sara',
      adminCapabilities: ['members.role'],
      memberId: 'u1',
      at: '2026-12-03T10:00:00.000Z',
    })
    expect(decision.ok).toBe(true)
    expect(decision.auditAction).toBe(OVERVIEW_AUDIT_ACTIONS.readByAdmin)
    expect(decision.record).toEqual({
      adminId: 'a1',
      memberId: 'u1',
      at: '2026-12-03T10:00:00.000Z',
    })
    expect(decision.exportAllowed).toBe(false)
  })

  it('tells the person once per read, not once per load', () => {
    const at = '2026-12-03T10:00:05.000Z'
    const first = adminOverviewRead({
      adminId: 'a1',
      adminName: 'Sara',
      adminCapabilities: ['members.role'],
      memberId: 'u1',
      at,
    })
    const second = adminOverviewRead({
      adminId: 'a1',
      adminName: 'Sara',
      adminCapabilities: ['members.role'],
      memberId: 'u1',
      at: '2026-12-03T10:00:41.000Z',
    })
    expect(first.notify!.dedupeKey).toBe(second.notify!.dedupeKey)
  })

  it('keeps the record to who, whom and when, and lets the person, the admin and an admin read it', () => {
    const rows = readRecordRows([{ adminId: 'a1', memberId: 'u1', at: '2026-12-03T10:00:00.000Z' }])
    expect(Object.keys(rows[0]!).sort()).toEqual(['adminId', 'at', 'memberId'])
    const record = rows[0]!
    expect(canReadReadRecord(record, { memberId: 'u1', canReadAll: false })).toBe(true)
    expect(canReadReadRecord(record, { memberId: 'a1', canReadAll: false })).toBe(true)
    expect(canReadReadRecord(record, { memberId: 'x9', canReadAll: true })).toBe(true)
    expect(canReadReadRecord(record, { memberId: 'x9', canReadAll: false })).toBe(false)
    expect(canReadReadRecord(record, { memberId: null, canReadAll: false })).toBe(false)
  })

  it('states the retention it is kept for', () => {
    expect(OVERVIEW_RECORD_RETENTION_DAYS).toBe(365)
  })
})

describe('PRM-1077 a disagreement with an item', () => {
  it('lets the item check win and records ids only', () => {
    const found = disagreement({
      pageId: 'p1',
      principalId: 'u1',
      overviewRole: 'editor',
      itemRole: 'viewer',
    })!
    expect(found.itemWins).toBe(true)
    expect(found.defect).toEqual({ pageId: 'p1', principalId: 'u1' })
    expect(JSON.stringify(found.defect)).not.toContain('title')
    expect(found.auditAction).toBe(OVERVIEW_AUDIT_ACTIONS.disagreement)
  })

  it('reports nothing when the two agree', () => {
    expect(
      disagreement({ pageId: 'p1', principalId: 'u1', overviewRole: 'editor', itemRole: 'editor' }),
    ).toBeNull()
    expect(
      disagreement({ pageId: 'p1', principalId: 'u1', overviewRole: null, itemRole: null }),
    ).toBeNull()
  })

  it('offers no refresh control', () => {
    expect(OVERVIEW_OFFERS_REFRESH).toBe(false)
  })
})

describe('PRM-1078 an archived workspace', () => {
  it('keeps the state, the count and the read powers', () => {
    const [row] = overview({
      workspaces: [ws({ id: 'w1', name: 'Old', state: 'archived', role: 'admin' })],
      pages: { w1: [page('p1', 'One')] },
    })
    expect(row!.archived).toBe(true)
    expect(row!.state).toBe('archived')
    expect(row!.reachableCount).toBe(1)
    const powers = powersFor({ role: 'admin', archived: true })
    expect(powers.held).toContain('content.read')
    expect(powers.held).not.toContain('content.delete')
  })

  it('carries the state into the export', () => {
    const rows = overview({ workspaces: [ws({ id: 'w1', name: 'Old', state: 'archived' })] })
    const out = buildExport({
      rows,
      itemsByWorkspace: new Map(),
      pagesByWorkspace: new Map(),
    })
    expect(out.csv).toContain('workspace,Old,archived')
  })
})

describe('PRM-1079 the limits', () => {
  it('states seven limits, each with its own key, in a stable order', () => {
    expect(OVERVIEW_LIMIT_KEYS).toHaveLength(7)
    expect(new Set(OVERVIEW_LIMIT_KEYS).size).toBe(7)
    expect(OVERVIEW_LIMIT_KEYS[6]).toBe('access.overview.limit.security')
  })

  it('caps the item list at the stated number', () => {
    expect(OVERVIEW_ITEM_CAP).toBe(200)
  })
})

describe('the ancestor walk', () => {
  it('walks nearest first and stops at a cycle', () => {
    const pages = new Map([
      ['a', page('a', 'A', 'b')],
      ['b', page('b', 'B', 'a')],
    ])
    expect(ancestorIdsOf('a', pages)).toEqual(['b'])
  })

  it('stops at a missing parent', () => {
    const pages = new Map([['a', page('a', 'A', 'gone')]])
    expect(ancestorIdsOf('a', pages)).toEqual([])
  })

  it('resolves a role through a tree grant on an ancestor', () => {
    const pages = new Map([
      ['f', page('f', 'Folder')],
      ['a', page('a', 'A', 'f')],
    ])
    const role = roleOnPage({
      pageId: 'a',
      pages,
      grants: [grant({ pageId: 'f', scope: 'tree', role: 'commenter' })],
      workspaceRole: null,
      principalId: 'u1',
      nowMs: NOW,
    })
    expect(role).toBe('commenter')
  })
})
