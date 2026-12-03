/**
 * Attachment references and binaries across a LAN merge (spec 26-local-sync LSYN-032 rules 1 to 4).
 *
 * Metadata merges like any other record; binaries never merge. A binary is content-addressed, so
 * it is either present on the device or not (rule 1), and the interesting states are the ones
 * where it is not: a reference to a binary neither side has is a state the UI can show, never an
 * error (rule 2), and a device with on-demand fetching on must not pull binaries just because a
 * merge mentioned them (rule 4).
 */

/** A binary the app knows about, addressed by the hash of its bytes (rule 1). */
export interface BinaryRef {
  /** Content hash; the identity of the bytes themselves. */
  contentHash: string
  /** Size in bytes, when known. */
  byteLength?: number
}

export type BinaryState =
  /** The bytes are on this device. */
  | 'present'
  /** The reference exists but no device in the session had the bytes (rule 2). */
  | 'missing'
  /** The bytes exist somewhere, but on-demand fetching means this device has not pulled them. */
  | 'not_fetched'

/** What the UI shows for a reference (rule 2: a missing state, not an error). */
export function binaryState(input: {
  /** Whether any device in the session reported having the bytes. */
  availableElsewhere: boolean
  /** Whether this device already holds the bytes. */
  presentLocally: boolean
}): BinaryState {
  if (input.presentLocally) return 'present'
  return input.availableElsewhere ? 'not_fetched' : 'missing'
}

/** True only for the state the UI renders as a badge the user can act on. */
export function showsMissingBadge(state: BinaryState): boolean {
  return state === 'missing'
}

/**
 * Whether a merge may pull this binary now (rule 4). With on-demand on, a merge never pulls:
 * fetching waits for the user to open the attachment.
 */
export function shouldFetchBinaryNow(input: { state: BinaryState; onDemand: boolean }): boolean {
  if (input.state !== 'not_fetched') return false
  return !input.onDemand
}

/**
 * Collapses references with identical content to one stored binary (rule 3). The first reference
 * wins the order, so the result is stable across devices.
 */
export function dedupeByContentHash(refs: readonly BinaryRef[]): BinaryRef[] {
  const seen = new Set<string>()
  const out: BinaryRef[] = []
  for (const ref of refs) {
    if (seen.has(ref.contentHash)) continue
    seen.add(ref.contentHash)
    out.push(ref)
  }
  return out
}

/**
 * The on-disk key for a binary (rule 1). Content addressing means two devices that hold the same
 * bytes agree on the name without coordinating.
 */
export function binaryStorageKey(contentHash: string): string {
  return `attachments/${contentHash}`
}
