/**
 * Break settings and their defaults (spec 08 file 25, AMB-2505). One place,
 * honest defaults, per mode isolation, and no cross device sync.
 */

export interface BreakSettings {
  enabled: boolean
  intervalMinutes: number | null
  lengthMinutes: number | null
  nudgeForm: 'chime' | 'scene' | 'banner' | 'chime-and-banner'
  movementPrompts: boolean
}

/** Rule 1: the stated defaults. */
export const DEFAULT_BREAK_SETTINGS: BreakSettings = {
  enabled: true,
  intervalMinutes: 45,
  lengthMinutes: 5,
  nudgeForm: 'scene',
  movementPrompts: false,
}

/** Rule 2 and 3: a mode's settings are its own and never change another mode's. */
export function setForMode(
  all: Record<string, BreakSettings>,
  mode: string,
  settings: BreakSettings,
): Record<string, BreakSettings> {
  return { ...all, [mode]: { ...settings } }
}

/** Rule 4 and 7: the start screen line states the rhythm, and "no breaks" is said out loud. */
export function startSummary(settings: BreakSettings): string {
  if (!settings.enabled) return 'No breaks.'
  return `A ${settings.lengthMinutes} minute break every ${settings.intervalMinutes} minutes.`
}

/** Rule 5: a reset asks once, then returns every mode to the defaults. */
export function reset(input: { confirmed: boolean; modes: string[] }): {
  askedOnce: true
  settings: Record<string, BreakSettings>
} {
  const settings: Record<string, BreakSettings> = {}
  if (input.confirmed)
    for (const mode of input.modes) settings[mode] = { ...DEFAULT_BREAK_SETTINGS }
  return { askedOnce: true, settings }
}

/** Rule 6: local only, no sync of break rhythm. */
export function syncsAcrossDevices(): false {
  return false
}
