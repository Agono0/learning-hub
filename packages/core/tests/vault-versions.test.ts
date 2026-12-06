/**
 * Vault item versions and comparisons (spec 27.39 ENC-380 to ENC-389, spec 27.110 ENC-1076 to
 * ENC-1083). Every rule the entries state has a case here, and the crypto cases assert the
 * properties the entries promise: a whole body per version, its own key, the item and the
 * version number bound into the associated data, and nothing readable when either is changed.
 */
import { describe, expect, it } from 'vitest'

import {
  DIFF_CONFIRM_BYTES,
  MAX_VERSIONS_PER_ITEM,
  MIN_VERSIONS_PER_ITEM,
  PINNED_VERSIONS_LIMIT,
  REVEAL_SECONDS,
  VERSION_PAGE_SIZE,
  appendVersion,
  applyLoweredLimit,
  authorFromSignature,
  authorLabel,
  comparisonCopyConfirm,
  comparisonCopyLog,
  comparisonLimits,
  comparisonSession,
  comparisonWarning,
  contentFingerprint,
  crossDeviceVersion,
  deleteItemVersions,
  diffAvailability,
  diffFields,
  diffGuard,
  diffLines,
  historyLimits,
  newFingerprintKey,
  normalizeVersionLimit,
  openVersion,
  pinVersion,
  restoreHistoryPlan,
  restoreVersion,
  revealWindow,
  rotationRewrapsVersions,
  saveOrder,
  sealVersion,
  SIZE_BAND_BYTES,
  SIZE_BAND_KB,
  sizeBand,
  storageCost,
  unwrapFingerprintKey,
  versionAccessFollowsItem,
  versionBodyState,
  versionCountHeader,
  versionListEntry,
  versionListPage,
  versionListRefusal,
  versionMetadataAuthentication,
  wrapFingerprintKey,
  type VersionRecord,
} from '../src/private-vault/versions'

const VAULT = 'vault-1'
const ITEM = 'item-1'

function key(): Promise<CryptoKey> {
  return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, [
    'encrypt',
    'decrypt',
  ]) as Promise<CryptoKey>
}

function record(over: Partial<VersionRecord> = {}): VersionRecord {
  return {
    itemId: ITEM,
    version: 1,
    savedAt: 1_700_000_000_000,
    author: 'Ahmed',
    authorUnverified: false,
    pinned: false,
    restoredFrom: null,
    fingerprint: 'f1',
    bytes: 512,
    sealed: { v: 1, iv: 'iv', ciphertext: 'ct', wrappedKey: { iv: 'kiv', wrapped: 'kw' } },
    ...over,
  }
}

