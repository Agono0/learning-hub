import { describe, expect, it } from 'vitest'
import {
  ACTION_CODES,
  applyPurge,
  canOpenView,
  exportCsv,
  filterView,
  labelKey,
  mergeLogs,
  purgeBefore,
  summaryFor,
  validateEntry,
  type ActivityEntry,
  type Viewer,
} from '../src/history-rules/activity-log'
import {
  attributionLabel,
  collapseWith,
  excludedFromSnapshot,
  inSnapshotScope,
  markedOffline,
  shouldSnapshot,
} from '../src/history-rules/snapshot-triggers'

const DAY = 24 * 60 * 60 * 1000
const e = (id: string, over: Partial<ActivityEntry> = {}): ActivityEntry => ({
  id,
  actorId: 'ann',
  actionCode: 'page.delete',
  targetType: 'page',
  targetId: 'p1',
  pageId: 'p1',
  metaJson: {},
  createdAt: 1_000,
  ...over,
})

describe('activity entries (HIS-029)', () => {
  it('accepts a closed action code and counts in meta', () => {
    expect(
      validateEntry({
        actorId: 'a',
        actionCode: 'trash.purged',
        metaJson: { count: 3, bytes: 20 },
      }),
    ).toBeNull()
  })

  it('refuses unknown codes, content-like keys, long values and a missing actor', () => {
    expect(validateEntry({ actorId: 'a', actionCode: 'page.explode', metaJson: {} })).toBe(
      'unknown_action',
    )
    expect(
      validateEntry({ actorId: 'a', actionCode: 'page.delete', metaJson: { body: 'hello' } }),
    ).toBe('content_in_meta')
    expect(
      validateEntry({
        actorId: 'a',
        actionCode: 'page.delete',
        metaJson: { note: 'x'.repeat(201) },
      }),
    ).toBe('meta_value_too_long')
    expect(validateEntry({ actorId: '', actionCode: 'page.delete', metaJson: {} })).toBe(
      'missing_actor',
    )
  })

  it('gives every code a translation key and builds summaries without text', () => {
    expect(new Set(ACTION_CODES.map(labelKey)).size).toBe(ACTION_CODES.length)
    expect(summaryFor(e('1', { metaJson: { count: 2 } }))).toEqual({
      key: 'activity.page.delete',
      params: { count: 2, target: 'p1' },
    })
  })
})

describe('views and capability (HIS-029)', () => {
  const admin: Viewer = { userId: 'root', isOwnerOrAdmin: true, readablePages: new Set() }
  const member: Viewer = { userId: 'ann', isOwnerOrAdmin: false, readablePages: new Set(['p1']) }
  const entries = [
    e('1', { actorId: 'ann', pageId: 'p1', createdAt: 1 }),
    e('2', { actorId: 'bob', pageId: 'p2', createdAt: 2 }),
    e('3', { actorId: 'bob', pageId: 'p1', createdAt: 3 }),
  ]

  it('lets only owners and admins open workspace and member views', () => {
    expect(canOpenView(admin, { kind: 'workspace' })).toBe(true)
    expect(canOpenView(member, { kind: 'workspace' })).toBe(false)
    expect(canOpenView(member, { kind: 'member', memberId: 'bob' })).toBe(false)
  })

  it('lets a member see pages they can read and their own actions', () => {
    expect(filterView(entries, { kind: 'page', pageId: 'p1' }, member).map((x) => x.id)).toEqual([
      '3',
      '1',
    ])
    expect(filterView(entries, { kind: 'page', pageId: 'p2' }, member)).toEqual([])
    expect(filterView(entries, { kind: 'mine' }, member).map((x) => x.id)).toEqual(['1'])
  })

  it('filters the one store for an admin, newest first', () => {
    expect(filterView(entries, { kind: 'workspace' }, admin).map((x) => x.id)).toEqual([
      '3',
      '2',
      '1',
    ])
    expect(
      filterView(entries, { kind: 'member', memberId: 'bob' }, admin).map((x) => x.id),
    ).toEqual(['3', '2'])
  })
})

