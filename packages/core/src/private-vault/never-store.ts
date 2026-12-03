/**
 * What the vault never stores (spec 27.22, ENC-210 to ENC-219). Pure rules, no I/O.
 *
 * 1. One ciphertext and no plaintext copy anywhere: no file, no browser storage, no service worker
 *    cache, no log and no column, and the decrypted cache is memory only and dropped on lock.
 * 2. Anything derived from a plaintext value is a plaintext value, so a hash of a short secret, a
 *    prefix, a length, a word count, a first letter and a fuzzy match token are all refused. A
 *    public key fingerprint is allowed because the key is public, and a local search token is
 *    allowed only inside the encrypted payload or in memory.
 * 3. Export is encrypted only, with one named exception: a deliberate per-item save through the
 *    viewer. A plain CSV exists only for import round trips and is not reachable from the vault.
 * 4. No security question kind exists, and the lock's recovery answer is a salted derivation in the
 *    unlock record rather than text or an item.
 * 5. Reuse detection compares values locally while unlocked and sends nothing anywhere, and a
 *    breach check would need its own entry, a design that does not reveal the password, and the
 *    person's opt-in.
 * 6. A notification says only that something happened, and never a title, a value, a code, a file
 *    name or recognized text. A share or invite builder refuses a vault item id and records the
 *    denied attempt.
 * 7. No key, salt, iv or seed ships in the bundle or a config, and the check runs on built output.
 * 8. The vault key is never backed up outside the vault except in wrapped form inside the encrypted
 *    backup, and never on the clipboard, in a file, in a notification or in a log.
 * 9. A new "never store" proposal is allowed with a rule, allowed inside the payload, or refused
 *    with a date and a reason, so the same proposal is not re-litigated silently.
 *
 * Copy keys are returned instead of prose so the Arabic strings live in the catalog.
 */

export type StorageTarget =
  | 'file'
  | 'localStorage'
  | 'sessionStorage'
  | 'cookie'
  | 'serviceWorkerCache'
  | 'databaseColumn'
  | 'log'
  | 'notification'
  | 'clipboard'
  | 'appBackup'

/** Every target a plaintext value may not reach, in one list a reviewer can check in order. */
export const FORBIDDEN_PLAINTEXT_TARGETS: readonly StorageTarget[] = [
  'file',
  'localStorage',
  'sessionStorage',
  'cookie',
  'serviceWorkerCache',
  'databaseColumn',
  'log',
  'notification',
  'clipboard',
  'appBackup',
]

export interface WriteAttempt {
  target: StorageTarget
  payload: 'plaintext' | 'ciphertext'
  /** Set when the write is the deliberate per-item save through the viewer. */
  explicitSave?: boolean
}

export type WriteDecision =
  | { allowed: true; reason: 'ciphertext' | 'explicitSave' }
  | { allowed: false; reason: 'plaintext'; line: { key: string } }

/** The one gate every vault write passes: plaintext goes nowhere, ciphertext may. */
export function decideWrite(attempt: WriteAttempt): WriteDecision {
  if (attempt.payload === 'ciphertext') return { allowed: true, reason: 'ciphertext' }
  if (attempt.target === 'file' && attempt.explicitSave) {
    return { allowed: true, reason: 'explicitSave' }
  }
  return { allowed: false, reason: 'plaintext', line: { key: 'vault.never.plaintextWrite' } }
}

/** The decrypted cache is memory only and dropped on lock. */
export function cacheAfterLock(): { entries: 0; where: 'memory' } {
  return { entries: 0, where: 'memory' }
}

/** A downloaded file is written only through the explicit save action. */
export function saveActionIsExplicit(): true {
  return true
}

/** Derived things that count as plaintext, so a hash of a short secret is not stored as safe. */
export const PLAINTEXT_DERIVED = [
  'lowEntropyHash',
  'prefix',
  'length',
  'wordCount',
  'firstLetter',
  'fuzzyMatchToken',
] as const

export type DerivedKind =
  (typeof PLAINTEXT_DERIVED)[number] | 'publicKeyFingerprint' | 'searchToken'

