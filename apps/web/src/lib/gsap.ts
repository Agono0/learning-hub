/**
 * Lazy GSAP loader — the ONLY place this app touches gsap at runtime.
 *
 * GSAP must never be imported (or have `registerPlugin` called) at module scope: the
 * Node-env integration tests render web components with `renderToString` (no jsdom, no
 * window), where a top-level gsap import would execute and crash them. Callers instead
 * await `loadGsap()` inside a client effect; the dynamic import is cached, so gsap +
 * ScrollTrigger load exactly once, `ScrollTrigger` is registered exactly once, and the
 * bundle stays lean (gsap is code-split out of the initial chunk).
 *
 * Gating note: this module performs no DOM/window access and no motion checks of its
 * own — callers must gate any animation behind `motionOK()` from './motion' first, since
 * JS animations bypass the CSS `prefers-reduced-motion` and e-ink kill-switches.
 */

import { ease as easeTokens } from '@/motion/tokens'

/**
 * The token curves, as GSAP eases.
 *
 * GSAP cannot read a CSS `cubic-bezier()` string: its own ease vocabulary is names, so a call site
 * that wants the token curve has to either type a name of its own or register one. `CustomEase`
 * reads the four control points directly (`setData` treats a four-number list as a cubic-bezier),
 * so these are the tokens themselves, registered once in {@link loadGsap} under `lh-<name>`.
 * Call sites pass `tokenEase('settle')` and never a curve or a name.
 */
const TOKEN_CURVES = {
  settle: easeTokens.settle,
  enter: easeTokens.enter,
  move: easeTokens.move,
  drawer: easeTokens.drawer,
  exit: easeTokens.exit,
} as const

/** The name of a token curve in the motion system. */
export type TokenEase = keyof typeof TOKEN_CURVES

/** The GSAP ease name for a token curve. Pass this to `ease:`; never type a curve or a name. */
export function tokenEase(name: TokenEase): string {
  return `lh-${name}`
}

/** What `loadGsap()` resolves with: the gsap core instance plus the registered ScrollTrigger class. */
export interface LoadedGsap {
  gsap: (typeof import('gsap'))['gsap']
  ScrollTrigger: (typeof import('gsap/ScrollTrigger'))['ScrollTrigger']
}

let cached: Promise<LoadedGsap> | null = null

/**
 * Load GSAP core + the ScrollTrigger plugin once (cached dynamic import) and register
 * the plugin. Client-only: never call at module scope or during SSR — call inside a
 * client effect, after a `motionOK()` check.
 */
export function loadGsap(): Promise<LoadedGsap> {
  cached ??= Promise.all([
    import('gsap'),
    import('gsap/ScrollTrigger'),
    import('gsap/CustomEase'),
  ]).then(([gsapModule, scrollTriggerModule, customEaseModule]) => {
    const { gsap } = gsapModule
    gsap.registerPlugin(scrollTriggerModule.ScrollTrigger, customEaseModule.CustomEase)
    // The token curves become named eases here, once, on the same lazy load.
    for (const [name, curve] of Object.entries(TOKEN_CURVES)) {
      customEaseModule.CustomEase.create(tokenEase(name as TokenEase), curve.join(','))
    }
    return { gsap, ScrollTrigger: scrollTriggerModule.ScrollTrigger }
  })
  return cached
}

/**
 * The gsap namespace, as a type only. A component that annotates `gsap.TweenVars` or
 * `gsap.core.Timeline` imports it from here with `import type`, so the library is never
 * imported as a value outside this module and never executes at module scope.
 */
export type { gsap } from 'gsap'

/** What `loadGsapSplitText()` resolves with: the loaded core plus the SplitText plugin class. */
export interface LoadedGsapSplitText extends LoadedGsap {
  SplitText: (typeof import('gsap/SplitText'))['SplitText']
}

let splitCached: Promise<LoadedGsapSplitText> | null = null

/**
 * Load GSAP + ScrollTrigger (through {@link loadGsap}) and the SplitText plugin once, registering
 * the plugin. Kept separate from `loadGsap()` so callers that only need core + ScrollTrigger never
 * download the splitter. Same rule as the rest of this module: client-only, call inside an effect.
 */
export function loadGsapSplitText(): Promise<LoadedGsapSplitText> {
  splitCached ??= Promise.all([loadGsap(), import('gsap/SplitText')]).then(
    ([{ gsap, ScrollTrigger }, splitModule]) => {
      gsap.registerPlugin(splitModule.SplitText)
      return { gsap, ScrollTrigger, SplitText: splitModule.SplitText }
    },
  )
  return splitCached
}
