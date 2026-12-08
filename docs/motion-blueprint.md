# Motion blueprint: the calm motion system

> **Status:** spec of record for motion _mechanism_ in `apps/web`. Policy (what the app is
> allowed to feel like) stays with [docs/ui-design-signature.md](ui-design-signature.md) §5 and
> the agent skill [.claude/skills/ui-signature/SKILL.md](../.claude/skills/ui-signature/SKILL.md);
> this file decides how that policy is implemented, measured and enforced. Where the two
> disagree, the signature wins on intent and this file wins on implementation.
>
> **Scope:** `apps/web` only, and every surface in it. The native shells (`apps/native`) and the
> Android build are untouched.
>
> **Companion:** [docs/motion-summary.md](motion-summary.md) is the practical half: what is
> installed, how a lane registers new UI, and the verification record.
>
> **Revision 2 (2026-12-04).** Revision 1 scoped the placement map to the seventeen surfaces
> the system had just built. The owner asked for the whole project, every page and every
> section, so §6 now enumerates all **253** routes in `apps/web/app` and says, per route, which
> archetype it gets or why it is deliberately still. The reconciliation in §9 is unchanged in
> substance and sharpened by the audit in §1.7.

---

## 1. Audit: what the codebase already is

The app did not start from zero and does not start from revision 1 either. This section is the
measured state on `main` at the time of writing, not a plan.

### 1.1 Stack, exact versions

| Layer     | What it is                                                                                                                                                          |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework | Next.js `^16.4.6`, App Router, React `^19.3.1`, TypeScript `@typescript/typescript6@^6`                                                                             |
| Monorepo  | npm workspaces: `apps/{web,server,worker,cli,mcp,extension,native}`, `packages/{core,db,ai-adapters}`                                                               |
| Styling   | Tailwind v4 via `@tailwindcss/postcss`, one 1,975-line `apps/web/app/globals.css` with `@theme` tokens                                                              |
| Type      | `next/font` self-hosted: Sora (`--font-heading`), Inter (`--font-body`), Newsreader (`--font-serif`), IBM Plex Sans Arabic and Noto Naskh Arabic (`--font-arabic*`) |
| Data      | TanStack Query `^5.107.1`, Drizzle, SQLite (better-sqlite3 / sqlite-wasm), Tauri shells                                                                             |
| Motion    | `framer-motion ^14.14.0`, `gsap ^3.15.1`, `@gsap/react ^2.1.2`, `lenis ^1.3.30`, `three ^0.187.0`                                                                   |
| Tests     | Vitest (unit + DOM), Playwright (UI, axe), Node test runner for scripts                                                                                             |

### 1.2 Structure

`apps/web/app` holds **253 `page.tsx` routes** across 100+ top-level areas (`settings` 29,
`courses` 20, `diagnostics` 10, `exam-sim` 6, `reading` 5, `notes` 5, `inbox` 5, plus ~60
single-route tools and studios). `apps/web/src` holds the kit (`src/ui`), the domain components
(`src/components`, 700+ files), the surface registry (`src/motion`), and the server handlers.
1,203 `.tsx` files in total.

The shell is `src/components/AppShell.tsx`: a phone top bar plus bottom tabs and a "More"
sheet, a tablet icon rail, and a desktop sidebar, all generated from `src/components/nav.ts`.
The root route `/` is the Today dashboard, not a marketing page. There is no landing page, no
hero, and no narrative marketing section anywhere in `apps/web`.

### 1.3 Styling, layout, typography

- One global stylesheet, layered tokens: OKLab neutral ramp, mode-scoped `--text-*` tokens,
  status hues, `--ac-*` palette aliases, glass surfaces (`--glass-bg`, `--glass-border`,
  `--aura-1..3`), e-ink and forced-colors overrides, RTL logical properties.
- Glass is the surface: `.panel` / `.panel-elevated` are translucent panes over decorative
  aura shapes (`src/components/ui/card-aura.tsx`), which are static by law.
- Motion tokens live in the same file: `--ease-clay|enter|move|drawer|exit`,
  `--duration-fast|base|slow`, 14 `@keyframes`, and the utility classes `.page-enter`,
  `.celebrate`, `.breathe`, `.animate-*`, `.lh-motion-*`.
- Type scale and fonts are `next/font`-hosted and RTL-aware; Arabic faces swap in by locale
  (`--lh-arabic-face`).

### 1.4 The motion system that already exists

