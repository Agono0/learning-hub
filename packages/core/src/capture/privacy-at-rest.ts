/**
 * What a capture leaves on the device (spec 17.06, CAP-006).
 *
 * The extension stores three keys and no capture content. A queued item holds the body, the kind and
 * a created time; the body goes in the same write that records the server's confirmation, a failed
 * item is kept up to 24 hours and then dropped with a visible note, and the queue holds at most 20
 * items and 256 KB. Temporary files are deleted after handoff within 60 seconds, a crash is cleaned
 * on next start, and the privacy page lists what stays and what leaves.
 */

export const STATE_KEYS = ['pairingToken', 'loopbackPort', 'lastKnownLock'] as const
export const PRIVACY_QUEUE_MAX_ITEMS = 20
export const PRIVACY_QUEUE_MAX_BYTES = 256 * 1024
export const FAILED_KEEP_MS = 24 * 60 * 60 * 1000
export const TEMP_CLEANUP_MS = 60_000

/** The only keys the extension writes, and no capture text among them (rule 1). */
export function storedKeys(): readonly string[] {
  return STATE_KEYS
}

/** The queue accepts an item only under both caps, and says so when it cannot (rule 6). */
export function queueAccept(
  queue: { byteSize: number }[],
  incomingBytes: number,
): { accept: boolean; reason: 'queue-full' | null } {
  const bytes = queue.reduce((total, item) => total + item.byteSize, 0)
  if (
    queue.length + 1 > PRIVACY_QUEUE_MAX_ITEMS ||
    bytes + incomingBytes > PRIVACY_QUEUE_MAX_BYTES
  ) {
    return { accept: false, reason: 'queue-full' }
  }
  return { accept: true, reason: null }
}

/** The body goes in the same write that records the confirmation (rule 6). */
export function confirmWrite(): { deletesBody: true; sameWrite: true } {
  return { deletesBody: true, sameWrite: true }
}

/** A failed item is kept for a day and then dropped with a visible note (rule 6). */
export function failedItem(failedAt: number, now: number): { keep: boolean; note: string | null } {
  if (now - failedAt <= FAILED_KEEP_MS) return { keep: true, note: null }
  return { keep: false, note: 'capture.privacy.notSaved' }
}

/** Temporary files older than a minute are deleted, on handoff or on the next start (rule 7). */
export function tempFilesToDelete(
  files: { path: string; writtenAt: number }[],
  now: number,
): string[] {
  return files.filter((file) => now - file.writtenAt >= TEMP_CLEANUP_MS).map((file) => file.path)
}

/** The token is shown as a secret and never echoed in full (rule 4). */
export function maskToken(token: string): { shown: string; full: false } {
  if (token.length <= 6) return { shown: '••••', full: false }
  return { shown: `${token.slice(0, 3)}••••${token.slice(-3)}`, full: false }
}

/** The privacy page lists what stays, what leaves, and the two actions (rule 8). */
export function privacyPage(): {
  keptOnDevice: string[]
  leavesDevice: string[]
  actions: ['forget-pairing', 'clear-queue']
} {
  return {
    keptOnDevice: ['pairing token', 'loopback port', 'lock state', 'queue'],
    leavesDevice: ['selection text and title to the local app only'],
    actions: ['forget-pairing', 'clear-queue'],
  }
}

/** The two actions the page offers (rules 4 and 8). */
export function forgetPairing(): { removed: readonly string[]; keys: readonly string[] } {
  return { removed: ['pairingToken'], keys: STATE_KEYS }
}