describe('ENC-380 every version is its own ciphertext', () => {
  it('seals a whole body and opens it again', async () => {
    const k = await key()
    const { sealed, bytes } = await sealVersion(k, VAULT, ITEM, 3, 'hello secret')
    expect(bytes).toBeGreaterThan(0)
    expect(sealed.v).toBe(1)
    await expect(openVersion(k, VAULT, ITEM, 3, sealed)).resolves.toBe('hello secret')
  })

  it('gives each version its own nonce and its own wrapped content key', async () => {
    const k = await key()
    const a = await sealVersion(k, VAULT, ITEM, 1, 'same text')
    const b = await sealVersion(k, VAULT, ITEM, 1, 'same text')
    expect(a.sealed.iv).not.toBe(b.sealed.iv)
    expect(a.sealed.wrappedKey.wrapped).not.toBe(b.sealed.wrappedKey.wrapped)
    expect(a.sealed.ciphertext).not.toBe(b.sealed.ciphertext)
  })

  it('refuses a version moved to another item', async () => {
    const k = await key()
    const { sealed } = await sealVersion(k, VAULT, ITEM, 2, 'body')
    await expect(openVersion(k, VAULT, 'item-2', 2, sealed)).rejects.toThrow('bad_item')
  })

  it('refuses a version renumbered', async () => {
    const k = await key()
    const { sealed } = await sealVersion(k, VAULT, ITEM, 2, 'body')
    await expect(openVersion(k, VAULT, ITEM, 3, sealed)).rejects.toThrow('bad_item')
  })

  it('refuses another vault key', async () => {
    const k = await key()
    const other = await key()
    const { sealed } = await sealVersion(k, VAULT, ITEM, 1, 'body')
    await expect(openVersion(other, VAULT, ITEM, 1, sealed)).rejects.toThrow('bad_item')
  })

  it('writes the version before the pointer moves', () => {
    expect(saveOrder()).toEqual({
      steps: ['version', 'pointer'],
      crashLeaves: 'old-current',
      leavesDanglingPointer: false,
    })
  })

  it('keeps the fingerprint keyed, and different per vault', async () => {
    const k = await key()
    const fp = newFingerprintKey()
    expect(contentFingerprint(fp, 'same')).toBe(contentFingerprint(fp, 'same'))
    expect(contentFingerprint(fp, 'same')).not.toBe(contentFingerprint(fp, 'other'))
    const slot = await wrapFingerprintKey(k, VAULT, fp)
    const back = await unwrapFingerprintKey(k, VAULT, slot)
    expect([...back]).toEqual([...fp])
    const other = newFingerprintKey()
    expect(contentFingerprint(other, 'same')).not.toBe(contentFingerprint(fp, 'same'))
  })
})

