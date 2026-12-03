/**
 * A scene attached to a habit (spec 08 file 33, AMB-400). A display shortcut
 * the user made: it never marks a habit and never changes a schedule.
 */

export interface HabitAttachment {
  habitId: number
  sceneId: string | null
  soundId: string | null
  /** Rule 6: attachments are local, because scene and sound availability is local. */
  local: true
}

/** Rule 1: one scene and one soundscape, or none. */
export function attach(input: {
  habitId: number
  sceneId: string | null
  soundId: string | null
}): HabitAttachment {
  return { habitId: input.habitId, sceneId: input.sceneId, soundId: input.soundId, local: true }
}

/** Rule 3: attaching changes no schedule and marks nothing. */
export function attachmentSideEffects(): { marksHabit: false; changesSchedule: false } {
  return { marksHabit: false, changesSchedule: false }
}

/** Rule 4: removing it leaves the habit and the scene as they were. */
export function detach(attachment: HabitAttachment): {
  habitId: number
  habitUnchanged: true
  sceneUnchanged: true
} {
  return { habitId: attachment.habitId, habitUnchanged: true, sceneUnchanged: true }
}

/**
 * Rule 5: a scene that is gone falls back to the default with a note, and the
 * reference is kept so it can resolve later.
 */
export function resolveScene(
  attachment: HabitAttachment,
  sceneExists: boolean,
): { sceneId: string; note: string | null; keptReference: string | null } {
  if (attachment.sceneId === null) return { sceneId: 'default', note: null, keptReference: null }
  if (sceneExists) return { sceneId: attachment.sceneId, note: null, keptReference: null }
  return {
    sceneId: 'default',
    note: 'That scene is not on this device. The default scene is playing.',
    keptReference: attachment.sceneId,
  }
}

/** Rule 7: a habit with no attachment starts from the mode's last used settings. */
export function startSettingsFor(
  attachment: HabitAttachment | null,
): 'attachment' | 'mode-last-used' {
  return attachment === null || (attachment.sceneId === null && attachment.soundId === null)
    ? 'mode-last-used'
    : 'attachment'
}
