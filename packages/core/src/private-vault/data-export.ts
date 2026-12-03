/**
 * Exporting a vault when the person asks (spec 27.66, ENC-650 to ENC-659). Pure rules, no I/O.
 *
 * 1. The service assembles the metadata part it can read and lists the item ids a device must
 *    fetch. The device decrypts each item and packs the archive in batches of fifty, encrypted
 *    to a passphrase the person sets and that never leaves the device.
 * 2. The archive holds content, versions and metadata, and never key material, a wrapped key or a
 *    device record. Secret fields are left out unless the person chooses them in.
 * 3. With no device holding the keys the request waits and the person is told; the service never
 *    decrypts to fill the gap, and the request closes after thirty days.
 * 4. The archive is written in parts and a part counts only once its manifest entry is written.
 *    A restart re-packs the incomplete part, and a partial archive is never offered as complete.
 * 5. A person can accept an export that omits items they cannot decrypt, and only those: the
 *    archive is marked partial and the manifest lists the omissions.
 * 6. Items in a workspace the person left are excluded, unless that workspace keeps their access
 *    to their own items.
 * 7. The archive is delivered by a link that lives seven days, works three times, and needs a
 *    signed in session and a step up check. It is never an email attachment.
 * 8. There is no admin initiated export of another person's vault content, and a legal request
 *    produces only what the service can read.
 * 9. The record covers the request, the packing, the delivery and the expiry, and holds no
 *    content, no title and no passphrase.
 *
 * Copy keys are returned instead of prose so the Arabic strings live in the catalog.
 */

export const DAY_MS = 86_400_000

export const HOUR_MS = 3_600_000

/** The device packs in batches of fifty items. */
export const EXPORT_BATCH_SIZE = 50

/** A request is offered within thirty days, per the data request rules. */
export const EXPORT_DEADLINE_DAYS = 30

/** A cancelled export's parts go after twenty four hours. */
export const PART_RETENTION_HOURS = 24

/** A download link lives seven days and works three times. */
export const LINK_LIFETIME_DAYS = 7

export const LINK_USES = 3

export type ExportStatus = 'waiting_device' | 'packing' | 'ready' | 'closed' | 'cancelled'

export interface ExportRequest {
  id: string
  requester: string
  at: number
  itemIds: string[]
  status: ExportStatus
  /** The deadline is the thirty day point, shown to the person. */
  closesAt: number
}

export type StartResult =
  | { ok: true; request: ExportRequest; line: { key: string } }
  | {
      ok: false
      reason: 'no_device'
      request: ExportRequest
      line: { key: string; params: Record<string, number> }
      recoveryOffered: true
    }

/**
 * The export starts on a device that holds the keys. With no such device the request stays open
 * and the person is told, and there is no server side fallback.
 */
export function startExport(input: {
  id: string
  requester: string
  at: number
  itemIds: readonly string[]
  deviceAvailable: boolean
}): StartResult {
  const base: ExportRequest = {
    id: input.id,
    requester: input.requester,
    at: input.at,
    itemIds: [...input.itemIds],
    status: input.deviceAvailable ? 'packing' : 'waiting_device',
    closesAt: input.at + EXPORT_DEADLINE_DAYS * DAY_MS,
  }
  if (!input.deviceAvailable) {
    return {
      ok: false,
      reason: 'no_device',
      request: base,
      line: { key: 'vault.export.needsDevice', params: { days: EXPORT_DEADLINE_DAYS } },
      recoveryOffered: true,
    }
  }
  return { ok: true, request: base, line: { key: 'vault.export.started' } }
}

/** The service decrypts nothing, ever, to fill a gap. */
export function serverDecrypts(): false {
  return false
}

/** After thirty days the request closes with the device reason, and the person may ask again. */
export function closeOnDeadline(request: ExportRequest, now: number): ExportRequest {
  if (request.status !== 'waiting_device') return request
  if (now < request.closesAt) return request
  return { ...request, status: 'closed' }
}

/** What the archive holds. Key material and device records are never in it. */
export const EXPORT_CONTENT = {
  itemContent: true,
  versionHistory: true,
  itemMetadata: true,
  keyMaterial: false,
  wrappedKey: false,
  deviceRecord: false,
  secretFieldsByDefault: false,
} as const

