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

| Surface (file)                                                             | Purpose           | Archetype                            | Trigger & physics                                      | Mobile / low-end fallback                                      |
| -------------------------------------------------------------------------- | ----------------- | ------------------------------------ | ------------------------------------------------------ | -------------------------------------------------------------- |
| Route transition (`app/template.tsx`)                                      | continuity        | Turn (single axis, opacity)          | state transition, `duration.base` / `ease.enter`       | opacity only, no transform; `off` → instant                    |
| Today dashboard (`app/page.tsx`)                                           | explain hierarchy | Settle (staggered entrance)          | mount-once, slots 40ms apart, capped 260ms             | first 4 blocks stagger, rest instant                           |
| Review card reveal (`app/review`)                                          | guide attention   | **signature** Turn                   | state transition, 200ms question→answer on one axis    | fade + 8px on `low`; instant on `off`                          |
| Grade commit (`app/review`)                                                | confirm           | **signature** Settle                 | state transition, chip travel ~300ms arc, one haptic   | chip cross-fades in place, no travel                           |
| Session complete (`app/review`)                                            | reward            | **signature** Settle + count-up      | once per session, ≤1.5s total ceiling                  | `.celebrate` static, count-up jumps to final value             |
| Tabs / segmented control (`src/ui/Tabs.tsx`)                               | confirm           | shared-layout move                   | state transition, `duration.micro` / `ease.move`       | instant swap under `off`                                       |
| Sheets, dialogs, menus (`src/ui/*`)                                        | continuity        | Turn (drawer / scale)                | state transition, `ease.drawer`, 0.96→1 dialogs        | `off` → instant; `low` keeps the slide, drops the body stagger |
| Toast (`src/ui/Feedback`)                                                  | confirm           | Turn (slide + collapse)              | state transition, exit faster than entry               | `off` → instant                                                |
| Command palette (`src/components/CommandPalette.tsx`)                      | guide attention   | Settle (150ms open, 30ms results)    | state transition                                       | no result stagger                                              |
| First-run gate / onboarding (`src/components/FirstRunGate.tsx`)            | explain hierarchy | Turn (horizontal step)               | state transition                                       | instant step change                                            |
| Focus timer / friction gate (`.breathe`)                                   | confirm           | ambient (only sanctioned loop)       | continuous, ≥18s, paused when hidden or off-screen     | static ring under `off`; no loop under `low`                   |
| Progress fills, XP, streak, interval chips                                 | confirm           | Settle (one fill family)             | state transition, `ease.enter`                         | same, shorter duration                                         |
| 3D / canvas surfaces (`palace-3d`, `arena-3d`, `knowledge-space`, `graph`) | guide attention   | Settle (camera dolly / node stagger) | data-load once, 150–300ms                              | static poster frame; lazy-loaded only                          |
| Empty → content, skeleton → content                                        | continuity        | Settle (crossfade, 2px blur guard)   | data state                                             | instant crossfade                                              |
| Story surfaces (hero / key narrative sections)                             | explain hierarchy | scroll scrub + `SmoothScroll`        | scroll position, `scrub: 1.2` max, GPU-only properties | final composed state; Lenis and scrub off under `low`/`off`    |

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

## 8. Libraries — what is installed, and the one migration still to run

The owner's brief supersedes the older signature's refusals (see §10), so the libraries it
names are adopted. Every one of them stays behind `@/motion`, so no app component imports a
motion package directly.

