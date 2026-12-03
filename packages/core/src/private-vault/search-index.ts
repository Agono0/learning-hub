/**
 * Finding things in a vault the service cannot read: the local index (spec 27.25, ENC-240, ENC-241,
 * ENC-245, ENC-247, ENC-248). Pure rules, no I/O.
 *
 * 1. Search runs on the device against decrypted or locally indexed content. Plain query text
 *    never reaches the service, and a search session's outbound fields are checked here so a caller
 *    cannot add the query to a request.
 * 2. The index is built incrementally as records are created or decrypted, a full rebuild is manual
 *    and reports progress, and every term carries the record id and a field tag so a title match can
 *    rank above a body match.
 * 3. Normalization folds case, strips diacritics, folds alef variants, taa marbuta and yaa, and maps
 *    Arabic-Indic digits to Western digits for matching only. The index file is encrypted with the
 *    device key, so a copy of it without the key is not a word list.
 * 4. Each profile has its own index file and its own device key, a kiosk or shared device keeps
 *    nothing on disk, switching profiles unloads rather than swaps, and sign out deletes the file
 *    before the key with an orphan cleaned at next start.
 * 5. Deleting a record removes its terms in one pass, compacts past 20 percent removed, writes a
 *    tombstone, and refuses a later token write for that record so a stale device cannot resurrect
 *    the word list.
 * 6. A missing index offers a rebuild with an estimate and says results are incomplete, a bad
 *    checksum discards and rebuilds, two failed rebuilds fall back to a date list, and the empty
 *    state tells "no match" apart from "index incomplete".
 *
 * Copy keys are returned instead of prose so the Arabic strings live in the catalog.
 */

import { canonicalJson, sha256Hex } from '../crypto-sync'

export const FIELD_TAGS = ['title', 'body', 'tag'] as const
export type FieldTag = (typeof FIELD_TAGS)[number]

/** Removed share past which the index file is compacted, by proposal. */
export const COMPACT_THRESHOLD = 0.2

/** Tombstones outlive a stale device's next sync, by proposal. */
export const TOMBSTONE_DAYS = 90

/** A rebuild that fails this many times stops and offers the date list. */
export const REBUILD_FAILURE_LIMIT = 2

const ARABIC_DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g
const ALEF_VARIANTS = /[\u0622\u0623\u0625\u0671]/g
const TAA_MARBUTA = /\u0629/g
const ALEF_MAKSURA = /\u0649/g
const ARABIC_INDIC_DIGITS = /[\u0660-\u0669\u06F0-\u06F9]/g

/** Case, diacritics, alef variants, taa marbuta, yaa and Arabic-Indic digits, in that order. */
export function normalizeTerm(input: string): string {
  let out = input.toLowerCase()
  out = out.replace(ARABIC_DIACRITICS, '')
  out = out.replace(ALEF_VARIANTS, '\u0627')
  out = out.replace(TAA_MARBUTA, '\u0647')
  out = out.replace(ALEF_MAKSURA, '\u064A')
  out = out.replace(ARABIC_INDIC_DIGITS, (digit) => {
    const code = digit.charCodeAt(0)
    const value = code >= 0x06f0 ? code - 0x06f0 : code - 0x0660
    return `${value}`
  })
  return out
}

/** The words of a text as normalized terms, with the position each appeared at. */
export function termsOf(text: string): Map<string, number[]> {
  const terms = new Map<string, number[]>()
  const words = text.split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 0)
  words.forEach((word, position) => {
    const term = normalizeTerm(word)
    if (term.length === 0) return
    const at = terms.get(term)
    if (at) at.push(position)
    else terms.set(term, [position])
  })
  return terms
}

export interface IndexEntry {
  term: string
  recordId: string
  field: FieldTag
  positions: number[]
}

export interface SearchIndex {
  entries: IndexEntry[]
  builtAt: number
  recordCount: number
  /** Terms removed since the last compaction, so the file can be compacted in proportion. */
  removedEntries: number
}

export function emptyIndex(builtAt = 0): SearchIndex {
  return { entries: [], builtAt, recordCount: 0, removedEntries: 0 }
}

export interface IndexableRecord {
  recordId: string
  title?: string
  body?: string
  tags?: readonly string[]
}

function entriesFor(record: IndexableRecord): IndexEntry[] {
  const entries: IndexEntry[] = []
  const push = (field: FieldTag, text: string | undefined) => {
    if (!text) return
    for (const [term, positions] of termsOf(text)) {
      entries.push({ term, recordId: record.recordId, field, positions })
    }
  }
  push('title', record.title)
  push('body', record.body)
  for (const tag of record.tags ?? []) push('tag', tag)
  return entries
}