describe('ENC-381 and ENC-1079 how many versions are kept', () => {
  it('defaults to 200 and clamps to 10..200', () => {
    expect(normalizeVersionLimit(undefined).limit).toBe(MAX_VERSIONS_PER_ITEM)
    expect(normalizeVersionLimit(undefined).defaulted).toBe(true)
    expect(normalizeVersionLimit(5)).toEqual({
      limit: MIN_VERSIONS_PER_ITEM,
      defaulted: false,
      clamped: true,
      refusal: 'out-of-range',
      key: 'vaultitems.history.limitRange',
      params: { min: MIN_VERSIONS_PER_ITEM, max: MAX_VERSIONS_PER_ITEM },
    })
    expect(normalizeVersionLimit(900).limit).toBe(MAX_VERSIONS_PER_ITEM)
    expect(normalizeVersionLimit(40).limit).toBe(40)
  })

  it('names the refusal a surface can switch on, and only when there was one', () => {
    // A count inside the range was taken as it came, so there is nothing to explain.
    expect(normalizeVersionLimit(40).refusal).toBeNull()
    expect(normalizeVersionLimit(40).key).toBe('vaultitems.history.limit')
    // A number that is not a count is defaulted, not refused: no number was rejected.
    expect(normalizeVersionLimit('many').refusal).toBeNull()
    expect(normalizeVersionLimit('many').defaulted).toBe(true)
    // Both edges are refusals, and each carries the range its sentence names.
    for (const asked of [MIN_VERSIONS_PER_ITEM - 1, MAX_VERSIONS_PER_ITEM + 1]) {
      const decision = normalizeVersionLimit(asked)
      expect(decision.refusal).toBe('out-of-range')
      expect(decision.key).toBe('vaultitems.history.limitRange')
      expect(decision.params).toEqual({ min: MIN_VERSIONS_PER_ITEM, max: MAX_VERSIONS_PER_ITEM })
    }
  })

  it('stores identical content once and writes no version', () => {
    const plan = appendVersion({
      versions: [record({ fingerprint: 'same' })],
      fingerprint: 'same',
      savedAt: 1,
      limit: 200,
    })
    expect(plan.deduped).toBe(true)
    expect(plan.writeVersion).toBeNull()
    expect(plan.dropped).toEqual([])
  })

  it('writes the next number and drops the oldest past the count', () => {
    const versions = Array.from({ length: 10 }, (_, i) =>
      record({ version: 10 - i, fingerprint: `f${10 - i}` }),
    )
    const plan = appendVersion({ versions, fingerprint: 'new', savedAt: 2, limit: 10 })
    expect(plan.writeVersion).toBe(11)
    expect(plan.dropped).toEqual([1])
    expect(plan.historyEntry).toBe('vaultitems.history.dropped')
    expect(plan.pointerAfterWrite).toBe(true)
  })

  it('removes version 1 when version 201 arrives (ENC-1079 rule 5)', () => {
    const versions = Array.from({ length: 200 }, (_, i) =>
      record({ version: 200 - i, fingerprint: `f${200 - i}` }),
    )
    const plan = appendVersion({
      versions,
      fingerprint: 'fresh',
      savedAt: 3,
      limit: MAX_VERSIONS_PER_ITEM,
    })
    expect(plan.writeVersion).toBe(201)
    expect(plan.dropped).toEqual([1])
  })

  it('never drops a pinned version and keeps pins out of the count', () => {
    const versions = Array.from({ length: 11 }, (_, i) =>
      record({ version: 11 - i, fingerprint: `f${11 - i}`, pinned: i === 10 }),
    )
    const plan = appendVersion({ versions, fingerprint: 'new', savedAt: 4, limit: 10 })
    expect(plan.writeVersion).toBe(12)
    expect(plan.dropped).toEqual([2])
    expect(plan.dropped).not.toContain(1)
  })

  it('refuses a pin past the pin limit', () => {
    const versions = Array.from({ length: PINNED_VERSIONS_LIMIT }, (_, i) =>
      record({ version: i + 1, pinned: true }),
    )
    expect(pinVersion({ versions, version: 1 }).pinned).toBe(false)
    expect(pinVersion({ versions, version: 1 }).key).toBe('vaultitems.history.pinLimit')
    expect(pinVersion({ versions, version: 1 }).params).toEqual({ max: PINNED_VERSIONS_LIMIT })
    expect(pinVersion({ versions: [record()], version: 1 }).pinned).toBe(true)
  })

  it('tells a surface which refusal it hit, and does not call a missing version a limit', () => {
    const full = Array.from({ length: PINNED_VERSIONS_LIMIT }, (_, i) =>
      record({ version: i + 1, pinned: true }),
    )
    const refused = pinVersion({ versions: full, version: 1 })
    expect(refused.refusal).toBe('pin-limit')
    expect(refused.pinned).toBe(false)
    // The sentence a surface shows for a refused pin names the number the refusal used.
    expect(refused.key).toBe('vaultitems.history.pinLimit')
    expect(refused.params.max).toBe(PINNED_VERSIONS_LIMIT)

    // A version that is not in the list is not the pin limit, and must not borrow its sentence.
    const missing = pinVersion({ versions: full, version: 99 })
    expect(missing.refusal).toBe('missing')
    expect(missing.key).not.toBe('vaultitems.history.pinLimit')

    // A pin that happened has no refusal to explain.
    const allowed = pinVersion({ versions: [record({ version: 1 })], version: 1 })
    expect(allowed.refusal).toBeNull()
    expect(allowed.pinned).toBe(true)
  })

  it('applies a lowered limit only to new versions', () => {
    const versions = [record({ version: 1 }), record({ version: 2 })]
    expect(applyLoweredLimit({ versions, limit: 10 })).toEqual({
      dropped: [],
      kept: 2,
      appliesTo: 'new-versions',
    })
  })

  it('states the cap as a count and never as days', () => {
    expect(MAX_VERSIONS_PER_ITEM).toBe(200)
    expect(historyLimits()).not.toContain('vaultitems.history.retentionDays')
  })
})

