# Motion system: lazy GSAP, clay springs and the reduced-motion gates

**Status:** reachable - `apps/web/src/lib/gsap.ts` exists and the import graph reaches it; `apps/web/tests/motion-tokens.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/lib/{gsap.ts,motion.tsx,useReducedMotion.ts,useGsapReveal.ts,useGsapCountUp.ts}` (headers and bodies read this session).

### PLAT-986 Lazy GSAP loader contract

- **What it does:** lib/gsap.ts is the only place the app touches gsap at runtime: a cached dynamic loader that keeps gsap out of module scope and out of the initial bundle.
- **Repo placement:** `apps/web/src/lib/gsap.ts`.
- **Rules:**
  - GSAP is never imported, and `registerPlugin` never called, at module scope: the Node-env integration tests render web components with `renderToString` (no jsdom, no window), where a top-level gsap import would execute and crash them.
  - Callers `await loadGsap()` inside a client effect; the dynamic import is cached so gsap plus ScrollTrigger load exactly once, and `ScrollTrigger` registers exactly once.
  - The loader resolves with the gsap core instance and the registered ScrollTrigger class (`LoadedGsap`); callers never import from 'gsap' directly, even for values.
  - Code-splitting is a goal in itself: gsap stays out of the initial chunk.
  - The loader performs no DOM or window access and no motion checks; callers must gate any animation behind `motionOK()` first, because JS animations bypass the CSS `prefers-reduced-motion` and e-ink kill-switches.
- **Acceptance:**
  - [ ] A static analysis pass finds no module-scope gsap import anywhere outside this file.
  - [ ] Two concurrent `loadGsap()` calls resolve with one registration of ScrollTrigger.
  - [ ] The integration tests (node, no window) pass with components that use gsap effects.
- **Baseline:** [x] Implemented: `apps/web/src/lib/gsap.ts` shipped.
- **Dependencies:** PLAT-987 (the gate callers must apply).
- **Notes:** Type-only gsap imports (for annotations) are fine: they erase at compile time and never execute.

### PLAT-987 Clay motion foundation and motion law

- **What it does:** lib/motion.tsx is the claymorphism motion foundation: shared framer-motion springs, stagger constants, variants, and SSR-safe entrance components (`ClayIn`, `Reveal`, `Stagger`, `StaggerItem`), governed by an explicit motion law.
- **Repo placement:** `apps/web/src/lib/motion.tsx`.
- **Rules:**
  - Motion law: animate transform and opacity only; enter fast; stagger totals stay under 300 ms.
  - The springs mirror the CSS token `--ease-clay: cubic-bezier(0.34, 1.56, 0.64, 1)` (springy overshoot) from globals.css, so JS and CSS motion feel identical.
  - Accessibility is a synchronous gate: JS animations bypass the CSS kill-switches (`@media (prefers-reduced-motion: reduce)` and `html.theme-e-ink`), so every animation is gated in JS by the synchronous `motionOK()`; the async `useReducedMotion` hook cannot drive these decisions because it defaults to false on the first frame and only updates in `useEffect`, which races the layout effects.
  - SSR safety is load-bearing: 38 integration tests render components with `renderToString` in node and assert text content, and the Playwright CI smoke fails on hydration mismatch; every entrance component must render final content on the server.
  - Nothing is ever hidden unless the tween runs: reduced-motion and e-ink users keep statically rendered content.
- **Acceptance:**
  - [ ] Every variant animates only transform and opacity.
  - [ ] A staggered list's total entrance stays under 300 ms.
  - [ ] With reduced motion on, first paint shows final content with no animation.
- **Baseline:** [x] Implemented: `apps/web/src/lib/motion.tsx` shipped.
- **Dependencies:** PLAT-986, PLAT-988.
- **Notes:** The sync-gate rationale is documented in the header; replacing `motionOK` with the async hook is a known regression, not a simplification.
- **Docs correction (recorded, not resolved in code):** rule 2 above is stale about the curve. It says the springs mirror `--ease-clay: cubic-bezier(0.34, 1.56, 0.64, 1)`. `apps/web/app/globals.css:488-492` now defines `--ease-clay` as `cubic-bezier(0.16, 1, 0.3, 1)`, which is the same curve `apps/web/src/motion/tokens.ts` exports as `ease.settle`; `apps/web/src/motion/tokens.ts:8-11` records that the old `clayEase` "still mirrored a springy curve the CSS token had moved away from", and `apps/web/tests/motion-tokens.test.ts` parses the CSS and fails on drift. So CSS and the token file agree and only this entry still carries the old overshoot value. `--ease-clay` remains live for CSS at `apps/web/app/globals.css:661` and `:677`. Which curve the JS springs should use is the motion lane's call (#939): nothing in `packages/core/src/platform-motion-law` names a curve, and this entry keeps both sides rather than settling it in code.

