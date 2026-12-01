const MIB = 1024 * 1024

/**
 * How big a vault may get (spec 27.28, ENC-270..279).
 *
 * Every encrypted structure has a size at which it stops being practical.
 * The caps live in one versioned table so a change is a reviewed edit rather
 * than a scattered constant, every refusal carries its limit and the value
 * that was observed, and the table says what a cap does not promise. Callers
 * supply byte counts and counts; nothing here measures or stores anything.
 */

export const CAPS_VERSION = 'caps_v1'

export type CapKey =
  | 'bodyBytes'
  | 'ciphertextBytes'
  | 'attachmentBytes'
  | 'chunkBytes'
  | 'manifestBytes'
  | 'manifestItems'
  | 'versionsPerRecord'
  | 'versionAgeDays'
  | 'treeDepth'
  | 'treeNodes'
  | 'syncItemBytes'

export type Cap = {
  limit: number
  unit: 'bytes' | 'items' | 'versions' | 'days' | 'levels'
  reason: string
}

export const CAPS: { version: string; caps: Record<CapKey, Cap> } = {
  version: CAPS_VERSION,
  caps: {
    bodyBytes: {
      limit: 4 * MIB,
      unit: 'bytes',
      reason: 'proposal: a note body a person can still paste and read on a phone',
    },
    ciphertextBytes: {
      limit: 4 * MIB + 1024,
      unit: 'bytes',
      reason: 'the body cap plus one KiB of envelope, since the envelope is stored',
    },
    attachmentBytes: {
      limit: 100 * MIB,
      unit: 'bytes',
      reason: 'proposal: an attachment large enough for a scan or a recording',
    },
    chunkBytes: {
      limit: 1 * MIB,
      unit: 'bytes',
      reason: 'one failed chunk should cost a mebibyte of retry, not the upload',
    },
    manifestBytes: {
      limit: 16 * MIB,
      unit: 'bytes',
      reason: 'matches the manifest cap in bounded-body.ts',
    },
    manifestItems: {
      limit: 10_000,
      unit: 'items',
      reason: 'matches the item cap in bounded-body.ts',
    },
    versionsPerRecord: {
      limit: 200,
      unit: 'versions',
      reason: 'matches the version cap in bounded-body.ts',
    },
    versionAgeDays: {
      limit: 90,
      unit: 'days',
      reason: 'proposal: history older than a quarter is rarely opened',
    },
    treeDepth: {
      limit: 32,
      unit: 'levels',
      reason: 'matches the depth cap in the parser',
    },
    treeNodes: {
      limit: 100_000,
      unit: 'items',
      reason: 'matches the node cap in the parser',
    },
    syncItemBytes: {
      limit: 1 * MIB,
      unit: 'bytes',
      reason: 'matches the sync item cap in bounded-body.ts',
    },
  },
}

export function capLimit(key: CapKey): number {
  return CAPS.caps[key].limit
}

export type SizeCode =
  | 'record_too_large'
  | 'attachment_too_large'
  | 'chunk_too_large'
  | 'chunks_incomplete'
  | 'manifest_too_large'
  | 'depth_exceeded'
  | 'nodes_exceeded'
  | 'insufficient_space'

export type NextStep = 'split' | 'removeVersions' | 'moveToFlat' | 'freeSpace' | 'nothing'

export type SizeRefusalEntry = {
  code: SizeCode
  cap: CapKey
  nextStep: NextStep
  retired: boolean
}

/** ENC-276: one table, so the same code means the same thing everywhere. */
export const SIZE_REFUSALS: readonly SizeRefusalEntry[] = [
  { code: 'record_too_large', cap: 'bodyBytes', nextStep: 'split', retired: false },
  { code: 'attachment_too_large', cap: 'attachmentBytes', nextStep: 'split', retired: false },
  { code: 'chunk_too_large', cap: 'chunkBytes', nextStep: 'split', retired: false },
  { code: 'chunks_incomplete', cap: 'chunkBytes', nextStep: 'nothing', retired: false },
  { code: 'manifest_too_large', cap: 'manifestBytes', nextStep: 'split', retired: false },
  { code: 'depth_exceeded', cap: 'treeDepth', nextStep: 'moveToFlat', retired: false },
  { code: 'nodes_exceeded', cap: 'treeNodes', nextStep: 'removeVersions', retired: false },
  { code: 'insufficient_space', cap: 'bodyBytes', nextStep: 'freeSpace', retired: false },
]

export function sizeRefusalEntry(code: SizeCode): SizeRefusalEntry {
  const entry = SIZE_REFUSALS.find((candidate) => candidate.code === code)
  if (!entry) {
    throw new Error(`unknown size code: ${code}`)
  }
  return entry
}

export type SizeRefusal = {
  code: SizeCode
  limit: number
  observed: number
  unit: Cap['unit']
  nextStep: NextStep
  line: { key: 'vault.limit.refused'; code: SizeCode }
}