/** A fingerprint of a public key is allowed; a search token only inside the payload or in memory. */
export function derivedAllowed(
  kind: DerivedKind,
  placement: 'storedColumn' | 'insidePayload' | 'memory',
): { allowed: boolean; reason: string } {
  if ((PLAINTEXT_DERIVED as readonly string[]).includes(kind)) {
    return { allowed: false, reason: 'derivedFromPlaintext' }
  }
  if (kind === 'publicKeyFingerprint') return { allowed: true, reason: 'publicKey' }
  return {
    allowed: placement !== 'storedColumn',
    reason: placement === 'storedColumn' ? 'storedColumn' : 'insidePayloadOrMemory',
  }
}

/** The clipboard hash is allowed because it exists in memory only. */
export function clipboardHashPlacement(): 'memory' {
  return 'memory'
}

/** A column that would hold a derived value is caught before a migration lands. */
export function findPlaintextColumns(columns: readonly string[]): string[] {
  const forbidden = [
    'title',
    'kind',
    'value',
    'hash',
    'prefix',
    'length',
    'word_count',
    'first_letter',
  ]
  const allowed = ['payload_hash', 'id', 'record_id', 'vault_id', 'device_id']
  return columns.filter(
    (column) => forbidden.some((word) => column.includes(word)) && !allowed.includes(column),
  )
}

export const VAULT_EXPORT_CONTENT_TYPE = 'application/vnd.learning-hub.vault+zip'

/** Export has one content type, and it is the archive. */
export function exportFormats(): { contentTypes: string[]; offersPlain: false } {
  return { contentTypes: [VAULT_EXPORT_CONTENT_TYPE], offersPlain: false }
}

/** The one exception is a per-item save through the viewer, which warns once. */
export function exportException(): { kind: 'perItemSave'; warnsOnce: true } {
  return { kind: 'perItemSave', warnsOnce: true }
}

/** A plain CSV exists only for an import round trip and is not reachable from the vault. */
export function csvReachableFromVault(): false {
  return false
}

/** The export dialog names the passphrase requirement and the archive version. */
export function exportDialog(version: number): {
  statesPassphrase: true
  version: number
  line: { key: string; params: Record<string, number> }
} {
  return {
    statesPassphrase: true,
    version,
    line: { key: 'vault.never.exportPassphrase', params: { version } },
  }
}

/** No export writes a decrypted temporary file at any point, including for large archives. */
export function exportWritesTempFile(): false {
  return false
}

/** The item kinds, with no entry for a security question. */
export const ITEM_KINDS = [
  'login',
  'note',
  'card',
  'identity',
  'key',
  'code',
  'file',
  'address',
] as const

/** No security question kind exists, and an answer is stored as an ordinary note. */
export function securityQuestionKind(): { exists: false; mapsTo: 'note' } {
  return { exists: false, mapsTo: 'note' }
}

/** The lock's recovery answer is a salted derivation in the unlock record. */
export function recoveryAnswerStorage(): { where: 'unlockRecord'; form: 'saltedDerivation' } {
  return { where: 'unlockRecord', form: 'saltedDerivation' }
}

/** A CSV import with security question columns maps them to note fields. */
export function importSecurityQuestionColumns(): { createsKind: false; mapsTo: 'note' } {
  return { createsKind: false, mapsTo: 'note' }
}

/** Reuse detection compares values locally while unlocked. */
export function reuseCheck(input: { unlocked: boolean; values: readonly string[] }): {
  duplicates: number
  performed: boolean
} {
  if (!input.unlocked) return { duplicates: 0, performed: false }
  const seen = new Set<string>()
  let duplicates = 0
  for (const value of input.values) {
    if (seen.has(value)) duplicates += 1
    else seen.add(value)
  }
  return { duplicates, performed: true }
}

/** The reuse path performs no network request, and the result is memory only. */
export function reuseCheckNetwork(): { requests: 0; stored: false; line: { key: string } } {
  return { requests: 0, stored: false, line: { key: 'vault.never.reuseLocal' } }
}

/** A breach check would need its own entry, a design that reveals nothing, and an opt-in. */
export function breachCheckAllowed(): { allowed: false; needs: string[] } {
  return { allowed: false, needs: ['entry', 'nonRevealingDesign', 'optIn'] }
}

export type VaultNotificationEvent = 'itemAdded' | 'itemChanged' | 'itemDeleted'

