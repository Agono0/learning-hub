/**
 * @file index.ts
 * @description Large-screen edge rules (spec 25, PLAT-610..617).
 *
 * Pure, no I/O. Fold and rotation transitions preserve full editing state (PLAT-610 rule 1,
 * PLAT-611 rule 1); breakpoints are content-width-based, never device names (PLAT-612 rule 1).
 */

/** Hinge-aware layouts are opt-in per surface, never forced (PLAT-610 rule 3). */
export function hingeLayoutForced(): false {
  return false
}

export function foldTransitionLosesState(): false {
  return false
}

/** No orientation-locked surfaces except media capture (PLAT-611 rule 2). */
export function orientationLockedSurfaces(): readonly ['media-capture'] {
  return ['media-capture']
}

/** Rotation never interrupts sync or upload (PLAT-611 rule 3). */
export function rotationInterruptsTransfer(): false {
  return false
}

/** Secondary panels collapse before primary content shrinks (PLAT-612 rule 3). */
export const COLLAPSE_PRIORITY = ['secondary-panels', 'utility-rail', 'primary-content'] as const

/** Breakpoint boundaries are tested at plus and minus 1 pixel (PLAT-612 rule 4). */
export function breakpointTestOffsets(): readonly [-1, 0, 1] {
  return [-1, 0, 1]
}

/** Pressure and tilt apply only in surfaces designed for them (PLAT-613 rule 2). */
export function stylusPressureApplies(surfaceDesignedForIt: boolean): boolean {
  return surfaceDesignedForIt
}

/** Barrel buttons map per platform convention, never custom-captured (PLAT-613 rule 4). */
export function barrelButtonMapping(): 'platform-convention' {
  return 'platform-convention'
}

/** The app adds no custom external-display mode (PLAT-614 rule 1). */
export function customDisplayMode(): false {
  return false
}

/** Pointer detach returns to touch-first targets at 44 points minimum (PLAT-615 rule 2). */
export const TOUCH_TARGET_MIN_PT = 44

export function pointerModeTargets(pointerAttached: boolean): 'pointer-fine' | 'touch-first-44pt' {
  return pointerAttached ? 'pointer-fine' : 'touch-first-44pt'
}

/** TV platforms are out of scope; sideloading implies no support (PLAT-616). */
export function tvInScope(): false {
  return false
}

export function castingUsesPlatformMechanism(): true {
  return true
}

/** Full re-layout happens only on breakpoint crossings; recalculation is incremental (PLAT-617 rule 2). */
export function relayoutOn(breakpointCrossed: boolean): 'full' | 'incremental' {
  return breakpointCrossed ? 'full' : 'incremental'
}
