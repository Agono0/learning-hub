/**
 * Reading statistics privacy (spec 18/09 RDX-005).
 *
 * Statistics are local by default and sync only to the reader's own devices. Nothing social receives them without an
 * opt in, and an opt in names which numbers are shown, so "share my reading" never means "publish my page history".
 * Turning statistics off deletes the per page history and keeps the totals in settings, because a total is what the
 * reader asked to keep when they turned the detail off. An export is a file the reader chooses to make, and no third
 * party analytics ever receives a reading event.
 */

export interface StatsSettings {
  /** Sync between the reader's own devices. */
  syncOwnDevices: boolean
  /** Off for every social surface until chosen. */
  socialSurfaces: boolean
  /** Which numbers a social surface would show, when it is on at all. */
  sharedNumbers: SharedNumber[]
}

export type SharedNumber = 'pages' | 'minutes' | 'streak' | 'finished'

export const SHARED_NUMBERS: readonly SharedNumber[] = ['pages', 'minutes', 'streak', 'finished']

export function defaultStats(): StatsSettings {
  return { syncOwnDevices: true, socialSurfaces: false, sharedNumbers: [] }
}

/** Turning a social surface on requires naming the numbers; nothing is shared by implication. */
export function enableSocial(
  settings: StatsSettings,
  numbers: readonly SharedNumber[],
): StatsSettings {
  const named = SHARED_NUMBERS.filter((number) => numbers.includes(number))
  return { ...settings, socialSurfaces: named.length > 0, sharedNumbers: named }
}

export interface TurnOffResult {
  settings: StatsSettings
  /** Per page history goes; the totals stay in settings. */
  deleted: 'pageHistory'
  kept: 'totals'
  noteKey: string
}

export function turnStatsOff(settings: StatsSettings): TurnOffResult {
  return {
    settings: { ...settings, socialSurfaces: false, sharedNumbers: [] },
    deleted: 'pageHistory',
    kept: 'totals',
    noteKey: 'l6.stats.offNote',
  }
}

/** What another person would see, for the preview: nothing at all unless the reader opted in. */
export function previewFor(settings: StatsSettings): SharedNumber[] {
  return settings.socialSurfaces ? [...settings.sharedNumbers] : []
}

/** An export is a file the reader creates; nothing is exported in the background. */
export function exportAllowed(requested: boolean): boolean {
  return requested
}

/** No third party analytics receives reading events, whatever the settings say. */
export function thirdPartyAnalytics(): false {
  return false
}
