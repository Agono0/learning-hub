# Motion blueprint — the calm motion system

> **Status:** spec of record for motion _mechanism_ in `apps/web`. Policy (what the app is
> allowed to feel like) stays with [docs/ui-design-signature.md](ui-design-signature.md) §5
> and the agent skill [.claude/skills/ui-signature/SKILL.md](../.claude/skills/ui-signature/SKILL.md);
> this file decides how that policy is implemented, measured and enforced. Where the two
> disagree, the signature wins on intent and this file wins on implementation.
>
> **Scope:** `apps/web` only. The native shells (`apps/native`) and the Android build are
> untouched.
>
> **Companion:** [docs/motion-summary.md](motion-summary.md) — what shipped, versions,
> verification, and the how-to lanes follow.

---

## 1. Phase 1 — audit of what already exists

The app is not starting from zero. Motion today is spread across three layers that do not
know about each other; the system below makes them one contract without rewriting them.

### 1.1 CSS layer (`apps/web/app/globals.css`, 1883 lines)

Already the source of truth for timing and has real discipline:

| Kind        | Tokens                                                                                                                                                                      |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Easings     | `--ease-clay` (expo-out, the default settle), `--ease-enter` (ease-out-quart), `--ease-move`, `--ease-drawer` (iOS sheet), `--ease-exit` (motivated exits only)             |
| Durations   | `--duration-fast: 150ms`, `--duration-base: 240ms`, `--duration-slow: 400ms`                                                                                                |
| Keyframes   | `fade-in`, `fade-in-up`, `scale-in`, `pop-in`, `sheet-up`, `page-enter`, `breathe`, `glow-pulse`, `shimmer`                                                                 |
| Utilities   | `.page-enter`, `.celebrate`, `.breathe`, `.shimmer-text`, `.animate-*`, `lh-motion-fadeIn/slideInStart/countUp`                                                             |
| Kill switch | `@media (prefers-reduced-motion: reduce)` sets animation/transition duration to `0.01ms` on `*`; `html.theme-e-ink` sets `animation/transition: none` on the whole document |

### 1.2 JS layer

- `src/lib/motion.tsx` — the clay foundation: `motionOK()` (synchronous reduced-motion +
  e-ink gate), `claySpring`, `staggerDelay`, `staggerContainer`, and the SSR-safe entrance
  components `ClayIn`, `Reveal`, `Stagger`, `StaggerItem`. The SSR rule is load-bearing and
  documented there: **SSR renders the final state**, hidden state is applied imperatively in
  an isomorphic layout effect, never in `initial`. 38 integration tests render components
  with `renderToString` and the Playwright smoke fails on hydration mismatch.
- `src/lib/gsap.ts` — the only runtime entry to GSAP: a cached dynamic import of `gsap` +
  `ScrollTrigger`, registered once. GSAP is code-split out of the initial chunk.
- `src/lib/useGsapReveal.ts`, `src/lib/useGsapCountUp.ts` — two consumers of that loader,
  both gated by `motionOK()` and both cleaned up with `gsap.context(...).revert()`.
- `src/components/Providers.tsx` — `<MotionConfig reducedMotion="user">` wraps the app, so
  every framer-motion animation honours the OS setting even when a component forgets to
  check.

### 1.3 What the kit already does well

`src/ui/Tabs.tsx` slides its active pill with a transform; `Sheet`, `Modal`, `Dialog`,
`Popover`, `DropdownMenu`, `Accordion`, `AlertDialog`, `Tooltip` animate through
framer-motion; `Toast` composes its own choreography. Fourteen components import
`framer-motion`, two import `gsap` (through the loader).

### 1.4 Gaps this blueprint closes

| #   | Gap                                                                                                                                                                                                                                       | Evidence                                                                            |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| G1  | **No single entry point.** A new component has to know about `lib/motion`, `lib/gsap`, `globals.css` and `Providers` separately.                                                                                                          | 747 `.tsx` files, three motion homes, no index.                                     |
| G2  | **No device tiering.** Nothing reads `pointer: coarse`, `hardwareConcurrency`, `saveData` or device memory; a low-end Android phone runs the same choreography as a desktop.                                                              | `rg hardwareConcurrency\|saveData\|pointer: coarse src app` → 0 motion hits.        |
| G3  | **No registration.** Nothing links a surface to the motion decision that surface made, so "why does this animate?" is unanswerable from the code.                                                                                         | No registry file; motion props are ad hoc per component.                            |
| G4  | **`transition-all` sprawl.** The motion law bans `transition: all`; the codebase still has **304** occurrences across 60+ files.                                                                                                          | `rg -o transition-all -g '*.tsx' apps/web` → 304.                                   |
| G5  | **No parity between CSS and JS tokens.** `claySpring`/`clayEase` in `lib/motion.tsx` duplicate `--ease-clay` by hand; the CSS token already drifted once (springy overshoot → expo-out) and the JS mirror still claims the old overshoot. | `clayEase = [0.34, 1.56, 0.64, 1]` vs `--ease-clay: cubic-bezier(0.16, 1, 0.3, 1)`. |
| G6  | **Missing calm primitives:** masked block reveal, magnetic primary CTA, shared-layout helper, opt-in scroll scrub, rAF scroll progress.                                                                                                   | Not present anywhere.                                                               |
| G7  | **No measured budget.** Nobody knows what motion costs in bytes or milliseconds.                                                                                                                                                          | No bundle check, no CLS check.                                                      |

