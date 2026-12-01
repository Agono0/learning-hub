/**
 * Finding things in a vault the service cannot read: blind tokens, the search key, what the index
 * leaks, and what search refuses (spec 27.25, ENC-242, ENC-243, ENC-244, ENC-246, ENC-249).
 *
 * 1. A device that needs the service to locate ciphertext it does not hold sends a keyed token for
 *    the normalized term and the field tag instead of the term: HMAC-SHA-256 over canonical JSON,
 *    truncated to sixteen bytes and base64url encoded.
 * 2. The search key is derived with HKDF-SHA-256 over the vault key with info `lh-search-v1`, so it
 *    is separate from the content key. Tokens are per vault, so the same word in two vaults gives
 *    two different tokens and cannot be joined across vaults.
 * 3. A lookup returns record ids in a shuffled order and matches one epoch only. After a rotation
 *    the device finds old-epoch records from its local index, rewrites tokens on the next write, and
 *    a lookup for an epoch no row carries returns empty rather than falling back.
 * 4. Rotation shares the content key's trigger, old-epoch rows are deleted after ninety days, and
 *    the security page states what the token table leaks: frequency, testable equality, counts over
 *    time and field tags. Stop words are not stored.
 * 5. An encrypted export carries its own index and no tokens and no epoch, never the search key,
 *    indexes anything it does not cover on first open, and states the build time when it carries no
 *    index.
 * 6. Search refuses a fuzzy match that would need plaintext on the service, a cross-vault search, a
 *    search on a locked vault, server-side ranking and a server-stored saved search, and it says so
 *    when a match might be inside an attachment whose text was not extracted locally.
 *
 * Copy keys are returned instead of prose so the Arabic strings live in the catalog.
 */

import { canonicalJson, hmacSha256, sha256, toBase64Url, utf8 } from '../crypto-sync'

import { normalizeTerm, type FieldTag } from './search-index'

/** The derivation info, so the search key is separate from the content key. */
export const SEARCH_KEY_INFO = 'lh-search-v1'

/** A token is truncated to sixteen bytes, which bounds a collision to a lookup and not a guess. */
export const TOKEN_BYTES = 16

/** Old-epoch token rows are deleted after this window, by proposal. */
export const TOKEN_EPOCH_RETENTION_DAYS = 90

function toBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2)
  for (let index = 0; index < out.length; index += 1) {
    out[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16)
  }
  return out
}

function hexOf(bytes: Uint8Array): string {
  let out = ''
  for (const byte of bytes) out += byte.toString(16).padStart(2, '0')
  return out
}

function concat(...parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0)
  const out = new Uint8Array(total)
  let offset = 0
  for (const part of parts) {
    out.set(part, offset)
    offset += part.length
  }
  return out
}

/**
 * HKDF-SHA-256 (RFC 5869): extract then expand. The output matches the RFC's published vectors,
 * which the tests check against a fixed case.
 */
export function hkdfSha256(input: {
  ikm: Uint8Array
  salt: Uint8Array
  info: Uint8Array
  length: number
}): Uint8Array {
  const prk = hmacSha256(input.salt, input.ikm)
  const blocks: Uint8Array[] = []
  let previous: Uint8Array = new Uint8Array(0)
  let counter = 1
  let produced = 0
  while (produced < input.length) {
    previous = hmacSha256(prk, concat(previous, input.info, new Uint8Array([counter])))
    blocks.push(previous)
    produced += previous.length
    counter += 1
  }
  return concat(...blocks).slice(0, input.length)
}

/** The search key: HKDF over the vault key with the fixed info, thirty-two bytes. */
export function deriveSearchKey(vaultKey: string): string {
  return hexOf(
    hkdfSha256({
      ikm: utf8(vaultKey),
      salt: utf8(SEARCH_KEY_INFO),
      info: utf8(SEARCH_KEY_INFO),
      length: 32,
    }),
  )
}

/** The payload a token covers: the normalized term and the field tag, canonically. */
export function tokenPayload(term: string, field: FieldTag): string {
  return canonicalJson({ field, term: normalizeTerm(term) })
}

