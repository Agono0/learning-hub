# Motion system — what shipped and how to use it

> Companion to [motion-blueprint.md](motion-blueprint.md) (the audit, the thesis, the placement
> map and the library decisions). This file is the practical half: what is installed, how a
> lane registers new UI in two lines, what every surface does on a phone or under reduced
> motion, and how this branch merges.

## 1. Libraries

| Package         | Version   | Why it is here                                                                                                                                                                                                        |
| --------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `framer-motion` | `14.14.0` | Already installed (14 components + the whole `src/ui` kit). Springs, layout, gestures, `layoutId`.                                                                                                                    |
| `gsap`          | `3.15.1`  | Already installed, lazily loaded. Multi-beat sequences, count-ups, 3D, scroll-scrubbed stories.                                                                                                                       |
| `@gsap/react`   | `2.1.2`   | **New.** `useGSAP()` — automatic `gsap.context()` cleanup and revert on unmount.                                                                                                                                      |
| `lenis`         | `1.3.30`  | **New.** Smooth scrolling for story surfaces only, off by default, destroyed on unmount.                                                                                                                              |
| `motion`        | —         | **Not installed yet.** It is the current name of the same engine at the same version. Installing it beside `framer-motion` would ship a second copy of the runtime for a rename; batch 7 migrates in one PR (see §7). |

No other motion package was added. `rive-react` and `@react-three/fiber` are not adopted (the
brief marks them optional; no surface needs them yet).

## 2. Registering new UI — the two-line rule

Every new UI surface registers once and renders through `MotionSurface`. The id is a typed key
of the registry, so an unregistered surface is a **compile error**, not a silent bypass.

**Line 1 — the registry** (`apps/web/src/motion/surfaces.ts`):

```ts
'decks.list': {
  archetype: 'list-stagger',
  purpose: 'explain hierarchy',
  note: 'Deck cards land once on first paint; re-sorts do not replay it.',
},
```

**Line 2 — the component:**

```tsx
import { MotionSurface, MotionItem } from '@/motion'

;<MotionSurface id="decks.list" as="section" className="grid gap-3">
  {decks.map((deck, i) => (
    <MotionItem key={deck.id} index={i}>
      <DeckCard deck={deck} />
    </MotionItem>
  ))}
</MotionSurface>
```

That is the whole contract. `MotionSurface` supplies the tokens, the stagger cap, the
reduced-motion fallback and the device-tier gate — a lane never picks a duration, an easing or
a distance.

| Archetype       | Use it for                                                         | What it does                                                  |
| --------------- | ------------------------------------------------------------------ | ------------------------------------------------------------- |
| `entrance`      | a page's first paint, a section header                             | fade + 12px rise, once, `--duration-base` on the settle curve |
| `list-stagger`  | a grid/list of cards                                               | children land 40ms apart, capped at 260ms, once               |
| `masked-reveal` | the review card's answer, a headline block                         | clip-path uncover along one axis (the "Turn" motif)           |
| `shared-layout` | a surface whose children share a `layoutId` (tabs, morphing cards) | marks the surface; the children carry the `layoutId`          |
| `press`         | tactile controls                                                   | no entrance; scale `0.98` on press only                       |
| `scrub-story`   | hero / key narrative sections only                                 | scroll-scrubbed, high tier only, off under reduced motion     |
| `static`        | dense text, forms, tables, in-progress assessment                  | nothing. No motion props at all.                              |

Rules that come with it:

1. Register the surface in the same PR that adds the UI (one registry entry).
2. Never hardcode a duration/easing/distance: import from `motionTokens`.
3. Never import `framer-motion`, `gsap`, `@gsap/react` or `lenis` in app code — import from
   `@/motion`. The pre-existing `src/lib/motion.tsx`, `src/lib/gsap.ts`, `useGsap*` and
   `src/ui/*` files are the baselined exceptions until their migration batch.
4. Story surfaces only: load `@/motion/story` through
   `next/dynamic(() => import('@/motion/story'), { ssr: false })`. A static import is flagged.
5. Run `npm run check:motion` before pushing (advisory; see §6).

## 3. Device tiers and reduced motion

`useMotionCapability()` resolves one tier per device after hydration and re-resolves when the
OS preference, pointer type or viewport class changes.

| Tier   | When                                                                | What runs                                                              |
| ------ | ------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `off`  | `prefers-reduced-motion: reduce`, or the e-ink theme                | final composed state; no travel, scrub, Lenis, magnetic pull, or loops |
| `low`  | ≤4 cores, ≤4 GB device memory, `saveData`, or coarse pointer ≤480px | single-shot entrances only, no stagger chains, no story effects, no 3D |
| `std`  | other touch / narrow-screen devices                                 | full primitives, no cursor-reactive effects                            |
| `high` | fine pointer, ≥1024px viewport, no constrained signals              | everything, including magnetic pull, spotlights and story surfaces     |