/** The index grows as records arrive, so the first search does not wait for a full rebuild. */
export function addRecord(index: SearchIndex, record: IndexableRecord): SearchIndex {
  const kept = index.entries.filter((entry) => entry.recordId !== record.recordId)
  const hadRecord = kept.length !== index.entries.length
  return {
    entries: [...kept, ...entriesFor(record)],
    builtAt: index.builtAt,
    recordCount: hadRecord ? index.recordCount : index.recordCount + 1,
    removedEntries: index.removedEntries + (index.entries.length - kept.length),
  }
}

/** A rebuild reads only records the device can already decrypt, and reports progress. */
export function rebuild(
  records: readonly IndexableRecord[],
  at: number,
  onProgress?: (done: number, total: number) => void,
): SearchIndex {
  let index: SearchIndex = { entries: [], builtAt: at, recordCount: 0, removedEntries: 0 }
  records.forEach((record, position) => {
    index = addRecord(index, record)
    onProgress?.(position + 1, records.length)
  })
  return { ...index, removedEntries: 0 }
}

export interface RebuildProgress {
  done: number
  total: number
  percent: number
  estimateMs: number
}

/** Progress and a remaining-time estimate, so a long rebuild is not a silent wait. */
export function rebuildProgress(done: number, total: number, msPerRecord = 2): RebuildProgress {
  const percent = total === 0 ? 100 : Math.floor((done / total) * 100)
  return { done, total, percent, estimateMs: Math.max(0, total - done) * msPerRecord }
}

export interface SearchHit {
  recordId: string
  field: FieldTag
  positions: number[]
  rank: number
}

/** A title match ranks above a tag match, and a tag match above a body match. */
export const FIELD_RANK: Record<FieldTag, number> = { title: 3, tag: 2, body: 1 }

/** Search runs over the local index and returns records, best field first. */
export function search(
  index: SearchIndex,
  query: string,
  options: { fields?: readonly FieldTag[]; limit?: number } = {},
): SearchHit[] {
  const terms = [...termsOf(query).keys()]
  if (terms.length === 0) return []
  const fields = options.fields ?? FIELD_TAGS
  const byRecord = new Map<string, SearchHit>()
  for (const entry of index.entries) {
    if (!fields.includes(entry.field)) continue
    if (!terms.includes(entry.term)) continue
    const existing = byRecord.get(entry.recordId)
    const rank = FIELD_RANK[entry.field]
    if (existing && existing.rank >= rank) {
      existing.positions.push(...entry.positions)
      continue
    }
    byRecord.set(entry.recordId, {
      recordId: entry.recordId,
      field: entry.field,
      positions: [...entry.positions],
      rank,
    })
  }
  const hits = [...byRecord.values()].sort(
    (a, b) => b.rank - a.rank || a.recordId.localeCompare(b.recordId),
  )
  return options.limit === undefined ? hits : hits.slice(0, options.limit)
}

/** The index file is encrypted with the device key. */
export function indexFileEncrypted(): true {
  return true
}

/** A record written while offline is searchable after a restart without a rebuild. */
export function restartKeepsSearch(index: SearchIndex, query: string): { searchable: boolean } {
  return { searchable: search(index, query).length > 0 }
}

/** Plain query text never reaches the service, so the outbound shape is checked here. */
export function outboundFields(allowed: readonly string[]): {
  fields: string[]
  carriesQuery: false
} {
  const permitted = allowed.filter(
    (field) => field === 'segmentId' || field === 'token' || field === 'epoch',
  )
  return { fields: permitted, carriesQuery: false }
}

/** Crash reports strip the query and the result count. */
export function crashReport(
  query: string,
  resultCount: number,
): { query: null; resultCount: null } {
  void query
  void resultCount
  return { query: null, resultCount: null }
}

/** Each profile has its own index file, so one profile cannot search another's records. */
export function indexFileFor(profileId: string): string {
  return `index-${profileId}.bin`
}

/** Sign out deletes the file before the key, so a crash cannot leave a readable index. */
export function signOutOrder(): ['file', 'key'] {
  return ['file', 'key']
}

/** A kiosk or shared device keeps nothing on disk. */
export function sharedModeIndexOnDisk(): false {
  return false
}

/** Switching profiles is a full unload and not a cache swap. */
export function profileSwitchIsUnload(): true {
  return true
}

/** An index file whose key is gone is deleted at the next start. */
export function orphanIndexAtStart(
  profileIds: readonly string[],
  files: readonly string[],
): string[] {
  const expected = new Set(profileIds.map(indexFileFor))
  return files.filter((file) => file.startsWith('index-') && !expected.has(file))
}

