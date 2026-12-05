/**
 * Focus soundscape rules (spec 08 ambient focus, the pages that named this module as absent).
 *
 * Pure logic only, no browser calls. What is built here, by entry:
 * - AMB-10300 rule 1, 4; AMB-10303 rules 1, 4, 6: the phone scene row (order, scroll, no count).
 * - AMB-10601 rules 1, 2, 3: a missing scene keeps its name, and a press on it chooses nothing.
 * - AMB-10600 rule 1: the one line about a missing sound.
 * - AMB-10301 rule 2, 4, 5: a press changes the scene without restarting the session.
 * - AMB-11602: picking the silent scene during a session stops the sound at once.
 * - AMB-25000, AMB-25002, AMB-25004: a solo changes playback only, never the stored levels.
 * - AMB-25900, AMB-25901, AMB-25904: one scene's own volume, where zero stays zero.
 * - AMB-5300, AMB-5303: the shown countdown never steps back; elapsed time is measured, not read off the clock.
 * - AMB-5301: a day's total is real elapsed time inside the day window, whatever the day's length.
 * - AMB-5800, AMB-5804: removing a scene never ends the session.
 * - AMB-27300, AMB-27302: an hour offers every scene tied to it, picks none, and never catches up late.
 * - AMB-27800: a scene with no plays is listed as never played.
 *
 * Not built here: the other rules on pages 54 to 387 in the queue (language change in a
 * session, the mid-session silent-scene rules beyond the stop, lock, compare, pet scenes,
 * sharing, storage checks, recordings, generated noise buffers, and the rest of each page).
 */

/** The app's silent scene id (AMB-11600). A scene, not a pause or a mute. */
export const SILENT_SCENE_ID = 'silent'

/** The phone row holds at most this many names before it scrolls (AMB-10300 rule 4). */
export const MAX_ROW_NAMES = 8

/** The volume a scene plays at when the user has never set one. */
export const DEFAULT_SCENE_VOLUME = 1

export interface SceneLike {
  id: string
  name: string
}

export interface RowItem {
  id: string
  name: string
  missing: boolean
  chosen: boolean
}

export interface SceneRowModel {
  items: RowItem[]
  /** True only when the names do not fit in one screen-width row (AMB-10303 rule 1). */
  scrollable: boolean
  /** The index the row scrolls to when it opens: the chosen scene, or the first one. */
  scrollToIndex: number
}

/** Whether a locale tag is Arabic. Direction follows the device, so this only picks the copy. */
export function isArabic(locale: string | null | undefined): boolean {
  return typeof locale === 'string' && locale.toLowerCase().startsWith('ar')
}

/**
 * Builds the phone scene row. The order is the order given and never sorted (AMB-10303 rule 6).
 * A scene whose sound is missing stays in the row, marked (AMB-10601 rule 1, 3).
 */
export function buildSceneRow(
  scenes: readonly SceneLike[],
  chosenId: string | null,
  missingIds: readonly string[] = [],
): SceneRowModel {
  const missing = new Set(missingIds)
  const items: RowItem[] = scenes.map((scene) => ({
    id: scene.id,
    name: scene.name,
    missing: missing.has(scene.id),
    chosen: scene.id === chosenId,
  }))
  const chosenIndex = items.findIndex((item) => item.chosen)
  return {
    items,
    scrollable: items.length > MAX_ROW_NAMES,
    scrollToIndex: chosenIndex < 0 ? 0 : chosenIndex,
  }
}

export type RowPress =
  | { kind: 'choose'; id: string }
  | { kind: 'missing'; id: string }
  | { kind: 'nothing' }

/**
 * Resolves a press on the row. The index is null when the press lands between two names:
 * then nothing is chosen and the app does not guess the nearer name (AMB-10301 rule 4).
 */
export function resolveRowPress(items: readonly RowItem[], index: number | null): RowPress {
  if (index === null || !Number.isInteger(index) || index < 0 || index >= items.length) {
    return { kind: 'nothing' }
  }
  const item = items[index]
  return item.missing ? { kind: 'missing', id: item.id } : { kind: 'choose', id: item.id }
}

/** The one line shown when a chosen scene's sound is not on the device (AMB-10600 rule 1). */
export function missingSceneLine(name: string, locale: string | null | undefined): string {
  return isArabic(locale)
    ? `صوت ${name} غير موجود على هذا الجهاز، لذلك تعمل هذه الجلسة بدونه.`
    : `The sound for ${name} is not on this device, so this session plays without it.`
}