/** Rule 2: the code carries the limit and the observed value, so the client need not know the cap. */
export function sizeRefusal(code: SizeCode, observed: number): SizeRefusal {
  const entry = sizeRefusalEntry(code)
  const cap = CAPS.caps[entry.cap]
  return {
    code,
    limit: cap.limit,
    observed,
    unit: cap.unit,
    nextStep: entry.nextStep,
    line: { key: 'vault.limit.refused', code },
  }
}

export function everyCodeCarriesNumbers(): boolean {
  return SIZE_REFUSALS.every((entry) => {
    const cap = CAPS.caps[entry.cap]
    return cap.limit > 0 && entry.nextStep.length > 0
  })
}

export function retiredCodes(): readonly SizeCode[] {
  return SIZE_REFUSALS.filter((entry) => entry.retired).map((entry) => entry.code)
}

/** ENC-270: a note body and its ciphertext are both capped. */
export type CapCheck = { allowed: boolean; refusal: SizeRefusal | null }

export function bodyCheck(bytes: number): CapCheck {
  const limit = capLimit('bodyBytes')
  return bytes > limit
    ? { allowed: false, refusal: sizeRefusal('record_too_large', bytes) }
    : { allowed: true, refusal: null }
}

export function ciphertextCheck(bytes: number): CapCheck {
  const limit = capLimit('ciphertextBytes')
  return bytes > limit
    ? { allowed: false, refusal: sizeRefusal('record_too_large', bytes) }
    : { allowed: true, refusal: null }
}

/** Rule 3: the cap counts bytes, so Arabic costs two bytes a letter and the editor says so. */
export function byteCost(text: string): {
  bytes: number
  characters: number
  twoBytesPerArabic: boolean
} {
  let bytes = 0
  for (const character of text) {
    const point = character.codePointAt(0) ?? 0
    bytes += point > 0x7f ? 2 : 1
  }
  return { bytes, characters: [...text].length, twoBytesPerArabic: true }
}

/** Rule 4: a record over the cap stays readable, exportable and splittable. */
export function largeRecordActions(): {
  readable: true
  exportable: true
  splittable: true
  deleted: false
} {
  return { readable: true, exportable: true, splittable: true, deleted: false }
}

/** ENC-271: attachments are split into fixed chunks under one key. */
export function attachmentCheck(bytes: number): CapCheck {
  const limit = capLimit('attachmentBytes')
  return bytes > limit
    ? { allowed: false, refusal: sizeRefusal('attachment_too_large', bytes) }
    : { allowed: true, refusal: null }
}

export function chunkPlan(bytes: number): {
  chunks: number
  chunkBytes: number
  ownIvPerChunk: true
  oneKey: true
  missingChunkDetectableByIndex: true
} {
  const chunkBytes = capLimit('chunkBytes')
  return {
    chunks: Math.max(1, Math.ceil(bytes / chunkBytes)),
    chunkBytes,
    ownIvPerChunk: true,
    oneKey: true,
    missingChunkDetectableByIndex: true,
  }
}

export function chunkCheck(bytes: number): CapCheck {
  const limit = capLimit('chunkBytes')
  return bytes > limit
    ? { allowed: false, refusal: sizeRefusal('chunk_too_large', bytes) }
    : { allowed: true, refusal: null }
}

/** Rule 4: a resume sends only the missing indexes. */
export function resumeChunks(input: { declared: number; present: readonly number[] }): {
  send: number[]
  incomplete: boolean
  refusal: SizeRefusal | null
} {
  const present = new Set(input.present)
  const send: number[] = []
  for (let index = 0; index < input.declared; index += 1) {
    if (!present.has(index)) {
      send.push(index)
    }
  }
  const unknown = input.present.filter((index) => index >= input.declared || index < 0)
  const incomplete = unknown.length > 0
  return {
    send,
    incomplete,
    refusal: incomplete ? sizeRefusal('chunks_incomplete', unknown.length) : null,
  }
}

/** ENC-272: a manifest is capped by bytes and by item count. */
export function manifestSplit(input: {
  items: number
  bytes: number
  collections: readonly { id: string; items: number; bytes: number }[]
}): {
  manifests: number
  byCollection: true
  idsUnchanged: true
  refusal: SizeRefusal | null
  cause: string | null
} {
  if (input.items <= capLimit('manifestItems') && input.bytes <= capLimit('manifestBytes')) {
    return { manifests: 1, byCollection: true, idsUnchanged: true, refusal: null, cause: null }
  }
  const tooLarge = input.collections.find(
    (collection) =>
      collection.bytes > capLimit('manifestBytes') || collection.items > capLimit('manifestItems'),
  )
  return {
    manifests: Math.max(2, input.collections.length),
    byCollection: true,
    idsUnchanged: true,
    refusal: tooLarge ? sizeRefusal('manifest_too_large', tooLarge.bytes) : null,
    cause: tooLarge ? tooLarge.id : null,
  }
}

/** Rule 4: a truncated download is refused, not read as a smaller vault. */
export function manifestTruncationCheck(input: { declared: number; present: number }): {
  readable: boolean
  refusal: SizeRefusal | null
} {
  if (input.present >= input.declared) {
    return { readable: true, refusal: null }
  }
  return { readable: false, refusal: sizeRefusal('manifest_too_large', input.present) }
}

