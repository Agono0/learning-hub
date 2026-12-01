import { describe, expect, it } from 'vitest'

import {
  CHAIN_ENTRY_DAYS,
  CHAIN_LIMITS,
  CHAIN_PROOF_TEXT,
  CHECKPOINT_MAX_ENTRIES,
  CHECKPOINT_MIN_INTERVAL_MS,
  MISMATCH_READ_ONLY_RATIO,
  NEVER_CHAINED,
  ZERO_HASH,
  appendEntry,
  bundleUploadsAutomatically,
  chainExistsWithoutSync,
  chainFileEncrypted,
  chainLogLine,
  chainOffState,
  chainStatements,
  checkpointDue,
  checkpointFields,
  ciphertextHash,
  compareCheckpoint,
  deletionAccounted,
  deletionEntry,
  entryPayload,
  fullVerificationIsManual,
  isBackup,
  isDetectionOnly,
  makeCheckpoint,
  mergeEntry,
  mergesChains,
  mismatchSideEffects,
  mismatchWritesEntry,
  nextSeq,
  onlyRecordIdIsContentAdjacent,
  operationIsChained,
  proofStatements,
  pruneChain,
  reachStatement,
  reportOncePerOpen,
  serviceCanForgeCheckpoint,
  supportBundle,
  supportCanResign,
  twoDevicesSameContent,
  verifyFromCheckpoint,
  verifyLinks,
  verifyRecord,
  type ChainEntry,
} from '../src/private-vault/chain'

const bytes = (text: string) => new TextEncoder().encode(text)

function chainOf(count: number, startAt = 1_000_000): ChainEntry[] {
  const entries: ChainEntry[] = []
  for (let index = 0; index < count; index += 1) {
    entries.push(
      appendEntry({
        prev: entries[index - 1] ?? null,
        seq: index + 1,
        record: {
          recordId: `rec-${index + 1}`,
          operation: 'create',
          ciphertextHash: ciphertextHash(bytes(`cipher-${index + 1}`)),
        },
        at: startAt + index * 1000,
      }),
    )
  }
  return entries
}

describe('why the vault keeps its own history', () => {
  it('exists with sync off and records changes rather than reads', () => {
    expect(chainExistsWithoutSync()).toBe(true)
    expect(operationIsChained('create')).toBe(true)
    expect(operationIsChained('update')).toBe(true)
    expect(operationIsChained('delete')).toBe(true)
    expect(operationIsChained('read')).toBe(false)
  })

  it('is detection and not a backup', () => {
    expect(isDetectionOnly()).toBe(true)
    expect(isBackup()).toBe(false)
  })

  it('states turning it off as a loss', () => {
    expect(chainOffState(true)).toEqual({ enabled: true, line: null })
    expect(chainOffState(false)).toEqual({ enabled: false, line: { key: 'vault.chain.off' } })
  })

  it('reports a record edited in the database file as a mismatch', () => {
    const entries = chainOf(3)
    const original = { recordId: 'rec-2', ciphertextHash: entries[1].ciphertextHash }
    expect(verifyRecord(entries, original).state).toBe('ok')
    const edited = { recordId: 'rec-2', ciphertextHash: ciphertextHash(bytes('edited')) }
    expect(verifyRecord(entries, edited).state).toBe('mismatch')
  })
})

describe('the shape of one chain entry', () => {
  it('hashes exactly four fields as canonical JSON', () => {
    const payload = entryPayload({
      recordId: 'rec-1',
      operation: 'create',
      ciphertextHash: 'ab'.repeat(32),
      prevHash: ZERO_HASH,
    })
    expect(Object.keys(JSON.parse(payload)).sort()).toEqual([
      'ciphertextHash',
      'operation',
      'prevHash',
      'recordId',
    ])
  })

  it('starts the chain at 64 zeros', () => {
    expect(ZERO_HASH).toHaveLength(64)
    expect(ZERO_HASH).toBe('0'.repeat(64))
    expect(chainOf(1)[0].prevHash).toBe(ZERO_HASH)
  })

  it('hashes the same change the same way on two devices', () => {
    const record = {
      recordId: 'rec-9',
      operation: 'update' as const,
      ciphertextHash: ciphertextHash(bytes('same bytes')),
    }
    const a = appendEntry({ prev: null, seq: 1, record, at: 5 })
    const b = appendEntry({ prev: null, seq: 1, record, at: 900 })
    expect(a.entryHash).toBe(b.entryHash)
    expect(a.entryHash).toMatch(/^[0-9a-f]{64}$/)
  })

  it('produces a new entry when the same content is re-encrypted under a new iv', () => {
    const first = appendEntry({
      prev: null,
      seq: 1,
      record: {
        recordId: 'rec-1',
        operation: 'update',
        ciphertextHash: ciphertextHash(bytes('iv-1')),
      },
      at: 1,
    })
    const second = appendEntry({
      prev: first,
      seq: 2,
      record: {
        recordId: 'rec-1',
        operation: 'update',
        ciphertextHash: ciphertextHash(bytes('iv-2')),
      },
      at: 2,
    })
    expect(second.entryHash).not.toBe(first.entryHash)
    expect(second.prevHash).toBe(first.entryHash)
  })

  it('never reuses a sequence number', () => {
    expect(nextSeq(chainOf(4))).toBe(5)
    expect(nextSeq([], 12)).toBe(12)
  })

  it('catches an entry removed from the middle', () => {
    const entries = chainOf(4)
    expect(verifyLinks(entries)).toEqual({ ok: true, brokenAtSeq: null })
    const removed = [entries[0], entries[1], entries[3]]
    expect(verifyLinks(removed)).toEqual({ ok: false, brokenAtSeq: 4 })
    expect(verifyLinks([entries[2], entries[3]], entries[1].entryHash).ok).toBe(true)
    expect(verifyLinks([entries[2], entries[3]], ZERO_HASH).ok).toBe(false)
  })
})

