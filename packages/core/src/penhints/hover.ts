/** HNG-002: hover preview of the tool size and colour, where the device reports hover. */
import type { PointerKind } from './pressure'

export interface HoverConfig {
  enabled: boolean
  /** Rule 4: reduced motion means no expanding preview ring. */
  reducedMotion: boolean
}

export const HOVER_DEFAULT: HoverConfig = { enabled: true, reducedMotion: false }

export interface HoverPreview {
  size: number
  animated: boolean
}

/**
 * A preview exists only for a pen that is hovering and only when the reader has
 * left it on. Touch never hovers, so it never gets one.
 */
export function hoverPreview(
  config: HoverConfig,
  pointerType: PointerKind,
  width: number,
): HoverPreview | null {
  if (!config.enabled) return null
  if (pointerType !== 'pen') return null
  return { size: width, animated: !config.reducedMotion }
}
