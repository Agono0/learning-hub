import { describe, expect, it } from 'vitest'

import {
  BULK_BATCH_SIZE,
  BULK_RECORD_RETENTION_DAYS,
  COST_CONFLICT_RULE,
  COST_LIMITS,
  CURRENT_DEFAULT,
  DEVICE_CLASS,
  MINUTE_MS,
  MIN_SALT_BYTES,
  SUPPORTED_ALGORITHMS,
  acceleratorChangesCount,
  bulkBatches,
  bulkSummary,
  canRead,
  checkSalt,
  crossVaultSaltCheck,
  deriveKey,
  helpDefault,
  lowerCostSettingExists,
  loweredCountOpens,
  memberPrompt,
  newWriteRecord,
  oldVersionKeptUntilCompaction,
  policyRewritesWithoutAction,
  queuesRewriteOnRaise,
  raisingDefaultTouchesExisting,
  readerParameters,
  recordStoresImplementation,
  refusesBulk,
  refusesUnknownAlgorithmAtWrite,
  reportCountsItems,
  rewriteAllowed,
  rewriteEstimate,
  rewriteRecord,
  rewriteUnderHold,
  saltIsSecret,
  showsPartialContent,
  stopBulk,
  supportMatrix,
  unreadableLine,
  verySlowDevice,
  workspacePolicy,
  wrappedKeyRecord,
} from '../src/private-vault/kdf-cost'

const salt = (n: number) => `${n}`.padStart(MIN_SALT_BYTES * 2, 'a')

describe('a wrapped key records what it was made with', () => {
  it('records the algorithm, the count and the salt', () => {
    const record = wrappedKeyRecord({
      algorithm: 'pbkdf2-sha256',
      iterations: 310_000,
      salt: salt(1),
    })
    expect(record).toEqual({ algorithm: 'pbkdf2-sha256', iterations: 310_000, salt: salt(1) })
  })

  it('keeps the record free of anything else', () => {
    expect(
      Object.keys(wrappedKeyRecord({ algorithm: 'scrypt', iterations: 1, salt: salt(2) })).sort(),
    ).toEqual(['algorithm', 'iterations', 'salt'])
  })

  it('reads with the recorded parameters and not the current default', () => {
    const old = wrappedKeyRecord({ algorithm: 'pbkdf2-sha256', iterations: 210_000, salt: salt(3) })
    expect(readerParameters(old).iterations).toBe(210_000)
    expect(readerParameters(old).iterations).not.toBe(CURRENT_DEFAULT.iterations)
  })

  it('returns a copy so a caller cannot mutate the stored record', () => {
    const old = wrappedKeyRecord({ algorithm: 'pbkdf2-sha256', iterations: 210_000, salt: salt(4) })
    const read = readerParameters(old)
    read.iterations = 1
    expect(old.iterations).toBe(210_000)
  })

  it('refuses a lowered count instead of opening weakly', () => {
    expect(loweredCountOpens()).toBe(false)
  })
})

describe('an unknown algorithm is a named reason', () => {
  it('reads every supported algorithm', () => {
    for (const algorithm of SUPPORTED_ALGORITHMS) {
      const result = canRead(wrappedKeyRecord({ algorithm, iterations: 1_000, salt: salt(5) }))
      expect(result.ok).toBe(true)
    }
  })

  it('names the algorithm it cannot read and returns no parameters', () => {
    const result = canRead(
      wrappedKeyRecord({ algorithm: 'argon2-future', iterations: 3, salt: salt(6) }),
    )
    expect(result).toEqual({ ok: false, reason: 'unknown_algorithm', algorithm: 'argon2-future' })
  })

  it('refuses a write with an unknown algorithm and accepts a supported one', () => {
    expect(refusesUnknownAlgorithmAtWrite('argon2-future').refused).toBe(true)
    expect(refusesUnknownAlgorithmAtWrite('argon2id').refused).toBe(false)
  })
})

