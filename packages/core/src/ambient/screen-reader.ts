/**
 * Screen reader and non visual use of the immersive screen (AMB-700).
 *
 * A blind or low vision user can start, pause and finish a session, hear the
 * remaining time and the current task, and use the mixer without seeing the
 * scene. The route exposes four landmarks in a fixed order, backgrounds and
 * overlays are hidden from assistive technology, every control carries a text
 * label and a state, and a quiet scene mode keeps announcements to timer events
 * only.
 */

/** Landmark order on the immersive route (rule 1). */
export const LANDMARKS = ['timer', 'task', 'mixer', 'scene-controls'] as const
export type Landmark = (typeof LANDMARKS)[number]

/** Announcement intervals the user may choose (rule 2). */
export const ANNOUNCE_INTERVALS = ['off', 'five-minutes', 'one-minute', 'both'] as const
export type AnnounceInterval = (typeof ANNOUNCE_INTERVALS)[number]

/** Mixer volume steps and their spoken form (rule 6). */
export const MIXER_STEP_PERCENT = 5

export interface ScreenReaderPlan {
  landmarks: readonly Landmark[]
  /** Decorative layers are hidden from assistive technology (rule 4). */
  hideDecorative: true
  /** Quiet scene mode limits announcements to timer events (rule 5). */
  quiet: boolean
  announceIntervalMs: number | null
}

/** What the route exposes, and how often it speaks unprompted. */
export function screenReaderPlan(opts: {
  quiet: boolean
  interval: AnnounceInterval
}): ScreenReaderPlan {
  return {
    landmarks: LANDMARKS,
    hideDecorative: true,
    quiet: opts.quiet,
    announceIntervalMs: intervalMs(opts.interval, opts.quiet),
  }
}

/** The interval in milliseconds, or null when the app never speaks unprompted. */
export function intervalMs(interval: AnnounceInterval, quiet: boolean): number | null {
  if (quiet) return interval === 'off' ? null : 60_000
  if (interval === 'five-minutes') return 5 * 60_000
  if (interval === 'one-minute') return 60_000
  if (interval === 'both') return 60_000
  return null
}

/** A control's accessible name and state; no control relies on an icon alone (rule 3). */
export function controlLabel(
  control: string,
  state: string | null,
): { label: string; state: string | null } {
  return { label: `ambient.control.${control}`, state }
}

/** Volume announced as a percentage in steps of five (rule 6). */
export function volumeAnnouncement(level01: number): { percent: number; key: string } {
  const clamped = Math.min(1, Math.max(0, level01))
  const percent = Math.round((clamped * 100) / MIXER_STEP_PERCENT) * MIXER_STEP_PERCENT
  return { percent, key: `ambient.mixer.volume-${percent}` }
}

/** Starting a session announces the scene name and the block length once (rule 7). */
export function startAnnouncement(
  sceneName: string,
  blockMinutes: number,
): {
  key: string
  sceneName: string
  blockMinutes: number
} {
  return { key: 'ambient.announce.start', sceneName, blockMinutes }
}
