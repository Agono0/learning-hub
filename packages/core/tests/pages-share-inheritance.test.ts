import { describe, expect, it } from 'vitest'
import type { ShareRow } from '../src/pages/share-levels'
import {
  breakInheritance,
  brokenBadge,
  brokenLine,
  canManageInheritance,
  inheritedFrom,
  levelOnPage,
  restoreInheritance,
} from '../src/pages/share-inheritance'

function row(overrides: Partial<ShareRow> = {}): ShareRow {
  return {
    id: 'u1',
    kind: 'person',
    displayName: 'Sara',
    email: 'sara@example.com',
    level: 'edit',
    source: { kind: 'direct' },
    isOwner: false,
    isGuest: false,
    ...overrides,
  }
}

const owner = row({ id: 'owner', displayName: 'Omar', level: 'full', isOwner: true })
const inherited = row({
  id: 'u2',
  displayName: 'Nadia',
  level: 'view',
  source: { kind: 'inherited', from: { kind: 'page', id: 'p0', title: 'Parent page' } },
})

describe('inheritance', () => {
  it('reads the parent a row inherits from, and none for a direct row', () => {
    expect(inheritedFrom(inherited)).toEqual({ kind: 'page', id: 'p0', title: 'Parent page' })
    expect(inheritedFrom(owner)).toBeNull()
  })

  it('only full access may break or restore', () => {
    expect(canManageInheritance({ level: 'full' })).toBe(true)
    expect(canManageInheritance({ level: 'edit' })).toBe(false)
    expect(canManageInheritance({ level: null })).toBe(false)
  })

  it('breaks inheritance by copying the inherited rows as direct rows', () => {
    const result = breakInheritance({
      pageId: 'p1',
      rows: [owner, inherited],
      actorId: 'owner',
      at: 500,
      level: 'full',
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.rows.every((entry) => entry.source.kind === 'direct')).toBe(true)
    expect(result.audit).toEqual({
      kind: 'page.permissions.broken',
      pageId: 'p1',
      actorId: 'owner',
      at: 500,
      changedRows: 1,
    })
  })

  it('refuses a break without full access and when nothing is inherited', () => {
    expect(
      breakInheritance({ pageId: 'p1', rows: [inherited], actorId: 'u2', at: 1, level: 'edit' }),
    ).toEqual({ ok: false, key: 'share.inheritance.forbidden' })
    expect(
      breakInheritance({ pageId: 'p1', rows: [owner], actorId: 'owner', at: 1, level: 'full' }),
    ).toEqual({ ok: false, key: 'share.inheritance.already-broken' })
  })

  it('confirms how many rows a restore changes, then removes the ones the parent grants', () => {
    const parentRows = [row({ id: 'u1', level: 'edit' })]
    const rows = [owner, row({ id: 'u1', level: 'view' }), row({ id: 'u3', level: 'comment' })]
    const asked = restoreInheritance({
      pageId: 'p1',
      rows,
      parentRows,
      actorId: 'owner',
      at: 10,
      level: 'full',
      confirmed: false,
    })
    expect(asked).toEqual({
      needsConfirm: true,
      confirm: { count: 1, key: 'share.inheritance.restore.confirm', params: { count: 1 } },
    })
    const done = restoreInheritance({
      pageId: 'p1',
      rows,
      parentRows,
      actorId: 'owner',
      at: 10,
      level: 'full',
      confirmed: true,
    })
    if (!('ok' in done) || !done.ok) throw new Error('expected a restore')
    expect(done.rows.map((entry) => entry.id)).toEqual(['owner', 'u3'])
    expect(done.removed).toBe(1)
    expect(done.audit.kind).toBe('page.permissions.restored')
  })

  it('keeps a direct row the parent does not grant at that level', () => {
    const parentRows = [row({ id: 'u1', level: 'view' })]
    const rows = [owner, row({ id: 'u1', level: 'edit' })]
    const done = restoreInheritance({
      pageId: 'p1',
      rows,
      parentRows,
      actorId: 'owner',
      at: 10,
      level: 'full',
      confirmed: true,
    })
    if (!('ok' in done) || !done.ok) throw new Error('expected a restore')
    expect(done.removed).toBe(0)
    expect(done.kept).toBe(2)
  })

  it('shows a badge and a line on a broken page', () => {
    expect(brokenBadge({ inheritsPermissions: false })).toBe(true)
    expect(brokenBadge({ inheritsPermissions: true })).toBe(false)
    expect(brokenLine(true)).toEqual({ key: 'share.inheritance.broken-line' })
    expect(brokenLine(false)).toBeNull()
  })
})

describe('levelOnPage', () => {
  it('gives the owner full access whatever the rows say', () => {
    expect(levelOnPage({ isOwner: true, actorId: 'owner', grants: [] })).toBe('full')
    expect(
      levelOnPage({
        isOwner: true,
        actorId: 'owner',
        grants: [{ principalId: 'owner', level: 'view' }],
      }),
    ).toBe('full')
  })

  it('reads a member level from their own grant, so the inheritance refusal can fire', () => {
    const level = levelOnPage({
      isOwner: false,
      actorId: 'u9',
      grants: [
        { principalId: 'someone-else', level: 'full' },
        { principalId: 'u9', level: 'view' },
      ],
    })
    expect(level).toBe('view')
    // The point of the change: a level that is not full reaches the refuse branch.
    expect(canManageInheritance({ level })).toBe(false)
  })

  it('answers null for a caller with no grant on the page', () => {
    const level = levelOnPage({
      isOwner: false,
      actorId: 'u9',
      grants: [{ principalId: 'u1', level: 'edit' }],
    })
    expect(level).toBeNull()
    expect(canManageInheritance({ level })).toBe(false)
  })
})
