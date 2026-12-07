/**
 * Playback position memory for media blocks (BLK-052.4).
 *
 * One rule decides what is worth remembering: a position near the start is not a place to come
 * back to, and one near the end is a video that was watched, so the memory is dropped rather than
 * resumed at the credits. Between those two the last position is kept and handed back the next
 * time the same source is opened.
 *
 * The memory is a map from source address to position, so it survives a block being moved,
 * re-created, or opened from a different page. Entries older than the retention window are
 * dropped and the map keeps the newest few, so a device that watches many files does not grow
 * without limit. Reading is total: anything unrecognised is dropped rather than trusted.
 */
export interface PlaybackMemory {
  /** Seconds into the media. */
  at: number
  /** The media's own length in seconds, as the element reported it. */
  duration: number
  /** When the position was written, ISO. */
  savedAt: string
}

export type PlaybackMemoryMap = Readonly<Record<string, PlaybackMemory>>

/** Below this many seconds there is nothing worth coming back to. */
export const PLAYBACK_RESUME_MIN_SECONDS = 3
/** At or past this share of the media it counts as watched, so the memory is dropped. */
export const PLAYBACK_RESUME_MAX_FRACTION = 0.95
/** How long a remembered position stays useful. */
export const PLAYBACK_MEMORY_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000
/** How many sources one device remembers at a time. */
export const PLAYBACK_MEMORY_MAX_ENTRIES = 50

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

/** One stored entry, or null when it is not a position this module will act on. */
function usable(entry: unknown): PlaybackMemory | null {
  if (typeof entry !== 'object' || entry === null) return null
  const e = entry as Partial<PlaybackMemory>
  if (!isNumber(e.at) || !isNumber(e.duration)) return null
  if (typeof e.savedAt !== 'string' || Number.isNaN(Date.parse(e.savedAt))) return null
  if (e.at < 0 || e.duration <= 0 || e.at > e.duration) return null
  return { at: e.at, duration: e.duration, savedAt: e.savedAt }
}

/** Whether a position is one worth keeping: past the floor and short of the end. */
export function worthRemembering(at: number, duration: number): boolean {
  if (!isNumber(at) || !isNumber(duration) || duration <= 0) return false
  return at >= PLAYBACK_RESUME_MIN_SECONDS && at < duration * PLAYBACK_RESUME_MAX_FRACTION
}

/**
 * The map without the entries this module will not act on: malformed, past the retention window,
 * or beyond the entry cap (newest kept).
 */
export function prunePlaybackMemory(map: PlaybackMemoryMap, nowMs: number): PlaybackMemoryMap {
  const kept = Object.entries(map)
    .map(([src, entry]) => [src, usable(entry)] as const)
    .filter((pair): pair is readonly [string, PlaybackMemory] => pair[1] !== null)
    .filter(([, entry]) => nowMs - Date.parse(entry.savedAt) <= PLAYBACK_MEMORY_MAX_AGE_MS)
    .sort((a, b) => Date.parse(b[1].savedAt) - Date.parse(a[1].savedAt))
    .slice(0, PLAYBACK_MEMORY_MAX_ENTRIES)
  return Object.fromEntries(kept)
}

/**
 * The map with `src`'s position written, or with its entry removed when the position is not worth
 * remembering: at the very start, at the end, or a media whose length the element never reported.
 */
export function rememberPosition(
  map: PlaybackMemoryMap,
  src: string,
  at: number,
  duration: number,
  nowMs: number,
): PlaybackMemoryMap {
  const rest: Record<string, PlaybackMemory> = { ...map }
  delete rest[src]
  if (src === '' || !worthRemembering(at, duration)) return prunePlaybackMemory(rest, nowMs)
  rest[src] = { at, duration, savedAt: new Date(nowMs).toISOString() }
  return prunePlaybackMemory(rest, nowMs)
}

/**
 * Where to resume `src`, or null when there is nothing to resume: no entry, an entry past the
 * retention window, or one this build no longer trusts. `notBefore` is the floor the block itself
 * asks for (its own start time), so a resume never rewinds past where the block begins.
 */
export function resumePoint(
  map: PlaybackMemoryMap,
  src: string,
  nowMs: number,
  notBefore = 0,
): number | null {
  const entry = usable(map[src])
  if (entry === null) return null
  if (nowMs - Date.parse(entry.savedAt) > PLAYBACK_MEMORY_MAX_AGE_MS) return null
  if (!worthRemembering(entry.at, entry.duration)) return null
  return Math.max(entry.at, Number.isFinite(notBefore) ? notBefore : 0)
}

/** Read a stored map. A truncated string, junk, or an older shape all read as empty. */
export function parsePlaybackMemory(
  raw: string | null | undefined,
  nowMs: number = Date.now(),
): PlaybackMemoryMap {
  if (typeof raw !== 'string' || raw === '') return {}
  try {
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {}
    return prunePlaybackMemory(parsed as PlaybackMemoryMap, nowMs)
  } catch {
    return {}
  }
}
