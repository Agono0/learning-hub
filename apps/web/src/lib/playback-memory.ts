'use client'

/**
 * Device-local playback memory for video blocks (BLK-052.4).
 *
 * The rules live in `@learning-hub/core/blocks/playback`; this is the storage half, kept beside
 * the editor's other device-local choices (the image-host consent list in `MediaBlock`). Storage
 * can be full or blocked, and a reader whose device refuses it still gets a working player: the
 * only thing lost is the position.
 *
 * Scope: the position is remembered for this device, not for this account. Per-user storage waits
 * on the settings sync the store module describes; until then a shared browser shares positions.
 */
import {
  parsePlaybackMemory,
  rememberPosition,
  resumePoint,
  type PlaybackMemoryMap,
} from '@learning-hub/core/blocks/playback'

export const PLAYBACK_MEMORY_STORAGE_KEY = 'lh.editor.playback-positions'
/** How often a playing video writes its position. A pause always writes. */
export const PLAYBACK_SAVE_INTERVAL_MS = 5000

export function readPlaybackMemory(): PlaybackMemoryMap {
  try {
    return parsePlaybackMemory(window.localStorage.getItem(PLAYBACK_MEMORY_STORAGE_KEY))
  } catch {
    return {}
  }
}

export function rememberPlayback(
  src: string,
  at: number,
  duration: number,
  nowMs: number = Date.now(),
): void {
  try {
    const next = rememberPosition(readPlaybackMemory(), src, at, duration, nowMs)
    window.localStorage.setItem(PLAYBACK_MEMORY_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Storage is full or blocked; the player still works, it just does not remember.
  }
}

export function playbackResumePoint(
  src: string,
  nowMs: number = Date.now(),
  notBefore = 0,
): number | null {
  return resumePoint(readPlaybackMemory(), src, nowMs, notBefore)
}
