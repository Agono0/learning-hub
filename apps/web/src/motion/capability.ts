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

/**
 * The attribute the pre-paint script writes once it has run (`MOTION_INIT_SCRIPT`, inlined into
 * `app/layout.tsx` beside the theme script). Its only job is to say that a synchronous capability
 * read is available before the first paint, which is what lets a surface start hidden instead of
 * hiding after it has already been painted.
 */
export const MOTION_READY_ATTRIBUTE = 'data-motion-ready'

/**
 * Mark the document as ready for a synchronous capability read. The inline script in `layout.tsx`
 * does the same thing in one line before the first paint; this function is the same step for a
 * caller that mounts the app itself (the browser render harness).
 */
export function markMotionReady(): void {
  if (typeof document === 'undefined') return
  document.documentElement.setAttribute(MOTION_READY_ATTRIBUTE, '')
}

/** The pre-paint script, inlined by `app/layout.tsx` ahead of the first paint. */
export const MOTION_INIT_SCRIPT = `(function(){try{document.documentElement.setAttribute('${MOTION_READY_ATTRIBUTE}','')}catch(e){}})();`

/** What the server and the first client frame see: nothing moves until we know better. */
export const SERVER_CAPABILITY: MotionCapability = {
  tier: 'off',
  reduced: true,
  coarse: false,
  saveData: false,
}

/**
 * Reduced motion is on, either from the OS or from the app's e-ink theme.
 *
 * The motion law takes the preference as an input rather than reading it, so this is the one place
 * that reads it: the system preference wins, and the e-ink theme is the in-app setting, so it can
 * only make the result stricter, never switch motion back on over a system request.
 */
export function prefersStillness(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return true
  const system = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const eInk = document.documentElement.classList.contains('theme-e-ink')
  return system || eInk
}

/**
 * The tier a device gets. Reduced motion is a still frame (`off`); a constrained device starts a
 * step down at `low` rather than at full motion; `std`/`high` split on pointer and viewport.
 */
export function tierFor(device: {
  reduced: boolean
  constrained: boolean
  richDevice: boolean
}): MotionTier {
  if (device.reduced) return 'off'
  if (device.constrained) return 'low'
  return device.richDevice ? 'high' : 'std'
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
  const tier = tierFor({ reduced, constrained, richDevice: !coarse && wide })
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
 * The capability to start from, before any effect has run.
 *
 * The server has no window, so it answers {@link SERVER_CAPABILITY} and the HTML it sends never
 * hides anything: a page with no JS shows its content. On the client the pre-paint script has
 * already marked the document, so the FIRST render - during hydration, or the first render of a
 * surface after a client navigation - can read the real capability and a surface can hide itself
 * in the same layout pass that commits it, before the browser paints it.
 *
 * Reading it here does not change what renders: `MotionSurface` writes no style during render
 * (`initial={false}`), so the hydration output is identical either way and there is no mismatch.
 * What changes is only whether the layout effect that hides the surface runs before the first paint
 * or one paint late - the difference between an entrance and a flash of the finished page.
 */
export function initialMotionCapability(): MotionCapability {
  if (typeof window === 'undefined' || typeof document === 'undefined') return SERVER_CAPABILITY
  if (!document.documentElement.hasAttribute(MOTION_READY_ATTRIBUTE)) return SERVER_CAPABILITY
  return readMotionCapability()
}

/**
 * The live capability of this device, starting from {@link initialMotionCapability}.
 * Re-reads when the OS motion preference, the pointer type or the viewport class changes.
 */
export function useMotionCapability(): MotionCapability {
  const [capability, setCapability] = useState<MotionCapability>(initialMotionCapability)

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