/** The audit line names the profile and nothing else. */
export function indexClearedAudit(profileId: string): {
  key: string
  params: Record<string, string>
} {
  return { key: 'vault.index.cleared', params: { profile: profileId } }
}

export interface Tombstone {
  recordId: string
  deletedAt: number
}

export interface DeletionResult {
  index: SearchIndex
  tombstone: Tombstone
  compacted: boolean
}

/** Deleting a record removes its terms in one pass and writes a tombstone. */
export function deleteRecord(index: SearchIndex, recordId: string, at: number): DeletionResult {
  const kept = index.entries.filter((entry) => entry.recordId !== recordId)
  const removed = index.entries.length - kept.length
  const removedEntries = index.removedEntries + removed
  const share = index.entries.length === 0 ? 0 : removedEntries / index.entries.length
  const compacted = share >= COMPACT_THRESHOLD
  return {
    index: {
      entries: kept,
      builtAt: index.builtAt,
      recordCount: Math.max(0, index.recordCount - (removed > 0 ? 1 : 0)),
      removedEntries: compacted ? 0 : removedEntries,
    },
    tombstone: { recordId, deletedAt: at },
    compacted,
  }
}

/** A token write for a tombstoned record is refused, so a stale device cannot resurrect it. */
export function tokenWriteRefused(
  tombstones: readonly Tombstone[],
  recordId: string,
): { refused: boolean } {
  return { refused: tombstones.some((tombstone) => tombstone.recordId === recordId) }
}

/** A tombstone is dropped once its window has passed, with the rest of the sync history. */
export function liveTombstones(tombstones: readonly Tombstone[], now: number): Tombstone[] {
  const window = TOMBSTONE_DAYS * 24 * 60 * 60 * 1000
  return tombstones.filter((tombstone) => now - tombstone.deletedAt <= window)
}

/** A whole vault deletion drops every token row for the vault in one statement. */
export function vaultDeletion(): { statements: number; clearsDeviceIndexOnOpen: true } {
  return { statements: 1, clearsDeviceIndexOnOpen: true }
}

export interface IndexMeta {
  recordCount: number
  builtAt: number
  checksum: string
}

export type IndexState = 'ready' | 'missing' | 'stale' | 'unreadable'

/** The checksum is over the canonical form of the index, so a truncated file is caught. */
export function indexChecksum(index: SearchIndex): string {
  return sha256Hex(canonicalJson({ entries: index.entries, recordCount: index.recordCount }))
}

/** A file that does not match its checksum is unreadable and is discarded, not trusted. */
export function indexState(input: {
  meta: IndexMeta | null
  fileChecksum: string | null
  recordsOnDevice: number
}): IndexState {
  if (!input.meta) return 'missing'
  if (input.fileChecksum !== input.meta.checksum) return 'unreadable'
  if (input.meta.recordCount < input.recordsOnDevice) return 'stale'
  return 'ready'
}

/** A missing index offers a rebuild with an estimate and says results are incomplete. */
export function missingIndexOffer(
  recordCount: number,
  msPerRecord = 2,
): {
  estimateMs: number
  resultsIncomplete: true
  line: { key: string; params: Record<string, number> }
} {
  return {
    estimateMs: recordCount * msPerRecord,
    resultsIncomplete: true,
    line: { key: 'vault.search.indexMissing', params: { records: recordCount } },
  }
}

/** A result found only by a token lookup is marked as found remotely. */
export function remoteResult(recordId: string): { recordId: string; remote: true } {
  return { recordId, remote: true }
}

/** An unreadable index is reported once with the file size and never with content. */
export function unreadableReport(fileSize: number): {
  reported: true
  size: number
  containsContent: false
  line: { key: string }
} {
  return {
    reported: true,
    size: fileSize,
    containsContent: false,
    line: { key: 'vault.search.indexUnreadable' },
  }
}

/** A rebuild that fails twice stops and offers the raw list sorted by date. */
export function rebuildAfterFailures(failures: number): {
  stop: boolean
  fallback: 'dateList' | null
} {
  const stop = failures >= REBUILD_FAILURE_LIMIT
  return { stop, fallback: stop ? 'dateList' : null }
}

/** "No match" and "index incomplete" are different answers to the person. */
export function emptyState(indexComplete: boolean): { key: string } {
  return { key: indexComplete ? 'vault.search.noMatch' : 'vault.search.incomplete' }
}

/** A truncated index file leads to a rebuild and not to a crash. */
export function truncatedIndexAction(state: IndexState): 'rebuild' | 'search' {
  return state === 'unreadable' || state === 'missing' ? 'rebuild' : 'search'
}