| Package                 | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `gsap@3.15.1`           | **Keep** (already installed). Core for multi-beat sequences, count-ups, canvas/3D and scroll-scrubbed story surfaces. 3.15.1 ships ScrollTrigger, ScrollSmoother, SplitText, Flip, Observer and CustomEase in the public package. Loaded lazily through the cached loader, so it is code-split out of the initial chunk.                                                                                                                                                                                                                                                     |
| `@gsap/react`           | **Install.** `useGSAP()` gives automatic `gsap.context()` cleanup and revert. Used inside the story-surface module only, which is itself dynamically imported, so GSAP never enters the initial chunk.                                                                                                                                                                                                                                                                                                                                                                       |
| `lenis`                 | **Install, story surfaces only.** `SmoothScroll` wraps a story surface, is destroyed on unmount, and refuses to run under `prefers-reduced-motion: reduce`, e-ink or the low tier — those users get native scroll. Never a global app setting: the app is a 164-route tool with nested scrollers, focus timers and sticky review sessions.                                                                                                                                                                                                                                   |
| `motion`                | **Adopt as the import target, in one dedicated migration PR.** `motion@14.14.0` is the current name of the same engine as `framer-motion@14.14.0`; installing it today alongside `framer-motion` would ship two copies of the runtime (~40 kB gzip) for a rename. The migration PR installs `motion`, codemods the 14 direct imports plus the `src/ui` kit, and removes `framer-motion` — one mechanical PR, no behaviour change. Until it lands, `src/motion/` imports `framer-motion` and re-exports it, so the migration touches one file plus a codemod and no consumer. |
| `framer-motion@14.14.0` | **Keep for now** (14 components and the kit depend on it), removed by the migration above.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `rive-react`            | **Not adopted.** No vector state-machine art exists in the product; the brief marks it optional and nothing needs it yet.                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `@react-three/fiber`    | **Not adopted.** `three` is already installed and the 3D surfaces are hand-rolled; a second renderer would double the WebGL payload. The brief allows it "only if the hero warrants it" — no current hero does.                                                                                                                                                                                                                                                                                                                                                              |
| GSAP `SplitText`        | **Adopted with a hard restriction.** Kinetic type is Latin-only: the primitive refuses to split when the active locale is Arabic or the element resolves to RTL, and falls back to a line/word **mask** (no DOM text surgery), because splitting breaks Arabic shaping and RTL ordering. Body copy is never split at all.                                                                                                                                                                                                                                                    |

Net `package.json` change: `+@gsap/react`, `+lenis`, and the `check:motion` script. `motion`
follows in its own PR.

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

## 10. Where the brief and the older UI signature disagreed — and how it was resolved

The first draft of this blueprint refused scrollytelling, `Lenis`, `@gsap/react`, `SplitText`
and the `motion` package, because `docs/ui-design-signature.md` said _"no mount-on-load
choreography for product pages — no scroll reveals on product surfaces at all"_ (§5.5) and
listed scroll-scrubbed art only for surfaces that did not exist yet (§5.7).

**The owner has since ruled that the brief wins** (2026-12-01), and the signature was amended
in this PR: §1 and §5 now name **story surfaces** as the one place scroll may drive motion, and
a new §5.8 carries the guards. The brief's motion is therefore adopted as asked:

1. **Scroll-driven storytelling** is allowed on **story surfaces** (a hero or key narrative
   section). Product surfaces — dashboard, review queue, notes, forms, tables, in-progress
   assessments — stay in operate mode and stay static.
2. **`Lenis`** is installed and allowed as a story-surface wrapper, off by default, destroyed
   on unmount, and disabled under reduced motion, e-ink and the low tier.
3. **`@gsap/react`** is installed; `useGSAP()` supplies the cleanup contract.
4. **`motion`** is the import target, migrated in one dedicated PR so the 60+ in-flight PRs are
   not touched by a rename.
5. **`SplitText`** is available, Latin-only, with a line/word mask fallback for Arabic.

The brief's engineering guards survive as review-gate items and are implemented, not just
documented: reduced motion is an **off-switch** for scrub and Lenis (final composed state, not
a fade), no scroll trapping or wheel-eating, every trigger killed on unmount, device tiering
drops story effects first, and only `transform`/`opacity`/`clip-path` are animated.

## 11. Rollout

| Batch | Scope                                                                                                                                                                 |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0     | This blueprint.                                                                                                                                                       |
| 1     | `src/motion/` (tokens, capability, registry, primitives incl. `ScrollScrub`/`SmoothScroll`), `+lenis`/`+@gsap/react`, the guard, the two tests, this doc's companion. |
| 2     | Wire the route transition and the Today dashboard to the registry; replace `ClayIn`/`Stagger` call sites.                                                             |
| 3     | The three signature moments (card reveal, grade commit, session complete) rebuilt on the primitives.                                                                  |
| 4     | Kit migration (`src/ui/*`): shared-layout tabs, sheet/dialog physics, toast.                                                                                          |
| 5     | `transition-all` → named properties, file by file, guarded by `check:motion --strict`.                                                                                |
| 6     | 3D/canvas surfaces: poster-first, tier-gated, lazy.                                                                                                                   |
| 7     | `framer-motion` -> `motion` import migration, one mechanical PR.                                                                                                      |

Batches 2–6 are separate PRs. Batch 1 is additive: it changes no existing surface and
conflicts with nothing in flight.
