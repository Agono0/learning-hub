import { describe, expect, it } from 'vitest'
import {
  AUDIT_GENESIS_HASH,
  AUDIT_TITLE_SNAPSHOT_MAX,
  DENIAL_REPEAT_COUNT,
  actorLabel,
  auditEventHash,
  checkAuditActor,
  decideDenial,
  isSensitiveCapability,
  snapshotTitle,
  verifyAuditChain,
  type AuditChainFields,
} from '../src/access'

function build(n: number): AuditChainFields[] {
  const rows: AuditChainFields[] = []
  for (let i = 1; i <= n; i += 1) {
    const prevHash = i === 1 ? AUDIT_GENESIS_HASH : auditEventHash(rows[i - 2]!)
    rows.push({
      id: i,
      workspaceId: 'w',
      actor: 'm1',
      actorType: 'principal',
      actorTokenId: null,
      onBehalfOf: null,
      action: 'member.removed',
      target: `m${i}`,
      targetTitle: null,
      capabilityId: null,
      surface: 'web',
      surfaceDetail: null,
      oldValue: { i },
      newValue: null,
      at: `2026-06-01T00:00:${String(i % 60).padStart(2, '0')}.000Z`,
      prevHash,
    })
  }
  return rows
}

describe('verifyAuditChain (PRM-043)', () => {
  it('accepts a chain of 100 events that starts from 64 zeros', () => {
    const v = verifyAuditChain(build(100))
    expect(v).toMatchObject({
      ok: true,
      checked: 100,
      capped: false,
      legacyRows: 0,
      firstBreak: null,
    })
    expect(v.note).toBe('tamper_evidence_only')
  })

  it('reports the first row whose hash no longer matches after an edit', () => {
    const rows = build(100)
    rows[39] = { ...rows[39]!, target: 'edited' }
    const v = verifyAuditChain(rows)
    expect(v.ok).toBe(false)
    expect(v.firstBreak).toMatchObject({ firstBreakId: 41, reason: 'hash_mismatch' })
    expect(v.firstBreak?.found).not.toBe(v.firstBreak?.expected)
  })

  it('reports a deleted row at the row after the gap', () => {
    const rows = build(20)
    rows.splice(9, 1)
    expect(verifyAuditChain(rows).firstBreak?.firstBreakId).toBe(11)
  })

  it('rejects a first event that does not start from zeros', () => {
    const rows = build(3)
    rows[0] = { ...rows[0]!, prevHash: 'a'.repeat(64) }
    expect(verifyAuditChain(rows).firstBreak).toMatchObject({
      firstBreakId: 1,
      reason: 'bad_genesis',
    })
  })

  it('skips legacy rows and starts the chain at the first hashed row', () => {
    const legacy: AuditChainFields[] = [1, 2].map((id) => ({
      ...build(1)[0]!,
      id,
      prevHash: null,
    }))
    const first = { ...build(1)[0]!, id: 3, prevHash: auditEventHash(legacy[1]!) }
    const second = { ...build(1)[0]!, id: 4, target: 'next', prevHash: auditEventHash(first) }
    const v = verifyAuditChain([...legacy, first, second])
    expect(v).toMatchObject({ ok: true, legacyRows: 2, checked: 2, startedAtId: 3 })
  })

  it('accepts a non-zero anchor once retention has trimmed the oldest days', () => {
    const rows = build(10).slice(4)
    expect(verifyAuditChain(rows, 50_000, { trimmedByRetention: true }).ok).toBe(true)
    expect(verifyAuditChain(rows).ok).toBe(false)
  })

  it('states the cap and walks only the newest rows when the log is longer', () => {
    const rows = build(30)
    const v = verifyAuditChain(rows, 10)
    expect(v).toMatchObject({ ok: true, capped: true, cap: 10, checked: 10, startedAtId: 21 })
  })

  it('flags an unhashed row that appears after the chain began', () => {
    const rows = build(5)
    rows[3] = { ...rows[3]!, prevHash: null }
    expect(verifyAuditChain(rows).firstBreak).toMatchObject({
      firstBreakId: 4,
      reason: 'missing_hash',
    })
  })

  it('hashes the same event identically regardless of key order in its values', () => {
    const a = build(1)[0]!
    const b = { ...a, oldValue: { z: 1, a: 2 } }
    const c = { ...a, oldValue: { a: 2, z: 1 } }
    expect(auditEventHash(b)).toBe(auditEventHash(c))
  })
})

