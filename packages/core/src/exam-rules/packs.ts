/**
 * Learning HUB: offline exam pack lifecycle rules (ARE-088 to ARE-091,
 * ARE-093). Pure decisions over plain state so every case runs without real
 * storage pressure: the free-space figure and the checksum are injected.
 */

export type PackState =
  'downloading' | 'interrupted' | 'ready' | 'in-progress' | 'awaiting-sync' | 'synced' | 'corrupt'

export interface StorageCheck {
  ok: boolean
  /** Bytes the download needs when it does not fit; otherwise 0. */
  neededBytes: number
}

/** The storage check runs before a download and names the size when it fails. */
export function checkStorage(packBytes: number, freeBytes: number, reserveBytes = 0): StorageCheck {
  if (!Number.isFinite(packBytes) || packBytes < 0) return { ok: false, neededBytes: 0 }
  const need = packBytes + Math.max(0, reserveBytes)
  return freeBytes >= need ? { ok: true, neededBytes: 0 } : { ok: false, neededBytes: need }
}

export interface PartialDownload {
  receivedBytes: number
  totalBytes: number
  /** The server accepts range requests for this pack. */
  resumable: boolean
}

export type DownloadAction = 'resume' | 'restart' | 'none'

/** An interrupted download resumes when it can and restarts cleanly when it cannot. */
export function nextDownloadAction(p: PartialDownload): DownloadAction {
  if (p.receivedBytes >= p.totalBytes && p.totalBytes > 0) return 'none'
  if (p.receivedBytes > 0 && p.resumable) return 'resume'
  return 'restart'
}

/** A partial pack never starts. Only a ready or in-progress pack can open. */
export function canStart(state: PackState): boolean {
  return state === 'ready' || state === 'in-progress'
}

export type OpenVerdict = { action: 'open' } | { action: 'delete-and-offer-download' }

/** A checksum mismatch at open deletes the pack and offers a fresh download. */
export function verifyAtOpen(expectedChecksum: string, actualChecksum: string): OpenVerdict {
  return expectedChecksum === actualChecksum
    ? { action: 'open' }
    : { action: 'delete-and-offer-download' }
}

export interface PackVersionInfo {
  downloadedVersion: number
  latestVersion: number
  profileArchived: boolean
}

export interface VersionVerdict {
  /** A pack always runs its own version. */
  runVersion: number
  notice: 'newer-format-exists' | null
  canRun: boolean
  /** The result names the version it ran under. */
  resultLabelVersion: number
}

export function versionVerdict(v: PackVersionInfo): VersionVerdict {
  return {
    runVersion: v.downloadedVersion,
    notice: v.latestVersion > v.downloadedVersion ? 'newer-format-exists' : null,
    // An archived profile's pack still runs and syncs.
    canRun: true,
    resultLabelVersion: v.downloadedVersion,
  }
}

export interface StoredPack {
  id: string
  state: PackState
  sizeBytes: number
  /** Epoch ms after which an unstarted pack is swept. */
  expiresAt: number
}

/** Question content deletes after the attempt syncs; the attempt and result stay. */
export function contentDeletableAfterSync(state: PackState): boolean {
  return state === 'synced'
}

export interface SweepResult {
  remove: string[]
  log: string[]
}

/**
 * Sweeps unstarted packs past their expiry on app open. Never touches an
 * in-progress or awaiting-sync pack. Logs a line per removal, never prompts.
 */
export function sweepPacks(packs: readonly StoredPack[], nowMs: number): SweepResult {
  const remove: string[] = []
  const log: string[] = []
  for (const p of packs) {
    if (p.state === 'ready' && p.expiresAt <= nowMs) {
      remove.push(p.id)
      log.push(`pack ${p.id} expired unstarted and was removed`)
    } else if (contentDeletableAfterSync(p.state)) {
      remove.push(p.id)
      log.push(`pack ${p.id} content removed after sync`)
    }
  }
  return { remove, log }
}

export interface StorageRow {
  id: string
  sizeBytes: number
  state: PackState
  canDelete: boolean
}

/** One row per pack. An in-progress pack cannot be deleted from the list. */
export function storageRows(packs: readonly StoredPack[]): StorageRow[] {
  return packs.map((p) => ({
    id: p.id,
    sizeBytes: p.sizeBytes,
    state: p.state,
    canDelete: p.state !== 'in-progress' && p.state !== 'awaiting-sync',
  }))
}

export const STALE_ATTEMPT_MS = 15 * 60 * 1000

export interface DeviceAttempt {
  deviceId: string
  closed: boolean
  /** Epoch ms of the last acknowledged save. */
  lastSaveAt: number
  /** A pack attempt is bound to the device that started it. */
  packBound: boolean
}

export type ResumeVerdict =
  | { canResume: true; stolen: boolean }
  | { canResume: false; reason: 'active-elsewhere' | 'device-bound' }

/**
 * A second device may resume only after the first device's attempt closes or
 * has not saved for 15 minutes. Pack attempts never roam.
 */
export function resumeOnDevice(
  attempt: DeviceAttempt,
  requestingDeviceId: string,
  nowMs: number,
): ResumeVerdict {
  if (attempt.deviceId === requestingDeviceId) return { canResume: true, stolen: false }
  if (attempt.packBound && !attempt.closed) return { canResume: false, reason: 'device-bound' }
  const stale = nowMs - attempt.lastSaveAt >= STALE_ATTEMPT_MS
  if (attempt.closed || stale) return { canResume: true, stolen: !attempt.closed }
  return { canResume: false, reason: 'active-elsewhere' }
}

export interface AckedWrite {
  questionId: string
  value: string
  /** The server's acknowledgement sequence for the write. */
  ackSeq: number
}

/** Per question, the write with the highest server-acknowledged sequence wins. */
export function mergeAutosaves(a: readonly AckedWrite[], b: readonly AckedWrite[]): AckedWrite[] {
  const best = new Map<string, AckedWrite>()
  for (const w of [...a, ...b]) {
    const cur = best.get(w.questionId)
    if (!cur || w.ackSeq > cur.ackSeq) best.set(w.questionId, w)
  }
  return [...best.values()].sort((x, y) => x.questionId.localeCompare(y.questionId))
}