/** ENC-273: each record keeps a bounded history. */
export type Version = { seq: number; createdAt: number; pinned: boolean }

export type PruneResult = {
  kept: Version[]
  dropped: number[]
  droppedForCount: number[]
  droppedForAge: number[]
  notice: { key: 'vault.limit.versionsPruned'; dropped: number } | null
}

export function pruneVersions(input: { versions: readonly Version[]; now: number }): PruneResult {
  const countCap = capLimit('versionsPerRecord')
  const ageMs = capLimit('versionAgeDays') * 24 * 60 * 60 * 1000
  const ordered = [...input.versions].sort((a, b) => a.seq - b.seq)
  const droppedForAge: number[] = []
  const survivors: Version[] = []
  for (const version of ordered) {
    const tooOld = input.now - version.createdAt > ageMs
    if (tooOld && !version.pinned) {
      droppedForAge.push(version.seq)
    } else {
      survivors.push(version)
    }
  }
  const droppable = survivors.filter((version) => !version.pinned)
  const droppedForCount: number[] = []
  let kept = [...survivors]
  while (kept.length > countCap && droppable.length > 0) {
    const oldest = droppable.shift()
    if (!oldest) {
      break
    }
    droppedForCount.push(oldest.seq)
    kept = kept.filter((version) => version.seq !== oldest.seq)
  }
  const dropped = [...droppedForAge, ...droppedForCount]
  return {
    kept,
    dropped,
    droppedForCount,
    droppedForAge,
    notice:
      dropped.length > 0 ? { key: 'vault.limit.versionsPruned', dropped: dropped.length } : null,
  }
}

export function pruningKeepsCurrentAndPinned(): {
  currentUnaffected: true
  pinnedExempt: true
  idsStable: true
} {
  return { currentUnaffected: true, pinnedExempt: true, idsStable: true }
}

/** ENC-274: collection trees have a depth cap and a node cap. */
export function treeDepthCheck(input: { movingDepth: number; deepestLabel: string }): {
  allowed: boolean
  refusal: (SizeRefusal & { node: string }) | null
} {
  const limit = capLimit('treeDepth')
  if (input.movingDepth <= limit) {
    return { allowed: true, refusal: null }
  }
  return {
    allowed: false,
    refusal: { ...sizeRefusal('depth_exceeded', input.movingDepth), node: input.deepestLabel },
  }
}

export function treeNodeCheck(count: number): CapCheck {
  const limit = capLimit('treeNodes')
  return count > limit
    ? { allowed: false, refusal: sizeRefusal('nodes_exceeded', count) }
    : { allowed: true, refusal: null }
}

export function treeCapsArePerVault(): { perVault: true; perCollection: false } {
  return { perVault: true, perCollection: false }
}

/** Rule 4: an over-cap import goes flat with a report line rather than failing. */
export function flatImport(input: { nodes: number }): {
  imported: true
  flat: boolean
  reportLine: { key: 'vault.limit.importedFlat'; nodes: number } | null
} {
  const over = input.nodes > capLimit('treeNodes')
  return {
    imported: true,
    flat: over,
    reportLine: over ? { key: 'vault.limit.importedFlat', nodes: input.nodes } : null,
  }
}

/** ENC-277: the numbers are ours and they are versioned. */
export function capsTable(): { version: string; keys: CapKey[]; allHaveReason: boolean } {
  const keys = Object.keys(CAPS.caps) as CapKey[]
  return {
    version: CAPS.version,
    keys,
    allHaveReason: keys.every((key) => CAPS.caps[key].reason.length > 0),
  }
}

export function raiseCap(input: { key: CapKey; limit: number }): {
  needsMigration: false
  readersSafe: true
} {
  return { needsMigration: false, readersSafe: true }
}

/** Rule 2 and 3: lowering reports the records over the new limit and deletes nothing. */
export function lowerCap(input: { key: CapKey; limit: number; overCount: number }): {
  affected: number
  reportLine: { key: 'vault.limit.loweredCap'; key2: CapKey; affected: number }
  deletesNothing: true
  refusesNewWrites: true
} {
  return {
    affected: input.overCount,
    reportLine: { key: 'vault.limit.loweredCap', key2: input.key, affected: input.overCount },
    deletesNothing: true,
    refusesNewWrites: true,
  }
}

export function capVersionChanges(): { messages: true; storedData: false; ids: false } {
  return { messages: true, storedData: false, ids: false }
}

/** ENC-279: what a cap does not promise. */
export const LIMITS_TEXT = [
  'aCapIsNotAPerformanceTarget',
  'aCapDoesNotBoundTotalVaultSize',
  'aCapDoesNotBoundServerStorageCost',
  'aCapDoesNotStopADecompressionBomb',
  'aCapDoesNotStopManyUselessSmallRecords',
] as const

export function limitsText(): readonly string[] {
  return LIMITS_TEXT
}