/** A field set that has no place for key material. */
export const ARCHIVE_FIELDS = ['manifest', 'items', 'versions', 'metadata', 'omissions'] as const

export function archiveCarriesKeyMaterial(): false {
  return false
}

/** Secret fields are included only when the person chooses them. */
export function includeSecretFields(choice: boolean): { include: boolean } {
  return { include: choice }
}

export interface ManifestEntry {
  file: string
  hash: string
}

/** A manifest entry is written only with its part, so completeness is checkable. */
export function manifestEntry(file: string, hash: string): ManifestEntry {
  return { file, hash }
}

export interface Omission {
  itemId: string
  epoch: number
  reason: 'key_unavailable' | 'key_destroyed'
}

/** An item whose key the device does not hold is listed by id and epoch, so the export is honest. */
export function omission(itemId: string, epoch: number, destroyed: boolean): Omission {
  return { itemId, epoch, reason: destroyed ? 'key_destroyed' : 'key_unavailable' }
}

export interface Part {
  index: number
  itemIds: string[]
  manifestWritten: boolean
}

export interface ResumeState {
  lastCompleteIndex: number
  repack: Part | null
  remaining: number
}

/** A part counts only once its manifest entry is written; a restart re-packs the incomplete one. */
export function resumeFrom(parts: readonly Part[]): ResumeState {
  const ordered = [...parts].sort((left, right) => left.index - right.index)
  const complete = ordered.filter((part) => part.manifestWritten)
  const lastCompleteIndex = complete.length ? complete[complete.length - 1].index : -1
  const incomplete = ordered.find((part) => !part.manifestWritten) ?? null
  return {
    lastCompleteIndex,
    repack: incomplete,
    remaining: ordered
      .filter((part) => !part.manifestWritten)
      .reduce((sum, part) => sum + part.itemIds.length, 0),
  }
}

/** A delivered archive always has a complete manifest, and a partial archive is not offered. */
export function archiveOffered(parts: readonly Part[]): boolean {
  return parts.length > 0 && parts.every((part) => part.manifestWritten)
}

export interface CancelResult {
  partsDeletedAfterHours: number
  status: 'cancelled'
}

/** A cancelled export deletes its parts after twenty four hours and the record says so. */
export function cancelExport(): CancelResult {
  return { partsDeletedAfterHours: PART_RETENTION_HOURS, status: 'cancelled' }
}

/** One line tells the person how many items remain after a restart. */
export function remainingLine(remaining: number): { key: string; params: Record<string, number> } {
  return { key: 'vault.export.remaining', params: { remaining } }
}

/** The partial option appears only when something cannot be decrypted, and it names the count. */
export function partialOption(undecryptableCount: number): { shown: boolean; count: number } {
  return { shown: undecryptableCount > 0, count: undecryptableCount }
}

export interface PartialArchive {
  nameMarker: 'partial'
  omissions: Omission[]
}

export type AcceptPartialResult =
  | { ok: true; archive: PartialArchive; recorded: { count: number; at: number } }
  | { ok: false; reason: 'omits_decryptable' | 'nothing_omitted' }

/**
 * Accepting a partial export lists what was left out and marks the archive partial. It cannot
 * omit an item the person can decrypt, since that would be a silent loss.
 */
export function acceptPartial(input: {
  omissions: readonly Omission[]
  undecryptableIds: readonly string[]
  at: number
}): AcceptPartialResult {
  if (input.omissions.length === 0) return { ok: false, reason: 'nothing_omitted' }
  const allowed = input.omissions.every((item) => input.undecryptableIds.includes(item.itemId))
  if (!allowed) return { ok: false, reason: 'omits_decryptable' }
  return {
    ok: true,
    archive: { nameMarker: 'partial', omissions: [...input.omissions] },
    recorded: { count: input.omissions.length, at: input.at },
  }
}

export interface ScopeResult {
  included: string[]
  excluded: string[]
  line: { key: string; params: Record<string, number> }
}

/**
 * Items in a workspace the person left are excluded, unless that workspace keeps their access to
 * their own items.
 */
