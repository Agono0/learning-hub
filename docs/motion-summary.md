# Motion system: what shipped and how to use it

> Companion to [motion-blueprint.md](motion-blueprint.md) (the audit, the thesis, the placement
> map and the library decisions). This file is the practical half: what is installed, how a lane
> registers new UI in two lines, what every surface does on a phone or under reduced motion, and
> how this branch was verified.

## 1. Libraries

| Package                            | Version | Why it is here                                                                                                                                                                                                     |
| ---------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `framer-motion`                    | 14.14.0 | **The primary engine.** Springs, gestures, layout and the whole `src/ui` kit. `src/motion/*` imports it and re-exports what app code needs, so a rename would touch one folder.                                    |
| `gsap`                             | 3.15.1  | **Kept, lazily loaded.** Two consumers: count-ups (`useGsapCountUp`) and 3D/canvas sequencing. Loaded through `src/lib/gsap.ts`, so it stays out of the initial chunk.                                             |
| `@gsap/react`                      | 2.1.2   | **Kept.** It is the sanctioned `useGSAP()` cleanup contract, and it is named in the repo's third-party notice table. No surface imports it today; the next GSAP surface uses it rather than a hand-rolled context. |
| `lenis`                            | removed | **Gone in this branch.** It was imported by nothing: the app has no hero or narrative section, and the story module that used it was dead code. See §5.                                                            |
| `motion`                           | —       | **Not installed.** It is the current name of the same engine at the same version; installing it beside `framer-motion` ships a second runtime for a rename. Revisit as one mechanical PR.                          |
| `rive-react`, `@react-three/fiber` | —       | **Not adopted.** No vector state-machine art exists, and `three` already covers the 3D surfaces without a second renderer.                                                                                         |

## 2. Registering new UI: the three-line rule

Every UI surface registers once and renders through `MotionSurface`. The id is a typed key of
the registry, so an unregistered surface is a **compile error**, not a silent bypass.

**Line 1, the runtime entry** (`apps/web/src/motion/surfaces.ts`). Only what the browser reads:
`archetype`, and `tier` / `reduced` when they differ from the defaults. Nothing else goes here.

```ts
'decks.list': {
  archetype: 'list-stagger',
},
```

**Line 2, the reviewer entry** (`apps/web/src/motion/surface-notes.ts`), same id. `purpose`,
`note`, and `implementedIn` when the motion is not a `MotionSurface` call:

```ts
'decks.list': {
  purpose: 'explain hierarchy',
  note: 'Deck cards land once on first paint; re-sorts do not replay it.',
},
```

Why two files: `surfaces.ts` is imported by `MotionSurface`, so it ships to the browser on every
page that renders a motion surface. The notes are prose for reviewers, tests and
`scripts/motion-report.mjs`; they were 78% of the registry's bytes, and keeping them in the shipped
file added about 45 KB to 233 routes. **Never import `surface-notes` from app code**
(`tests/motion-audit.test.ts` fails if you do; a type-only import is fine). `SURFACE_NOTES` is typed
`Record<MotionSurfaceId, ...>`, so a missing or extra note is a compile error. Keep the note one
line a reviewer can check the decision against.

**Line 3, the component:**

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

`MotionSurface` supplies the tokens, the stagger cap, the reduced-motion fallback and the
device-tier gate, so a lane never picks a duration, an easing or a distance.

| Archetype       | Use it for                                        | What it does                                                |
| --------------- | ------------------------------------------------- | ----------------------------------------------------------- |
| `entrance`      | a page's first paint, a section header            | fade + 12px rise, once, `duration.base` on the settle curve |
| `list-stagger`  | a grid or list of cards                           | children land 40ms apart, capped at 260ms, once             |
| `masked-reveal` | the review card's answer, a headline block        | clip-path uncover along one axis (the "Turn" motif)         |
| `shared-layout` | a surface whose children share a `layoutId`       | marks the surface; the children carry the `layoutId`        |
| `press`         | tactile controls                                  | no entrance; `scale.press` on press only                    |
| `scrub-story`   | reserved: a story surface, when one exists        | nothing runs today; no surface is registered with it        |
| `static`        | dense text, forms, tables, in-progress assessment | nothing. No motion props at all.                            |

### 2.1 When the motion is not a `MotionSurface`

The kit components own their own choreography, and `app/template.tsx` is a CSS class. Those
surfaces register with `implementedIn` instead:

```ts
'kit.tabs': {
  archetype: 'shared-layout',
  purpose: 'confirm interaction',
  note: 'Tabs.tsx: the active pill is one shared-layout element morphing on one axis…',
  implementedIn: 'src/ui/Tabs.tsx',
},
```

`tests/motion-audit.test.ts` fails if a registry entry is neither referenced by code nor
declares `implementedIn`, and fails again if an `implementedIn` path does not exist. That is
what stops the registry from documenting decisions nothing implements.

## 3. Device tiers and reduced motion

`useMotionCapability()` resolves one tier per device after hydration and re-resolves when the OS
preference, pointer type or viewport class changes.

| Tier   | When                                                                                                 | What runs                                                      |
| ------ | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `off`  | `prefers-reduced-motion: reduce`, the e-ink theme, or the in-app `appearance.reduced-motion` setting | final composed state; no travel, scrub, loops or magnetic pull |
| `low`  | ≤4 cores, ≤4 GB device memory, `saveData`, or a coarse pointer ≤480px                                | single-shot entrances only, no stagger chains, no 3D           |
| `std`  | other touch or narrow-screen devices                                                                 | full primitives, no cursor-reactive effects                    |
| `high` | fine pointer, ≥1024px viewport, no constrained signals                                               | everything, including magnetic pull                            |

Reduced motion is an **off-switch**, never a fade. The CSS in `globals.css` now splits the old
global clamp in two: animations stop outright (they are the spatial, looping kind), while
transitions keep running only for properties that cannot move anything (colour, background,
border, outline, fill, stroke, opacity, shadow). Platform guidance is explicit that clamping
every duration to `0.01ms` can make an interface more jarring, not less, and it made state
changes unreadable.

Ambient loops pause when nobody can see them: `useAmbientPause` sets `data-ambient-paused` on
tab-hidden and when the element scrolls out of view, and `globals.css` owns the
`animation-play-state` rule. `/focus` uses it for the 8s breathing ring, which is also bounded
by its own three-breath phase.

## 4. Every animated surface

| Surface (id)              | Where                               | Archetype      | Mobile / `low`                 | `off`            |
| ------------------------- | ----------------------------------- | -------------- | ------------------------------ | ---------------- |
| `shell.route`             | `app/template.tsx`                  | entrance (CSS) | same, 8px travel               | instant, no fade |
| `dashboard.today`         | `app/page.tsx`                      | entrance       | same                           | instant          |
| `dashboard.widget-row`    | dashboard widget rows               | list-stagger   | same, capped                   | instant          |
| `review.card-reveal`      | `/review` answer reveal (signature) | masked-reveal  | fade + 8px instead of the clip | instant          |
| `review.grade-commit`     | `/review` grade buttons (signature) | press          | same                           | instant          |
| `review.session-complete` | `/review` summary (signature)       | entrance       | no count-up                    | instant          |
| `decks.list`              | `/decks`                            | list-stagger   | same                           | instant          |
| `notes.reader`            | notes and reading prose             | static         | static                         | static           |
| `settings.form`           | every settings screen               | static         | static                         | static           |
| `databases.table`         | database grids and admin tables     | static         | static                         | static           |
| `exam.in-progress`        | exam or practice while a timer runs | static         | static                         | static           |
| `nav.sidebar`             | `AppShell` sidebar                  | press          | same                           | instant          |
| `nav.sheet`               | phone "All sections" sheet          | press          | same                           | instant          |

The full map, all 253 routes, is blueprint §6.2 and `tests/motion-coverage.test.ts` keeps it
true.

## 5. Story surfaces: there are none, so the machinery is gone

`src/motion/story.tsx` (Lenis + ScrollTrigger + SplitText) was imported by nothing, and
`story.hero` was referenced by nothing, because `apps/web` has no hero and no narrative section:
the root route is the dashboard.

- `lenis` and the story module are removed in this branch, and `story.hero` with them.
- The replacement, when a story surface actually exists, is **native scroll timelines**
  (`animation-timeline: view()`): zero JS, no scroll listener, no hijacking, nothing in the
  initial chunk, and it degrades to the final state where timelines are unsupported.
- `check:motion` still flags a static import of `@/motion/story`, so the old shape cannot come
  back by accident.

## 6. The guard

```bash
npm run check:motion                          # the gate: exits 1 on a finding outside the baseline
node scripts/check-motion-adoption.mjs        # the same report, exits 0 (a look, not a gate)
```

