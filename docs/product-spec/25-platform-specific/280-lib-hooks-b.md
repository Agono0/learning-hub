# Platform Spec Entries - Lib Hooks B and Tooltip

Platform-specific entries for the platform-specific lane. Batch 164, file 1 of 3: the lib hooks second pass finishes (windowed list, GSAP count-up, GSAP reveal, reduced motion) plus the ui tooltip. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1795 useWindowedList hook contract

What it does: Dependency-free fixed-row windowing (the file cites S3-99, recorded descriptively). One scroll listener plus one state slot: given the scroll position, the pure windowRange math decides which rows are visible (plus overscan rows above/below so fast scrolling never shows blank space). The consumer renders an outer scroll container, an inner spacer with the FULL virtual height, and only the visible slice - 1200 rows cost about 15 DOM nodes instead of 1200.

Repo placement: `apps/web/src/lib/use-windowed-list.ts` (89 lines, 'use client').

Rules:

- Rows must be uniform height (rowHeight); the fixed-height assumption keeps the math O(1).
- Variable-height lists need measurement and are out of scope.
- Overscan rows above and below prevent blank space on fast scrolls.

Acceptance:

- [x] O(1) fixed-row windowing with overscan
- [x] Full-height spacer plus visible-slice rendering contract

Baseline: Implemented. useWindowedList hook shipped.

Dependencies: core windowRange math.

Notes: The recorded scale claim: 1200 rows render as roughly 15 DOM nodes.

### PLAT-1796 useGsapCountUp hook contract

What it does: Count-up numbers on clay surfaces. SSR - and the Node-env renderToString integration tests - see the FINAL number, because the component renders `{end}` normally and the hook only rewrites textContent inside a client effect after the gsap chunk loads. Gsap is never statically imported (only via the cached dynamic import in ./gsap; the type-only import is erased at compile time), so nothing touches gsap at module scope. Every run is gated by motionOK() from ./motion because JS animations bypass the CSS prefers-reduced-motion and e-ink kill-switches; reduced-motion and e-ink users simply keep the static final number.

Repo placement: `apps/web/src/lib/useGsapCountUp.ts` (95 lines, 'use client').

Rules:

- SSR and tests always see the final number.
- No module-scope gsap: dynamic import inside a client effect only.
- Every run gated by motionOK() (motion law).

Acceptance:

- [x] Final-number SSR with client-only count-up
- [x] motionOK gating and no static gsap import

Baseline: Implemented. useGsapCountUp hook shipped.

Dependencies: lib/gsap cached dynamic import; lib/motion motionOK.

Notes: The pattern - render the end state, animate only on capable clients - repeats across the GSAP hooks.

### PLAT-1797 useGsapReveal hook contract

What it does: Scroll-reveal on GSAP plus ScrollTrigger: fades/rises the children of the attached container into view as the container crosses the viewport. Transform/opacity only (motion law) - gsap.from animates opacity plus y, nothing else. SSR-safe (load-bearing): gsap is never touched at module scope; the hook only awaits the cached dynamic loadGsap inside a client effect, so Node-env renderToString tests and the server render see the FINAL visible content and never execute gsap. Every run gated by motionOK() first.

Repo placement: `apps/web/src/lib/useGsapReveal.ts` (149 lines, 'use client').

Rules:

- Animates opacity and y only.
- gsap touched only inside a client effect via the cached dynamic import.
- motionOK() gate before every run.

Acceptance:

- [x] Transform/opacity-only scroll reveal
- [x] SSR-safe final-content rendering with dynamic gsap

Baseline: Implemented. useGsapReveal hook shipped.

Dependencies: PLAT-1796 (the same gsap/motion pattern); ScrollTrigger plugin.

Notes: "Load-bearing" is the file's own word for the SSR safety; the rule is recorded as-is.

### PLAT-1798 useReducedMotion hook contract

What it does: SSR-safe, hydration-mismatch-free hook for the user's prefers-reduced-motion preference. Defaults to false on SSR and the initial client hydration frame; updates in useEffect from the matchMedia listener.

Repo placement: `apps/web/src/lib/useReducedMotion.ts` (26 lines, 'use client').

Rules:

- Initial value is always false (SSR and first hydration frame agree).
- The real preference arrives via useEffect, never during render.

Acceptance:

- [x] Hydration-mismatch-free reduced-motion read

Baseline: Implemented. useReducedMotion hook shipped.

Dependencies: lib/motion motionOK (the synchronous gate the GSAP hooks use instead).

Notes: Two motion reads coexist: this hook for reactive components, motionOK() for one-shot animation gates.

### PLAT-1799 UI tooltip contract

What it does: Clay-restyled tooltip for the page layer (src/components/ui) - a Radix Tooltip wearing the .panel-elevated surface. The replacement for title=-only affordances (the file records an audit count of 196 occurrences), reachable by hover, keyboard focus and touch; the design-system kit (src/ui) is untouched. Motion law - transform/opacity only; the entrance is gated by the synchronous motionOK() from @/lib/motion. SSR safety: Radix mounts Content only while open, and open state is pure client state, so entrance values never appear in server HTML - therefore do not pass forceMount.

Repo placement: `apps/web/src/components/ui/tooltip.tsx` ('use client').

Rules:

- Transform/opacity entrance only, gated by motionOK().
- Never pass forceMount (would break the SSR guarantee).
- Kit (src/ui) untouched; this is the page-layer replacement for title=.

Acceptance:

- [x] Radix tooltip on the clay surface with motion gating
- [x] Recorded forceMount prohibition

Baseline: Implemented. UI tooltip shipped.

Dependencies: lib/motion motionOK; the kit surfaces.

Notes: The 196-occurrence title= audit is why this exists as a page-layer component rather than a kit change.

---

_Batch 164, file 1 of 3. Entries PLAT-1795 through PLAT-1799. Sources: apps/web/src/lib heads (use-windowed-list.ts, useGsapCountUp.ts, useGsapReveal.ts, useReducedMotion.ts), apps/web/src/components/ui/tooltip.tsx head, 2026-11-29._