describe('retention, merge and export (HIS-029)', () => {
  it('purges whole days after 90 days', () => {
    const now = 200 * DAY + 5 * 60 * 60 * 1000
    expect(purgeBefore(now) % DAY).toBe(0)
    const keep = e('keep', { createdAt: purgeBefore(now) })
    const drop = e('drop', { createdAt: purgeBefore(now) - 1 })
    expect(applyPurge([keep, drop], now)).toEqual([keep])
  })

  it('merges by union on id and never edits an entry', () => {
    const a = [e('1', { createdAt: 5 }), e('2', { createdAt: 6 })]
    const b = [e('2', { createdAt: 99 }), e('3', { createdAt: 7 })]
    const m = mergeLogs(a, b)
    expect(m.map((x) => x.id)).toEqual(['1', '2', '3'])
    expect(m[1]!.createdAt).toBe(6)
  })

  it('exports ids and timestamps only, and neutralizes spreadsheet formulas', () => {
    const csv = exportCsv([e('1', { metaJson: { count: 1 }, targetId: '=cmd' })])
    expect(csv.split('\n')[0]).toBe(
      'id,created_at,actor_id,action_code,target_type,target_id,page_id',
    )
    expect(csv).toContain("'=cmd")
    expect(csv).not.toContain('count')
  })
})

describe('snapshot triggers (HIS-020)', () => {
  const MIN = 60_000
  it('snapshots after 10 minutes of continuous editing only', () => {
    expect(shouldSnapshot('continuous-edit', { dirty: true, editingSinceMs: 0 }, 9 * MIN)).toBe(
      false,
    )
    expect(shouldSnapshot('continuous-edit', { dirty: true, editingSinceMs: 0 }, 10 * MIN)).toBe(
      true,
    )
    expect(shouldSnapshot('continuous-edit', { dirty: true, editingSinceMs: null }, 99 * MIN)).toBe(
      false,
    )
  })

  it('snapshots on close, bulk, import and restore when there is something to save', () => {
    for (const ev of ['page-close', 'before-bulk-operation', 'before-import'] as const) {
      expect(shouldSnapshot(ev, { dirty: true, editingSinceMs: null }, 0)).toBe(true)
      expect(shouldSnapshot(ev, { dirty: false, editingSinceMs: null }, 0)).toBe(false)
    }
    expect(shouldSnapshot('before-restore', { dirty: false, editingSinceMs: null }, 0)).toBe(true)
  })

  it('collapses a burst within 60 seconds', () => {
    expect(collapseWith(null, 100)).toBe('new')
    expect(collapseWith(0, 59_999)).toBe('collapse')
    expect(collapseWith(0, 60_000)).toBe('new')
  })

  it('covers body and properties and names what is left out', () => {
    expect(inSnapshotScope('body')).toBe(true)
    expect(inSnapshotScope('comments')).toBe(false)
    expect(excludedFromSnapshot()).toEqual([
      'comments',
      'drafts',
      'pending-suggestions',
      'presence',
    ])
  })
})

describe('version attribution (HIS-023)', () => {
  const base = { actors: ['Nour'], source: 'edit' as const, madeOffline: false }

  it('labels one actor, many actors, assistant, import and unknown', () => {
    expect(attributionLabel(base)).toEqual({ key: 'history.author.one', params: { actor: 'Nour' } })
    expect(attributionLabel({ ...base, actors: ['Nour', 'A', 'B'] })).toEqual({
      key: 'history.author.many',
      params: { first: 'Nour', others: 2 },
    })
    expect(attributionLabel({ ...base, source: 'assistant', acceptedBy: 'Nour' })).toEqual({
      key: 'history.author.assistant',
      params: { acceptedBy: 'Nour' },
    })
    expect(attributionLabel({ ...base, source: 'import' })).toEqual({
      key: 'history.author.import',
      params: { actor: 'Nour' },
    })
    expect(attributionLabel({ actors: [], source: 'legacy', madeOffline: false })).toEqual({
      key: 'history.author.unknown',
      params: {},
    })
  })

  it('keeps the offline mark until the device syncs', () => {
    expect(markedOffline({ ...base, madeOffline: true }, false)).toBe(true)
    expect(markedOffline({ ...base, madeOffline: true }, true)).toBe(false)
    expect(markedOffline(base, false)).toBe(false)
  })
})
