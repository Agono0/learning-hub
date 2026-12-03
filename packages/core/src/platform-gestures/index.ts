/**
 * @file index.ts
 * @description Gesture and input-modality rules (spec 25, PLAT-380..383, PLAT-802..809).
 *
 * Pure, no I/O. The v1 gesture set is tap, long-press for context menus, swipe on list rows for
 * secondary actions and pull-to-refresh where a refresh exists; no custom multi-finger gestures
 * (PLAT-380 rule 1). Every gesture action has a non-gesture path; gestures are accelerators
 * only (rule 3, PLAT-806 rule 1).
 */

export const GESTURE_SET = ['tap', 'long-press', 'swipe-row', 'pull-to-refresh'] as const
export type Gesture = (typeof GESTURE_SET)[number]

/** Whether a gesture may ship in v1 (PLAT-380 rule 1). */
export function gestureAllowed(gesture: string): gesture is Gesture {
  return (GESTURE_SET as readonly string[]).includes(gesture)
}

/**
 * Swipe actions mirror in RTL: leading and trailing swap (PLAT-380 rule 2, PLAT-802 Arabic
 * note).
 */
export type SwipeEdge = 'leading' | 'trailing'

export function swipeEdge(physicalEdge: 'left' | 'right', rtl: boolean): SwipeEdge {
  const leadingPhysical = rtl ? 'right' : 'left'
  return physicalEdge === leadingPhysical ? 'leading' : 'trailing'
}

/** Whether a gesture-only action may exist without a visible control (PLAT-806 rule 1): never. */
export function gestureOnlyAllowed(): false {
  return false
}

/**
 * Destructive gestures require confirmation or are undoable (PLAT-380 rule 4, PLAT-807 rule 1).
 * The swipe threshold tunes against accidents at 60 percent travel (PLAT-807 rule 2, proposal).
 */
export const DESTRUCTIVE_SWIPE_TRAVEL_RATIO = 0.6

export type DestructiveGuard = 'confirm' | 'undoable'

export function destructiveSwipeGuard(
  hasConfirm: boolean,
  hasUndo: boolean,
): DestructiveGuard | null {
  if (hasConfirm) return 'confirm'
  if (hasUndo) return 'undoable'
  return null
}

export function destructiveSwipeFires(travelRatio: number): boolean {
  return Number.isFinite(travelRatio) && travelRatio >= DESTRUCTIVE_SWIPE_TRAVEL_RATIO
}

/**
 * Edge gestures defer to the OS through platform deferral APIs; app actions never require
 * screen edges (PLAT-380 rule 5, PLAT-802 rule 1).
 */
export function edgeGestureOwner(): 'os' {
  return 'os'
}

/**
 * Back-swipe versus horizontal content scroll (PLAT-382 rule 2): content scroll wins inside
 * scrollable content; back-swipe only fires where nothing scrolls.
 */
export type BackSwipeDecision = 'content-scroll' | 'back-swipe'

export function backSwipeDecision(contentCanScrollHorizontally: boolean): BackSwipeDecision {
  return contentCanScrollHorizontally ? 'content-scroll' : 'back-swipe'
}

/** Right-click shows the same context menu as long-press (PLAT-382 rule 3). */
export function contextMenuParity(): 'same-menu' {
  return 'same-menu'
}

/** Pinch-to-zoom applies in media views only (PLAT-382 rule 1). */
export function pinchZoomAllowed(view: 'media' | 'list' | 'editor' | 'settings'): boolean {
  return view === 'media'
}

/**
 * Input modality (PLAT-808): hover affordances appear only for pointer modalities (rule 3),
 * in-progress edits survive switches (rule 2), and modality state never persists across
 * launches (rule 4).
 */
export type InputModality = 'touch' | 'pointer' | 'keyboard'

export function hoverAffordancesShown(modality: InputModality): boolean {
  return modality === 'pointer'
}

export function editsSurviveModalitySwitch(): true {
  return true
}

export function modalityPersistsAcrossLaunches(): false {
  return false
}

/** Timing-sensitive gestures always have an alternative without a time limit (PLAT-809 rule 3). */
export function timedGestureAlternative(): 'required' {
  return 'required'
}

/**
 * Stylus (PLAT-381, PLAT-803): a precise pointer everywhere, platform palm rejection (rule 4),
 * hover degrades gracefully on non-hover devices (PLAT-803 rule 2), and every stylus feature
 * has a touch alternative (rule 4).
 */
export function stylusPalmRejection(): 'platform' {
  return 'platform'
}

export function stylusHoverFallback(): 'no-hover-affordance' {
  return 'no-hover-affordance'
}

export function stylusFeatureNeedsTouchAlternative(): true {
  return true
}

/**
 * The on-screen keyboard never appears while a hardware keyboard drives input and returns when
 * it disconnects (PLAT-383 rule 4, PLAT-805 rule 3); attach and detach never lose input state
 * (PLAT-805 rule 4).
 */
export function onScreenKeyboardVisible(hardwareKeyboardActive: boolean): boolean {
  return !hardwareKeyboardActive
}
