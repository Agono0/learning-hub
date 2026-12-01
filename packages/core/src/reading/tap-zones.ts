/**
 * Tapping and swiping to turn pages (spec 18/42 PTN-002).
 *
 * The edges of the page turn, the middle shows and hides the toolbars, and a swipe does what a tap does. In a
 * right-to-left document the two edges swap, because the forward edge is on the left. Ink pages can switch the
 * zones off entirely: a stroke that starts near the edge is a stroke, not a page turn.
 */

export interface TapZoneSettings {
  /** How wide each edge zone is, as a share of the width. */
  widthPercent: number
  /** How far a finger must travel before a drag counts as a swipe. */
  swipeThresholdPx: number
  enabled: boolean
}

export const DEFAULT_TAP_ZONES: TapZoneSettings = {
  widthPercent: 25,
  swipeThresholdPx: 40,
  enabled: true,
}

/** The narrowest and widest edge zone offered, so a stored odd value cannot swallow the page. */
export const TAP_ZONE_MIN_PERCENT = 10
export const TAP_ZONE_MAX_PERCENT = 40

export type TapTarget = 'previous' | 'next' | 'toolbars' | 'none'

/** Where a tap lands. The middle always toggles the toolbars, whatever the edge width is. */
export function tapTarget(
  x: number,
  widthPx: number,
  opts: { rtl?: boolean; zones?: TapZoneSettings; inkPage?: boolean } = {},
): TapTarget {
  const zones = opts.zones ?? DEFAULT_TAP_ZONES
  if (!zones.enabled || opts.inkPage === true || widthPx <= 0) return 'none'
  const share =
    Math.min(TAP_ZONE_MAX_PERCENT, Math.max(TAP_ZONE_MIN_PERCENT, zones.widthPercent)) / 100
  const edge = widthPx * share
  if (x < edge) return opts.rtl === true ? 'next' : 'previous'
  if (x > widthPx - edge) return opts.rtl === true ? 'previous' : 'next'
  return 'toolbars'
}

/** What a drag means: a swipe once it passes the threshold, and nothing before that. */
export function swipeTarget(
  dx: number,
  dy: number,
  opts: { rtl?: boolean; zones?: TapZoneSettings } = {},
): PageTurnLike | null {
  const zones = opts.zones ?? DEFAULT_TAP_ZONES
  if (!zones.enabled) return null
  const threshold = Math.max(8, zones.swipeThresholdPx)
  // A mostly vertical drag is a scroll, not a page turn.
  if (Math.abs(dx) < threshold || Math.abs(dx) <= Math.abs(dy)) return null
  const forward = dx < 0
  const next = opts.rtl === true ? !forward : forward
  return next ? 'next' : 'previous'
}

type PageTurnLike = 'next' | 'previous'

/** The catalog key of the one-time hint shown the first time a tap turns a page. */
export const TAP_ZONES_HINT_KEY = 'l6.reader.tapZones.hint'

/** The three widths the settings panel offers, in place of a free number. */
export const TAP_ZONE_STEPS = [15, 25, 35] as const
