import { describe, expect, it } from 'vitest'
import {
  DESTRUCTIVE_SWIPE_TRAVEL_RATIO,
  GESTURE_SET,
  backSwipeDecision,
  contextMenuParity,
  destructiveSwipeFires,
  destructiveSwipeGuard,
  edgeGestureOwner,
  editsSurviveModalitySwitch,
  gestureAllowed,
  gestureOnlyAllowed,
  hoverAffordancesShown,
  modalityPersistsAcrossLaunches,
  onScreenKeyboardVisible,
  pinchZoomAllowed,
  stylusFeatureNeedsTouchAlternative,
  stylusHoverFallback,
  stylusPalmRejection,
  swipeEdge,
  timedGestureAlternative,
} from '../src/platform-gestures'

describe('gesture set', () => {
  it('ships the proposed set and nothing custom (PLAT-380 rule 1)', () => {
    expect(GESTURE_SET).toEqual(['tap', 'long-press', 'swipe-row', 'pull-to-refresh'])
    expect(gestureAllowed('tap')).toBe(true)
    expect(gestureAllowed('three-finger-pinch')).toBe(false)
  })

  it('mirrors swipes in RTL (PLAT-380 rule 2)', () => {
    expect(swipeEdge('left', false)).toBe('leading')
    expect(swipeEdge('right', false)).toBe('trailing')
    expect(swipeEdge('left', true)).toBe('trailing')
    expect(swipeEdge('right', true)).toBe('leading')
  })

  it('never makes a gesture the only path (PLAT-380 rule 3)', () => {
    expect(gestureOnlyAllowed()).toBe(false)
  })

  it('guards destructive swipes and tunes the threshold (PLAT-380 rule 4, PLAT-807)', () => {
    expect(destructiveSwipeGuard(true, false)).toBe('confirm')
    expect(destructiveSwipeGuard(false, true)).toBe('undoable')
    expect(destructiveSwipeGuard(false, false)).toBeNull()
    expect(destructiveSwipeFires(DESTRUCTIVE_SWIPE_TRAVEL_RATIO)).toBe(true)
    expect(destructiveSwipeFires(DESTRUCTIVE_SWIPE_TRAVEL_RATIO - 0.01)).toBe(false)
    expect(destructiveSwipeFires(Number.NaN)).toBe(false)
    expect(DESTRUCTIVE_SWIPE_TRAVEL_RATIO).toBe(0.6)
  })

  it('defers edge gestures to the OS (PLAT-380 rule 5)', () => {
    expect(edgeGestureOwner()).toBe('os')
  })
})

describe('pointer gestures', () => {
  it('disambiguates back-swipe from content scroll (PLAT-382 rule 2)', () => {
    expect(backSwipeDecision(true)).toBe('content-scroll')
    expect(backSwipeDecision(false)).toBe('back-swipe')
  })

  it('keeps right-click and long-press menus identical (PLAT-382 rule 3)', () => {
    expect(contextMenuParity()).toBe('same-menu')
  })

  it('pinch-zooms media views only (PLAT-382 rule 1)', () => {
    expect(pinchZoomAllowed('media')).toBe(true)
    expect(pinchZoomAllowed('list')).toBe(false)
    expect(pinchZoomAllowed('editor')).toBe(false)
  })
})

describe('modality and stylus', () => {
  it('shows hover only for pointer and never persists modality (PLAT-808)', () => {
    expect(hoverAffordancesShown('pointer')).toBe(true)
    expect(hoverAffordancesShown('touch')).toBe(false)
    expect(hoverAffordancesShown('keyboard')).toBe(false)
    expect(editsSurviveModalitySwitch()).toBe(true)
    expect(modalityPersistsAcrossLaunches()).toBe(false)
  })

  it('requires untimed alternatives for timed gestures (PLAT-809 rule 3)', () => {
    expect(timedGestureAlternative()).toBe('required')
  })

  it('leaves palm rejection to the platform and degrades hover (PLAT-381, PLAT-803)', () => {
    expect(stylusPalmRejection()).toBe('platform')
    expect(stylusHoverFallback()).toBe('no-hover-affordance')
    expect(stylusFeatureNeedsTouchAlternative()).toBe(true)
  })

  it('suppresses the on-screen keyboard under hardware keyboards (PLAT-383 rule 4)', () => {
    expect(onScreenKeyboardVisible(true)).toBe(false)
    expect(onScreenKeyboardVisible(false)).toBe(true)
  })
})