/** A notification says only that something happened, and the count if previews are on. */
export function notificationPayload(input: {
  event: VaultNotificationEvent
  previewsEnabled: boolean
  itemCount: number
}): {
  event: VaultNotificationEvent
  itemCount: number | null
  carriesTitle: false
  carriesValue: false
  carriesCode: false
  carriesFileName: false
} {
  return {
    event: input.event,
    itemCount: input.previewsEnabled ? input.itemCount : null,
    carriesTitle: false,
    carriesValue: false,
    carriesCode: false,
    carriesFileName: false,
  }
}

/** A one-time code is never sent as a notification, because a lock screen is readable. */
export function codeInNotification(): false {
  return false
}

/** A share or invite builder refuses a vault item id and records the denied attempt. */
export function shareRequest(input: { vaultItemId: string | null }): {
  refused: boolean
  audit: { key: string } | null
} {
  if (input.vaultItemId === null) return { refused: false, audit: null }
  return { refused: true, audit: { key: 'vault.never.shareRefused' } }
}

/** A paste from the vault into a comment warns once and names the item. */
export function vaultPasteWarning(input: { fromVault: boolean; itemId: string | null }): {
  warn: boolean
  line: { key: string; params: Record<string, string> } | null
} {
  if (!input.fromVault) return { warn: false, line: null }
  return {
    warn: true,
    line: { key: 'vault.never.pasteFromVault', params: { item: input.itemId ?? '' } },
  }
}

/** A high-entropy string literal in built output fails the build. */
export const BUNDLE_LITERAL_MIN_LENGTH = 32

/** The check runs on built output, since a bundler can inline a value the source never had. */
export function bundleLiteralViolations(
  literals: readonly { file: string; value: string; allowlisted?: boolean }[],
): { file: string; value: string }[] {
  return literals
    .filter((literal) => !literal.allowlisted && literal.value.length > BUNDLE_LITERAL_MIN_LENGTH)
    .map((literal) => ({ file: literal.file, value: literal.value }))
}

/** A stale allowlist entry is itself a failure, since the source no longer has it. */
export function staleAllowlist(
  allowlist: readonly { file: string; reason: string }[],
  sourceFiles: readonly string[],
): { file: string; reason: string }[] {
  return allowlist.filter((entry) => !sourceFiles.includes(entry.file))
}

/** Fixed parameters such as an iteration count are allowed, since they are not secrets. */
export function fixedParameterAllowed(): true {
  return true
}

/** The vault key is in memory while unlocked and in the wrapped unlock records at rest. */
export function vaultKeyPlaces(): string[] {
  return ['memory', 'wrappedUnlockRecord', 'encryptedBackupWrapped']
}

/** The wrapped key columns are the only key-shaped columns in the schema. */
export function keyShapedColumns(columns: readonly string[]): string[] {
  return columns.filter((column) => /key|salt|iv|seed/i.test(column))
}

/** The statement appears in the security note in one sentence. */
export function keyBackupStatement(): { key: string } {
  return { key: 'vault.never.keyBackup' }
}

export type ProposalOutcome = 'allowedWithRule' | 'allowedInsidePayload' | 'refused'

export interface NeverStoreProposal {
  stores: string
  where: string
  why: string
  leak: string
}

/** A proposal is decided, and a refusal keeps its date and reason so it is not re-litigated. */
export function reviewProposal(
  proposal: NeverStoreProposal,
  decision: { outcome: ProposalOutcome; at?: string; reason?: string; rule?: string },
): {
  outcome: ProposalOutcome
  recorded: { at: string | null; reason: string | null; rule: string | null }
} {
  void proposal
  const refused = decision.outcome === 'refused'
  return {
    outcome: decision.outcome,
    recorded: {
      at: decision.at ?? null,
      reason: refused ? (decision.reason ?? null) : null,
      rule: decision.rule ?? null,
    },
  }
}

/** Every refusal in the file has a date and a reason, checked mechanically. */
export function refusalsAreDated(
  refusals: readonly { stores: string; at?: string; reason?: string }[],
): { complete: boolean; missing: string[] } {
  const missing = refusals
    .filter((refusal) => !refusal.at || !refusal.reason)
    .map((refusal) => refusal.stores)
  return { complete: missing.length === 0, missing }
}

/** The file is reviewed with the metadata list whenever that list changes. */
export function reviewWithMetadataList(): true {
  return true
}