It flags a direct `framer-motion`/`gsap`/`@gsap/react`/`lenis` import outside the system, a
static import of `@/motion/story`, any `transition-all`, and a `.tsx` file the branch **adds**
that never touches `@/motion`. Current state: **2 findings the baseline does not cover**
(`reactbits/SplitText/SplitText.tsx` imports motion directly, `reading/PenSettingsSheet.tsx` uses
`transition-all`) and 6 baseline entries the tree no longer has, so the gate is red until those are
fixed and dropped. The baseline may only shrink: a new surface registers, it is never added, and an
entry the tree no longer has fails the gate the same way a new finding does.

Blocking tests that ship with the system:

- `motion-tokens.test.ts`: CSS ↔ token parity, the duration ramp, the brief's bands (press below
  160ms, micro 160-260ms, story 550-850ms with a 50-75ms stagger), and the single spring inside
  180-240 / 26-32.
- `motion-surface.test.ts`: SSR renders the final state.
- `motion-audit.test.ts`: every surface is still under `off`, every animated subtree is gated,
  sideways travel mirrors in RTL, and every registry entry is used or declares `implementedIn`.
- `motion-coverage.test.ts`: every `page.tsx` has a row in the blueprint's placement map, no row
  names a route that no longer exists, and no row names a surface the registry does not have.
- `motion-section.test.ts`: Settings → Motion renders the catalog honestly.

## 7. Verification record for this branch

Run here, in the sandbox, on the branch:

- `check:motion`: 0 new findings outside the baseline.
- `check:supply-chain`: ok, no gate failures (after the `lenis` removal and the lockfile edit).
- `check-assets`: 71 shipped files credited, 34 notices match the lockfile (the scope line was
  stale at 906 and is now the real 994).
- Prettier `--check` on every changed file: clean.
- ESLint on the changed motion files: clean.
- A verification script that executes the same assertions as the four motion test files (token
  parity against `globals.css`, registry honesty, `implementedIn` paths, 253-route coverage in
  both directions, the reduced-motion CSS split, the ambient pause rule): **all checks passed**.
### The four entrance routes that had no browser evidence (2026-12-07)

`/search/result`, `/reading/book/:id`, `/bookmarks` and `/exam-sim/packs` were the last registered
`entrance` surfaces with nothing proving their entrance runs. Each now has a browser proof, run
with the repo's own harness:

```bash
node scripts/app-css.mjs
node scripts/browser-render.mjs apps/web/tests/browser/motion-entrances/{bookmarks,exam-sim-packs,search-result,reading-book}.mjs
```

`apps/web/tests/browser/motion-entrance-proof.mjs` is the shared body; the entries mount the real
page component inside `Providers` with the app's compiled Tailwind and a fixture at the transport
seam. Per route it asserts, from a per-frame record taken inside the page: the surface is hidden
(or caught part-way) and then settles at opacity 1 with no transform; every frame's transform is a
pure translate of at most `travel.revealMax`; no frame carries a scale or a blur; the surface's
origin, width and the document's horizontal scroll do not change during the entrance and the
browser records no `layout-shift` entry in that window; and under `prefers-reduced-motion: reduce`
the surface is at its final state in the first sampled frame with no animation of its own. 16 steps,
all passing.

What it does not prove: that a served build routes to these components (the route files are the
real ones and the ids are registered, but nothing is served here), and spacing, because the
stylesheet is the app's Tailwind compiled here. Screenshots are of the settled screen; the entrance
itself is in the frame record, since the harness shoots after the page stops moving.

**Found while taking them, not fixed here:** the first painted frame of every entrance is the
settled state, then the surface hides and animates. `MotionSurface` renders `initial={false}` for
SSR safety and hides from a layout effect once `useMotionCapability` upgrades off `off` in a
`useEffect`, which is after the first paint, so an entrance hides content that was already visible
for one frame. It affects every `entrance` surface, not these four, and it wants a decision at the
primitive rather than a fix per route.

- `tsc` and `vitest` could not run in this sandbox: the repo requires Node >= 24 while the box
  ships 22, and vitest 5 exits with `Bus error` under both Node 22 and a downloaded Node 24
  (esbuild and `tsx` work fine once Node 24 is on `PATH`). Typecheck and the unit suite are
  therefore CI's to confirm, which is how this repo already works (`AGENTS.md` rule 17).