### PLAT-988 Reduced-motion hook contract

- **What it does:** lib/useReducedMotion.ts is the SSR-safe, hydration-mismatch-free hook for the user's prefers-reduced-motion preference.
- **Repo placement:** `apps/web/src/lib/useReducedMotion.ts`.
- **Rules:**
  - The hook defaults to false on SSR and on the initial client hydration frame, then updates in `useEffect` from `matchMedia('(prefers-reduced-motion: reduce)')`.
  - It subscribes to media-query changes, so a user toggling the OS setting mid-session takes effect without reload.
  - With no `window` or no `matchMedia`, it stays false; non-browser environments get motion by default.
  - Because the first frame always reads false, the hook must not drive layout-effect decisions; those use the synchronous `motionOK()` gate instead (PLAT-987).
  - The hook is for rendering decisions that can tolerate one static frame, such as swapping a control's label or disabling a decorative loop.
- **Acceptance:**
  - [ ] SSR and the first client frame render identical output (no hydration mismatch).
  - [ ] Toggling the OS preference updates the hook without reload.
  - [ ] No layout effect consumes this hook where `motionOK()` is required.
- **Baseline:** [x] Implemented: `apps/web/src/lib/useReducedMotion.ts` shipped.
- **Dependencies:** PLAT-987.
- **Notes:** Defaulting to motion-on for one frame is the documented trade that kills hydration mismatch; the synchronous gate covers the cases where that trade is unacceptable.

### PLAT-989 Scroll reveal hook

- **What it does:** lib/useGsapReveal.ts fades and rises a container's children into view as the container crosses the viewport, on GSAP ScrollTrigger.
- **Repo placement:** `apps/web/src/lib/useGsapReveal.ts`.
- **Rules:**
  - Transform and opacity only (motion law): the tween is `gsap.from` on `opacity` and `y`, nothing else.
  - SSR-safe by construction: gsap is never touched at module scope; the hook awaits the cached `loadGsap()` inside a client effect, so node `renderToString` tests and the server render see the final visible content.
  - Every run is gated by `motionOK()` first; reduced-motion and e-ink users keep the statically rendered content, and nothing is hidden unless the tween runs.
  - The stagger cap enforces the motion law: per-child delay is `min(index * stagger, 0.26s)`, passed in GSAP's function-based stagger form.
  - Cleanup kills the ScrollTrigger instances the hook created; navigating away leaves no live triggers.
- **Acceptance:**
  - [ ] The server render contains the final visible content for a revealed section.
  - [ ] A 20-child container's last child starts no later than 0.26 s after trigger.
  - [ ] Unmounting leaves no ScrollTrigger instances behind.
- **Baseline:** [x] Implemented: `apps/web/src/lib/useGsapReveal.ts` shipped.
- **Dependencies:** PLAT-986, PLAT-987.
- **Notes:** `gsap.from` is chosen so the no-JS and no-motion states are the finished state; a `gsap.to` version would flash hidden content.

### PLAT-990 Count-up hook

- **What it does:** lib/useGsapCountUp.ts animates count-up numbers on clay surfaces while SSR and tests always see the final number.
- **Repo placement:** `apps/web/src/lib/useGsapCountUp.ts`.
- **Rules:**
  - The component renders the final `end` value normally; the hook only rewrites `textContent` inside a client effect after the gsap chunk loads, so SSR, the Node-env tests, and no-JS clients see the finished number.
  - Gsap comes only through the cached dynamic import in './gsap'; the hook's gsap type import is type-only and erased at compile time.
  - Every run gates on `motionOK()`; reduced-motion and e-ink users keep the static final number.
  - The tween targets the element's text only; no layout-affecting property animates.
  - The effect cleans up its tween on unmount or when `end` changes mid-animation.
- **Acceptance:**
  - [ ] Server HTML contains the final number, not 0.
  - [ ] With reduced motion, the number never animates and reads correctly immediately.
  - [ ] Changing `end` mid-count restarts cleanly from the current value.
- **Baseline:** [x] Implemented: `apps/web/src/lib/useGsapCountUp.ts` shipped.
- **Dependencies:** PLAT-986, PLAT-987.
- **Notes:** Rendering the final value first is what makes the animation pure enhancement; the number is never wrong while motion is unavailable.