---

## 2. Brand motion thesis

**The instrument settles; it never performs.**

Learning HUB is a quiet instrument for daily practice. Its motion should read like a
well-machined mechanism coming to rest: short travel, one direction, no overshoot, no
waiting. The learner is mid-task and slightly tired; every millisecond of choreography is
borrowed attention. Motion exists to say _where a thing came from_, _that it landed_, and
_nothing else is about to move_.

Two signature motifs carry the identity. They are the only two ideas in the system, applied
everywhere:

### Motif 1 — **The Settle**

Everything that arrives _lands_. One exponential-deceleration family (`--ease-enter` /
`--ease-clay`), 12–24px of travel, `0.97 → 1` scale at most, zero overshoot, and a stagger
that is over before the eye finishes the first item. Numbers, progress fills, XP, interval
chips and count-ups all decelerate on the same curve, so "a value changed" always looks the
same. Springs are permitted only where a value is _physically dragged_ (a slider thumb, a
card being moved), never for entrances: a critically damped spring (`stiffness 180–240`,
`damping 26–32`) that cannot visibly bounce.

### Motif 2 — **The Turn**

State changes happen along **one axis only**. Question → answer, deck → deck, day → day,
step → step: the outgoing face leaves along the same axis the incoming face arrives on, so
the learner always knows which way time moved. Implemented as paired exit/enter on a single
axis with a clip, never as a 3D flip on body content (a flip is allowed on the review card's
basic mode only, per the signature's card-reveal recipe).

Both motifs are calm by construction: they cannot strobe, cannot bounce, cannot loop, and
cannot reorder the page. Anything that needs more than these two is decoration and is
refused.

---

## 3. Physics contract

Every number the system may use. Values are the _only_ legal ones; the registry rejects
anything else and `src/motion/tokens.ts` mirrors `globals.css` (parity is unit-tested).

| Token              | Value                            | Use                                                     |
| ------------------ | -------------------------------- | ------------------------------------------------------- |
| `duration.instant` | 120ms                            | press feedback, hover, toggle, ephemeral popovers       |
| `duration.micro`   | 160ms                            | icon swaps, chip state, tab pill                        |
| `duration.base`    | 240ms                            | entrances, reveals, progress fills, sheet body          |
| `duration.slow`    | 400ms                            | large surfaces and world entrances only                 |
| `ease.settle`      | `cubic-bezier(0.16, 1, 0.3, 1)`  | the default for everything that lands                   |
| `ease.enter`       | `cubic-bezier(0.22, 1, 0.36, 1)` | standard entrance, progress semantics                   |
| `ease.move`        | `cubic-bezier(0.25, 1, 0.5, 1)`  | slides, drawers, shared-layout moves                    |
| `ease.drawer`      | `cubic-bezier(0.32, 0.72, 0, 1)` | phone sheets                                            |
| `ease.exit`        | `cubic-bezier(0.4, 0, 1, 1)`     | exits (always faster than their entrance)               |
| `travel.reveal`    | 12px                             | the default entrance offset                             |
| `travel.revealMax` | 24px                             | hero-scale blocks only                                  |
| `scale.enter`      | 0.97 → 1                         | cards and panels                                        |
| `scale.press`      | 0.98                             | tactile press                                           |
| `stagger.step`     | 40ms                             | per-child step                                          |
| `stagger.cap`      | 260ms                            | hard cap on any single child's delay                    |
| `magnetic.pull`    | 6px (max 10px)                   | primary CTAs, fine pointers only                        |
| `ambient.cycle`    | ≥18s                             | background loops, ultra-low contrast, paused off-screen |
| `scrub.smooth`     | 1.2 (GSAP `scrub`)               | opt-in scroll-scrubbed story surfaces only              |

Rules that follow from the table: micro-interactions 120–240ms, section entrances 240–400ms,
stagger totals under 300ms, exits ≤ their entrance, `viewport={{ once: true, amount: 0.2 }}`
for anything viewport-triggered. Zero Cumulative Layout Shift: no motion may change layout
size (only `transform`, `opacity`, `clip-path`).

---

## 4. Capability tiers and fallbacks

`useMotionCapability()` (in `src/motion/`) resolves one tier per device, synchronously on
the first client frame after hydration, and re-resolves on the media-query changes that
matter (`prefers-reduced-motion`, pointer type, `saveData`, tab visibility).

| Tier   | Condition                                                                                                           | Behaviour                                                                                                                                                                                  |
| ------ | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `off`  | `prefers-reduced-motion: reduce`, or `html.theme-e-ink`                                                             | No spatial travel, no parallax, no scrub, no magnetic pull, no smooth scroll. Entrances become an instant swap (or a ≤120ms opacity fade where the swap would be jarring). Loops stop.     |
| `low`  | `navigator.hardwareConcurrency ≤ 4`, or `deviceMemory ≤ 4`, or `saveData`, or a coarse pointer on a ≤480px viewport | Single-shot entrances only, no stagger chains longer than 4 children, no magnetic/spotlight, no canvas/3D scene (static composition instead), no scrub, reduced ambient (static gradient). |
| `std`  | everything else on a coarse pointer or a small viewport                                                             | Full primitives, no cursor-reactive effects (there is no cursor), magnetic disabled.                                                                                                       |
| `high` | fine pointer and a viewport ≥1024px and no constrained signals                                                      | Everything, including cursor-reactive spotlights, magnetic pull, and 3D/canvas entrances.                                                                                                  |

Reduced motion is **never** fought with JS: the CSS kill switch stays as the last line, and
`motionOK()` (kept, re-exported) remains the synchronous gate for code that cannot wait for a
hook.

---

## 5. Section-by-section placement map

Purpose ∈ {guide attention, explain hierarchy, confirm interaction, reward}. If a surface
does not have one of those four, it is `static`.

| Surface (file)                                                             | Purpose           | Archetype                            | Trigger & physics                                         | Mobile / low-end fallback                                      |
| -------------------------------------------------------------------------- | ----------------- | ------------------------------------ | --------------------------------------------------------- | -------------------------------------------------------------- |
| Route transition (`app/template.tsx`)                                      | continuity        | Turn (single axis, opacity)          | state transition, `duration.base` / `ease.enter`          | opacity only, no transform; `off` → instant                    |
| Today dashboard (`app/page.tsx`)                                           | explain hierarchy | Settle (staggered entrance)          | mount-once, slots 40ms apart, capped 260ms                | first 4 blocks stagger, rest instant                           |
| Review card reveal (`app/review`)                                          | guide attention   | **signature** Turn                   | state transition, 200ms question→answer on one axis       | fade + 8px on `low`; instant on `off`                          |
| Grade commit (`app/review`)                                                | confirm           | **signature** Settle                 | state transition, chip travel ~300ms arc, one haptic      | chip cross-fades in place, no travel                           |
| Session complete (`app/review`)                                            | reward            | **signature** Settle + count-up      | once per session, ≤1.5s total ceiling                     | `.celebrate` static, count-up jumps to final value             |
| Tabs / segmented control (`src/ui/Tabs.tsx`)                               | confirm           | shared-layout move                   | state transition, `duration.micro` / `ease.move`          | instant swap under `off`                                       |
| Sheets, dialogs, menus (`src/ui/*`)                                        | continuity        | Turn (drawer / scale)                | state transition, `ease.drawer`, 0.96→1 dialogs           | `off` → instant; `low` keeps the slide, drops the body stagger |
| Toast (`src/ui/Feedback`)                                                  | confirm           | Turn (slide + collapse)              | state transition, exit faster than entry                  | `off` → instant                                                |
| Command palette (`src/components/CommandPalette.tsx`)                      | guide attention   | Settle (150ms open, 30ms results)    | state transition                                          | no result stagger                                              |
| First-run gate / onboarding (`src/components/FirstRunGate.tsx`)            | explain hierarchy | Turn (horizontal step)               | state transition                                          | instant step change                                            |
| Focus timer / friction gate (`.breathe`)                                   | confirm           | ambient (only sanctioned loop)       | continuous, ≥18s, paused when hidden or off-screen        | static ring under `off`; no loop under `low`                   |
| Progress fills, XP, streak, interval chips                                 | confirm           | Settle (one fill family)             | state transition, `ease.enter`                            | same, shorter duration                                         |
| 3D / canvas surfaces (`palace-3d`, `arena-3d`, `knowledge-space`, `graph`) | guide attention   | Settle (camera dolly / node stagger) | data-load once, 150–300ms                                 | static poster frame; lazy-loaded only                          |
| Empty → content, skeleton → content                                        | continuity        | Settle (crossfade, 2px blur guard)   | data state                                                | instant crossfade                                              |
| Future story/Persuade surfaces (none exist today)                          | explain hierarchy | **opt-in** scroll scrub              | `ScrollScrub` only, `scrub: 1.2`, never on product routes | static; disabled under `low`/`off`                             |

---

## 6. No-animation zones (explicitly static)

Marked static in the registry (`archetype: 'static'`) and reviewed as such:

1. **Long-form reading** — `<Markdown>` prose, lesson theory, notes bodies, AI output. No
   reveals, no per-paragraph stagger, no kinetic type.
2. **Forms and settings** — every field, toggle, select and validation message. A form that
   moves while being filled is a bug.
3. **Data tables and dense grids** — databases, review queues, admin tables, log views. Row
   entrance animation is banned; only the removed-row collapse is allowed.
4. **In-progress assessment** — exam and practice screens while a timer runs.
5. **Anything under `off` or e-ink**, including the ambient loops.
6. **Lists longer than ~12 items** — stagger degrades into a queue; long lists render at
   once.

---

## 7. Registration — the contract every new UI follows

Every new UI surface registers once. The registry is the answer to "what motion does this
surface use, and why", and it is what the guard checks.

```ts
// src/motion/surfaces.ts
export const MOTION_SURFACES = {
  'decks.list': {
    archetype: 'list-stagger',
    purpose: 'explain hierarchy',
    note: 'Deck cards land once on first paint; re-sorts do not replay it.',
  },
  'settings.storage': { archetype: 'static', purpose: 'static', note: 'Form surface.' },
} satisfies Record<string, MotionSurfaceSpec>
```

A component then uses it in one line:

```tsx
import { MotionSurface } from '@/motion'

export function DeckList({ decks }) {
  return (
    <MotionSurface id="decks.list" as="section" className="grid gap-3">
      {decks.map((d) => (
        <DeckCard key={d.id} deck={d} />
      ))}
    </MotionSurface>
  )
}
```

`MotionSurface` applies the registered archetype's defaults — tokens, travel, stagger cap,
`once: true`, reduced-motion and tier behaviour — so a new surface inherits the whole system
without choosing numbers. `id` is typed as `MotionSurfaceId` (a key of the registry), so an
unregistered surface is a **type error**, not a silent bypass.

For surfaces that need their own control, the same registration is available as a hook:
`const { animate, tier, reduced } = useMotionSurface('decks.list')`.

Rules for lanes:

1. New UI registers a surface id in the same PR (one entry, one line in the component).
2. Never hardcode a duration, easing, distance or spring: read `motionTokens`.
3. Never import `framer-motion` or `gsap` directly in app code — import from `@/motion`.
   `src/lib/motion.tsx`, `src/lib/gsap.ts` and the `src/ui` kit components are the existing
   exceptions and stay as they are until their migration batch.
4. Dense text, forms, tables and in-progress assessments register `static`.
5. `npm run check:motion` before pushing; it lists unregistered or bypassing files.

---

## 8. Libraries — what is installed and what is refused

| Package                 | Decision                                    | Why                                                                                                                                                                                                                                                                                                                                             |
| ----------------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `framer-motion@14.14.0` | **Keep** (already installed)                | 14 components and the whole `src/ui` kit depend on it; it is the spring/layout/gesture engine the signature's card-reveal and tab-pill recipes assume.                                                                                                                                                                                          |
| `motion@14.14.0`        | **Refuse**                                  | Same engine, same version, new package name. Installing it would ship a second copy of the same runtime (~40 kB gzip) for a rename, and rewrite 14 imports in files that 60+ open PRs are touching. Revisit as a mechanical rename in one batch, never piecemeal.                                                                               |
| `gsap@3.15.1`           | **Keep** (already installed, lazily loaded) | Coordinated multi-beat sequences (grade commit, session complete), count-up, canvas/3D. Already code-split behind `loadGsap()`; 3.15.1 ships ScrollTrigger, ScrollSmoother, SplitText, Flip, Observer and CustomEase in the public package.                                                                                                     |
| `@gsap/react`           | **Refuse**                                  | It exists to give `useGSAP()` cleanup. This repo already has that pattern (`gsap.context(...).revert()` inside an effect, documented in `useGsapReveal`). One dependency for a 30-line hook is not justified.                                                                                                                                   |
| `lenis`                 | **Refuse for now**                          | The app is a 164-route tool with sticky review sessions, focus timers and scrollable inner panes. Smooth-scroll hijacking breaks keyboard/AT scrolling, fights nested scrollers and adds a rAF loop to every route. Native scroll + token-driven `scroll-behavior` stays. The primitive slot exists (`ScrollScrub`) for a future story surface. |
| `rive-react`            | **Refuse**                                  | No vector state-machine art in the product; adding a runtime for it is speculative.                                                                                                                                                                                                                                                             |
| `@react-three/fiber`    | **Refuse**                                  | `three` is already installed and the 3D surfaces are hand-rolled; a second renderer would double the WebGL payload for nothing.                                                                                                                                                                                                                 |
| GSAP `SplitText`        | **Refuse**                                  | Splitting text into lines/words breaks Arabic shaping and RTL ordering in a bilingual product, and the signature bans per-letter jitter. Masked **block** reveals give the same calm effect with no DOM text surgery.                                                                                                                           |

Net change to `package.json`: **zero new dependencies.**

---

## 9. Guard, verification and budget

- `npm run check:motion` — advisory structural check (never fails a PR by default, so the 60+
  in-flight PRs are untouched): lists `.tsx` files that import `framer-motion`/`gsap`
  directly, new UI files that never touch `@/motion`, and new `transition-all` occurrences.
  `--strict` makes it exit non-zero once the migration batches are done.
- `apps/web/tests/motion-tokens.test.ts` — blocking: asserts `src/motion/tokens.ts` matches
  the `--ease-*` / `--duration-*` values parsed out of `globals.css`, and that the registry
  is internally consistent (every archetype has a fallback, every spec has a purpose).
- `apps/web/tests/motion-surface.test.tsx` — blocking: `MotionSurface` renders the final
  state under `renderToString` (no hidden inline styles in SSR HTML), and every registered
  `static` surface produces no motion props.
- Verification budget: no local builds and no local test runs (AGENTS.md rule 17); the
  gate is `npm run typecheck`, `npm run lint`, `npm run format:check` plus CI. Bundle delta
  is measured from the CI build job's reported route sizes, before and after.
- CLS stays 0 by construction: only `transform`, `opacity` and `clip-path` are animated, and
  every primitive reserves its final layout box.

---

## 10. Conflicts between this brief and the repo's own law

The mission brief asked for Apple-style scrollytelling, GSAP `ScrollTrigger` with
`scrub: 1.2`, `SplitText` kinetic type and `Lenis` smooth scrolling. The repo's signature
(`docs/ui-design-signature.md` §5.5, §5.7) says: _"no mount-on-load choreography for product
pages — no scroll reveals on product surfaces at all"_ and lists scroll-scrubbed art as
allowed only on _future Persuade surfaces — none of which scroll-jack_.

Resolved this way, and flagged in the PR:

1. **Scroll scrubbing is built as an opt-in primitive, not applied.** `ScrollScrub` exists,
   is registered as an archetype, refuses to run unless a surface is registered as
   `scrub-story`, and no product route is registered as one (there is no marketing surface
   in this app yet).
2. **`Lenis` is refused** (§8) — it is the one item in the brief whose whole purpose is to
   take over scrolling, which the signature bans outright.
3. **`SplitText` / per-word kinetic type is refused** in favour of masked block reveals, for
   RTL/Arabic correctness and the signature's ban on letter jitter.
4. Everything else in the brief (tokens, primitives, tiering, reduced motion, GPU-only
   properties, cleanup, self-verification, docs) is implemented as asked.

If the user wants scrollytelling on a real surface, the primitive is ready and the change is
one registry entry plus a `ScrollScrub` wrapper.

---

## 11. Rollout

| Batch | Scope                                                                                                     |
| ----- | --------------------------------------------------------------------------------------------------------- |
| 0     | This blueprint.                                                                                           |
| 1     | `src/motion/` (tokens, capability, registry, primitives), the guard, the two tests, this doc's companion. |
| 2     | Wire the route transition and the Today dashboard to the registry; replace `ClayIn`/`Stagger` call sites. |
| 3     | The three signature moments (card reveal, grade commit, session complete) rebuilt on the primitives.      |
| 4     | Kit migration (`src/ui/*`): shared-layout tabs, sheet/dialog physics, toast.                              |
| 5     | `transition-all` → named properties, file by file, guarded by `check:motion --strict`.                    |
| 6     | 3D/canvas surfaces: poster-first, tier-gated, lazy.                                                       |

Batches 2–6 are separate PRs. Batch 1 is additive: it changes no existing surface and
conflicts with nothing in flight.
