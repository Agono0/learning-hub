/**
 * Extending a session (spec 08 file 17, AMB-1702). The timer keeps running, the
 * end moves, and the extension is part of the same session.
 */

/** Rule 1: the amounts on offer. */
export const EXTENSION_OPTIONS_MIN = [5, 10, 15, 25] as const

/** Rule 3: at most this many extensions per session. */
export const MAX_EXTENSIONS = 3

/** Rule 7: the planned length may not pass this, whatever is added. */
export const MAX_TOTAL_MINUTES = 180

export interface Extension {
  minutes: number
  atSeconds: number
}

export interface ExtensionResult {
  extensions: Extension[]
  plannedMinutes: number
  /** Rule 5: the chime moves to the new end. */
  chimeAtSeconds: number
  /** The timer is not restarted. */
  restarted: false
  note: string | null
}

/** Rule 1, rule 2, rule 3, rule 5 and rule 7 in one step. */
export function extend(input: {
  extensions: Extension[]
  plannedMinutes: number
  elapsedSeconds: number
  minutes: number
}): ExtensionResult | { refused: string } {
  if (!(EXTENSION_OPTIONS_MIN as readonly number[]).includes(input.minutes)) {
    return { refused: `extension must be one of ${EXTENSION_OPTIONS_MIN.join(', ')}` }
  }
  if (input.extensions.length >= MAX_EXTENSIONS) {
    return { refused: `a session can be extended ${MAX_EXTENSIONS} times` }
  }
  const plannedMinutes = input.plannedMinutes + input.minutes
  if (plannedMinutes > MAX_TOTAL_MINUTES) {
    return { refused: `a session can be planned for at most ${MAX_TOTAL_MINUTES} minutes` }
  }
  return {
    extensions: [...input.extensions, { minutes: input.minutes, atSeconds: input.elapsedSeconds }],
    plannedMinutes,
    chimeAtSeconds: plannedMinutes * 60,
    restarted: false,
    note: null,
  }
}

/** Rule 4: the wrap up can list the extensions with their times. */
export function extensionList(extensions: Extension[]): string[] {
  return extensions.map(
    (extension) => `+${extension.minutes} min at ${Math.floor(extension.atSeconds / 60)} min`,
  )
}

/** Rule 6: an extension never changes the scene or the task. */
export function extensionKeeps(input: { sceneId?: string; taskId?: string }): {
  sceneId?: string
  taskId?: string
} {
  return input
}