describe('what a matching chain proves', () => {
  it('states the five points from one constant', () => {
    expect(proofStatements()).toEqual([...CHAIN_PROOF_TEXT])
    expect(CHAIN_PROOF_TEXT).toHaveLength(5)
  })

  it('names the device key, no truth, no author and this device only', () => {
    expect(CHAIN_PROOF_TEXT).toContain('vault.chain.proof.deviceKey')
    expect(CHAIN_PROOF_TEXT).toContain('vault.chain.proof.notTruth')
    expect(CHAIN_PROOF_TEXT).toContain('vault.chain.proof.noAuthor')
    expect(CHAIN_PROOF_TEXT).toContain('vault.chain.proof.thisDeviceOnly')
  })
})

describe('a checkpoint the device cannot rewrite', () => {
  const sign = (payload: string) => `sig:${payload.length}`

  it('signs the device id, the sequence number and the head hash', () => {
    const checkpoint = makeCheckpoint({
      deviceId: 'dev-1',
      seq: 4,
      headHash: 'ff'.repeat(32),
      sign,
    })
    expect(checkpoint).toEqual({
      deviceId: 'dev-1',
      seq: 4,
      headHash: 'ff'.repeat(32),
      signature: expect.stringContaining('sig:'),
    })
  })

  it('carries only the head and no record ids', () => {
    expect(checkpointFields().sort()).toEqual(['deviceId', 'headHash', 'seq', 'signature'])
  })

  it('is written at most once a day and on every 500th entry', () => {
    expect(CHECKPOINT_MAX_ENTRIES).toBe(500)
    expect(checkpointDue({ entriesSinceCheckpoint: 500, lastCheckpointAt: 0, now: 1 })).toBe(true)
    expect(
      checkpointDue({
        entriesSinceCheckpoint: 1,
        lastCheckpointAt: 0,
        now: CHECKPOINT_MIN_INTERVAL_MS,
      }),
    ).toBe(true)
    expect(checkpointDue({ entriesSinceCheckpoint: 1, lastCheckpointAt: 0, now: 60_000 })).toBe(
      false,
    )
    expect(checkpointDue({ entriesSinceCheckpoint: 0, lastCheckpointAt: null, now: 0 })).toBe(false)
  })

  it('cannot be forged by the service', () => {
    expect(serviceCanForgeCheckpoint()).toBe(false)
  })

  it('detects ten entries deleted from the end', () => {
    const entries = chainOf(20)
    const stored = { seq: 20, headHash: entries[19].entryHash }
    const truncated = entries.slice(0, 10)
    const local = { seq: truncated.length, headHash: truncated[9].entryHash }
    expect(compareCheckpoint(local, stored)).toBe('chain_rollback')
    expect(compareCheckpoint({ seq: 20, headHash: entries[19].entryHash }, stored)).toBe('ok')
    expect(compareCheckpoint({ seq: 21, headHash: 'aa'.repeat(32) }, stored)).toBe('local_ahead')
    expect(compareCheckpoint(local, null)).toBe('first_seen')
  })

  it('calls a same-sequence different-head checkpoint a rollback', () => {
    expect(
      compareCheckpoint(
        { seq: 3, headHash: 'bb'.repeat(32) },
        { seq: 3, headHash: 'cc'.repeat(32) },
      ),
    ).toBe('chain_rollback')
  })
})