describe('the default is a build constant', () => {
  it('a new write records the current default', () => {
    expect(newWriteRecord(salt(7))).toEqual({
      algorithm: CURRENT_DEFAULT.algorithm,
      iterations: CURRENT_DEFAULT.iterations,
      salt: salt(7),
    })
  })

  it('the help shows the default with the date it changed', () => {
    expect(helpDefault()).toEqual({
      iterations: CURRENT_DEFAULT.iterations,
      changedAt: CURRENT_DEFAULT.changedAt,
    })
  })

  it('raising the default touches no existing item and queues no rewrite', () => {
    expect(raisingDefaultTouchesExisting()).toBe(false)
    expect(queuesRewriteOnRaise()).toBe(false)
  })
})

describe('rewriting one item', () => {
  const old = wrappedKeyRecord({ algorithm: 'pbkdf2-sha256', iterations: 210_000, salt: salt(8) })

  it('records both counts and the time', () => {
    const { rewrite } = rewriteRecord({ itemId: 'item-1', old, at: 1_700_000_000_000 })
    expect(rewrite).toEqual({
      itemId: 'item-1',
      fromIterations: 210_000,
      toIterations: CURRENT_DEFAULT.iterations,
      at: 1_700_000_000_000,
    })
  })

  it('writes a new version under the current default with its own salt', () => {
    const { record } = rewriteRecord({ itemId: 'item-1', old, at: 1 })
    expect(record.iterations).toBe(CURRENT_DEFAULT.iterations)
    expect(record.salt).not.toBe(old.salt)
  })

  it('keeps the old version readable until compaction', () => {
    expect(oldVersionKeptUntilCompaction()).toBe(true)
  })

  it('needs an unlocked vault', () => {
    expect(rewriteAllowed(false)).toEqual({
      ok: false,
      line: { key: 'vault.cost.needsUnlockedVault' },
    })
    expect(rewriteAllowed(true)).toEqual({ ok: true, line: null })
  })

  it('keeps the old version when the item is under a hold', () => {
    expect(rewriteUnderHold()).toEqual({ keepsOldVersion: true })
  })

  it('estimates the cost before it starts', () => {
    expect(rewriteEstimate(4_000_000)).toBe(4_000)
    expect(rewriteEstimate(0)).toBe(0)
  })
})

describe('a workspace bulk rewrite', () => {
  const items = Array.from({ length: 60 }, () => ({ byteLength: 100_000 }))

  it('shows the item count, the total size and an estimated range', () => {
    const summary = bulkSummary(items)
    expect(summary.itemCount).toBe(60)
    expect(summary.totalBytes).toBe(6_000_000)
    expect(summary.estimateRangeMs[0]).toBeLessThan(summary.estimateRangeMs[1])
  })

  it('runs in batches', () => {
    const batches = bulkBatches(items)
    expect(batches).toHaveLength(3)
    expect(batches[0]).toHaveLength(BULK_BATCH_SIZE)
    expect(batches[2]).toHaveLength(10)
    expect(batches.flat()).toHaveLength(60)
  })

  it('stops without half writing an item', () => {
    const all = ['a', 'b', 'c', 'd']
    const result = stopBulk(['a', 'b'], all)
    expect(result).toEqual({ rewritten: ['a', 'b'], remaining: ['c', 'd'], halfWritten: null })
  })

  it('refuses to start while holds cover more than half the items', () => {
    expect(refusesBulk(6, 10).refused).toBe(true)
    expect(refusesBulk(5, 10).refused).toBe(false)
    expect(refusesBulk(0, 0).refused).toBe(false)
  })

  it('keeps the record for a year', () => {
    expect(BULK_RECORD_RETENTION_DAYS).toBe(365)
  })
})

describe('a build that drops an algorithm', () => {
  it('refuses with one line naming the algorithm and the build that reads it', () => {
    expect(unreadableLine('scrypt', '2026.09')).toEqual({
      key: 'vault.cost.unknownAlgorithm',
      params: { algorithm: 'scrypt', version: '2026.09' },
    })
  })

  it('shows no partial content', () => {
    expect(showsPartialContent()).toBe(false)
  })

  it('keeps a support matrix in the help', () => {
    const matrix = supportMatrix()
    expect(matrix).toHaveLength(SUPPORTED_ALGORITHMS.length)
    expect(matrix.map((row) => row.algorithm)).toEqual([...SUPPORTED_ALGORITHMS])
  })
})