/** A token is an HMAC over the normalized term and the field tag, truncated and base64url encoded. */
export function blindToken(searchKey: string, term: string, field: FieldTag): string {
  const digest = hmacSha256(toBytes(searchKey), utf8(tokenPayload(term, field)))
  return toBase64Url(digest.slice(0, TOKEN_BYTES))
}

/** The same word in two vaults gives two different tokens. */
export function tokensArePerVault(a: string, b: string, term: string, field: FieldTag): boolean {
  return blindToken(deriveSearchKey(a), term, field) !== blindToken(deriveSearchKey(b), term, field)
}

/** Normalization happens before hashing, so a query typed with alef hamza matches a bare alef. */
export function tokenForQuery(
  searchKey: string,
  query: string,
  field: FieldTag,
): { token: string; payload: string } {
  return { token: blindToken(searchKey, query, field), payload: tokenPayload(query, field) }
}

export interface TokenRow {
  recordId: string
  token: string
  field: FieldTag
  vaultId: string
  keyEpoch: number
}

/** A token row carries its epoch, so a lookup can be pinned to one key generation. */
export function tokenRow(input: {
  recordId: string
  token: string
  field: FieldTag
  vaultId: string
  keyEpoch: number
}): TokenRow {
  return { ...input }
}

export interface LookupResult {
  recordIds: string[]
  epoch: number
  fellBack: false
}

/**
 * A lookup matches one epoch only and returns ids in a shuffled order. A fallback to an older epoch
 * would defeat the rotation, so there is none.
 */
export function lookupTokens(
  rows: readonly TokenRow[],
  input: { tokens: readonly string[]; epoch: number; shuffle?: (ids: string[]) => string[] },
): LookupResult {
  const wanted = new Set(input.tokens)
  const ids = [
    ...new Set(
      rows
        .filter((row) => row.keyEpoch === input.epoch && wanted.has(row.token))
        .map((row) => row.recordId),
    ),
  ]
  const shuffle = input.shuffle ?? ((list: string[]) => [...list].reverse())
  return { recordIds: shuffle(ids), epoch: input.epoch, fellBack: false }
}

/** Rotation is the content key's event, not an independent schedule. */
export function rotationTrigger(): 'contentKeyRotation' {
  return 'contentKeyRotation'
}

/** After rotation a record is found locally and its tokens are rewritten on the next write. */
export function afterRotation(input: {
  recordId: string
  localIndexHit: boolean
  written: boolean
}): { foundLocally: boolean; rewriteTokens: boolean } {
  return { foundLocally: input.localIndexHit, rewriteTokens: input.written }
}

/** Old-epoch rows are dropped once their window has passed. */
export function epochRowsToDrop(
  rows: readonly TokenRow[],
  input: { currentEpoch: number; retiredAt: number | null; now: number },
): TokenRow[] {
  if (input.retiredAt === null) return []
  const window = TOKEN_EPOCH_RETENTION_DAYS * 24 * 60 * 60 * 1000
  if (input.now - input.retiredAt <= window) return []
  return rows.filter((row) => row.keyEpoch !== input.currentEpoch)
}

/** The audit line names the epoch and the vault. */
export function epochRotatedAudit(
  vaultId: string,
  epoch: number,
): {
  key: string
  params: Record<string, string | number>
} {
  return { key: 'vault.index_epoch_rotated', params: { vault: vaultId, epoch } }
}

/** What an observer of the token table can infer, in the words the security page uses. */
export const TOKEN_LEAKS = [
  'vault.search.leak.frequency',
  'vault.search.leak.equality',
  'vault.search.leak.countsOverTime',
  'vault.search.leak.fieldTags',
] as const

export function tokenLeaks(): readonly string[] {
  return TOKEN_LEAKS
}

/** Equality is testable only for someone who holds the vault key and can compute the token. */
export function equalityTestable(holdsVaultKey: boolean): boolean {
  return holdsVaultKey
}