describe('verifying on open', () => {
  it('starts at the last checkpoint', () => {
    const entries = chainOf(10)
    const report = verifyFromCheckpoint({
      entries,
      checkpoint: { seq: 8, headHash: entries[7].entryHash },
    })
    expect(report.fromSeq).toBe(8)
    expect(report.checked).toBe(2)
    expect(report.mode).toBe('incremental')
    expect(report.mismatched).toBe(0)
  })

  it('checks the whole history only when asked', () => {
    const entries = chainOf(10)
    const report = verifyFromCheckpoint({
      entries,
      checkpoint: { seq: 8, headHash: entries[7].entryHash },
      mode: 'full',
    })
    expect(report.fromSeq).toBe(0)
    expect(report.checked).toBe(10)
    expect(fullVerificationIsManual()).toBe(true)
  })

  it('goes read-only and offers export past one percent mismatched', () => {
    expect(MISMATCH_READ_ONLY_RATIO).toBe(0.01)
    const clean = verifyFromCheckpoint({ entries: chainOf(5), checkpoint: null })
    expect(clean.readOnly).toBe(false)
    const tampered = chainOf(5)
    tampered[2] = { ...tampered[2], entryHash: 'dd'.repeat(32) }
    const report = verifyFromCheckpoint({ entries: tampered, checkpoint: null, mode: 'full' })
    expect(report.mismatched).toBe(1)
    expect(report.readOnly).toBe(true)
    expect(report.offerExport).toBe(true)
  })

  it('reports a mismatch once per open and leaves the record readable', () => {
    const seen = new Set<string>()
    expect(reportOncePerOpen(seen, 'rec-1:3')).toBe(true)
    expect(reportOncePerOpen(seen, 'rec-1:3')).toBe(false)
    expect(mismatchSideEffects()).toEqual({ deletes: false, rewrites: false, readable: true })
    expect(mismatchWritesEntry()).toBe(false)
  })
})

describe('two devices, one record', () => {
  it('never merges chains and does not call identical content a mismatch', () => {
    expect(mergesChains()).toBe(false)
    const record = { recordId: 'rec-1', ciphertextHash: ciphertextHash(bytes('same')) }
    expect(twoDevicesSameContent(record, { ...record }).mismatch).toBe(false)
    expect(
      twoDevicesSameContent(record, {
        recordId: 'rec-1',
        ciphertextHash: ciphertextHash(bytes('other')),
      }).mismatch,
    ).toBe(true)
  })

  it('reports a record with no local entry as not local', () => {
    const entries = chainOf(2)
    expect(
      verifyRecord(entries, { recordId: 'rec-elsewhere', ciphertextHash: 'ee'.repeat(32) }).state,
    ).toBe('not_local')
  })

  it('names both parents in a resolution entry', () => {
    const entries = chainOf(2)
    const entry = mergeEntry({
      prev: entries[1],
      seq: 3,
      recordId: 'rec-1',
      ciphertextHash: ciphertextHash(bytes('merged')),
      parentHashes: [entries[0].entryHash, entries[1].entryHash],
      at: 1_000_500,
    })
    expect(entry.operation).toBe('merge')
    expect(entry.parentHashes).toEqual([entries[0].entryHash, entries[1].entryHash])
    expect(verifyLinks([...entries, entry]).ok).toBe(true)
  })

  it('accounts for a deletion instead of calling it a mismatch', () => {
    const entries = chainOf(1)
    const deletion = deletionEntry({ prev: entries[0], seq: 2, recordId: 'rec-1', at: 1_000_100 })
    expect(deletion.operation).toBe('delete')
    expect(deletionAccounted([...entries, deletion], 'rec-1')).toEqual({
      deleted: true,
      state: 'ok',
    })
    expect(deletionAccounted(entries, 'rec-1')).toEqual({ deleted: false, state: 'mismatch' })
    expect(deletionAccounted(entries, 'rec-unknown')).toEqual({
      deleted: false,
      state: 'not_local',
    })
  })
})

describe('what never enters the chain', () => {
  const marker = 'ZEBRAFISH-MARKER-7788'

  it('keeps a fixture record word out of the chain bytes', () => {
    const entry = appendEntry({
      prev: null,
      seq: 1,
      record: {
        recordId: 'rec-1',
        operation: 'create',
        ciphertextHash: ciphertextHash(bytes(marker)),
      },
      at: 1,
    })
    const serialized = JSON.stringify(entry)
    expect(serialized).not.toContain(marker)
    expect(serialized).not.toContain('ZEBRAFISH')
  })

  it('lists what is never chained', () => {
    expect([...NEVER_CHAINED]).toEqual([
      'plaintext',
      'title',
      'tag',
      'excerpt',
      'key',
      'wrappedKey',
      'derivationParameters',
    ])
    expect(onlyRecordIdIsContentAdjacent()).toBe(true)
    expect(chainFileEncrypted()).toBe(true)
  })

  it('logs a sequence number and a count and nothing else', () => {
    const entry = chainOf(1)[0]
    expect(chainLogLine(entry, 2)).toEqual({ seq: 1, mismatched: 2 })
    expect(Object.keys(chainLogLine(entry, 2)).sort()).toEqual(['mismatched', 'seq'])
  })
})

