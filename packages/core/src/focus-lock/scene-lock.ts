/**
 * Starting a locked focus session from a scene (AMB-1301).
 *
 * A scene may start a locked session, but the flag that allows it belongs to
 * the user's own settings for that scene, not to the scene document. An
 * imported scene therefore cannot arrive with the lock already on: there is
 * nothing in the document to carry it, and the settings default to off.
 *
 * Only two things stop a locked start besides the flag itself: a scene with no
 * end time (`flow`, or a preset without minutes) and a room, where the host's
 * lock says nothing about a guest's screen. The confirmation is shown once per
 * scene per day and states the duration and the exit route; later starts that
 * day go straight in with a toast naming the exit route.
 *
 * Pure: the caller owns the day, the room membership and persistence. The flag
 * is not a one shot — it stays on after use.
 */
import { z } from 'zod'

import type { Scene } from '../ambient/scene'

/** Why a scene cannot start a locked session. */
export type LockedStartBlock = 'flag-off' | 'no-timer-preset' | 'in-room'

/** Event emitted when a scene starts a locked session (AMB-1300 events). */
export const LOCKED_START_EVENT = 'focus.lock.started' as const

/** Event source on {@link LOCKED_START_EVENT} for a scene start. */
export const LOCKED_START_SOURCE = 'scene' as const

/** Catalog key for the import notice (rule 4). */
export const LOCKED_IMPORT_NOTICE_KEY = 'ambient.lock.import-notice'

/** Catalog key for the first-start confirmation body. */
export const LOCKED_CONFIRMATION_KEY = 'ambient.lock.confirm-start'

/** Catalog key for the same-day toast that names the exit route. */
export const LOCKED_TOAST_KEY = 'ambient.lock.started-toast'

/** Catalog key naming the exit route, used by the confirmation and the toast. */
export const LOCKED_EXIT_ROUTE_KEY = 'ambient.lock.exit-route'

/**
 * The user's own lock settings for one scene. Never part of the scene document,
 * so importing a scene can neither carry nor enable the flag.
 */
export const sceneLockSettingsSchema = z.object({
  sceneId: z.string().min(1).max(64),
  /** Off by default; only the user turns it on. */
  startLocked: z.boolean().default(false),
  /** Local day (`YYYY-MM-DD`) of the last acknowledged locked start, or null. */
  acknowledgedOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .default(null),
})

export type SceneLockSettings = z.infer<typeof sceneLockSettingsSchema>

/** Settings for a scene the user has never locked: off, nothing acknowledged. */
export function defaultSceneLockSettings(sceneId: string): SceneLockSettings {
  return sceneLockSettingsSchema.parse({ sceneId })
}

/** A locked start needs an end time, so `flow` and minute-less presets are out. */
export function sceneHasEndTime(scene: Pick<Scene, 'timer'>): boolean {
  const { kind, focusMinutes } = scene.timer
  if (kind === 'flow') return false
  return typeof focusMinutes === 'number' && focusMinutes >= 1
}

/** Minutes a locked start would run for, or null when the scene has no end time. */
export function sceneLockMinutes(scene: Pick<Scene, 'timer'>): number | null {
  return sceneHasEndTime(scene) ? (scene.timer.focusMinutes as number) : null
}

export interface LockedStartRequest {
  scene: Pick<Scene, 'id' | 'timer'>
  settings: SceneLockSettings
  /** Local day of the start, `YYYY-MM-DD`. */
  today: string
  /** True when the user is inside a room; a locked start from a room is refused. */
  inRoom: boolean
}

export type LockedStartPlan =
  | { ok: false; block: LockedStartBlock }
  | {
      ok: true
      sceneId: string
      durationMinutes: number
      /** True when the confirmation must be shown before the screen changes. */
      showConfirmation: boolean
      confirmationKey: string
      /** Set when no confirmation is needed: the brief toast naming the exit route. */
      toastKey: string | null
      exitRouteKey: string
      event: {
        name: typeof LOCKED_START_EVENT
        source: typeof LOCKED_START_SOURCE
        durationMinutes: number
      }
    }

/** Decides whether a scene start may lock the screen, and what it must say first. */
export function planLockedStart(req: LockedStartRequest): LockedStartPlan {
  if (!req.settings.startLocked) return { ok: false, block: 'flag-off' }
  if (req.inRoom) return { ok: false, block: 'in-room' }
  const durationMinutes = sceneLockMinutes(req.scene)
  if (durationMinutes === null) return { ok: false, block: 'no-timer-preset' }
  const showConfirmation = req.settings.acknowledgedOn !== req.today
  return {
    ok: true,
    sceneId: req.scene.id,
    durationMinutes,
    showConfirmation,
    confirmationKey: LOCKED_CONFIRMATION_KEY,
    toastKey: showConfirmation ? null : LOCKED_TOAST_KEY,
    exitRouteKey: LOCKED_EXIT_ROUTE_KEY,
    event: {
      name: LOCKED_START_EVENT,
      source: LOCKED_START_SOURCE,
      durationMinutes,
    },
  }
}

/** Records the day's acknowledgement. The flag stays on: it is not a one shot. */
export function acknowledgeLockedStart(
  settings: SceneLockSettings,
  day: string,
): SceneLockSettings {
  return { ...settings, startLocked: true, acknowledgedOn: day }
}

/** The user turning the flag on or off. Turning it off forgets the day. */
export function setSceneStartLocked(settings: SceneLockSettings, on: boolean): SceneLockSettings {
  return on
    ? { ...settings, startLocked: true }
    : { ...settings, startLocked: false, acknowledgedOn: null }
}

/** After an import the flag is off and the user is told once (rule 4). */
export function afterSceneImport(sceneId: string): {
  settings: SceneLockSettings
  noticeKey: string
} {
  return {
    settings: defaultSceneLockSettings(sceneId),
    noticeKey: LOCKED_IMPORT_NOTICE_KEY,
  }
}