describe('ENC-383 restoring an old version', () => {
  const versions = [record({ version: 3 }), record({ version: 2 }), record({ version: 1 })]

  it('writes a new version and keeps the old one', () => {
    const plan = restoreVersion({ versions, version: 1, canWrite: true })
    expect(plan.allowed).toBe(true)
    expect(plan.writesVersion).toBe(4)
    expect(plan.restoredFrom).toBe(1)
    expect(plan.keepsOldVersion).toBe(true)
    expect(plan.differenceCount).toBe(2)
  })

  it('refuses without write access, naming the missing permission', () => {
    const plan = restoreVersion({ versions, version: 1, canWrite: false })
    expect(plan.allowed).toBe(false)
    expect(plan.refusal).toBe('no-write-access')
    expect(plan.key).toBe('vaultitems.history.noWrite')
  })

  it('shows an unopenable version as unopenable rather than as content', () => {
    const plan = restoreVersion({ versions, version: 2, canWrite: true, unopenable: true })
    expect(plan.allowed).toBe(false)
    expect(plan.refusal).toBe('unopenable')
  })

  it('allows a restore under a legal hold', () => {
    expect(restoreVersion({ versions, version: 1, canWrite: true, legalHold: true }).allowed).toBe(
      true,
    )
  })
})

describe('ENC-384 what a version list reveals', () => {
  it('shows four fields and no content', () => {
    expect(versionListEntry(record({ bytes: 10_000 }))).toEqual({
      version: 1,
      author: 'Ahmed',
      savedAt: 1_700_000_000_000,
      sizeBand: 'small',
    })
    expect(Object.keys(versionListEntry(record())).sort()).toEqual([
      'author',
      'savedAt',
      'sizeBand',
      'version',
    ])
  })

  it('bands the size instead of showing exact bytes', () => {
    expect(sizeBand(100)).toBe('tiny')
    expect(sizeBand(10_000)).toBe('small')
    expect(sizeBand(200_000)).toBe('medium')
    expect(sizeBand(900_000)).toBe('large')
  })

  it('bands at the edge the badge prints, inclusive and in bytes', () => {
    expect(SIZE_BAND_KB).toEqual({ tiny: 4, small: 64, medium: 256 })
    expect(SIZE_BAND_BYTES).toEqual({ tiny: 4096, small: 65536, medium: 262144 })
    expect(sizeBand(SIZE_BAND_BYTES.tiny)).toBe('tiny')
    expect(sizeBand(SIZE_BAND_BYTES.tiny + 1)).toBe('small')
    expect(sizeBand(SIZE_BAND_BYTES.small)).toBe('small')
    expect(sizeBand(SIZE_BAND_BYTES.small + 1)).toBe('medium')
    expect(sizeBand(SIZE_BAND_BYTES.medium)).toBe('medium')
    expect(sizeBand(SIZE_BAND_BYTES.medium + 1)).toBe('large')
  })

  it('pages at 50 versions', () => {
    const versions = Array.from({ length: 120 }, (_, i) => record({ version: i + 1 }))
    const first = versionListPage({ versions, page: 1 })
    expect(first.pageSize).toBe(VERSION_PAGE_SIZE)
    expect(first.entries).toHaveLength(VERSION_PAGE_SIZE)
    expect(first.pages).toBe(3)
    expect(first.entries[0].version).toBe(120)
    expect(first.carriesContent).toBe(false)
    expect(first.carriesExactBytes).toBe(false)
  })

  it('names an unnamed author as unknown and never guesses', () => {
    expect(authorLabel(null).key).toBe('vaultitems.history.unknownAuthor')
    expect(authorLabel('  ').name).toBeNull()
    expect(authorLabel('Ahmed')).toEqual({ name: 'Ahmed', key: null })
  })

  it('refuses the list with the same refusal as the item', () => {
    expect(versionListRefusal(false)).toEqual({
      allowed: false,
      key: 'vaultitems.history.noAccess',
      matchesItemDenial: true,
    })
  })

  it('shows the count in the item header and authenticates the metadata', () => {
    expect(versionCountHeader([record(), record({ version: 2 })]).count).toBe(2)
    expect(versionMetadataAuthentication()).toEqual({
      coveredBy: 'item-header',
      reorderDetectable: true,
      backdateDetectable: true,
    })
  })
})

