export * from './unlock-attempts'
export * from './relock'
export * from './vault-key'
export * from './clipboard'
export * from './access-log'
export * from './reveal'
export * from './capture-note'
export * from './watermark'
export * from './recovery-key'
export * from './key-ring'
export * from './shred'
export * from './at-rest'
export * from './storage-floor'
export * from './save'
export * from './make-room'
export * from './store'
export * from './usage-view'
export * from './write-queue'
export * from './shared-device'
export * from './notifications'
export * from './notification-timing'
export * from './security-mail'
export * from './clients'
export * from './emergency'
export * from './catch-up'
export * from './sign-out'
export * from './vault-log'
export * from './links'
export * from './workspace-key'
export * from './search-index'
export * from './search-tokens'
export * from './limits'
export * from './scale'
export * from './space'
export * from './full-store'
export * from './outage'
export * from './comments'
export * from './tags'
export * from './checklist'
export * from './recording'
export * from './capture'
export * from './group-secret'
export * from './dual-control'
export * from './recovery-test'
export * from './generator'
export * from './one-time-codes'
export * from './health-check'
export * from './time-lock'
export * from './sealed-answer'
export * from './private-calendar'
export * from './document-marks'
export * from './journal'
export * from './scanned-code'
export * from './memory-hygiene'
export * from './clock-trust'
export * from './key-compromise'
export * from './session'
export * from './vault-accessibility'
export * from './workspaces-on-device'
export * from './vault-windows'
export * from './workspace-vault-state'
export * from './browser-tab-key'
export * from './key-rotation'
export * from './one-time-secret'
export * from './weak-device'
export * from './crash-journal'
export * from './remote-wipe'
export * from './key-destruction'
export * from './backup-restore-guard'
export * from './shared-device-setting'
export * from './paste-out'
export * from './offline-vault'
export * from './phone-keyboard'
export * from './secure-delete'
export * from './emergency-contact'
export * from './device-move'
export * from './invite-wrap'
export * from './secret-shares'
export * from './support-access'
export * from './scan-claim'
export * from './group-share'
export * from './hardware-token'
export * from './printed-sheet'
export * from './folder-copy'
export * from './secret-field'
export * from './backup-and-new-phone'
export * from './integrity-check'
export * from './key-store-change'
export * from './script-secret'
export * from './inbox'
export * from './form-response'
export * from './offline'
export * from './mobile-input'
export * from './files'
export * from './binary-content'
// Two modules here carry the same vocabulary: the inbox and the form response were written from the
// same spec language and each declares its own copy of these names. The barrel exposes the inbox's
// versions, which are the older ones; the form response's stay reachable from its own subpath.
export {
  type RetentionPlan,
  type ScanVerdict,
  type SizeBand,
  planRetention,
  SERVER_SCAN_AVAILABLE,
  SIZE_BANDS,
  attachmentKeyId,
  canDecryptAttachment,
  deletionRecord,
  deviceScan,
  requestReadReport,
} from './inbox'
export { DAY_MS } from './script-secret'
export * from './kdf-cost'
export * from './chain'
export * from './conflicts'
export * from './never-store'
export * from './payload-version'
// The key-cost and history-chain modules carry their own copies of two names the barrel already
// exposes. Main's versions keep the package-level names (ReadResult from the payload version rules,
// enqueue from the offline module); the chain's versions stay reachable from './kdf-cost' and
// './conflicts'.
export { type ReadResult } from './payload-version'
export { enqueue } from './offline'
export * from './key-destroy'
export * from './deletion-record'
export * from './data-export'
export * from './account-deletion'
export * from './transfer'
export * from './backup-code'
// The destruction, export and transfer modules repeat a few names the barrel already exposes. The
// names that were here first keep their meaning (Tombstone from the conflicts module, the export
// secret field); this lane's versions stay reachable from './key-destroy' and './data-export'.
export { type Tombstone } from './conflicts'
export { resumeFrom } from './offline'

// Names that more than one module here exports. Each is named explicitly from the module this barrel
// already resolved it to, so the star exports above cannot settle it between themselves and nothing
// that compiled before changes meaning; the other module's version stays reachable through its own
// module path. Three test files imported a name from this barrel but used the other module's shape;
// they now import it from that module directly.
export type { LockReason } from './relock'
export type { Verdict } from './notifications'
export { emptyIndex } from './links'
export { crashReport } from './vault-log'
export { exportBundle } from './search-tokens'
export { entryShape, reminder } from './private-calendar'
export { SIGN_OUT_LIMITS, WEB_HIDDEN_LOCK_MS, signOutLimits } from './sign-out'
export { lockedItemView } from './time-lock'
export { BROWSER_TAB_LIMITS, browserTabLimits } from './session'
export { TOMBSTONE_DAYS } from './search-index'
export { rebuild } from './search-index'
export { addMember, removeMember } from './group-secret'
export { type SearchHit } from './search-index'
export { auditRow } from './workspace-key'
export { QUEUE_WARN_RATIO } from './catch-up'
export { shareOffline } from './offline-vault'
export { captureBlock } from './phone-keyboard'
export { type PruneResult, type Version } from './limits'
export { supportBundle } from './outage'
export { notificationPayload } from './links'
export { destroyWorkspaceKey } from './key-destruction'
export { type Part } from './dual-control'
export * from './offline-state'
export * from './waiting-actions'
export * from './key-state'
export * from './errors'
export * from './resume'
export * from './ceremony'
export * from './support-bundle'
// Main's modules exported these names before this lane's star exports repeated them; the
// originals keep the package-level names (the pattern this barrel already uses above), and
// this lane's versions stay reachable from './offline-state', './waiting-actions',
// './ceremony', './support-bundle' and './key-state'.
export { OFFLINE_LIMITS } from './offline'
export {
  WAITING_LIST_CAP,
  type CachedKeyState,
  type CeremonyMarker,
  OFFLINE_BACKOFF_AFTER_MS,
  HEALTH_CACHE_MS,
  SPINNER_MAX_MS,
  firstUnlockNeedsService,
  remoteOnlyRow,
  shortCode,
} from './outage'
export { type NextStep } from './limits'
export { type SupportBundle } from './chain'

// Four names exist in two modules each: space.ts had them first, and the
// storage-floor and usage-view modules added their own copies later. The barrel
// keeps space.ts's version so a barrel consumer never gets an ambiguity; the
// later modules stay importable by their own path.
export { SPACE_LIMITS, USAGE_CATEGORIES, usageView, type UsageRow } from './space'

// secretField is declared by both phone-keyboard and secret-field; secret-field had it first.
export { secretField } from './secret-field'
export * from './item-links'
export * from './encrypted-inbox'
export * from './vault-export'
export * from './pasted-key'
export * from './clock-window'
export * from './large-file'
export * from './key-derivation-wait'
export * from './encrypted-name'

// CLOCK_LIMITS is declared by clock-trust and clock-window; clock-trust had it first.
export { CLOCK_LIMITS } from './clock-trust'

export { EXPORT_BATCH_SIZE } from './data-export'

export { clockLimits } from './clock-trust'

export { exportRecord } from './data-export'
export * from './passkey'
export * from './pairing'
export * from './share-link'
export * from './offline-conflict'
export * from './script-grant'
export * from './derivation-cost'
export * from './custody'

export { PAIRING_WORDS } from './device-move'

export { pairingCode } from './device-move'

export { MIN_SALT_BYTES } from './kdf-cost'

export { SUPPORTED_ALGORITHMS } from './kdf-cost'

export { groupShare } from './transfer'

export { recipientView } from './transfer'
