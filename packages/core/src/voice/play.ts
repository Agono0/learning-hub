/**
 * Playing voice notes (COL-691). Pure state rules; the audio element lives in the UI.
 */

export const PLAYBACK_SPEEDS = [0.75, 1, 1.25] as const
export type PlaybackSpeed = (typeof PLAYBACK_SPEEDS)[number]

export interface PlayerState {
  playingId: string | null
  speed: PlaybackSpeed
  /** Id of the note whose audio failed; the card stays usable. */
  failedId: string | null
}

export function initialPlayerState(): PlayerState {
  return { playingId: null, speed: 1, failedId: null }
}

/**
 * Starting one note stops any other. Only a direct user action starts playback;
 * an automatic trigger (source 'auto') never does.
 */
export function requestPlay(
  state: PlayerState,
  noteId: string,
  source: 'user' | 'auto',
): PlayerState {
  if (source !== 'user') return state
  return { ...state, playingId: noteId, failedId: null }
}

export function stopPlayback(state: PlayerState): PlayerState {
  return { ...state, playingId: null }
}

export function setSpeed(state: PlayerState, speed: number): PlayerState {
  const match = PLAYBACK_SPEEDS.find((s) => s === speed)
  if (match === undefined) return state
  return { ...state, speed: match }
}

/** A failed audio stops that note and records the failure; nothing else changes. */
export function playbackFailed(state: PlayerState, noteId: string): PlayerState {
  if (state.playingId !== noteId) return { ...state, failedId: noteId }
  return { ...state, playingId: null, failedId: noteId }
}

/** Offline playback works only for notes already cached on the device. */
export function canPlay(input: { cachedOffline: boolean; online: boolean }): boolean {
  return input.online || input.cachedOffline
}