describe('a hardware accelerator', () => {
  const base = { algorithm: 'pbkdf2-sha256', iterations: 600_000, salt: salt(9) }

  it('derives the same key as the software path', () => {
    expect(deriveKey({ ...base, hardwareAccelerator: true })).toBe(
      deriveKey({ ...base, hardwareAccelerator: false }),
    )
  })

  it('derives a different key for a different count', () => {
    expect(deriveKey({ ...base, iterations: 600_001, hardwareAccelerator: true })).not.toBe(
      deriveKey({ ...base, hardwareAccelerator: true }),
    )
  })

  it('stores parameters and not the implementation', () => {
    expect(recordStoresImplementation()).toBe(false)
  })

  it('never changes the count', () => {
    expect(acceleratorChangesCount()).toBe(false)
  })
})

describe('a salt per wrapped key', () => {
  it('is at least sixteen bytes', () => {
    expect(MIN_SALT_BYTES).toBe(16)
    expect(checkSalt({ salt: salt(10), existingSalts: [] }).ok).toBe(true)
  })

  it('refuses a short salt and retries', () => {
    const result = checkSalt({ salt: 'aabb', existingSalts: [], saltBytes: 2 })
    expect(result.ok).toBe(false)
    expect(result.retried).toBe(true)
    expect(result.line).toEqual({ key: 'vault.cost.saltTooShort' })
  })

  it('refuses a reused salt without saying which key held it', () => {
    const result = checkSalt({ salt: salt(11), existingSalts: [salt(11)] })
    expect(result.ok).toBe(false)
    expect(result.retried).toBe(true)
    expect(result.revealsWhichKey).toBe(false)
    expect(result.line).toEqual({ key: 'vault.cost.saltReused' })
  })

  it('is not a secret and is not checked across vaults', () => {
    expect(saltIsSecret()).toBe(false)
    expect(crossVaultSaltCheck()).toBe(false)
  })
})

describe('a device below the supported class', () => {
  it('states the wait a person can expect', () => {
    expect(DEVICE_CLASS.waitRangeMs).toEqual([1_500, 6_000])
  })

  it('has no lower cost setting', () => {
    expect(lowerCostSettingExists()).toBe(false)
  })

  it('offers the recovery path when the derivation cannot finish in ten minutes', () => {
    expect(verySlowDevice(5 * MINUTE_MS)).toEqual({ showRecovery: false })
    expect(verySlowDevice(10 * MINUTE_MS)).toEqual({ showRecovery: false })
    expect(verySlowDevice(10 * MINUTE_MS + 1)).toEqual({ showRecovery: true })
  })
})

describe('a workspace policy', () => {
  it('accepts a minimum at or below the default', () => {
    expect(workspacePolicy(CURRENT_DEFAULT.iterations).refused).toBe(false)
    expect(workspacePolicy(100_000)).toEqual({ minIterations: 100_000, refused: false, line: null })
  })

  it('refuses a minimum above the default', () => {
    const result = workspacePolicy(CURRENT_DEFAULT.iterations + 1)
    expect(result.refused).toBe(true)
    expect(result.line).toEqual({ key: 'vault.cost.policyAboveDefault' })
  })

  it('prompts each member once with the count and the time, and can be dismissed', () => {
    const prompt = memberPrompt({ affectedCount: 12, estimateMs: 4 * MINUTE_MS })
    expect(prompt.shown).toBe(true)
    expect(prompt.dismissible).toBe(true)
    expect(prompt.line.params).toEqual({ items: 12, minutes: 4 })
  })

  it('shows no prompt when nothing is affected', () => {
    expect(memberPrompt({ affectedCount: 0, estimateMs: 0 }).shown).toBe(false)
  })

  it('reports items and not people, and rewrites nothing without the member', () => {
    expect(reportCountsItems()).toBe(true)
    expect(policyRewritesWithoutAction()).toBe(false)
  })
})

describe('the seven limits and the conflict rule', () => {
  it('lists seven limits', () => {
    expect(COST_LIMITS).toHaveLength(7)
    expect(new Set(COST_LIMITS).size).toBe(7)
  })

  it('resolves a conflict for the security rule and records it as a decision', () => {
    expect(COST_CONFLICT_RULE).toEqual({ resolvesFor: 'security', recordedAs: 'decision' })
  })
})