Reduced motion is an **off-switch**, never a fade: the surface renders its final state. The CSS
kill switch in `globals.css` stays as the last line, `motionOK()` remains the synchronous gate
for code that cannot wait for a hook, and `MotionConfig reducedMotion="user"` stays in
`Providers`.

## 4. Every animated surface

| Surface (id)              | Where                                 | Archetype     | Mobile / `low`                 | `off`            |
| ------------------------- | ------------------------------------- | ------------- | ------------------------------ | ---------------- |
| `shell.route`             | `app/template.tsx`                    | entrance      | same, 8px travel               | instant, no fade |
| `dashboard.today`         | `app/page.tsx`                        | entrance      | same                           | instant          |
| `dashboard.widget-row`    | dashboard widget rows                 | list-stagger  | same, capped                   | instant          |
| `review.card-reveal`      | `/review` answer reveal (signature)   | masked-reveal | fade + 8px instead of the clip | instant          |
| `review.grade-commit`     | `/review` grade buttons (signature)   | press         | same                           | instant          |
| `review.session-complete` | `/review` summary (signature)         | entrance      | no count-up                    | instant          |
| `decks.list`              | `/decks`                              | list-stagger  | same                           | instant          |
| `notes.reader`            | notes/reading prose                   | static        | static                         | static           |
| `settings.form`           | settings screens                      | static        | static                         | static           |
| `databases.table`         | database grids                        | static        | static                         | static           |
| `exam.in-progress`        | exam/practice while a timer runs      | static        | static                         | static           |
| `nav.sidebar`             | `components/nav/BranchedNav.tsx`      | press         | same                           | instant          |
| `nav.sheet`               | phone "All sections" sheet            | press         | same                           | instant          |
| `story.hero`              | hero / narrative section (future use) | scrub-story   | off below `high`               | off              |

Batch 1 registers the surfaces and ships the primitives; batches 2–6 in the blueprint wire the
existing call sites to them.

## 5. Story surfaces (the brief's scrollytelling)

`@/motion/story` exports `SmoothScroll` (Lenis), `ScrollScrub` (ScrollTrigger, `scrub: 1.2`)
and `KineticLines` (SplitText, Latin-only). All three:

- render the final composed state under reduced motion, e-ink, or below the `high` tier — no
  scrub, no Lenis, no split;
- never trap the scroll or eat the wheel: native scroll position stays the source of truth;
- kill every trigger on unmount (`useGSAP` context revert, `lenis.destroy()`,
  `gsap.ticker.lagSmoothing` restored);
- animate `transform`, `opacity` and `clip-path` only, and reserve final layout boxes (CLS 0);
- **never split Arabic**: `canSplitText()` refuses RTL documents and Arabic codepoints, and
  falls back to a clip-path mask so the script is never cut apart.

Dense text, long reading blocks, forms, tables and in-progress assessments are never animated
by a story surface, even when they sit inside one.

## 6. The guard

```bash
npm run check:motion            # advisory report, always exits 0
npm run check:motion -- --strict   # the same report, exits 1 on findings
```

It flags four things: a direct `framer-motion`/`gsap`/`@gsap/react`/`lenis` import outside the
system; a static import of `@/motion/story`; a new `transition-all`; and a `.tsx` file this
branch **adds** that never touches `@/motion`. Existing files are baselined
(`scripts/motion-baseline.json`, 102 files), and rule 4 is scoped to files the branch adds, so
the 60+ PRs in flight cannot turn red because of a convention that landed today. `--strict`
is the switch to turn it into a gate once the migration batches are done.

Blocking checks that ship with this PR: `tests/motion-tokens.test.ts` (CSS ↔ token parity, and
registry honesty) and `tests/motion-surface.test.tsx` (SSR renders the final state).

## 7. Verification and merge

- Local gate: `npm run typecheck`, `npm run lint`, `npm run format:check` (AGENTS.md rule 17 —
  no local builds, no local test runs; CI is the arbiter).
- CI on this PR: plan → typecheck/lint/format/commitlint → unit (vitest `--changed`) → build →
  Playwright shards. Bundle delta is read from the build job's route sizes.
- Merge: this branch is additive — a new folder, two tests, one script, one `package.json`
  script, two dependencies in `apps/web/package.json`, two docs. It changes no existing
  surface, so it merges independently of the branched-nav PR and of the feature lanes.
- After merge: batch 2 wires `shell.route` + `dashboard.today` and replaces the
  `ClayIn`/`Stagger` call sites; batch 7 is the `framer-motion` → `motion` import migration.