describe('ENC-386 and ENC-387 access and cost', () => {
  it('follows item access for list, compare and restore', () => {
    expect(versionAccessFollowsItem({ canReadItem: true, canWriteItem: false })).toEqual({
      canList: true,
      canCompare: true,
      canRestore: false,
      separateGrant: false,
    })
    expect(versionAccessFollowsItem({ canReadItem: false, canWriteItem: true }).canList).toBe(false)
  })

  it('rewraps every version and re-encrypts no body on rotation', () => {
    expect(rotationRewrapsVersions({ versions: [record(), record({ version: 2 })] })).toEqual({
      rewrapped: 2,
      bodiesReencrypted: 0,
    })
  })

  it('measures history from the ciphertext and warns at 80 percent', () => {
    const cost = storageCost({
      versions: [record({ bytes: 400 }), record({ version: 2, bytes: 400 })],
      currentBytes: 200,
      quotaBytes: 1000,
    })
    expect(cost.historyBytes).toBe(800)
    expect(cost.totalBytes).toBe(1000)
    expect(cost.share).toBe(1)
    expect(cost.warning).toBe('vaultitems.history.quota')
    expect(cost.remedies).toEqual(['lowerCount', 'pinFewer'])
    expect(cost.refusesSaveWhileCurrentFits).toBe(false)
    expect(cost.pinnedExcludedFromSuggestion).toBe(true)
  })

  it('lists the five largest unpinned versions and no pinned ones', () => {
    const versions = [
      record({ version: 1, bytes: 900, pinned: true }),
      record({ version: 2, bytes: 10 }),
      record({ version: 3, bytes: 20 }),
      record({ version: 4, bytes: 30 }),
      record({ version: 5, bytes: 40 }),
      record({ version: 6, bytes: 50 }),
      record({ version: 7, bytes: 60 }),
    ]
    const cost = storageCost({ versions, currentBytes: 0, quotaBytes: null })
    expect(cost.largestFive).toHaveLength(5)
    expect(cost.largestFive.map((v) => v.version)).toEqual([7, 6, 5, 4, 3])
  })
})

describe('ENC-388 history after a device restore', () => {
  it('fetches metadata only, bounded per item', () => {
    const versions = Array.from({ length: 30 }, (_, i) => record({ version: i + 1 }))
    const plan = restoreHistoryPlan({ versions, limit: 200 })
    expect(plan.fetchesBodies).toBe(false)
    expect(plan.metadataCount).toBe(30)
    expect(plan.bodyFetch).toBe('on-demand')
  })

  it('queues an offline body and offers a retry when online', () => {
    expect(versionBodyState({ online: false, fetched: false }).state).toBe('queued')
    expect(versionBodyState({ online: true, fetched: false }).state).toBe('unavailable')
    expect(versionBodyState({ online: true, fetched: false }).retry).toBe(true)
    expect(versionBodyState({ online: true, fetched: true }).state).toBe('available')
  })
})

describe('ENC-1081 who authored a version', () => {
  it('flags a bad signature and keeps the version', () => {
    const author = authorFromSignature({ signedName: 'Ahmed', verified: false, removed: false })
    expect(author.flagged).toBe(true)
    expect(author.key).toBe('vaultitems.history.badSignature')
    expect(author.fromSignature).toBe(true)
  })

  it('keeps a removed person under the name they had', () => {
    expect(authorFromSignature({ signedName: 'Mona', verified: true, removed: true })).toEqual({
      author: 'Mona',
      flagged: false,
      key: 'vaultitems.history.formerMember',
      fromSignature: true,
    })
  })
})

