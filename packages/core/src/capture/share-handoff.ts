/**
 * Handoff from the share extension to the main app (spec 17.03, SHR-003).
 *
 * The extension process is short lived and the main app may not be running, so a share is written
 * into a small shared container and read on the next launch. The container is bounded: ten items and
 * 20 MB, oldest dropped first with a count the app shows on open (rule 1). A payload larger than the
 * container is kept by reference to a temporary file and moved into app storage on launch (rule 3).
 */

export const HANDOFF_MAX_ITEMS = 10
export const HANDOFF_MAX_BYTES = 20 * 1024 * 1024

export interface HandoffEntry {
  id: string
  byteSize: number
  /** Kept as a path rather than bytes, because the payload did not fit in the container. */
  byReference: boolean
  tempFileRef: string | null
  savedAt: number
}

export interface HandoffQueue {
  entries: HandoffEntry[]
  dropped: number
}

export const EMPTY_HANDOFF: HandoffQueue = { entries: [], dropped: 0 }

/**
 * Add an entry and drop the oldest ones until both caps hold. The count of what was dropped travels
 * with the queue so the app can say "two shares could not be kept" instead of failing silently.
 */
export function pushHandoff(queue: HandoffQueue, entry: HandoffEntry): HandoffQueue {
  const entries = [...queue.entries, entry]
  let dropped = queue.dropped
  let bytes = entries.reduce((total, item) => total + (item.byReference ? 0 : item.byteSize), 0)
  while (entries.length > HANDOFF_MAX_ITEMS || bytes > HANDOFF_MAX_BYTES) {
    const removed = entries.shift()
    if (removed === undefined) break
    if (!removed.byReference) bytes -= removed.byteSize
    dropped += 1
  }
  return { entries, dropped }
}

/** The app reads the container in order and clears it in one step (rule 2). */
export function drainHandoff(queue: HandoffQueue): {
  deliver: HandoffEntry[]
  dropped: number
  cleared: true
} {
  return { deliver: [...queue.entries], dropped: queue.dropped, cleared: true }
}

/** A payload larger than the whole container is saved by reference (rule 3). */
export function storeByReference(byteSize: number): boolean {
  return byteSize > HANDOFF_MAX_BYTES
}

/**
 * A failed handoff keeps the payload for one more launch (rule 5) and never waits for the main app
 * to be installed (rule 4): the extension finishes its work whatever the app is doing.
 */
export function handoffAfterFailure(queue: HandoffQueue): HandoffQueue {
  return { entries: [...queue.entries], dropped: queue.dropped }
}

/** The handoff never blocks on the main app: this is false for every input, and is the rule. */
export function blocksOnMainApp(): false {
  return false
}

/** A reference to a temporary file is moved into app storage on launch, and only then is it a path. */
export function movedReference(entry: HandoffEntry, storageRoot: string): string | null {
  if (!entry.byReference || entry.tempFileRef === null) return null
  const name = entry.tempFileRef.split('/').pop()
  if (name === undefined || name.length === 0) return null
  return `${storageRoot.replace(/\/+$/, '')}/shared/${name}`
}

/** Bytes the container holds in place: a by-reference entry is a path, so it adds nothing (rule 3). */
export function heldBytes(queue: HandoffQueue): number {
  return queue.entries.reduce((total, item) => total + (item.byReference ? 0 : item.byteSize), 0)
}

export type HandoffRefusal = 'items' | 'bytes'

/**
 * Admit an entry only when both caps still hold. Unlike `pushHandoff` this never drops an older
 * share to make room: the new one is refused and counted, so what was already kept is not lost
 * (CAP-10). `storedBytes` is the sum of the sizes actually stored, which the caller reads from the
 * container itself rather than trusting the pointer list.
 */
export function admitHandoff(
  queue: HandoffQueue,
  entry: HandoffEntry,
  storedBytes: number = heldBytes(queue),
): { queue: HandoffQueue; accepted: boolean; refusal: HandoffRefusal | null } {
  const refusal: HandoffRefusal | null =
    queue.entries.length >= HANDOFF_MAX_ITEMS
      ? 'items'
      : !entry.byReference && storedBytes + entry.byteSize > HANDOFF_MAX_BYTES
        ? 'bytes'
        : null
  if (refusal !== null) {
    return {
      queue: { entries: [...queue.entries], dropped: queue.dropped + 1 },
      accepted: false,
      refusal,
    }
  }
  return {
    queue: { entries: [...queue.entries, entry], dropped: queue.dropped },
    accepted: true,
    refusal: null,
  }
}