| Piece                               | What it is                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/motion/`                       | `tokens.ts` (JS mirror of the CSS tokens), `capability.ts` (device tiers), `surfaces.ts` (**166** registered surfaces), `MotionSurface.tsx` (`MotionSurface`, `MotionItem`, `useSurfaceMotion`), `primitives.tsx` (`MagneticPress`, spotlight), `direction.ts` (RTL turn offsets), `story.tsx` (GSAP + Lenis story module, dynamically importable), `index.ts` |
| `src/lib/motion.tsx`                | The older foundation, now constants and the gate only: `motionOK()`, `motionMode()`, `claySpring`, `clayEase`, `staggerDelay`. `ClayIn` / `Reveal` / `Stagger` / `StaggerItem` are deleted.                                                                                                                                                                    |
| `src/lib/gsap.ts`                   | The cached lazy loader for `gsap` + `ScrollTrigger`, registered once                                                                                                                                                                                                                                                                                           |
| `Providers.tsx`                     | `<MotionConfig reducedMotion={stillness ? 'always' : 'user'}>` fed by `useStillness()` (OS query plus the in-app `appearance.reduced-motion` setting)                                                                                                                                                                                                          |
| `scripts/check-motion-adoption.mjs` | The gate: direct motion imports outside the system, static imports of `@/motion/story`, `transition-all`, and new `.tsx` files that never touch `@/motion`                                                                                                                                                                                                     |
| `scripts/motion-baseline.json`      | The 6-file snapshot the gate tolerates (all non-UI: route handlers and one vault page)                                                                                                                                                                                                                                                                         |
| Tests                               | `motion-tokens` (CSS ↔ JS parity, ramp order), `motion-surface` (SSR renders the final state), `motion-audit` (every surface is still under `off`, every animated subtree is gated, sideways travel mirrors), `motion-section` (Settings → Motion), `reduced-motion-hook`, `motion-report`                                                                    |

### 1.5 Measured state

| Measure                                                                                  | Value                |
| ---------------------------------------------------------------------------------------- | -------------------- |
| Routes (`page.tsx`)                                                                      | 253                  |
| Routes whose rendered tree reaches a registered surface                                  | 90 (36%)             |
| Routes that still animate through the legacy `ClayIn`/`Stagger` foundation, unregistered | 48 (0 after batch C) |
| Routes that are static by decision                                                       | 109                  |
| Routes that should gain one entrance (batch B)                                           | 6 (built)            |
| Registered surfaces                                                                      | 166                  |
| Registered surfaces referenced from at least one route                                   | 135                  |
| Registered surfaces referenced nowhere in code                                           | 20                   |
| `.tsx` files rendering `MotionSurface`                                                   | 146                  |
| `.tsx` files importing `@/motion`                                                        | 163                  |
| `transition-all` occurrences                                                             | 0                    |
| Direct `framer-motion` imports outside the system files                                  | 0                    |
| `view-transition`, `@starting-style`, `animation-timeline` uses                          | 0                    |

The three migrations revision 1 called for (transition-all, direct imports, kit wiring) are
done. What is left is not migration, it is coverage and honesty.

### 1.6 Findings

| #   | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Evidence                                                                             |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| F1  | **The registry is partly documentary.** 20 of 166 ids are referenced by nothing: `shell.route`, `dashboard.today`, `dashboard.widget-row`, `review.grade-commit`, `review.session-complete`, `notes.reader`, `story.hero`, and all 13 `kit.*` ids. The surface they name animates anyway (CSS `.page-enter`, `ClayIn`, the kit's own framer choreography), so the registry currently answers "what motion does this surface use" with a decision no code reads. | `grep` of every id against `app/` + `src/`; `app/template.tsx` renders `.page-enter` |
| F2  | **48 routes animate outside the registry.** They still use the legacy `ClayIn` / `Stagger` foundation, so a reader of `surfaces.ts` cannot tell that `/courses`, `/tasks`, `/world` or the dashboard move at all. Another 109 routes are static with no entry recording the decision, and 6 first-paint destinations earn an entrance they do not have.                                                                                                         | §6.2                                                                                 |
| F3  | **The legacy foundation still overshoots.** `clayEase = [0.34, 1.56, 0.64, 1]` in `src/lib/motion.tsx` is a springy curve that visibly overshoots, against a thesis whose first rule is "no overshoot". `claySpring` is `stiffness 400, damping 28`, outside the sanctioned 180-240 band.                                                                                                                                                                       | `src/lib/motion.tsx:69,77`                                                           |
| F4  | **Two duration vocabularies.** CSS has `--duration-fast: 150ms`; `tokens.instant` is `120ms`; the parity test only pins `base` and `slow`, so the drift is invisible.                                                                                                                                                                                                                                                                                           | `globals.css:346`, `tokens.ts`, `motion-tokens.test.ts`                              |
| F5  | **No native platform motion is used.** Zero `view-transition`, zero `@starting-style`, zero `animation-timeline`. Route changes replay a CSS fade; reveals are JS-driven even where CSS scroll timelines would do it with no JS at all.                                                                                                                                                                                                                         | repo-wide grep                                                                       |
| F6  | **The story module is dead code.** `src/motion/story.tsx` (Lenis + ScrollTrigger + SplitText) is imported by nothing, and `story.hero` is referenced by nothing, because no hero or narrative section exists in this product.                                                                                                                                                                                                                                   | `grep "motion/story"` → the module's own comment                                     |
| F7  | **The reduced-motion kill switch is global.** `* { animation-duration: 0.01ms; transition-duration: 0.01ms }` also flattens colour and background transitions, which current platform guidance explicitly warns against. It is the last line of defence and stays, but new CSS must opt in under `no-preference` instead of relying on it.                                                                                                                      | `globals.css:973`, Chrome modern web guidance (motion, Accessibility)                |
| F8  | **One persistent ambient loop has no pause affordance.** `.breathe` runs `8s ease-in-out infinite` on the `/focus` session ring. There is no visible pause control, and nothing pauses it when the tab is hidden.                                                                                                                                                                                                                                               | `globals.css:707`, `app/focus/page.tsx:1117`                                         |
| F9  | **Ambient/loop policy is unenforced.** `ambient.cycleS = 18` exists in `tokens.ts`, but no test or guard checks that a loop is ≥18s, ultra-low contrast, paused off-screen or paused on `visibilitychange`.                                                                                                                                                                                                                                                     | no reference to `ambient` outside `tokens.ts`                                        |
| F10 | **Physics numbers live in three places.** `globals.css`, `src/motion/tokens.ts`, and hand-typed values inside components (`duration.base / 1000` is fine, `0.5s` literals are not). No guard rejects a hardcoded duration.                                                                                                                                                                                                                                      | `motion-tokens.test.ts` checks parity, not call sites                                |
| F11 | **No measured budget.** Bundle delta and CLS are asserted by construction, not measured.                                                                                                                                                                                                                                                                                                                                                                        | no motion entry in `check-perf-budget.mjs`                                           |

---

## 2. Current practice, checked rather than recalled

Read against the platform's own guidance rather than from memory (sources at the end of this
section):

1. **Composite-only properties.** Animate `opacity` and `transform` (individual properties such
   as `translate`), and use `clip-path` / `mask-image` for geometric reveals. This matches the
   brief's hard rule exactly, including the `clip-path` case, which the system already uses for
   `masked-reveal`.
2. **Scroll-bound effects belong on the compositor.** `animation-timeline: scroll()` and
   `view()` are the recommended way to do non-essential scroll-bound motion instead of JS
   scroll listeners. That is the single biggest technical gap in this repo (F5): the story
   module reaches for ScrollTrigger where the platform now does it natively.
3. **View Transitions** are the recommended tool for animating between complex layout states.
   Relevant here only if route transitions ever need more than the current opacity settle;
   at 253 routes, a snapshot-based transition would need `::view-transition-group` overrides
   for every persistent surface (sidebar, bottom tabs), so it stays a documented option, not
   a default.
4. **Entry and exit of discrete elements** (`display: none`, top layer, `[popover]`) should use
   `transition-behavior: allow-discrete`, `@starting-style` and `overlay`. The kit's sheets,
   dialogs and popovers already animate through framer-motion, which handles this correctly;
   the native route is a future simplification, not a gap to close now.
5. **Reduced motion is not a global timer clamp.** Guidance says do not globally set
   `animation-duration: 0.01ms`, because it can make some animations more jarring; prefer
   declaring animation inside `@media (prefers-reduced-motion: no-preference)`, keep colour and
   background transitions, and always leave the final state on screen. The repo's global clamp
   (F7) is the older pattern. It stays as a guarantee, and every new animation opts in.
6. **Persistent motion needs a control.** Anything that auto-starts, lasts more than five
   seconds and sits beside other content needs a visible pause/stop/hide control (WCAG 2.2.2),
   and reduced motion does not replace it. F8 is a real accessibility defect, not a nicety.
7. **Nothing flashes.** No more than three flashes per second, regardless of the motion
   preference (WCAG 2.3.1).

Sources: `developer.chrome.com/docs/modern-web-guidance/guides/ui-behaviors/motion`,
`web.dev/learn/accessibility/motion`, WCAG 2.2.2 and 2.3.1.

---

## 3. Brand motion thesis

**The instrument settles; it never performs.**

Learning HUB is a quiet instrument for daily practice, and most of its 253 routes are reading,
editing or grading surfaces. Motion is therefore the exception the product spends only where it
buys comprehension: an arrival, a state change, a confirmation. The learner is mid-task and
slightly tired; every millisecond of choreography is borrowed attention. Motion exists to say
_where a thing came from_, _that it landed_, and _nothing else is about to move_.

Two motifs carry the identity, and they are the only two ideas in the system:

### Motif 1: **The Settle**

Everything that arrives _lands_. One exponential-deceleration family (`ease.settle` /
`ease.enter`), 12-24px of travel, `0.97 → 1` scale at most, zero overshoot, and a stagger that
is over before the eye finishes the first item. Numbers, progress fills, XP, interval chips and
count-ups all decelerate on the same curve, so "a value changed" always looks the same. Springs
are permitted only where a value is physically dragged (a slider thumb, a card being moved),
never for entrances.

### Motif 2: **The Turn**

State changes happen along **one axis only**. Question to answer, deck to deck, day to day,
step to step: the outgoing face leaves along the same axis the incoming face arrives on, so the
learner always knows which way time moved. Horizontal offsets come from `turnOffsets()` in
`src/motion/direction.ts`, which mirrors them in RTL, so the Turn reads the same in Arabic.

Both motifs are calm by construction: they cannot strobe, cannot bounce, cannot loop, and
cannot reorder the page. Anything that needs more than these two is decoration and is refused.

### The reading default

The corollary that decides §6: **a reading surface is still.** 61 of the 67 routes that reach
no registered surface are forms, tables, reading views or diagnostics, and their correct entry
in the map is `static`, not an entrance. Motion concentrated on the few places it earns
attention is the product's actual taste, and this blueprint states it so a future lane cannot
mistake "whole project scope" for "animate everything".

---

## 4. Physics contract

Every number the system may use. `src/motion/tokens.ts` mirrors the CSS tokens and
`apps/web/tests/motion-tokens.test.ts` fails on drift.

| Token              | Value                             | Use                                                     |
| ------------------ | --------------------------------- | ------------------------------------------------------- |
| `duration.press`   | 120ms                             | press and hover feedback, tactile acknowledgement       |
| `duration.micro`   | 160ms                             | icon swaps, chip state, tab pill                        |
| `duration.base`    | 240ms                             | entrances, reveals, progress fills, sheet body          |
| `duration.slow`    | 400ms                             | large surfaces and world entrances only                 |
| `ease.settle`      | `cubic-bezier(0.16, 1, 0.3, 1)`   | the default for everything that lands                   |
| `ease.enter`       | `cubic-bezier(0.22, 1, 0.36, 1)`  | standard entrance, progress semantics                   |
| `ease.move`        | `cubic-bezier(0.25, 1, 0.5, 1)`   | slides, drawers, shared-layout moves                    |
| `ease.drawer`      | `cubic-bezier(0.32, 0.72, 0, 1)`  | phone sheets                                            |
| `ease.exit`        | `cubic-bezier(0.4, 0, 1, 1)`      | exits, always faster than their entrance                |
| `travel.reveal`    | 12px                              | the default entrance offset                             |
| `travel.revealMax` | 24px                              | hero-scale blocks only                                  |
| `scale.enterFrom`  | 0.97                              | cards and panels                                        |
| `scale.press`      | 0.98                              | tactile press                                           |
| `spring.calm`      | stiffness 220, damping 30, mass 1 | dragged values only, never entrances                    |
| `stagger.step`     | 40ms                              | per-child step, operate mode                            |
| `stagger.cap`      | 260ms                             | hard cap on any single child's delay                    |
| `story.entrance`   | 700ms                             | story-surface section entrance (new in this revision)   |
| `story.stagger`    | 64ms                              | story-surface child step (new in this revision)         |
| `magnetic.pull`    | 6px, ceiling 10px                 | primary CTAs, fine pointers only                        |
| `ambient.cycle`    | ≥18s                              | background loops, ultra-low contrast, paused off-screen |
| `scrub.smooth`     | 1.2s                              | opt-in scroll-scrubbed surfaces, native timeline only   |

### 4.1 Reconciling the owner's brief with the system

The brief's numbers are adopted where they describe a surface this product has, and mapped
where they describe a surface it does not. Nothing is dropped silently.

| Brief says                                                                                            | System says                                           | Resolution                                                                                                                                                                                                                                                                                   |
| ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Animate only `transform`, `opacity`, `clip-path`                                                      | Same rule already in the signature and the primitives | **Adopted as-is.** `transition-all` is at 0 and the guard blocks it.                                                                                                                                                                                                                         |
| Never animate `width/height/top/left/margin/padding/border-width/box-shadow`, no large blur on scroll | Same, plus "no scroll listeners"                      | **Adopted.** Scroll-bound motion uses native timelines, never a scroll handler that writes layout.                                                                                                                                                                                           |
| CLS zero                                                                                              | Same                                                  | **Adopted.** Only compositor properties, every primitive reserves its final box.                                                                                                                                                                                                             |
| Calm easing `cubic-bezier(0.22, 1, 0.36, 1)`                                                          | `ease.enter` is exactly that curve                    | **Adopted** as `ease.enter`; `ease.settle` (`0.16, 1, 0.3, 1`) stays the default because it is the same family and already ships. Both are calm; neither overshoots.                                                                                                                         |
| Springs stiffness 180-240, damping 26-32, mass 1                                                      | `spring.calm` 220/30/1, `spring.snappy` 320/32/1      | **Adopted for entrances and dragged values.** `spring.snappy` is out of band and is removed in batch A; the legacy `claySpring` (400/28) is corrected to `spring.calm`.                                                                                                                      |
| Micro-interactions 160-260ms                                                                          | `instant 120`, `micro 160`, `base 240`                | **Adopted**, with one split: 120ms is press/hover _feedback latency_, which the brief does not govern, and is renamed `duration.press` so the band 160-260ms is unambiguous.                                                                                                                 |
| Section entrances 550-850ms, stagger 50-75ms                                                          | operate-mode entrances 240-400ms, stagger 40ms        | **Split by surface.** Story surfaces get `story.entrance 700ms` / `story.stagger 64ms`. Operate surfaces keep 240-400ms, because a 700ms entrance on a 253-route tool reads as lag and breaks the signature's operate-mode law. Both numbers now exist in the system, each with its surface. |
| Viewport once, amount 0.2                                                                             | `MotionSurface` animates once on mount                | **Adopted** for any viewport-triggered reveal; mount-once stays the default for route surfaces.                                                                                                                                                                                              |
| Ambient loops >18s, low contrast, paused off-screen and on tab hidden                                 | `ambient.cycleS = 18`, unenforced                     | **Adopted and enforced** in batch A (test plus a `visibilitychange` pause in the primitive).                                                                                                                                                                                                 |
| No flashing, strobing, high-contrast loops                                                            | not previously stated                                 | **Adopted as law.** Nothing in the registry may use a `steps()` keyframe, a hue-rotate loop, or a contrast oscillation.                                                                                                                                                                      |
| Cleanup: `useGSAP` / `gsap.context().revert()`, ScrollTrigger killed, Lenis RAF cleaned               | already implemented in `story.tsx`                    | **Adopted**; with the move to native scroll timelines, the Lenis cleanup requirement disappears with Lenis.                                                                                                                                                                                  |
| Heavy sections dynamically imported                                                                   | `@/motion/story` is dynamic-only by guard             | **Adopted**, and extended: any surface that needs GSAP stays behind the dynamic story module.                                                                                                                                                                                                |

---

## 5. Capability tiers

`useMotionCapability()` in `src/motion/capability.ts` resolves one tier per device after
hydration and re-resolves when the OS motion preference, pointer type, `saveData` or the
viewport class changes. The server and the first client frame always see `off`, so SSR emits
the final state.

| Tier   | Condition                                                                                                           | Behaviour                                                                                                                                                                                   |
| ------ | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `off`  | `prefers-reduced-motion: reduce`, the e-ink theme, or the in-app `appearance.reduced-motion` setting                | Final composed state. No travel, parallax, scrub, magnetic pull, smooth scroll or loops. Entrances become an instant swap, or a `<=120ms` opacity fade where a swap would read as a glitch. |
| `low`  | `hardwareConcurrency <= 4`, `deviceMemory <= 4`, `connection.saveData`, or a coarse pointer on a `<=480px` viewport | Single-shot entrances only, no stagger chain longer than four children, no magnetic/spotlight, no canvas/3D scene, no story effects, static gradient instead of ambient.                    |
| `std`  | other touch or narrow-screen devices                                                                                | Full primitives, no cursor-reactive effects (there is no cursor).                                                                                                                           |
| `high` | fine pointer, `>=1024px` viewport, no constrained signals                                                           | Everything, including magnetic pull, spotlights and story surfaces.                                                                                                                         |

Reduced motion is never fought with JS: the CSS clamp in `globals.css` stays as the last line,
`motionOK()` stays the synchronous gate for code that cannot wait for a hook, and
`<MotionConfig reducedMotion>` in `Providers.tsx` follows the same signal.

---

## 6. Placement map

### 6.1 The system surfaces

These are the surfaces that exist on many routes at once. Purpose is one of _guide attention,
explain hierarchy, confirm interaction, reward_, or `static`.

| Surface (id)                                                                                            | Where                                | Purpose           | Archetype      | Trigger and physics                                                   | Mobile / `low`                       | `off`        |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------ | ----------------- | -------------- | --------------------------------------------------------------------- | ------------------------------------ | ------------ |
| `shell.route`                                                                                           | `app/template.tsx`                   | guide attention   | entrance (CSS) | navigation, opacity only, `duration.base` / `ease.enter`              | same                                 | instant      |
| `nav.sidebar` / `nav.sheet`                                                                             | `AppShell`, phone "More" sheet       | confirm           | press          | pointer down, `scale.press`, `duration.press`                         | same                                 | instant      |
| `dashboard.today`                                                                                       | `app/page.tsx`                       | explain hierarchy | entrance       | mount-once, fixed slots 40ms apart, capped 260ms                      | first 4 blocks stagger, rest instant | instant      |
| `dashboard.widget-row`                                                                                  | dashboard widget rows                | explain hierarchy | list-stagger   | mount-once; reorder never replays                                     | no stagger                           | instant      |
| `review.card-reveal`                                                                                    | `/review` answer (signature)         | guide attention   | masked-reveal  | state change, `clip-path` on one axis, `duration.base` / `ease.enter` | fade + 8px instead of the clip       | instant      |
| `review.grade-commit`                                                                                   | `/review` grade buttons (signature)  | confirm           | press          | pointer down, `scale.press`, one haptic                               | same                                 | instant      |
| `review.session-complete`                                                                               | `/review` summary (signature)        | reward            | entrance       | once per session, 1.5s ceiling, count-up on `ease.settle`             | no count-up, static celebration      | instant      |
| `kit.tabs`                                                                                              | `src/ui/Tabs.tsx`                    | confirm           | shared-layout  | state change, pill travel `duration.micro` / `ease.move`              | same                                 | instant swap |
| `kit.sheet` `kit.modal` `kit.dialog` `kit.alert-dialog` `kit.popover` `kit.dropdown-menu` `kit.tooltip` | `src/ui/*`                           | continuity        | entrance       | state change, `ease.drawer`, `0.96 → 1` for dialogs                   | slide kept, body stagger dropped     | instant      |
| `kit.toast`                                                                                             | `src/ui/Feedback`                    | confirm           | entrance       | state change, exit faster than entry                                  | same                                 | instant      |
| `kit.accordion` `kit.chip-picker` `kit.button` `kit.stat-card`                                          | `src/ui/*`                           | confirm           | press          | pointer down, `scale.press`                                           | same                                 | instant      |
| `notes.reader` `reading.reader` `pages.canvas`                                                          | reading surfaces                     | static            | static         | never                                                                 | static                               | static       |
| `settings.form`                                                                                         | every settings screen                | static            | static         | never                                                                 | static                               | static       |
| `databases.table`                                                                                       | database grids, admin tables         | static            | static         | row entrance banned; removed-row collapse only                        | static                               | static       |
| `exam.in-progress`                                                                                      | exam and practice while a timer runs | static            | static         | never                                                                 | static                               | static       |
| `story.*` (reserved)                                                                                    | none yet                             | static            | static         | no hero or narrative section exists in `apps/web`                     | n/a                                  | n/a          |

### 6.2 Every route

Every `page.tsx` in `apps/web/app`, with the archetype it gets or the reason it is still. The
`Motion` column names the registered surface(s) the route's tree reaches, or the static
decision. "static: form" means the surface is a form and is static by §7; it is not an
oversight. The six first-paint destinations that were proposed for an entrance now have one
(batch B).

| Route                          | Area                      | Motion                                                                                                                                                                                              |
| ------------------------------ | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                            | root                      | `dashboard.today` (entrance), `dashboard.widget-row` (list-stagger)                                                                                                                                 |
| `/access`                      | access                    | static: operational                                                                                                                                                                                 |
| `/access/grants`               | access                    | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/access/review`               | access                    | `access.review` (unregistered)                                                                                                                                                                      |
| `/analogy`                     | analogy                   | `studio.analogical-transfer` (static)                                                                                                                                                               |
| `/analytics`                   | analytics                 | `analytics.page` (entrance, legacy foundation)                                                                                                                                                      |
| `/anchored`                    | anchored                  | `studio.anchored-instruction` (static)                                                                                                                                                              |
| `/apprenticeship`              | apprenticeship            | `studio.cognitive-apprenticeship` (static)                                                                                                                                                          |
| `/arena-3d`                    | arena-3d                  | `arena-3d.page` (static)                                                                                                                                                                            |
| `/argumentation`               | argumentation             | `studio.argumentation` (static)                                                                                                                                                                     |
| `/audio-commute`               | audio-commute             | `studio.audio-commute` (static)                                                                                                                                                                     |
| `/audio-packs`                 | audio-packs               | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/automations`                 | automations               | `automations.page` (entrance)                                                                                                                                                                       |
| `/backup`                      | backup                    | `decks.list` (list-stagger), `import.preview` (static), `import.rejections` (static)                                                                                                                |
| `/backup/legacy-scan`          | backup                    | `backup.legacy-scan.page` (entrance)                                                                                                                                                                |
| `/backup/safety`               | backup                    | `backup.safety.page` (entrance)                                                                                                                                                                     |
| `/billing`                     | billing                   | `settings.form` (static)                                                                                                                                                                            |
| `/blueprints`                  | blueprints                | static: form                                                                                                                                                                                        |
| `/boards`                      | boards                    | `boards.page` (entrance)                                                                                                                                                                            |
| `/bookmarks`                   | bookmarks                 | `bookmarks.page` (entrance)                                                                                                                                                                         |
| `/canvas`                      | canvas                    | `gsap.reveal` (entrance, GSAP reveal)                                                                                                                                                               |
| `/capture/share`               | capture                   | static: dense table                                                                                                                                                                                 |
| `/card-schedule`               | card-schedule             | static: form                                                                                                                                                                                        |
| `/cards`                       | cards                     | static: dense table                                                                                                                                                                                 |
| `/categorization`              | categorization            | `categorization.page` (entrance)                                                                                                                                                                    |
| `/causal`                      | causal                    | `hud.counterfactual` (static), `studio.counterfactual` (static)                                                                                                                                     |
| `/chunks`                      | chunks                    | `chunks.reader` (entrance), `studysync.status` (entrance)                                                                                                                                           |
| `/cognitive-load`              | cognitive-load            | `cognitive-load.page` (entrance)                                                                                                                                                                    |
| `/collaborative`               | collaborative             | `studio.collaborative-scripts` (static)                                                                                                                                                             |
| `/collections`                 | collections               | `collections.detail` (static), `collections.index` (entrance)                                                                                                                                       |
| `/comments`                    | comments                  | `comments.inbox` (list-stagger)                                                                                                                                                                     |
| `/community/raid/detail`       | community                 | static: operational                                                                                                                                                                                 |
| `/complex-problem-solving`     | complex-problem-solving   | `studio.complex-problem-solving` (static)                                                                                                                                                           |
| `/conceptual-change`           | conceptual-change         | `studio.ontological-shift` (static)                                                                                                                                                                 |
| `/consistency`                 | consistency               | `consistency.page` (entrance)                                                                                                                                                                       |
| `/constellation`               | constellation             | `hud.concept-inspector` (static), `studio.constellation` (static)                                                                                                                                   |
| `/context-variability`         | context-variability       | static: dense table                                                                                                                                                                                 |
| `/contrasting`                 | contrasting               | `studio.contrasting-cases` (static)                                                                                                                                                                 |
| `/course-authoring`            | course-authoring          | static: dense table                                                                                                                                                                                 |
| `/course-authoring/changelog`  | course-authoring          | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/course-authoring/hand-marks` | course-authoring          | static: form                                                                                                                                                                                        |
| `/course-authoring/report`     | course-authoring          | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/course-path`                 | course-path               | static: form                                                                                                                                                                                        |
| `/courses`                     | courses                   | `courses.page` (entrance, legacy foundation)                                                                                                                                                        |
| `/courses/assignments`         | courses                   | static: form                                                                                                                                                                                        |
| `/courses/authoring/import`    | courses                   | static: form                                                                                                                                                                                        |
| `/courses/authoring/outlines`  | courses                   | static: operational                                                                                                                                                                                 |
| `/courses/bank`                | courses                   | static: form                                                                                                                                                                                        |
| `/courses/banks`               | courses                   | static: form                                                                                                                                                                                        |
| `/courses/catalogue`           | courses                   | `courses.catalogue` (entrance)                                                                                                                                                                      |
| `/courses/certificate`         | courses                   | `courses.certificate.page` (entrance, legacy foundation)                                                                                                                                            |
| `/courses/certificates`        | courses                   | static: operational                                                                                                                                                                                 |
| `/courses/course`              | courses                   | `courses.course.page` (entrance, legacy foundation)                                                                                                                                                 |
| `/courses/course/progress`     | courses                   | static: operational                                                                                                                                                                                 |
| `/courses/course/syllabus`     | courses                   | static: form                                                                                                                                                                                        |
| `/courses/dependencies`        | courses                   | static: operational                                                                                                                                                                                 |
| `/courses/exam`                | courses                   | `courses.exam.page` (entrance, legacy foundation)                                                                                                                                                   |
| `/courses/feedback`            | courses                   | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/courses/gradebook`           | courses                   | static: form                                                                                                                                                                                        |
| `/courses/lesson`              | courses                   | `courses.lesson.page` (entrance, legacy foundation)                                                                                                                                                 |
| `/courses/moderation`          | courses                   | static: form                                                                                                                                                                                        |
| `/courses/new`                 | courses                   | `courses.new.page` (entrance, legacy foundation)                                                                                                                                                    |
| `/courses/placement`           | courses                   | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/courses/preview`             | courses                   | static: operational                                                                                                                                                                                 |
| `/courses/shared/detail`       | courses                   | static: operational                                                                                                                                                                                 |
| `/curiosity`                   | curiosity                 | `studio.information-gap` (static)                                                                                                                                                                   |
| `/curriculum`                  | curriculum                | `curriculum.overview` (static)                                                                                                                                                                      |
| `/databases`                   | databases                 | `databases.table` (static)                                                                                                                                                                          |
| `/debate`                      | debate                    | `hud.toulmin-argument` (static), `studio.socratic-dialectic` (static)                                                                                                                               |
| `/decks`                       | decks                     | `cards.history` (static), `cards.note` (static), `cards.replace` (static), `cards.versions` (static), +6 more                                                                                       |
| `/deliberate`                  | deliberate                | `studio.deliberate-practice` (static)                                                                                                                                                               |
| `/design`                      | design                    | static: dense table                                                                                                                                                                                 |
| `/design/layouts`              | design                    | static: form                                                                                                                                                                                        |
| `/dev/accessibility-controls`  | dev                       | static: dense table                                                                                                                                                                                 |
| `/dev/accessibility-overlays`  | dev                       | static: form                                                                                                                                                                                        |
| `/diagnostics`                 | diagnostics               | `settings.device` (static)                                                                                                                                                                          |
| `/diagnostics/capacity`        | diagnostics               | static: dense table                                                                                                                                                                                 |
| `/diagnostics/data-integrity`  | diagnostics               | static: operational                                                                                                                                                                                 |
| `/diagnostics/direction`       | diagnostics               | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/diagnostics/duplicates`      | diagnostics               | static: operational                                                                                                                                                                                 |
| `/diagnostics/flags`           | diagnostics               | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/diagnostics/note-card-links` | diagnostics               | static: operational                                                                                                                                                                                 |
| `/diagnostics/outbound`        | diagnostics               | static: operational                                                                                                                                                                                 |
| `/diagnostics/platform-edges`  | diagnostics               | `settings.device` (static)                                                                                                                                                                          |
| `/diagnostics/platform-server` | diagnostics               | static: form                                                                                                                                                                                        |
| `/diagnostics/quality`         | diagnostics               | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/diagnostics/reliability`     | diagnostics               | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/diagnostics/spec-honesty`    | diagnostics               | static: operational                                                                                                                                                                                 |
| `/diagnostics/translations`    | diagnostics               | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/diagnostics/verify`          | diagnostics               | static: dense table                                                                                                                                                                                 |
| `/difficulty`                  | difficulty                | `hud.technique-audit` (static)                                                                                                                                                                      |
| `/dual-coding`                 | dual-coding               | `studio.dual-coding` (static)                                                                                                                                                                       |
| `/dual-process`                | dual-process              | `studio.dual-process` (static)                                                                                                                                                                      |
| `/elaborative-interrogation`   | elaborative-interrogation | static: form                                                                                                                                                                                        |
| `/embodied-learning`           | embodied-learning         | static: operational                                                                                                                                                                                 |
| `/epistemic`                   | epistemic                 | `epistemic.page` (entrance)                                                                                                                                                                         |
| `/equilibrium`                 | equilibrium               | `studio.reflective-equilibrium` (static)                                                                                                                                                            |
| `/exam-prep`                   | exam-prep                 | static: form                                                                                                                                                                                        |
| `/exam-profiles`               | exam-profiles             | static: form                                                                                                                                                                                        |
| `/exam-sim`                    | exam-sim                  | `exam.in-progress` (static), `exam.sim` (static), `hud.adaptive-exam` (static), `studio.adaptive-exam` (static)                                                                                     |
| `/exam-sim/board`              | exam-sim                  | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/exam-sim/dates`              | exam-sim                  | static: operational                                                                                                                                                                                 |
| `/exam-sim/disputes`           | exam-sim                  | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/exam-sim/history`            | exam-sim                  | static: dense table                                                                                                                                                                                 |
| `/exam-sim/packs`              | exam-sim                  | `exam-sim.packs` (entrance)                                                                                                                                                                         |
| `/exam-sim/profiles`           | exam-sim                  | static: operational                                                                                                                                                                                 |
| `/exam-sim/result`             | exam-sim                  | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/exam-sim/sitting`            | exam-sim                  | `exam.in-progress` (static)                                                                                                                                                                         |
| `/exam-sim/statistics`         | exam-sim                  | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/exports`                     | exports                   | `exports.page` (entrance)                                                                                                                                                                           |
| `/f`                           | f                         | `decks.list` (list-stagger), `forms.pre-open` (entrance), `forms.timed-countdown` (static)                                                                                                          |
| `/feedback-studio`             | feedback-studio           | `feedback-studio.page` (entrance)                                                                                                                                                                   |
| `/feynman`                     | feynman                   | `feynman.page` (entrance, legacy foundation)                                                                                                                                                        |
| `/file-quarantine`             | file-quarantine           | static: form                                                                                                                                                                                        |
| `/flexibility`                 | flexibility               | `studio.cognitive-flexibility` (static)                                                                                                                                                             |
| `/focus`                       | focus                     | `studio.flow-state` (static)                                                                                                                                                                        |
| `/focus/goals`                 | focus                     | static: form                                                                                                                                                                                        |
| `/focus/max`                   | focus                     | `focus.page` (entrance), `studio.flow-state` (static), legacy `ClayIn` (unregistered)                                                                                                               |
| `/focus/review`                | focus                     | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/forms`                       | forms                     | `forms.opening-schedule` (static), `forms.publish-bar` (press)                                                                                                                                      |
| `/free-recall`                 | free-recall               | static: form                                                                                                                                                                                        |
| `/games`                       | games                     | `gsap.reveal` (entrance, GSAP reveal)                                                                                                                                                               |
| `/generation`                  | generation                | `studio.desirable-difficulty` (static)                                                                                                                                                              |
| `/graph`                       | graph                     | `hud.concept-schema` (static), `studio.schema-distillation` (static)                                                                                                                                |
| `/habits`                      | habits                    | `habits.page` (entrance)                                                                                                                                                                            |
| `/ideas`                       | ideas                     | `ideas.page` (entrance)                                                                                                                                                                             |
| `/implementation-intentions`   | implementation-intentions | `studio.implementation-intentions` (static)                                                                                                                                                         |
| `/inbox`                       | inbox                     | `inbox.automation` (entrance)                                                                                                                                                                       |
| `/inbox/automation`            | inbox                     | `inbox.automation` (entrance)                                                                                                                                                                       |
| `/inbox/digest`                | inbox                     | static: dense table                                                                                                                                                                                 |
| `/inbox/organize`              | inbox                     | static: form                                                                                                                                                                                        |
| `/inbox/rules`                 | inbox                     | static: form                                                                                                                                                                                        |
| `/ingest`                      | ingest                    | `ingest.page` (entrance, GSAP reveal)                                                                                                                                                               |
| `/ink`                         | ink                       | `ink.canvas` (press)                                                                                                                                                                                |
| `/inquiry`                     | inquiry                   | `studio.inquiry` (static)                                                                                                                                                                           |
| `/interactivity`               | interactivity             | `studio.element-interactivity` (static)                                                                                                                                                             |
| `/interference`                | interference              | static: operational                                                                                                                                                                                 |
| `/interleaving`                | interleaving              | `interleaving.page` (entrance)                                                                                                                                                                      |
| `/invite/detail`               | invite                    | `decks.list` (list-stagger), `invite.accept` (entrance)                                                                                                                                             |
| `/journal`                     | journal                   | `studio.metacognitive-journal` (static)                                                                                                                                                             |
| `/knowledge-space`             | knowledge-space           | `studio.knowledge-space` (static)                                                                                                                                                                   |
| `/leagues`                     | leagues                   | static: dense table                                                                                                                                                                                 |
| `/marketplace`                 | marketplace               | `marketplace.card` (static)                                                                                                                                                                         |
| `/metacognition`               | metacognition             | `metacognition.page` (entrance)                                                                                                                                                                     |
| `/metrics`                     | metrics                   | `metrics.page` (entrance)                                                                                                                                                                           |
| `/mindmap`                     | mindmap                   | `studio.interactive-mindmap` (static)                                                                                                                                                               |
| `/model-inquiry`               | model-inquiry             | `studio.model-inquiry` (static)                                                                                                                                                                     |
| `/motivation`                  | motivation                | `motivation.page` (entrance)                                                                                                                                                                        |
| `/nearby`                      | nearby                    | static: operational                                                                                                                                                                                 |
| `/notes`                       | notes                     | `notes.page` (entrance, legacy foundation)                                                                                                                                                          |
| `/notes/graph`                 | notes                     | static: dense table                                                                                                                                                                                 |
| `/notes/graph/history`         | notes                     | static: dense table                                                                                                                                                                                 |
| `/notes/paths`                 | notes                     | `notes.paths` (entrance)                                                                                                                                                                            |
| `/notes/transfer`              | notes                     | `notes.transfer.page` (entrance)                                                                                                                                                                    |
| `/notifications`               | notifications             | `notifications.page` (entrance)                                                                                                                                                                     |
| `/online`                      | online                    | `studio.study-buddies` (static)                                                                                                                                                                     |
| `/p`                           | p                         | `approvals.bar` (static), `collab.live-switch` (static), `collab.presence-panel` (static), `collab.row-cursors` (static), +5 more                                                                   |
| `/p/[token]`                   | p                         | `public.guest-banner` (entrance)                                                                                                                                                                    |
| `/pages`                       | pages                     | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/pages/aliases`               | pages                     | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/pages/canvas`                | pages                     | `pages.canvas` (static)                                                                                                                                                                             |
| `/pages/designer`              | pages                     | `pages.designer` (static)                                                                                                                                                                           |
| `/pages/print`                 | pages                     | static: form                                                                                                                                                                                        |
| `/pages/trash`                 | pages                     | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/pair`                        | pair                      | static: form                                                                                                                                                                                        |
| `/palace`                      | palace                    | `gsap.reveal` (entrance, GSAP reveal)                                                                                                                                                               |
| `/palace-3d`                   | palace-3d                 | `palace-3d.page` (entrance)                                                                                                                                                                         |
| `/peer-instruction`            | peer-instruction          | `studio.peer-instruction` (static)                                                                                                                                                                  |
| `/permissions`                 | permissions               | `permissions.page` (entrance)                                                                                                                                                                       |
| `/physiology`                  | physiology                | `studio.breathing-coherence` (static), `studio.circadian-alertness` (static)                                                                                                                        |
| `/planner`                     | planner                   | `studio.study-planner-matrix` (static)                                                                                                                                                              |
| `/practice`                    | practice                  | `decks.list` (list-stagger), `practice.session` (static)                                                                                                                                            |
| `/practice-studio`             | practice-studio           | static: operational                                                                                                                                                                                 |
| `/pretest`                     | pretest                   | `pretest.page` (entrance, GSAP reveal)                                                                                                                                                              |
| `/print`                       | print                     | static: form                                                                                                                                                                                        |
| `/productive-failure`          | productive-failure        | `studio.productive-failure` (static)                                                                                                                                                                |
| `/prototype-exemplar`          | prototype-exemplar        | `prototype-exemplar.page` (entrance)                                                                                                                                                                |
| `/quotes`                      | quotes                    | `quotes.page` (entrance, legacy foundation)                                                                                                                                                         |
| `/readiness`                   | readiness                 | static: operational                                                                                                                                                                                 |
| `/reading`                     | reading                   | `decks.list` (list-stagger), `highlight.palette` (static), `reading.reader` (static), `reading.resurface` (static)                                                                                  |
| `/reading/[id]`                | reading                   | `reading.reader` (static)                                                                                                                                                                           |
| `/reading/book/[id]`           | reading                   | `reading.book` (entrance)                                                                                                                                                                           |
| `/reading/highlights`          | reading                   | `decks.list` (list-stagger), `highlight.palette` (static), `reading.resurface` (static)                                                                                                             |
| `/reading/inbox`               | reading                   | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/reading/lists`               | reading                   | static: list management surface, no entrance                                                                                                                                                        |
| `/reading/pen`                 | reading                   | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/reading/review`              | reading                   | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/reading/split`               | reading                   | static: reading surface, no entrance                                                                                                                                                                |
| `/reading/studio`              | reading                   | static: reading and rule-editing surface, no entrance                                                                                                                                               |
| `/reading/welcome`             | reading                   | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/reciprocal-teaching`         | reciprocal-teaching       | `studio.reciprocal-teaching` (static)                                                                                                                                                               |
| `/representations`             | representations           | `studio.representational-fluency` (static)                                                                                                                                                          |
| `/resurface`                   | resurface                 | `resurface.queue` (entrance), `studysync.status` (entrance)                                                                                                                                         |
| `/retention-planner`           | retention-planner         | static: dense table                                                                                                                                                                                 |
| `/retrieval-forgetting`        | retrieval-forgetting      | static: form                                                                                                                                                                                        |
| `/review`                      | review                    | `cards.note` (static), `decks.list` (list-stagger), `review.card-reveal` (masked-reveal), `review.panel` (entrance), `review.grades` (list-stagger), `studio.breathing-coherence` (static), +2 more |
| `/review-ahead`                | review-ahead              | static: form                                                                                                                                                                                        |
| `/s/[publicId]/[[...path]]`    | s                         | `decks.list` (list-stagger), `sites.public-table` (static)                                                                                                                                          |
| `/scaffolding`                 | scaffolding               | `hud.faded-scaffolding` (static), `studio.worked-example` (static)                                                                                                                                  |
| `/scene`                       | scene                     | static: form                                                                                                                                                                                        |
| `/schedule`                    | schedule                  | static: operational                                                                                                                                                                                 |
| `/search`                      | search                    | `search.page` (entrance, legacy foundation)                                                                                                                                                         |
| `/search/result`               | search                    | `search.result` (entrance)                                                                                                                                                                          |
| `/self-explanation`            | self-explanation          | `studio.self-explanation` (static)                                                                                                                                                                  |
| `/secrets`                     | secrets                   | `studio.private-vault` (static)                                                                                                                                                                     |
| `/session-regions`             | session-regions           | static: form                                                                                                                                                                                        |
| `/sessions`                    | sessions                  | static: form                                                                                                                                                                                        |
| `/settings`                    | settings                  | `account.principal` (static), `platform.intake` (static), `settings.device` (static), `settings.form` (static), +4 more                                                                             |
| `/settings/about`              | settings                  | static: operational                                                                                                                                                                                 |
| `/settings/accessibility`      | settings                  | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/settings/account`            | settings                  | `account.principal` (static)                                                                                                                                                                        |
| `/settings/account-deletion`   | settings                  | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/settings/admin`              | settings                  | static: dense table                                                                                                                                                                                 |
| `/settings/billing`            | settings                  | static: operational                                                                                                                                                                                 |
| `/settings/browser`            | settings                  | static: form                                                                                                                                                                                        |
| `/settings/capture`            | settings                  | static: form                                                                                                                                                                                        |
| `/settings/compliance`         | settings                  | static: operational                                                                                                                                                                                 |
| `/settings/deletions`          | settings                  | static: form                                                                                                                                                                                        |
| `/settings/developer`          | settings                  | `webhooks.delivery-log` (static), `webhooks.inbound-list` (list-stagger), `webhooks.manage-list` (list-stagger)                                                                                     |
| `/settings/device`             | settings                  | `settings.device` (static)                                                                                                                                                                          |
| `/settings/devices`            | settings                  | static: form                                                                                                                                                                                        |
| `/settings/direction`          | settings                  | static: form                                                                                                                                                                                        |
| `/settings/embeds`             | settings                  | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/settings/log-redaction`      | settings                  | static: operational                                                                                                                                                                                 |
| `/settings/operator`           | settings                  | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/settings/performance`        | settings                  | static: dense table                                                                                                                                                                                 |
| `/settings/platform-failures`  | settings                  | static: form                                                                                                                                                                                        |
| `/settings/platform-intake`    | settings                  | `platform.intake` (static)                                                                                                                                                                          |
| `/settings/platform-runtime`   | settings                  | static: operational                                                                                                                                                                                 |
| `/settings/policy`             | settings                  | static: form                                                                                                                                                                                        |
| `/settings/privacy`            | settings                  | static: dense table                                                                                                                                                                                 |
| `/settings/residency`          | settings                  | static: form                                                                                                                                                                                        |
| `/settings/security`           | settings                  | static: operational                                                                                                                                                                                 |
| `/settings/shortcuts`          | settings                  | `settings.shortcuts` (static)                                                                                                                                                                       |
| `/settings/storage`            | settings                  | static: form                                                                                                                                                                                        |
| `/settings/sub-processors`     | settings                  | static: dense table                                                                                                                                                                                 |
| `/settings/support`            | settings                  | static: form                                                                                                                                                                                        |
| `/settings/telemetry`          | settings                  | static: operational                                                                                                                                                                                 |
| `/settings/text-display`       | settings                  | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/settings/updates`            | settings                  | static: form                                                                                                                                                                                        |
| `/settings/vault-erasure`      | settings                  | `settings.form` (static)                                                                                                                                                                            |
| `/settings/vault-metadata`     | settings                  | static: operational                                                                                                                                                                                 |
| `/settings/widgets`            | settings                  | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/settings/windows`            | settings                  | static: form                                                                                                                                                                                        |
| `/share/[token]`               | share                     | `pages.share-reader` (static)                                                                                                                                                                       |
| `/share/bulk`                  | share                     | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/share/plan`                  | share                     | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/share/plan/[token]`          | share                     | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/share/plan/accept`           | share                     | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/shared`                      | shared                    | static: form                                                                                                                                                                                        |
| `/shared/detail`               | shared                    | static: operational                                                                                                                                                                                 |
| `/shared/join`                 | shared                    | static: operational                                                                                                                                                                                 |
| `/sites`                       | sites                     | `decks.list` (list-stagger), `sites.nav` (static), `sites.publish-sheet` (entrance)                                                                                                                 |
| `/shared/welcome`              | shared                    | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/skills`                      | skills                    | `studio.skills` (static)                                                                                                                                                                            |
| `/skill-graph`                 | skill-graph               | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/sleep-tmr`                   | sleep-tmr                 | `studio.sleep-consolidation` (static)                                                                                                                                                               |
| `/sources`                     | sources                   | static: form                                                                                                                                                                                        |
| `/spatial`                     | spatial                   | `studio.spatial-cognition` (static)                                                                                                                                                                 |
| `/srl`                         | srl                       | `srl.page` (entrance)                                                                                                                                                                               |
| `/step-up`                     | step-up                   | static: form                                                                                                                                                                                        |
| `/study-session`               | study-session             | `decks.list` (list-stagger), `selections.saved` (static), `study.timer` (static)                                                                                                                    |
| `/study-session/timer`         | study-session             | `study.timer` (static)                                                                                                                                                                              |
| `/successive-relearning`       | successive-relearning     | `studio.successive-relearning` (static)                                                                                                                                                             |
| `/system-dynamics`             | system-dynamics           | `studio.system-dynamics` (static)                                                                                                                                                                   |
| `/tags`                        | tags                      | static: form                                                                                                                                                                                        |
| `/tasks`                       | tasks                     | `tasks.page` (static)                                                                                                                                                                               |
| `/tasks/finish-day`            | tasks                     | static: operational                                                                                                                                                                                 |
| `/tasks/import`                | tasks                     | static: form (preview then commit)                                                                                                                                                                  |
| `/tasks/projects`              | tasks                     | static: dense table                                                                                                                                                                                 |
| `/tasks/projects/detail`       | tasks                     | static: dense table                                                                                                                                                                                 |
| `/tasks/tags`                  | tasks                     | `tasks.tags.page` (static)                                                                                                                                                                          |
| `/tasks/tags/detail`           | tasks                     | static: operational                                                                                                                                                                                 |
| `/templates`                   | templates                 | `templates.page` (entrance)                                                                                                                                                                         |
| `/templates/learn`             | templates                 | static: dense table                                                                                                                                                                                 |
| `/templates/updates`           | templates                 | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/terms`                       | terms                     | static: form                                                                                                                                                                                        |
| `/themes/collections`          | themes                    | static: form                                                                                                                                                                                        |
| `/themes/harness`              | themes                    | static: form                                                                                                                                                                                        |
| `/threshold`                   | threshold                 | `hud.threshold-liminal` (static), `studio.threshold` (static)                                                                                                                                       |
| `/triage`                      | triage                    | static: operational                                                                                                                                                                                 |
| `/tutor`                       | tutor                     | `tutor.page` (entrance, legacy foundation)                                                                                                                                                          |
| `/vault-health`                | vault-health              | static: form                                                                                                                                                                                        |
| `/verify`                      | verify                    | static: form                                                                                                                                                                                        |
| `/voice-tutor`                 | voice-tutor               | `voice-tutor.page` (entrance, legacy foundation)                                                                                                                                                    |
| `/weakness`                    | weakness                  | `studio.generation-practice` (static)                                                                                                                                                               |
| `/verify/exam-certificate`     | verify                    | static: no registry surface in the page or the components it names                                                                                                                                  |
| `/weekly`                      | weekly                    | `weekly.page` (entrance)                                                                                                                                                                            |
| `/workload`                    | workload                  | `studio.workload` (static)                                                                                                                                                                          |
| `/worklog`                     | worklog                   | `worklog.page` (entrance)                                                                                                                                                                           |
| `/workspace-admin`             | workspace-admin           | `workspace-admin.page` (entrance)                                                                                                                                                                   |
| `/workspace-audit`             | workspace-audit           | static: form                                                                                                                                                                                        |
| `/workspace-members`           | workspace-members         | `principals.table` (static)                                                                                                                                                                         |
| `/workspace-roles`             | workspace-roles           | static: form                                                                                                                                                                                        |
| `/world`                       | world                     | `world.page` (static)                                                                                                                                                                               |
| `/world/coins`                 | world                     | static: operational                                                                                                                                                                                 |
| `/zpd`                         | zpd                       | `studio.dynamic-assessment` (static)                                                                                                                                                                |

### 6.3 What the map says

- 90 routes reach a registered surface. Most of them are the studio and HUD families, which
  is where the product's interactive surfaces concentrate.
- 48 routes move through the legacy foundation only (`/`, `/courses`, `/notes`, `/tasks`,
  `/world`, `/palace`, `/search`, `/habits`, and 40 more). They are the real migration debt:
  the motion is real, and the registry does not know about it. Batch C moves them onto
  `dashboard.today`, `courses.*` and the other registered ids, then deletes `ClayIn`.
- 109 routes are static by decision (22 dense tables, 51 forms, 36 operational or diagnostic
  screens). The map says so per route so that the absence of motion is a recorded choice and
  not an oversight.
- 6 routes are the only uncovered first-paint destinations that earn an entrance:
  `/bookmarks`, `/courses/catalogue`, `/exam-sim/packs`, `/notes/paths`, `/reading/book/[id]`
  and `/search/result`.
- 253 rows is the whole project. A route added later without a row fails the coverage test in
  batch B (`motion-coverage.test.ts`), which is the only way this map stays true.

---

## 7. No-animation zones

Explicitly static, registered as `static` where the surface is registered at all, and reviewed
as such. This list is as load-bearing as the animated one: most of this product is a reading
and grading instrument, and a calm reading experience is the correct answer for it.

1. **Long-form reading.** `<Markdown>` prose, lesson theory, notes bodies, AI output, reading
   views. No reveals, no per-paragraph stagger, no kinetic type, no scroll-linked opacity on
   body copy.
2. **Forms and settings.** Every field, toggle, select, checkbox and validation message, on all
   51 form routes. A form that moves while being filled is a bug. Error and helper text swap
   without travel.
3. **Dense tables and grids.** Database views, review queues, gradebooks, admin and diagnostic
   tables, log views. No row entrance, no hover lift on a row that carries data, no column
   slide. The only permitted motion is the collapse of a removed row, and only where the row
   was removed by the person watching.
4. **In-progress assessment.** Any exam, practice or timed surface while its timer runs.
   Nothing animates except the timer's own value change.
5. **Repetitive controls.** Pagination, bulk-selection bars, sort headers, filter chips in a
   long filter rail, keyboard-shortcut lists, settings search results. These are operated
   dozens of times per session; movement on each use becomes noise.
6. **Print and export views** (`/print`, `/pages/print`, certificate print controls). Static
   by definition.
7. **Diagnostics and administration** (`/diagnostics/*`, `/dev/*`, `/workspace-*`,
   `/verify`, `/vault-health`, `/settings/*`). Operational screens where a person is reading
   state, not being guided through it.
8. **Lists longer than about 12 items.** Stagger degrades into a queue; long lists render at
   once.
9. **Anything under `off` or e-ink**, including ambient loops, magnetic pull and story
   surfaces.
10. **Content the person is dragging or typing into.** The only thing that moves is what their
    own pointer moves.

---

## 8. Registration contract

Every motion surface registers once. The registry is the answer to "what motion does this
surface use, and why", and it is what the guard checks.

```ts
// src/motion/surfaces.ts (ships to the browser: runtime fields only)
export const MOTION_SURFACES = {
  'decks.list': { archetype: 'list-stagger' },
  'settings.storage': { archetype: 'static' },
} satisfies Record<string, MotionSurfaceSpec>

// src/motion/surface-notes.ts (tests and scripts only; never imported by app code)
export const SURFACE_NOTES = {
  'decks.list': {
    purpose: 'explain hierarchy',
    note: 'Deck cards land once on first paint; re-sorts do not replay it.',
  },
  'settings.storage': { purpose: 'static', note: 'Form surface.' },
} satisfies Record<MotionSurfaceId, MotionSurfaceNote>
```

A component uses it in one line:

```tsx
import { MotionSurface, MotionItem } from '@/motion'

export function DeckList({ decks }) {
  return (
    <MotionSurface id="decks.list" as="section" className="grid gap-3">
      {decks.map((deck, i) => (
        <MotionItem key={deck.id} index={i}>
          <DeckCard deck={deck} />
        </MotionItem>
      ))}
    </MotionSurface>
  )
}
```

`MotionSurface` applies the registered archetype's defaults (tokens, travel, stagger cap,
`once: true`, reduced-motion and tier behaviour), so a new surface inherits the system without
choosing numbers. `id` is typed as `MotionSurfaceId`, so an unregistered surface is a type
error, not a silent bypass.

### 8.1 Honest registration (new in revision 2)

A registry that names surfaces no code reads is worse than no registry, so revision 2 adds one
optional field and one test:

```ts
export interface MotionSurfaceSpec {
  archetype: MotionArchetype
  purpose: MotionPurpose
  note: string
  reduced?: 'instant' | 'fade'
  tier?: 'all' | 'high-only'
  /** Where the motion actually lives, when it is not a `MotionSurface` call. */
  implementedIn?: string
}
```

`implementedIn` is for the two honest exceptions: the kit components, whose choreography lives
inside `src/ui/*` (`implementedIn: 'src/ui/Tabs.tsx'`), and `shell.route`, which is a CSS class
on `app/template.tsx` (`implementedIn: 'app/template.tsx (.page-enter)'`). The audit test then
requires every id to be either referenced by code or to declare `implementedIn`, so the
registry cannot drift into documentation again.

### 8.2 Rules for lanes

1. New UI registers a surface id in the same PR (one entry, one line in the component).
2. Never hardcode a duration, easing, distance or spring: read `motionTokens`.
3. Never import `framer-motion` or `gsap` directly in app code; import from `@/motion`.
   `src/lib/motion.tsx`, `src/lib/gsap.ts`, `src/lib/useGsap*` and `src/ui/*` are the
   baselined exceptions, and they shrink with each batch, never grow.
4. Dense text, forms, tables and in-progress assessments register `static`, with the reason in
   the note.
5. **Never add a file to `scripts/motion-baseline.json` to make the gate pass.** The baseline
   is a snapshot of debt, not a permission slip. A new surface registers; it does not get
   baselined. The baseline may only shrink.
6. Run `npm run check:motion` before pushing.

---

## 9. Libraries: what is installed, what stays, what goes

Revision 1 adopted the brief's libraries. Revision 2 checks each one against what the platform
now does natively and against what the code actually uses, because "install GSAP, Motion and
Lenis" would otherwise leave three engines where one is gated.

| Package                 | State today              | Decision                                                                                                                                                                                                                                                                                  |
| ----------------------- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `framer-motion@14.14.0` | Installed, 14.14.0       | **Keep, and it is the primary engine.** It owns entrances, gestures, springs, layout and the whole `src/ui` kit. `src/motion/*` imports it and re-exports what app code needs, so a future rename touches one folder.                                                                     |
| `gsap@3.15.1`           | Installed, lazily loaded | **Keep.** Two real consumers remain: count-ups (`useGsapCountUp`) and 3D/canvas sequencing. It stays behind `src/lib/gsap.ts` and is code-split out of the initial chunk.                                                                                                                 |
| `@gsap/react@2.1.2`     | Installed                | **Keep only while a GSAP surface needs `useGSAP()`.** Today the only importer is `src/motion/story.tsx`; if the story module goes (§9.1), this dependency goes with it and `gsap.context().revert()` (already used in `useGsapReveal` and `useGsapCountUp`) remains the cleanup contract. |
| `lenis@1.3.30`          | Installed, unused        | **Remove.** See §9.1.                                                                                                                                                                                                                                                                     |
| `motion`                | Not installed            | **Not adopted now.** It is the current name of the same engine at the same version; installing it beside `framer-motion` ships two copies of the runtime for a rename. Revisit as one mechanical PR, not as part of a motion feature.                                                     |
| `rive-react`            | Not installed            | **Refused.** No vector state-machine art exists in the product.                                                                                                                                                                                                                           |
| `@react-three/fiber`    | Not installed            | **Refused.** `three` is already installed and the 3D surfaces are hand-rolled; a second renderer doubles the WebGL payload.                                                                                                                                                               |
| GSAP `SplitText`        | Available via gsap       | **Latin-only, if used at all.** `canSplitText()` refuses RTL documents and Arabic codepoints, because splitting breaks Arabic shaping and order. Body copy is never split.                                                                                                                |

### 9.1 The one removal, and why

`src/motion/story.tsx` is imported by nothing (F6), because no hero or narrative section exists
in `apps/web`. It carries `lenis` (smooth scroll), `ScrollTrigger` (scrub) and `SplitText`. Three
reasons to reduce it rather than leave it installed:

1. **The platform does scroll-bound reveals natively now.** `animation-timeline: view()` and
   `scroll()` animate on the compositor with no scroll listener, no library and no rAF loop.
   That is the recommended pattern, and it removes the whole class of jank that Lenis exists to
   hide.
2. **Lenis is a liability in this app specifically.** 253 routes, nested scrollers, sticky
   review sessions, focus timers and `overflow: auto` panels everywhere. Smooth scroll
   hijacking fights all of them, and it has to be turned off for reduced motion, e-ink, the low
   tier and every keyboard user anyway, which leaves it running for a minority of sessions.
3. **Dead code that imports two packages is still dead code.** If a story surface arrives
   later, the primitive it needs is `ScrollReveal` (CSS, below), not a scroll hijacker.

So the replacement is a **CSS-only `ScrollReveal` primitive** in `src/motion/`: a
`view-timeline` reveal that animates `opacity` and `translate` only, opts in under
`prefers-reduced-motion: no-preference`, and degrades to the final state on browsers without
scroll timelines. No JS, no listener, nothing to clean up, nothing in the initial chunk.

The `@/motion/story` static-import guard stays in place, so a future story surface still cannot
pull a heavy module into the initial chunk.

**This is the one place revision 2 departs from the letter of the brief**, which named Lenis and
GSAP for scrollytelling. It is flagged for the owner's decision rather than applied silently:
the removal happens only after the blueprint is reviewed.

---

## 10. Guard, verification and budget

- `npm run check:motion` flags a direct motion import outside the system, a static import of
  `@/motion/story`, any `transition-all`, and a new `.tsx` file that never touches `@/motion`. It
  runs with `--strict` in `check:members`, so it is a gate, and its baseline may only shrink: an
  entry the tree no longer has fails it, because stale allowance is what a new finding spends.
- **Blocking tests:** `motion-tokens` (CSS ↔ token parity and ramp order), `motion-surface`
  (SSR renders the final state), `motion-audit` (every surface is still under `off`, every
  animated subtree is gated, sideways travel mirrors), `motion-coverage` (new: every
  `page.tsx` has a row in §6.2 and every row's archetype is a real registry entry),
  `motion-ambient` (new: no loop shorter than 18s, no `steps()` keyframe, every loop pauses on
  `visibilitychange`), `motion-section` (Settings → Motion).
- **Verification for this branch:** `npm run typecheck`, `npm run lint`, `npm run format:check`,
  the motion test files, a production build, a measured bundle delta for the routes that
  changed, and a rendered check at 1440, 1280 and 390 wide, in touch mode, and with
  `prefers-reduced-motion: reduce`.
- **Repo law note:** `AGENTS.md` rule 17 says no local builds, because CI is the arbiter. This
  branch runs the build once, locally, because the owner's brief asks for a measured bundle
  delta and a clean production build. The build is verification only; nothing about the PR
  depends on it.
- **CLS** stays zero by construction: only `transform`, `opacity` and `clip-path` are animated,
  and every primitive reserves its final layout box.

---

## 11. Rollout

Revision 1 shipped batch 0 and batch 1 (the `src/motion/` system, its guard and its tests).
Batches 2 to 6 were never run, and the audit in §1 shows why: the app kept moving on the older
foundation. Revision 2 replaces that plan with batches that close measured gaps.

| Batch | Scope                                                                                                                                                                                   | Status                                                                                              |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| A     | Registry honesty (`implementedIn`, the audit rule), token alignment (`duration.press`, `story.entrance`, `story.stagger`, `spring.snappy` out of band), ambient loop pause and its test | this branch                                                                                         |
| B     | Coverage: the 6 proposed entrances, `static` registrations for the 109 static routes, `motion-coverage.test.ts`                                                                         | done                                                                                                |
| C     | Legacy migration: the 48 `ClayIn` / `Stagger` routes onto registered ids; correct `clayEase` and `claySpring`                                                                           | done (24 routes migrated to `MotionSurface`; 24 registered on the legacy foundation; `ClayIn` kept) |
| D     | The brief's story surfaces: CSS `ScrollReveal`, `lenis` and `story.tsx` removed, `story.*` ids reserved until a surface exists                                                          | needs the owner's nod                                                                               |
| E     | Performance pass: bundle delta per route, CLS check, `check:perf` entry for motion                                                                                                      | after C                                                                                             |

Batches A and B are additive or internal, change no existing behaviour a person can see, and
conflict with nothing in flight. C touches components that other lanes also touch, so it goes
after the current merge queue drains.

---

## 12. Source study: React Bits, Awwwards, Godly

Added 2026-12-04. Ag named three sources and asked which of their component types genuinely
serve this project. The answer for most of them is "not here", and that is the useful part:
this is a reading instrument used daily, not a launch page seen once.

### 12.1 The three rules this section is held to

1. **Adapt, never copy raw.** Anything borrowed is rewritten against this project's tokens,
   palette, radii, type scale and spacing. No template look, no demo defaults.
2. **Dial the intensity down 30-50%.** A demo is built to be noticed; this product is built to
   be read. A pattern that arrives at 600ms of travel and a 12px scale change leaves at 240ms
   and a 3px one.
3. **Read the licence before taking a pattern or code, and say what it is.**

### 12.2 React Bits (`reactbits.dev`)

**What it is:** a copy-in library of animated React components and backgrounds, organised as
Text Animations, Animations, Components and Backgrounds, 215+ entries. The catalogue includes
Heatwave, Line Spiral, Neon Glyphs, Neon Logo, Holo Mosaic, Gradient ASCII, Flux Lines, Holo
Card, Crystalized Ball, Pattern Waves, Circular Carousel, Micro Slats, Flex Carousel, Electric
Logo, Tech Text, Dither Veil, Shredder and Paper Crumple.

**Licence:** MIT **with the Commons Clause License Condition v1.0** (Copyright (c) 2026 David
Haz). The Commons Clause restricts selling the software and is not an OSI licence, so it is not
on this repo's supply-chain allow-list (`scripts/check-supply-chain.mjs`). **Nothing is
vendored.** Every item below is a pattern to re-implement, which rule 1 requires anyway.

| Component type (as React Bits names it)                                                           | Fits?               | Where, or why not                                                                                                                                           |
| ------------------------------------------------------------------------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Text reveal on scroll (masked line/word)                                                          | Yes, as pattern     | Already the `masked-reveal` archetype. The borrow is "uncover, do not slide"; the implementation stays ours.                                                |
| Count-up numbers                                                                                  | Already have        | `useGsapCountUp`, used by `review.session-complete`. Nothing to add.                                                                                        |
| Magnetic / cursor-follow button                                                                   | Already have, gated | `MagneticPress`, `high` tier only. A demo runs it everywhere; here it is one CTA on a fine pointer.                                                         |
| Spotlight / glow that follows the pointer                                                         | No                  | On a 253-route tool it becomes a moving light under the cursor on every card. Decorative, and it fights the glass surface.                                  |
| Full-bleed animated background (Heatwave, Line Spiral, Flux Lines, Pattern Waves, Gradient ASCII) | No                  | The decorative layer is the aura shapes (`card-aura.tsx`), static by law. A shader background behind reading text is the "AI slop" failure the owner named. |
| Dither / ASCII / neon text treatments (Tech Text, Neon Glyphs, Neon Logo, Dither Veil)            | No                  | High-contrast, high-frequency, and unreadable at body sizes. Banned by the no-flashing rule and by the reading default.                                     |
| Glitch, scramble, shred, paper-crumple text                                                       | No                  | These say "look at me" while a learner is mid-review. Directly against the thesis.                                                                          |
| Carousels (Circular, Flex)                                                                        | No                  | The product has no hero carousel and should not grow one; horizontal scroll on a reading page is a trap.                                                    |
| Micro-slats / accordion-style image strips                                                        | No                  | No image-led composition exists in `apps/web`.                                                                                                              |

**Superseded on 2026-12-05.** The owner instructed that these sources be installed and used, so
the "nothing to install" conclusion below no longer holds; see §12.6 for what was adopted and
what still may not be taken. Three patterns it names were
already in the system, and the rest are the genre this blueprint exists to refuse.

### 12.3 Awwwards (`awwwards.com`)

**What it is:** a juried gallery of sites (Site of the Day, nominees, honours). It ships no
code and no components.

**What to study:** the calm entries, and specifically three habits: one idea per viewport, a
single accent moment per screen, and hierarchy carried by type scale rather than by motion.

**What not to take:** the award-bait genre, which is scroll-jacked storytelling, WebGL heroes,
cursor-follow everywhere and horizontal-scroll sections. That is the opposite of operate mode,
and it is exactly what a daily tool must not become.

### 12.4 Godly (`godly.website`)

**What it is:** a curated design-inspiration gallery with a Motion category alongside Web,
Interface, Branding, Illustration, Posters and Print. Also no code.

**What to study:** its Motion category is the best current sample of what "calm premium" looks
like in 2026: short travel, one easing family, generous gaps between staggered items, and
motion concentrated on one element per composition instead of distributed across the page.

**What not to take:** poster-first compositions that assume a single viewport and a single
visit. A tool a learner opens four times a day cannot afford a poster; it needs an instrument.

### 12.5 What this changes in the system

**Superseded on 2026-12-05** by §12.6: vendored component code from React Bits and Magic UI is
now in `apps/web`, on the owner's instruction. The design refusals in §12.1-§12.4 stand as
rules and are restated in §12.6.3.

### 12.6 Adoption record, 2026-12-05

The owner instructed that React Bits, Magic UI and Motion Primitives be installed and used, not
merely studied. This section is the record: what was taken, under which licence, where it
renders, and what the earlier refusals still forbid.

#### 12.6.1 Sources and licences (verified, not assumed)

| Source            | Licence                                         | How it arrives                                                                                                            | Verified from                                                                             |
| ----------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| React Bits        | MIT **+ Commons Clause License Condition v1.0** | copy-in registry: `npx shadcn@latest add @react-bits/<Name>-TS-TW`, or the registry JSON at `reactbits.dev/r/<Name>.json` | `reactbits.dev/get-started/introduction`; the Commons Clause forbids selling the software |
| Magic UI          | MIT                                             | copy-in registry: `npx shadcn@latest add @magicui/<name>`                                                                 | `magicuidesign/magicui` `LICENSE.md`                                                      |
| Motion Primitives | MIT                                             | CLI: `npx motion-primitives@latest add <name>`; needs the `motion` package                                                | `ibelick/motion-primitives` `LICENSE.md`                                                  |

The Commons Clause is the one that matters: React Bits code may ship in this app while the app
is free, and the app cannot be sold while it is inside. That sentence is also in the commit that
added it.

#### 12.6.2 What is installed, and where it renders

| Component           | Source     | File                                                        | Renders on                                                                          |
| ------------------- | ---------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `SplitText` (TS-TW) | React Bits | `apps/web/src/components/reactbits/SplitText/SplitText.tsx` | the lesson title in the A direction render (`render-preview/directions2-entry.tsx`) |
| `BlurFade`          | Magic UI   | `apps/web/src/components/magicui/blur-fade.tsx`             | the C index shelf tiles in the same harness                                         |

Supporting files added with them: `apps/web/components.json` (shadcn config so further
components can be added by the same route) and `apps/web/src/lib/utils.ts`, which re-exports the
app's own `cx` as `cn` so copied components resolve classes the same way the kit does.
`motion@^15.0.1` was added as the peer both registries assume (React 19 compatible).
`@gsap/react@2.1.2` had been declared and unused; `SplitText` is its first consumer.

#### 12.6.3 Refusals that still apply to every component taken

1. **Readability first.** No high-frequency text treatment at body size: no glitch, scramble,
   shred, dither, ASCII or neon glyphs. These stay banned regardless of source.
2. **No flashing, no strobe.** Nothing above the existing motion law.
3. **No full-bleed shaders or animated backgrounds behind reading text.** The decorative layer
   stays the static aura.
4. **No decoration in dead space.** A component earns its place by doing a job: a reveal on the
   one heading, a blur where a list continues under fixed chrome, a counter on a number that
   changes. A border beam on a stat tile is not a job.
5. **Tokens, not defaults.** Every component is re-pointed at this app's tokens and checked in
   dark mode before it is claimed. A component that cannot survive them is dropped and named.
6. **Intensity down 30-50%** as in §12.1.

#### 12.6.4 What this does not cover

Vendored files are not npm packages, so `scripts/check-supply-chain.mjs` (which walks
`package-lock.json`) cannot see them. Recording the three licences in the policy file needs a
`vendored` section plus a test that reads it; that change is not in yet, and until it is, this
section is the only record of the licences.

## 13. Deleted motion rules (do not re-invent)

MO-4 removed the five rule modules budget, degradation, reduced-motion, shared-display and
transitions, with their tests, because nothing read them. The rules they held were:

- A scene shows crossfade only. No flash, no strobe.
- At most 3 layers move at once.
- Transitions are capped at 60fps.
- A shared or public display uses the lowest motion level: a still frame, and no flash.
- A countdown changes at most once a minute.
- Degraded motion ends with the session. Audio is untouched.
- The app reduced-motion toggle may only be stricter than the system setting, never looser.

`cues.ts` and `claims.ts` stay: they are wired by gates and have no production reader.