describe('pruning the chain', () => {
  const day = 24 * 60 * 60 * 1000
  const now = 10_000 * day

  it('keeps the chain verifying and starts at the checkpoint', () => {
    const entries = chainOf(10, now - 400 * day)
    const checkpoint = { seq: 10, headHash: entries[9].entryHash }
    const result = pruneChain({ entries, checkpoint, now, investigating: false, mismatched: 0 })
    if ('refused' in result) throw new Error('expected a prune')
    expect(result.entries).toHaveLength(0)
    expect(result.droppedEntries).toBe(10)
    expect(result.startsAtSeq).toBe(11)
    expect(result.startsAtHash).toBe(entries[9].entryHash)
  })

  it('keeps entries newer than 180 days and those above the checkpoint', () => {
    expect(CHAIN_ENTRY_DAYS).toBe(180)
    const old = chainOf(3, now - 400 * day)
    const recent = appendEntry({
      prev: old[2],
      seq: 4,
      record: {
        recordId: 'rec-4',
        operation: 'create',
        ciphertextHash: ciphertextHash(bytes('new')),
      },
      at: now - 10 * day,
    })
    const entries = [...old, recent]
    const result = pruneChain({
      entries,
      checkpoint: { seq: 2, headHash: old[1].entryHash },
      now,
      investigating: false,
      mismatched: 0,
    })
    if ('refused' in result) throw new Error('expected a prune')
    expect(result.entries.map((entry) => entry.seq)).toEqual([3, 4])
    expect(result.droppedEntries).toBe(2)
    expect(result.startsAtHash).toBe(old[1].entryHash)
  })

  it('refuses during an investigation or with a mismatch', () => {
    const entries = chainOf(3, now - 400 * day)
    const checkpoint = { seq: 3, headHash: entries[2].entryHash }
    expect(pruneChain({ entries, checkpoint, now, investigating: true, mismatched: 0 })).toEqual({
      refused: { key: 'vault.chain.pruneDuringInvestigation' },
    })
    expect(pruneChain({ entries, checkpoint, now, investigating: false, mismatched: 1 })).toEqual({
      refused: { key: 'vault.chain.pruneWithMismatch' },
    })
  })

  it('states how far back verification reaches', () => {
    expect(reachStatement(40)).toEqual({
      line: { key: 'vault.chain.reach', params: { days: 180, dropped: 40 } },
    })
  })
})

describe('showing a mismatch to support', () => {
  const entries = chainOf(4)

  it('carries hashes, sequence numbers, the count and the comparison', () => {
    const bundle = supportBundle({
      recordId: 'rec-2',
      entries,
      checkpointComparison: 'chain_rollback',
    })
    expect(bundle.sequenceNumbers).toEqual([2])
    expect(bundle.hashes).toEqual([entries[1].entryHash])
    expect(bundle.entryCount).toBe(4)
    expect(bundle.checkpointComparison).toBe('chain_rollback')
  })

  it('includes the record id and says so, and carries no content', () => {
    const bundle = supportBundle({ recordId: 'rec-2', entries, checkpointComparison: 'ok' })
    expect(bundle.disclosesRecordId).toBe(true)
    expect(bundle.containsContent).toBe(false)
    expect(JSON.stringify(bundle)).not.toContain('cipher-2')
  })

  it('cannot be re-signed by support and never uploads itself', () => {
    expect(supportCanResign()).toBe(false)
    expect(bundleUploadsAutomatically()).toBe(false)
  })
})

describe('what tamper evidence cannot do', () => {
  it('lists five limits and renders them with the proof statements', () => {
    expect(CHAIN_LIMITS).toHaveLength(5)
    expect(new Set(CHAIN_LIMITS).size).toBe(5)
    expect(chainStatements()).toHaveLength(CHAIN_PROOF_TEXT.length + CHAIN_LIMITS.length)
  })

  it('names the device key, withholding, pre-history, attribution and unchained records', () => {
    expect(CHAIN_LIMITS).toContain('vault.chain.limit.deviceKey')
    expect(CHAIN_LIMITS).toContain('vault.chain.limit.serviceWithholding')
    expect(CHAIN_LIMITS).toContain('vault.chain.limit.beforeFirstEntry')
    expect(CHAIN_LIMITS).toContain('vault.chain.limit.noAttribution')
    expect(CHAIN_LIMITS).toContain('vault.chain.limit.neverChained')
  })
})
