'use client'

/**
 * Device and preference capability — the tier that decides how much motion this device
 * gets. See `docs/motion-blueprint.md` §4.
 *
 * Tiers:
 *  - `off`  reduced motion, or the e-ink theme. No travel, no scrub, no smooth scroll, no
 *           loops. The UI renders its final composed state.
 *  - `low`  a constrained device: few cores, little memory, `saveData`, or a coarse pointer
 *           on a small viewport. Single-shot entrances only, no magnetic/spotlight effects,
 *           no story effects.
 *  - `std`  everything else that is not a fine pointer on a wide viewport.
 *  - `high` a fine pointer on a >=1024px viewport with no constrained signals: the only tier
 *           that gets cursor-reactive effects and story surfaces.
 *
 * SSR rule (load-bearing, same as `src/lib/motion.tsx`): the server and the first client
 * render must agree, so `readMotionCapability()` is never called during render. The hook
 * starts at the conservative `SERVER` value (tier `off`) and upgrades in an effect, which is
 * also why SSR always emits the final, unanimated state.
 */

import { useEffect, useState } from 'react'
import {
  degradeOnMiss,
  sessionReset,
  type MotionLevel,
} from '@learning-hub/core/motion/degradation'
import { reducedMotionActive } from '@learning-hub/core/motion/reduced-motion'

export type MotionTier = 'off' | 'low' | 'std' | 'high'

export interface MotionCapability {
  tier: MotionTier
  /** `prefers-reduced-motion: reduce` or the e-ink theme. */
  reduced: boolean
  /** A coarse pointer (touch). */
  coarse: boolean
  /** The browser asked to save data. */
  saveData: boolean
  /** `navigator.hardwareConcurrency`, when the browser reports it. */
  cores?: number
}

/** What the server and the first client frame see: nothing moves until we know better. */
export const SERVER_CAPABILITY: MotionCapability = {
  tier: 'off',
  reduced: true,
  coarse: false,
  saveData: false,
}

/**
 * Reduced motion is on, either from the OS or from the app's e-ink theme. The answer is the core
 * rule (`reducedMotionActive`): this function only reads the browser and passes the facts in. The
 * e-ink theme is the in-app setting, so it can only make the result stricter.
 */
export function prefersStillness(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return true
  return reducedMotionActive({
    system: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    app: document.documentElement.classList.contains('theme-e-ink') ? true : null,
  })
}

/**
 * The core degradation level a device starts at. A constrained device begins one step down the
 * core order (fewer layers) rather than at full motion; reduced motion is a still frame.
 */
export function startingLevel(input: { reduced: boolean; constrained: boolean }): MotionLevel {
  if (input.reduced) return 'still'
  return degradeOnMiss(sessionReset(), input.constrained).level
}

/** The app's tier for a core degradation level; `std`/`high` split on pointer and viewport. */
export function tierForLevel(level: MotionLevel, richDevice: boolean): MotionTier {
  if (level === 'still') return 'off'
  if (level !== 'full') return 'low'
  return richDevice ? 'high' : 'std'
}

/** Read the current capability. Browser only; returns {@link SERVER_CAPABILITY} elsewhere. */
export function readMotionCapability(): MotionCapability {
  if (typeof window === 'undefined' || !window.matchMedia) return SERVER_CAPABILITY

  const reduced = prefersStillness()
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const cores =
    typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : undefined
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  const saveData = connection?.saveData === true
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
  const narrow = window.matchMedia('(max-width: 480px)').matches
  const wide = window.matchMedia('(min-width: 1024px)').matches

  const constrained =
    (cores !== undefined && cores <= 4) ||
    (memory !== undefined && memory <= 4) ||
    saveData ||
    // A phone in one hand: a coarse pointer on a small viewport is the shape that cannot
    // afford stagger chains or story effects.
    (coarse && narrow)
  const tier = tierForLevel(startingLevel({ reduced, constrained }), !coarse && wide)
  return { tier, reduced, coarse, saveData, cores }
}

/**
 * Reactive stillness: `prefersStillness()` as a subscription. Follows the OS media query and
 * the app's e-ink theme class, so a theme switch mid-session stops motion without a reload.
 *
 * Starts `false` (the SSR-safe default for hover-gating callers, which write no styles until
 * the user interacts) and corrects on the first client frame.
 */
export function useStillness(): boolean {
  const [still, setStill] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const read = () => setStill(prefersStillness())
    read()
    query.addEventListener?.('change', read)
    const theme = new MutationObserver(read)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => {
      query.removeEventListener?.('change', read)
      theme.disconnect()
    }
  }, [])

  return still
}

/**
 * The live capability of this device, starting conservative and upgrading after hydration.
 * Re-reads when the OS motion preference, the pointer type or the viewport class changes.
 */
export function useMotionCapability(): MotionCapability {
  const [capability, setCapability] = useState<MotionCapability>(SERVER_CAPABILITY)

  useEffect(() => {
    const read = () => setCapability(readMotionCapability())
    read()
    const queries = [
      window.matchMedia('(prefers-reduced-motion: reduce)'),
      window.matchMedia('(pointer: coarse)'),
      window.matchMedia('(min-width: 1024px)'),
      window.matchMedia('(max-width: 480px)'),
    ]
    for (const query of queries) query.addEventListener?.('change', read)
    return () => {
      for (const query of queries) query.removeEventListener?.('change', read)
    }
  }, [])

  return capability
}

/** True when spatial motion may run at all (not `off`). */
export function motionAllowed(capability: MotionCapability): boolean {
  return capability.tier !== 'off'
}

/** True when the richer effects (magnetic, spotlight, story, 3D) may run. */
export function richMotionAllowed(capability: MotionCapability): boolean {
  return capability.tier === 'high'
}