export function exportScope(
  items: readonly { id: string; workspaceId: string }[],
  leftWorkspaceIds: readonly string[],
  grantsOwnItemsAfterLeaving: boolean,
): ScopeResult {
  const included: string[] = []
  const excluded: string[] = []
  for (const item of items) {
    if (leftWorkspaceIds.includes(item.workspaceId) && !grantsOwnItemsAfterLeaving) {
      excluded.push(item.id)
    } else {
      included.push(item.id)
    }
  }
  return {
    included,
    excluded,
    line: { key: 'vault.export.leftWorkspaceExcluded', params: { count: excluded.length } },
  }
}

/** A read report is a separate request and is not part of the export. */
export function readReportIncluded(): false {
  return false
}

export interface DeliveryLink {
  availableUntil: number
  uses: number
  requiresSession: true
  requiresStepUp: true
}

/** The link lives seven days, works three times, and needs a session and a step up check. */
export function deliveryLink(at: number): DeliveryLink {
  return {
    availableUntil: at + LINK_LIFETIME_DAYS * DAY_MS,
    uses: LINK_USES,
    requiresSession: true,
    requiresStepUp: true,
  }
}

/** An archive is never attached to an email, because an attachment outlives the session. */
export function emailAttachmentAllowed(): false {
  return false
}

export interface DownloadRecord {
  at: number
  deviceId: string
  content: null
}

/** The download is recorded with the time and the device, and the record carries no content. */
export function downloadRecord(at: number, deviceId: string): DownloadRecord {
  return { at, deviceId, content: null }
}

/** An expired link says so and offers a new request, which regenerates the archive. */
export function expiredLink(): { key: string; regeneratesArchive: true } {
  return { key: 'vault.export.linkExpired', regeneratesArchive: true }
}

/** There is no admin initiated export of another person's vault content. */
export function adminExportForAnotherPerson(): { allowed: false; reason: 'no_admin_export' } {
  return { allowed: false, reason: 'no_admin_export' }
}

/** A legal request produces only what the service can read, which is metadata. */
export function legalRequestProduces(): 'metadata_only' {
  return 'metadata_only'
}

/** The person is told a request about their data arrived, and the notice is recorded. */
export function requestNotice(): { told: true; recorded: true } {
  return { told: true, recorded: true }
}

/** A workspace export covers workspace content the requester can read, never personal items. */
export function workspaceExportIncludesPersonalItems(): false {
  return false
}

export interface ExportRecord {
  requestAt: number
  itemCount: number
  partCount: number
  deliveredAt: number | null
  expiresAt: number | null
  /** A record never holds a passphrase, a hint or a title. */
  passphrase: null
  titles: null
  reasonClass: 'cancelled' | 'failed' | null
}

/** The record covers the request, packing, delivery and expiry, and holds no content. */
export function exportRecord(input: {
  requestAt: number
  itemCount: number
  partCount: number
  deliveredAt?: number | null
  expiresAt?: number | null
  reasonClass?: 'cancelled' | 'failed' | null
}): ExportRecord {
  return {
    requestAt: input.requestAt,
    itemCount: input.itemCount,
    partCount: input.partCount,
    deliveredAt: input.deliveredAt ?? null,
    expiresAt: input.expiresAt ?? null,
    passphrase: null,
    titles: null,
    reasonClass: input.reasonClass ?? null,
  }
}

/** The record is kept with the account audit retention. */
export function recordRetentionDays(auditRetentionDays: number): number {
  return auditRetentionDays
}

/** The seven limits. Each is its own sentence so the list survives translation in order. */
export const EXPORT_LIMITS = [
  'vault.export.limit.needsDevice',
  'vault.export.limit.destroyedKeysListed',
  'vault.export.limit.leftWorkspaces',
  'vault.export.limit.protectionAfterDownload',
  'vault.export.limit.noPassphraseReset',
  'vault.export.limit.noOtherPersonsContent',
  'vault.export.limit.securityWins',
] as const

/** A conflict between a faster export and a security rule resolves for the security rule. */
export const EXPORT_CONFLICT_RULE = { resolvesFor: 'security', recordedAs: 'decision' } as const