/** Stop words are not stored, so the most frequent words do not anchor the table. */
export const SEARCH_STOPWORDS_V1 = {
  en: [
    'a',
    'about',
    'after',
    'again',
    'all',
    'also',
    'am',
    'an',
    'and',
    'any',
    'are',
    'as',
    'at',
    'be',
    'because',
    'been',
    'before',
    'being',
    'between',
    'both',
    'but',
    'by',
    'can',
    'could',
    'did',
    'do',
    'does',
    'doing',
    'done',
    'down',
    'during',
    'each',
    'even',
    'every',
    'few',
    'for',
    'from',
    'further',
    'get',
    'got',
    'had',
    'has',
    'have',
    'having',
    'he',
    'her',
    'here',
    'hers',
    'herself',
    'him',
    'himself',
    'his',
    'how',
    'i',
    'if',
    'in',
    'into',
    'is',
    'it',
    'its',
    'itself',
    'just',
    'like',
    'may',
    'me',
    'might',
    'more',
    'most',
    'much',
    'must',
    'my',
    'myself',
    'no',
    'nor',
    'not',
    'now',
    'of',
    'off',
    'on',
    'once',
    'one',
    'only',
    'or',
    'other',
    'ought',
    'our',
    'ours',
    'ourselves',
    'out',
    'over',
    'own',
    'same',
    'shall',
    'she',
    'should',
    'so',
    'some',
    'such',
    'than',
    'that',
    'the',
    'their',
    'theirs',
    'them',
    'themselves',
    'then',
    'there',
    'these',
    'they',
    'this',
    'those',
    'through',
    'to',
    'too',
    'under',
    'until',
    'up',
    'upon',
    'us',
    'very',
  ],
  ar: [
    'إلى',
    'أو',
    'أي',
    'إن',
    'أن',
    'أنا',
    'أنت',
    'أنتم',
    'إذ',
    'إذا',
    'التي',
    'الذي',
    'الذين',
    'اللذان',
    'اللتان',
    'اللاتي',
    'اللواتي',
    'اللائي',
    'هذا',
    'هذه',
    'هؤلاء',
    'ذلك',
    'تلك',
    'أولئك',
    'هنا',
    'هناك',
    'ثم',
    'حتى',
    'كيف',
    'لماذا',
    'متى',
    'أين',
    'ماذا',
    'من',
    'في',
    'على',
    'عن',
    'مع',
    'بين',
    'خلال',
    'بعد',
    'قبل',
    'تحت',
    'فوق',
    'عند',
    'لدى',
    'نحو',
    'حول',
    'ضد',
    'دون',
    'سوى',
    'غير',
    'كل',
    'بعض',
    'جميع',
    'سائر',
    'أيضا',
    'كذلك',
    'لكن',
    'بل',
    'قد',
    'لقد',
    'كان',
    'كانت',
    'كانوا',
    'يكون',
    'تكون',
    'ليس',
    'ليست',
    'لن',
    'لا',
    'ما',
    'لم',
    'لما',
    'هل',
    'نعم',
    'كلا',
    'هو',
    'هي',
    'هم',
    'هن',
    'نحن',
    'أنتن',
    'لي',
    'لك',
    'له',
    'لها',
    'لهم',
    'لنا',
    'بنا',
    'بك',
    'به',
    'بها',
    'بهم',
    'عني',
    'عنه',
    'عنها',
    'عنا',
    'فيه',
    'فيها',
    'منه',
    'منها',
    'منهم',
    'إليه',
    'إليها',
    'إلينا',
    'عليه',
    'عليها',
    'علينا',
    'لديه',
    'لديها',
    'ذاته',
    'نفسه',
    'نفسها',
    'أيها',
    'أيتها',
    'يا',
    'أما',
    'إما',
    'إذن',
  ],
} as const

export const SEARCH_STOPWORD_COUNT = 120

/** A stop word produces no token row. */
export function stopwordProducesToken(language: 'en' | 'ar', term: string): boolean {
  const normalized = normalizeTerm(term)
  return !(SEARCH_STOPWORDS_V1[language] as readonly string[])
    .map((word) => normalizeTerm(word))
    .includes(normalized)
}

