import { describe, expect, it } from 'vitest'

import {
  CONFLICT_AUTO_RESOLVE_MS,
  autoResolveExpired,
  diffFields,
  resolveBlockConflict,
  saveBlock,
  type VersionedBlock,
} from '../src/planner/block-conflicts'

const base: VersionedBlock = {
  id: 'b1',
  version: 3,
  fields: { title: 'Cells', minutes: 30, day: 'Mon' },
  updatedAt: 100,
  deviceLabel: 'Phone',
}

function conflict() {
  const r = saveBlock(base, 'b1', {
    baseVersion: 2,
    fields: { title: 'Cells', minutes: 45, day: 'Tue' },
    deviceLabel: 'Laptop',
    now: 500,
  })
  if (r.ok || !r.conflict) throw new Error('expected conflict')
  return r
}

describe('PLN-213 versioned saves', () => {
  it('the common path: a save on the current version is accepted with version + 1 and no conflict', () => {
    const r = saveBlock(base, 'b1', {
      baseVersion: 3,
      fields: { title: 'Cells', minutes: 40, day: 'Mon' },
      deviceLabel: 'Phone',
      now: 200,
    })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.conflict).toBe(false)
    expect(r.block.version).toBe(4)
    expect(r.block.fields.minutes).toBe(40)
  })
  it('two clients: the second save on an old version is refused with the current version', () => {
    const first = saveBlock(base, 'b1', {
      baseVersion: 3,
      fields: { title: 'Cells', minutes: 40, day: 'Mon' },
      deviceLabel: 'Phone',
      now: 200,
    })
    if (!first.ok) throw new Error('x')
    const second = saveBlock(first.block, 'b1', {
      baseVersion: 3,
      fields: { title: 'Cells', minutes: 45, day: 'Mon' },
      deviceLabel: 'Laptop',
      now: 210,
    })
    expect(second.ok).toBe(false)
    if (second.ok || !second.conflict) throw new Error('x')
    expect(second.current.version).toBe(4)
    expect(second.current.fields.minutes).toBe(40)
    expect(second.conflictRecord.serverVersion).toBe(4)
    expect(second.conflictRecord.mineBaseVersion).toBe(3)
  })
  it('a refused save writes nothing: the current block is returned as it was', () => {
    const r = conflict()
    expect(r.current).toBe(base)
    expect(base.version).toBe(3)
  })
  it('a base ahead of the server and a wrong block id are refused without a conflict', () => {
    expect(saveBlock(base, 'b1', { baseVersion: 9, fields: {}, deviceLabel: 'x', now: 1 })).toEqual(
      { ok: false, conflict: false, refusal: 'base-ahead' },
    )
    expect(saveBlock(base, 'zz', { baseVersion: 3, fields: {}, deviceLabel: 'x', now: 1 })).toEqual(
      { ok: false, conflict: false, refusal: 'wrong-block' },
    )
  })
})

describe('PLN-213 the field diff', () => {
  it('lists only the fields that differ, with device labels and times on the conflict', () => {
    const c = conflict().conflictRecord
    expect(c.diffs.map((d) => d.field)).toEqual(['day', 'minutes'])
    expect(c.diffs.find((d) => d.field === 'minutes')).toEqual({
      field: 'minutes',
      server: 30,
      mine: 45,
    })
    expect(c.serverDeviceLabel).toBe('Phone')
    expect(c.mineDeviceLabel).toBe('Laptop')
    expect(c.serverUpdatedAt).toBe(100)
    expect(c.mineAttemptedAt).toBe(500)
  })
  it('treats a missing field as null and reports identical sets as no diff', () => {
    expect(diffFields({ a: 1 }, { a: 1 })).toEqual([])
    expect(diffFields({ a: 1 }, { a: 1, b: null })).toEqual([])
    expect(diffFields({ a: 1 }, { a: 1, b: 2 })).toEqual([{ field: 'b', server: null, mine: 2 }])
  })
})

describe('PLN-213 resolving', () => {
  it('picking the server or mine yields a new version and never removes the block', () => {
    const c = conflict().conflictRecord
    const s = resolveBlockConflict(base, c, { kind: 'server' }, 'Laptop', 600)
    const m = resolveBlockConflict(base, c, { kind: 'mine' }, 'Laptop', 600)
    if (!s.ok || !m.ok) throw new Error('x')
    expect(s.block.version).toBe(4)
    expect(s.block.fields).toEqual(base.fields)
    expect(m.block.version).toBe(4)
    expect(m.block.fields).toEqual({ title: 'Cells', minutes: 45, day: 'Tue' })
    expect(s.block.id).toBe('b1')
  })
  it('a per-field pick mixes the two and the record holds counts only', () => {
    const c = conflict().conflictRecord
    const r = resolveBlockConflict(
      base,
      c,
      { kind: 'per-field', picks: { day: 'mine', minutes: 'server' } },
      'Laptop',
      600,
    )
    if (!r.ok) throw new Error('x')
    expect(r.block.fields).toEqual({ title: 'Cells', minutes: 30, day: 'Tue' })
    expect(r.record).toEqual({
      blockId: 'b1',
      aVersion: 2,
      bVersion: 3,
      resolution: 'mixed',
      fieldsFromServer: 1,
      fieldsFromMine: 1,
      resolvedAt: 600,
    })
    const text = JSON.stringify(r.record)
    expect(text).not.toContain('Cells')
    expect(text).not.toContain('Tue')
  })
  it('refuses a pick that misses a differing field or names one that does not differ', () => {
    const c = conflict().conflictRecord
    expect(
      resolveBlockConflict(base, c, { kind: 'per-field', picks: { day: 'mine' } }, 'L', 1),
    ).toEqual({ ok: false, refusal: 'missing-pick' })
    expect(
      resolveBlockConflict(
        base,
        c,
        { kind: 'per-field', picks: { day: 'mine', minutes: 'mine', title: 'mine' } },
        'L',
        1,
      ),
    ).toEqual({ ok: false, refusal: 'unknown-field' })
  })
  it('a conflict opened against an older server version is stale and must reopen', () => {
    const c = conflict().conflictRecord
    expect(resolveBlockConflict({ ...base, version: 4 }, c, { kind: 'mine' }, 'L', 1)).toEqual({
      ok: false,
      refusal: 'stale-conflict',
    })
  })
})

describe('PLN-213 seven day auto-resolve, on a fake clock', () => {
  it('waits until seven days, then keeps the server version with a notice', () => {
    const c = conflict().conflictRecord
    expect(autoResolveExpired(base, c, c.openedAt + CONFLICT_AUTO_RESOLVE_MS - 1)).toEqual({
      resolved: false,
    })
    const r = autoResolveExpired(base, c, c.openedAt + CONFLICT_AUTO_RESOLVE_MS)
    if (!r.resolved) throw new Error('x')
    expect(r.notice).toBe('auto-resolved')
    expect(r.block).toBe(base)
    expect(r.record.resolution).toBe('auto-server')
    expect(r.record.fieldsFromServer).toBe(2)
    expect(r.record.fieldsFromMine).toBe(0)
  })
})