export interface SwitchAction {
  /** A switch never restarts the session (AMB-10301 rule 2). */
  restartSession: false
  /** Picking the silent scene mid-session stops the sound at once (AMB-11602). */
  stopSoundNow: boolean
}

export function sceneSwitchAction(toSceneId: string, sessionRunning: boolean): SwitchAction {
  return { restartSession: false, stopSoundNow: sessionRunning && toSceneId === SILENT_SCENE_ID }
}

/**
 * Playback levels with a solo applied (AMB-25000). The solo layer keeps its level and the
 * others play at zero. The stored levels are never changed; ending the solo uses them again
 * (AMB-25002). An id that is not a layer applies no solo.
 */
export function soloPlaybackLevels(
  stored: Readonly<Record<string, number>>,
  soloLayerId: string | null,
): Record<string, number> {
  const out: Record<string, number> = { ...stored }
  if (soloLayerId === null || !Object.prototype.hasOwnProperty.call(stored, soloLayerId)) return out
  for (const key of Object.keys(out)) {
    if (key !== soloLayerId) out[key] = 0
  }
  return out
}

/**
 * One scene's own volume (AMB-25900). A saved zero is a real choice and stays zero
 * (AMB-25901). A missing or non-finite value falls back to the default, and any value is
 * kept between 0 and 1.
 */
export function sceneVolume(saved: Readonly<Record<string, number>>, sceneId: string): number {
  const value = saved[sceneId]
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_SCENE_VOLUME
  return Math.min(1, Math.max(0, value))
}

/** Whole seconds elapsed between two instants on the monotonic clock. Never negative (AMB-5300). */
export function elapsedSeconds(startMs: number, nowMs: number): number {
  return Math.max(0, Math.floor((nowMs - startMs) / 1000))
}

/**
 * The countdown figure to show. A clock that jumps back would make the computed remaining
 * time grow, so the shown figure holds at the lower value (AMB-5303). Pass null for the first
 * figure of a session.
 */
export function heldRemainingSeconds(previouslyShown: number | null, computed: number): number {
  const safe = Math.max(0, Math.floor(computed))
  return previouslyShown === null ? safe : Math.min(previouslyShown, safe)
}

export interface Span {
  startMs: number
  endMs: number
}

/**
 * A day's total in whole seconds: the real elapsed time of each span inside the day's window
 * (AMB-5301). A 23- or 25-hour day is handled by the window's own length.
 */
export function dayTotalSeconds(spans: readonly Span[], dayStartMs: number, dayEndMs: number): number {
  let totalMs = 0
  for (const span of spans) {
    const from = Math.max(span.startMs, dayStartMs)
    const to = Math.min(span.endMs, dayEndMs)
    if (to > from) totalMs += to - from
  }
  return Math.floor(totalMs / 1000)
}

/**
 * Removes a scene from the list. The session is never ended by a removal (AMB-5800). The
 * sound stops only when the removed scene is the one playing.
 */
export function removeScene<T extends { id: string }>(
  scenes: readonly T[],
  removeId: string,
  playingId: string | null,
): { scenes: T[]; sessionEnded: false; soundStopped: boolean } {
  return {
    scenes: scenes.filter((scene) => scene.id !== removeId),
    sessionEnded: false,
    soundStopped: removeId === playingId,
  }
}

export interface HourTie {
  sceneId: string
  /** The hour of the user's own day, 0 to 23. */
  hour: number
}

/**
 * The scenes offered for an hour (AMB-27300, AMB-27302). Only the exact hour counts: an hour
 * that passed while the phone was off is never caught up (AMB-27301). Every tied scene is
 * offered, and none is picked for the user.
 */
export function offersForHour(ties: readonly HourTie[], hour: number): string[] {
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) return []
  return ties.filter((tie) => tie.hour === hour).map((tie) => tie.sceneId)
}

/** Scenes with no plays yet (AMB-27800). Listing them is not nagging; it is a filter the user can see. */
export function neverPlayedIds(scenes: readonly { id: string; playCount: number }[]): string[] {
  return scenes.filter((scene) => scene.playCount === 0).map((scene) => scene.id)
}