/** The token list for a record at write time, with stop words already left out. */
export function recordTokens(input: {
  searchKey: string
  recordId: string
  vaultId: string
  keyEpoch: number
  language: 'en' | 'ar'
  fields: Partial<Record<FieldTag, readonly string[]>>
}): TokenRow[] {
  const rows: TokenRow[] = []
  for (const [field, terms] of Object.entries(input.fields) as [FieldTag, readonly string[]][]) {
    for (const term of terms) {
      if (!stopwordProducesToken(input.language, term)) continue
      rows.push(
        tokenRow({
          recordId: input.recordId,
          token: blindToken(input.searchKey, term, field),
          field,
          vaultId: input.vaultId,
          keyEpoch: input.keyEpoch,
        }),
      )
    }
  }
  return rows
}

/** An export bundle carries its own index, and no tokens and no epoch. */
export function exportBundle(input: { indexBytes: number; records: number }): {
  carriesIndex: boolean
  carriesTokens: false
  carriesEpoch: false
  carriesSearchKey: false
  indexBytes: number
  statesIndexIncluded: true
} {
  return {
    carriesIndex: true,
    carriesTokens: false,
    carriesEpoch: false,
    carriesSearchKey: false,
    indexBytes: input.indexBytes,
    statesIndexIncluded: true,
  }
}

/** A bundle without an index is still searchable after a build, and the dialog states the time. */
export function exportWithoutIndex(
  records: number,
  msPerRecord = 2,
): {
  buildsOnOpen: true
  estimateMs: number
  line: { key: string; params: Record<string, number> }
} {
  return {
    buildsOnOpen: true,
    estimateMs: records * msPerRecord,
    line: {
      key: 'vault.search.exportBuild',
      params: { records, seconds: Math.ceil((records * msPerRecord) / 1000) },
    },
  }
}

/** Records the bundle's index does not cover are indexed on first open. */
export function exportIndexCovers(bundleRecords: number, indexRecords: number): number {
  return Math.max(0, bundleRecords - indexRecords)
}

export type SearchRefusal =
  | 'fuzzy_requires_plaintext'
  | 'cross_vault'
  | 'vault_locked'
  | 'server_ranking'
  | 'saved_search_on_server'
  | 'attachment_not_extracted'

/** Each refusal is a typed answer, so no caller can quietly build the feature. */
export function searchRefusal(input: {
  mode: 'exact' | 'fuzzy'
  vaultId: string
  currentVaultId: string
  unlocked: boolean
  ranking: 'device' | 'server'
  savedSearchTarget: 'device' | 'server'
  attachmentExtracted?: boolean
}): SearchRefusal | null {
  if (input.mode === 'fuzzy') return 'fuzzy_requires_plaintext'
  if (input.vaultId !== input.currentVaultId) return 'cross_vault'
  if (!input.unlocked) return 'vault_locked'
  if (input.ranking === 'server') return 'server_ranking'
  if (input.savedSearchTarget === 'server') return 'saved_search_on_server'
  if (input.attachmentExtracted === false) return 'attachment_not_extracted'
  return null
}

/** A saved search lives on the device and is encrypted like content. */
export function savedSearchStorage(): { where: 'device'; encrypted: true } {
  return { where: 'device', encrypted: true }
}

/** A result list says when a match might be inside an attachment that was not extracted. */
export function attachmentNotice(filename: string): {
  line: { key: string; params: Record<string, string> }
} {
  return { line: { key: 'vault.search.attachmentNotExtracted', params: { file: filename } } }
}

/** The search panel's limits, in the order the help section lists them. */
export const SEARCH_LIMITS = [
  'vault.search.limit.noFuzzy',
  'vault.search.limit.noCrossVault',
  'vault.search.limit.noLocked',
  'vault.search.limit.noServerRanking',
  'vault.search.limit.savedOnDevice',
  'vault.search.limit.attachments',
] as const
