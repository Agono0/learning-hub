/**
 * @file index.ts
 * @description Accessibility rules (spec 25, PLAT-484..495, PLAT-762..769, PLAT-914..921).
 *
 * Pure, no I/O. Every interactive element exposes label, role and state (PLAT-484 rule 1),
 * live regions default to polite (PLAT-763 rule 1), and protection never beats access
 * (PLAT-768 rule 3).
 */

/** Platform screen readers with per-platform coverage (PLAT-484..489). */
export const SCREEN_READERS = [
  'voiceover-macos',
  'voiceover-ios',
  'talkback',
  'narrator',
  'orca',
  'web-aria',
] as const
export type ScreenReader = (typeof SCREEN_READERS)[number]

/** The per-release audit walks the top user flows on one reader per platform (PLAT-495 rule 1). */
export const AUDIT_TOP_FLOWS = 20

/** Focus indicator minimum (PLAT-489 rule 3, proposal). */
export const FOCUS_INDICATOR_MIN_PX = 2

/** Announcement storm rate limit (PLAT-914 rule 3, proposal). */
export const ANNOUNCEMENT_RATE_LIMIT_MS = 2000

/** Live region priority: polite by default, assertive only for blocking errors (PLAT-763 rule 1). */
export type AnnouncementPriority = 'polite' | 'assertive'

export function announcementPriority(blockingError: boolean): AnnouncementPriority {
  return blockingError ? 'assertive' : 'polite'
}

/** Repeated identical announcements deduplicate (PLAT-763 rule 2). */
export function announcementAllowed(text: string, lastAnnounced: string | null): boolean {
  return text !== lastAnnounced
}

/** Sync announcements fire on transitions only, never per progress step (PLAT-494 rule 2). */
export type SyncTransition = 'started' | 'paused' | 'failed' | 'completed'

export function syncAnnouncement(transition: SyncTransition): SyncTransition {
  return transition
}

/** Decorative or duplicate changes never announce (PLAT-914 rule 2). */
export function contentChangeAnnounces(kind: 'meaningful' | 'decorative' | 'duplicate'): boolean {
  return kind === 'meaningful'
}

/**
 * Focus management (PLAT-762, PLAT-915): deleted focused elements move focus to the nearest
 * stable landmark, never to body; new content never steals focus without user action.
 */
export type FocusMove = 'nearest-landmark'

export function focusAfterDeletion(): FocusMove {
  return 'nearest-landmark'
}

export function newContentStealsFocus(): false {
  return false
}

/** Reduced motion: essential motion simplifies to fades; nothing conveys info by animation alone (PLAT-490). */
export type MotionFallback = 'instant' | 'fade'

export function reducedMotionFallback(essential: boolean): MotionFallback | 'none' {
  return essential ? 'fade' : 'none'
}

export function infoByAnimationAlone(): false {
  return false
}

/** Forced colors: custom controls use system colors; charts keep non-color channels (PLAT-765). */
export function forcedColorsUseSystemColors(): true {
  return true
}

export const CHART_NON_COLOR_CHANNELS = ['pattern', 'label'] as const

/** Layouts scroll rather than clip at maximum text scale (PLAT-766 rule 1). */
export function maxScaleLayoutMode(): 'scroll' {
  return 'scroll'
}

/** Android font scale proposal ceiling (PLAT-492 rule 2). */
export const ANDROID_FONT_SCALE_MAX = 1.3

/** Gesture conflicts resolve in favor of the screen reader (PLAT-918 rule 2). */
export type GestureConflictWinner = 'screen-reader'

export function gestureConflictWinner(): GestureConflictWinner {
  return 'screen-reader'
}

/** Protection conflicts resolve in favor of access with a recorded decision (PLAT-768 rule 3). */
export type AccessConflictWinner = 'access'

export function protectionConflictWinner(): AccessConflictWinner {
  return 'access'
}

/** App lock screens are fully operable by assistive tech (PLAT-768 rule 2). */
export function lockScreenAccessible(): true {
  return true
}

/** No keyboard traps anywhere; app shortcuts never override screen-reader keys (PLAT-493). */
export function keyboardTrapsAllowed(): false {
  return false
}

export function shortcutOverridesReaderKeys(): false {
  return false
}

/** ARIA fills gaps, never replaces native elements (PLAT-489 rule 1). */
export function ariaStrategy(): 'semantic-html-first' {
  return 'semantic-html-first'
}

/** Web text zoom target (PLAT-492 rule 3, WCAG). */
export const WEB_TEXT_ZOOM_PERCENT = 200