describe('ENC-385 and ENC-1076 comparing two versions', () => {
  it('diffs text locally and sends nothing', () => {
    expect(diffLines('a\nb', 'a\nc')).toEqual([
      { kind: 'same', text: 'a' },
      { kind: 'removed', text: 'b' },
      { kind: 'added', text: 'c' },
    ])
    expect(diffLines('a\nb', 'a\nb')).toEqual([
      { kind: 'same', text: 'a' },
      { kind: 'same', text: 'b' },
    ])
  })

  it('asks before drawing a comparison over a megabyte', () => {
    expect(diffGuard({ previousBytes: 10, nextBytes: 10 }).needsConfirm).toBe(false)
    const big = diffGuard({ previousBytes: DIFF_CONFIRM_BYTES, nextBytes: 1 })
    expect(big.needsConfirm).toBe(true)
    expect(big.key).toBe('vaultitems.compare.confirmLarge')
  })

  it('shows that a secret field changed and not its values', () => {
    const fields = diffFields({
      previous: { password: 'old', url: 'a.example' },
      next: { password: 'new', url: 'a.example' },
      secretFields: ['password'],
      revealed: [],
      changedAt: 1_700_000_000_000,
    })
    const password = fields.find((f) => f.field === 'password')!
    expect(password.changed).toBe(true)
    expect(password.previous).toBeUndefined()
    expect(password.next).toBeUndefined()
    const url = fields.find((f) => f.field === 'url')!
    expect(url.changed).toBe(false)
  })

  it('reveals one value on request and only that one', () => {
    const fields = diffFields({
      previous: { password: 'old', pin: '1111' },
      next: { password: 'new', pin: '2222' },
      secretFields: ['password', 'pin'],
      revealed: ['password'],
      changedAt: 1,
    })
    expect(fields.find((f) => f.field === 'password')!.next).toBe('new')
    expect(fields.find((f) => f.field === 'pin')!.next).toBeUndefined()
  })

  it('hides a reveal again after 15 seconds', () => {
    expect(revealWindow({ revealedAt: 0, now: 0 })).toEqual({
      visible: true,
      secondsLeft: REVEAL_SECONDS,
      perValue: true,
    })
    expect(revealWindow({ revealedAt: 0, now: 15_000 }).visible).toBe(false)
  })

  it('compares nothing when one side will not open', () => {
    const state = diffAvailability({ previousOpens: true, nextOpens: false })
    expect(state.compares).toBe(false)
    expect(state.unavailableSide).toBe('next')
    expect(state.showsFullReplacement).toBe(false)
    expect(diffAvailability({ previousOpens: true, nextOpens: true }).compares).toBe(true)
  })

  it('needs an open vault and saves nothing', () => {
    expect(comparisonSession({ vaultOpen: false })).toEqual({
      runs: false,
      saved: false,
      clearedOnClose: true,
      relocksOnIdle: true,
      key: 'vaultitems.compare.locked',
    })
    expect(comparisonWarning()).toEqual({
      key: 'vaultitems.compare.warning',
      screenProtection: true,
    })
  })

  it('names a version this device does not hold and offers an encrypted sync', () => {
    expect(crossDeviceVersion({ held: false, keyLost: false })).toEqual({
      state: 'not-synced',
      key: 'vaultitems.compare.notSynced',
      offersEncryptedSync: true,
      fetchesPlaintext: false,
    })
    expect(crossDeviceVersion({ held: false, keyLost: true }).state).toBe('unreadable')
  })

  it('needs a confirm naming the secret fields before a copy', () => {
    const blocked = comparisonCopyConfirm({ secretFields: ['password'], confirmed: false })
    expect(blocked.allowed).toBe(false)
    expect(blocked.namesSecretFields).toEqual(['password'])
    expect(blocked.savesFile).toBe(false)
    const allowed = comparisonCopyConfirm({ secretFields: ['password'], confirmed: true })
    expect(allowed.allowed).toBe(true)
    expect(comparisonCopyLog()).toEqual({ event: 'vault.compare.copied', content: null })
  })

  it('states its limits, one sentence each', () => {
    expect(comparisonLimits()).toHaveLength(6)
    expect(historyLimits()).toHaveLength(7)
  })
})

describe('ENC-389 what keeping history cannot promise', () => {
  it('deletes every version with the item, in the same operation', () => {
    expect(
      deleteItemVersions({ itemId: ITEM, versions: [record(), record({ version: 2 })] }),
    ).toEqual({ deleted: 2, remaining: 0, sameOperation: true, historyAfterwards: false })
  })
})