describe('checkAuditActor (PRM-044)', () => {
  it('defaults a human to principal on web and the system actor to system', () => {
    expect(checkAuditActor({ actor: 'm1' })).toMatchObject({
      ok: true,
      actorType: 'principal',
      surface: 'web',
    })
    expect(checkAuditActor({ actor: 'system', surfaceDetail: 'retention' })).toMatchObject({
      ok: true,
      actorType: 'system',
      surface: 'system',
    })
  })
  it('rejects a missing actor, an unknown surface and an unknown actor type', () => {
    expect(checkAuditActor({ actor: '  ' })).toMatchObject({ ok: false })
    expect(checkAuditActor({ actor: 'm1', surface: 'fax' })).toMatchObject({ ok: false })
    expect(checkAuditActor({ actor: 'm1', actorType: 'robot' })).toMatchObject({ ok: false })
  })
  it('needs the token and its creator for a token action, and a job name for the system', () => {
    expect(checkAuditActor({ actor: 't1', actorType: 'token' })).toMatchObject({ ok: false })
    expect(checkAuditActor({ actor: 't1', actorType: 'token', actorTokenId: 't1' })).toMatchObject({
      ok: false,
    })
    expect(
      checkAuditActor({
        actor: 't1',
        actorType: 'token',
        actorTokenId: 't1',
        onBehalfOf: 'm1',
        surface: 'cli',
      }),
    ).toMatchObject({ ok: true, actorTokenId: 't1', onBehalfOf: 'm1', surface: 'cli' })
    expect(checkAuditActor({ actor: 'system', actorType: 'system' })).toMatchObject({ ok: false })
  })
  it('drops token fields from a human event so they cannot be spoofed', () => {
    expect(checkAuditActor({ actor: 'm1', actorTokenId: 'x', onBehalfOf: 'y' })).toMatchObject({
      ok: true,
      actorTokenId: null,
      onBehalfOf: null,
    })
  })
  it('labels actors the way the table shows them', () => {
    expect(
      actorLabel({ actor: 'sys', actorType: 'system', surfaceDetail: 'retention job' }),
    ).toEqual({
      kind: 'system',
      name: 'System',
      detail: 'retention job',
    })
    expect(
      actorLabel({
        actor: 't1',
        actorType: 'token',
        actorTokenLabel: 'nightly export',
        creatorName: 'Dana',
      }),
    ).toEqual({ kind: 'token', name: 'Dana', detail: 'nightly export' })
  })
})

describe('snapshotTitle (PRM-042 rule 6)', () => {
  it('caps at 200 characters by code point, strips control characters, keeps the script', () => {
    const long = 'ع'.repeat(500)
    expect(Array.from(snapshotTitle(long)!)).toHaveLength(AUDIT_TITLE_SNAPSHOT_MAX)
    expect(snapshotTitle('a\u0000b\nc')).toBe('a b c')
    expect(snapshotTitle('خطة الدراسة')).toBe('خطة الدراسة')
    expect(snapshotTitle('   ')).toBeNull()
    expect(snapshotTitle(null)).toBeNull()
  })
})

describe('decideDenial (PRM-047)', () => {
  const base = {
    kind: 'action' as const,
    nowMs: 1_000_000,
    lastRecordedMs: null,
    attemptsInRepeatWindow: 0,
    repeatedAlreadyRaisedMs: null,
  }
  it('never records a read and ignores capabilities that are not sensitive', () => {
    expect(decideDenial({ ...base, capabilityId: 'audit.read', kind: 'read' })).toMatchObject({
      record: false,
      reason: 'read_not_recorded',
    })
    expect(decideDenial({ ...base, capabilityId: 'content.edit' })).toMatchObject({
      record: false,
      reason: 'not_sensitive',
    })
    expect(isSensitiveCapability('danger.delete-workspace')).toBe(true)
    expect(isSensitiveCapability('content.read')).toBe(false)
  })
  it('samples to one event per actor per capability per minute', () => {
    expect(decideDenial({ ...base, capabilityId: 'audit.read' }).record).toBe(true)
    expect(
      decideDenial({ ...base, capabilityId: 'audit.read', lastRecordedMs: base.nowMs - 59_000 }),
    ).toMatchObject({ record: false, reason: 'sampled_out' })
    expect(
      decideDenial({ ...base, capabilityId: 'audit.read', lastRecordedMs: base.nowMs - 61_000 })
        .record,
    ).toBe(true)
  })
  it('raises one repeated event on the fifth denial, not before, and not twice in a window', () => {
    const at = (n: number, raised: number | null = null) =>
      decideDenial({
        ...base,
        capabilityId: 'audit.read',
        attemptsInRepeatWindow: n,
        repeatedAlreadyRaisedMs: raised,
      }).raiseRepeated
    expect(at(DENIAL_REPEAT_COUNT - 2)).toBe(false)
    expect(at(DENIAL_REPEAT_COUNT - 1)).toBe(true)
    expect(at(DENIAL_REPEAT_COUNT + 3, base.nowMs - 5 * 60_000)).toBe(false)
    expect(at(DENIAL_REPEAT_COUNT + 3, base.nowMs - 11 * 60_000)).toBe(true)
  })
})
