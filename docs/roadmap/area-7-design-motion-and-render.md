**Area 7 of 8 — design, motion and render verification.** Ids here match the index in the issue body; the full text of each task is below, and this is where a PR body copies from.

## Section E: everything a person sees that is not yet right (UI, motion, render verification)

This section covers the visual surface of `apps/web`: the dark-token debt, the motion registry, the
light and e-ink themes, the render harness, and the pages nobody has ever looked at in a browser.
It holds three kinds of task, labelled on each one:

- **[broken]** something exists and is wrong.
- **[missing]** a rule, gate or screen that does not exist at all.
- **[unseen]** a screen or state that exists and has never been rendered, so nobody knows.

Every file path, line number and count below was read on `main` at `8a3e1184124f0d9386c1dba8570e84d2a3438b0d`
(the merge of #2066). Re-read them before starting: the numbers are a ratchet, not a fixture.

### The numbers this section is built on

| Measurement | Now | Where it comes from |
| --- | --- | --- |
| Unprefixed dark-palette token uses | **204** in **69** files | `apps/web/tests/design-laws-dark-token-baseline.json` (sum of the rows) |
| Registered motion surfaces | **266** (240 referenced, **26** with no render site) | `node scripts/motion-report.mjs --json` |
| Routes (`page.tsx` files) | **258** | `find apps/web/app -name page.tsx` |
| Routes the screenshot sweep shoots | **18** (+ a deliberate 404) | `scripts/ux-shots.mjs` `ROUTES` |
| Routes never shot by the sweep | **240** | 258 − 18 |
| Playwright specs that capture screenshots | **36** of 157 in `apps/web/tests/ui` | `ls *shots*.spec.ts` |
| Shot specs that use a 360-wide viewport | **0** (they use 1280, 390, 900, 420) | `grep width:` across the 36 |
| Render-harness runners that shoot 360 | **10** of 20 | `apps/web/render-preview/shoot-*.cjs` |
| Infinite CSS animations | **3**, none of them at the 18 s the token asks for | `globals.css:769,1682,1701` |
| `core/motion/*` rule modules with a production reader | **0** of 7 | `grep` for the imports outside `packages/core/tests` |
| CI jobs that open a browser on a page and keep the picture | **0** | `.github/workflows/ci.yml` jobs: `static`, `unit`, `dom`, `build`, `ui`, `ui-dev-share`, `prod-checks`, `native-bundle` |

### How the three kinds break down

- **Dark tokens, 9 tasks (DT-1 to DT-9):** all 69 files, 204 sites, one task per cluster, each with
  its files, counts and (for the large ones) line numbers.
- **Motion, 4 tasks (MO-1 to MO-4):** the registry's honesty about its 26 unused ids, the six ids
  that claim a render site they do not have, the two motion numbers nothing enforces, and the seven
  `core/motion/*` rule modules with no reader.
- **Render, 10 tasks (RV-1 to RV-10):** the sweep itself, the states it cannot reach, seven
  looking-passes that cover all 240 unseen routes, one shared runner for the component harness, and a
  CI job that keeps the pictures.

Ordering: DT-1 to DT-9 are independent of each other and of everything else; MO-2 depends on MO-1;
RV-1 depends on nothing and unlocks RV-2 to RV-8; RV-9 depends on RV-1; RV-10 is independent. Nothing
in this section blocks another lane, and nothing in it needs a database migration.

---

### DT-1 to DT-9: the dark-token debt, by file [broken]

**The rule.** `docs/ui-design-signature.md` §3.3 (lines 98 to 118) says hardcoded dark hexes are
banned and the way to paint a surface is `dark:bg-(--hub-panel)` and friends. The reason is the
palette: `apps/web/src/ui/theme/palettes.json` defines the seven palettes, and every one of them is
**dark ink** (`calm --hub-bg: #0c0d1b`, `atelier --hub-panel: #141530`, and so on). The semantic
tokens that have both modes (`--hub-surface`, `--text-*`, `--glass-bg`, `--aura-*`) are declared
twice in `globals.css`: light at `:root` (lines 456 to 466, `--hub-surface: var(--n-100)`) and dark
under `.dark` (line 424 onwards). The six raw palette tokens have no light value **by design**, so
an unprefixed `bg-[var(--hub-panel)]` paints navy on a white page. That is the whole bug.

**What a person sees.** Light mode is real and it is the app's default at `:root`
(`globals.css:483`: `body { @apply bg-neutral-50 text-neutral-900 … dark:bg-(--hub-bg) }`). In light
mode every one of the 204 sites is a dark box on a white page: the Scenario field and the three
assumption cards on model inquiry, the whole Complex Problem Solving studio and its HUD, the
template renderer's cards, the planner's day banners. It is not a subtle contrast miss; it is a
navy panel on cream.

**The gate that already exists.** `apps/web/tests/design-laws.test.ts`, `describe('design laws: a
dark-only token carries dark:')`, reads the baseline JSON and fails in both directions:

- a file with more unprefixed tokens than its row fails (`grew`), and
- a file with **fewer** than its row fails with `prune the row` (`stale`).

So every task below has to delete its own rows from
`apps/web/tests/design-laws-dark-token-baseline.json` in the same PR. That is not optional and it is
the same rule the barrel lane broke in #2061 and repaired in #2066. A baseline row left behind is a
red gate.

**The pattern to apply**, both forms the matcher accepts:

```tsx
// house pattern, already used at app/page.tsx:403
className="rounded-md border border-neutral-200 bg-white p-1.5 dark:border-(--hub-border) dark:bg-(--hub-panel)"
// Tailwind v4 shorthand, same thing
className="border-neutral-200 dark:border-(--hub-border)"
```

Light-side utilities are the neutral ramp the app already mixes from the palette tint:
`border-neutral-200`, `bg-white`, `bg-neutral-50`, `bg-neutral-100`, `hover:bg-neutral-100`,
`text-neutral-900`. For a **hover** on a dark token the light half is a ramp step, not a white:
`hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)`.

**What done looks like for every DT task:** the file carries no unprefixed dark token, its rows are
gone from the baseline JSON, and `npm run test:dom -- tests/design-laws.test.ts` is green with the
`stale` assertion proving the rows were pruned rather than raised. Total across DT-1 to DT-9: the
baseline file is empty and the whole `describe` block's first case passes with an empty object.

**How to verify the pixels, for every DT task:** the site has to be looked at in light mode, at 360
and 1280, and the light mode has to be set the way the app sets it: `localStorage.setItem('lh-theme',
'light')` before load (`app/layout.tsx:103` `THEME_INIT_SCRIPT` toggles `.dark` off), not a
`colorScheme` browser context, which changes nothing (see `docs/render-verification.md`, "Dark is a
class, not a media query"). Take the shot with the sweep from RV-1, or with
`apps/web/render-preview` if the component is not on a route. A dark-mode shot of the same screen
must be byte-comparable to before, because `dark:` only adds a variant.

**The file map.** Every one of the 69 files is owned by exactly one task. Counts are the baseline
rows.

| Task | Files | Sites |
| --- | --- | --- |
| DT-1 | `src/components/ComplexProblemSolvingStudio.tsx` | 25 |
| DT-2 | `src/components/template-runtime/TemplateRender.tsx` | 19 |
| DT-3 | `src/ui/ComplexProblemSolvingHUD.tsx`, `src/ui/ModelInquiryHUD.tsx`, `src/ui/SleepConsolidationHUD.tsx` | 13 + 13 + 1 = 27 |
| DT-4 | `src/components/template-studio/TemplateEditor.tsx`, `StyleSection.tsx`, `InstalledPanel.tsx`, `ReleasePanel.tsx` | 8 + 5 + 1 + 1 = 15 |
| DT-5 | `src/components/dashboard/layout/LayoutSwitcher.tsx`, `src/components/dashboard/NextUpCard.tsx`, `src/components/planner/CloseDaySheet.tsx`, `DayBanners.tsx`, `DayBlockList.tsx`, `ExamWindowCard.tsx`, `NightGuardSheet.tsx` | 6 + 3 + 1 + 3 + 2 + 1 + 1 = 17 |
| DT-6 | 18 `app/*/page.tsx` files, listed in DT-6 | 47 |
| DT-7 | 6 `app/*/page.tsx` files, listed in DT-7 | 16 |
| DT-8 | 11 files under `src/components/reading/**`, listed in DT-8 | 17 |
| DT-9 | 18 single-use files, listed in DT-9 | 21 |
| **Total** | **69 files** | **204** |

---

#### DT-1: The Complex Problem Solving studio paints light in light mode [broken]

- **Why:** 25 sites in one file, the largest single block of the debt. `docs/ui-design-signature.md`
  §3.3. A learner opening the studio in light mode gets a navy working surface with dark inputs
  inside a cream page.
- **What to change:** `apps/web/src/components/ComplexProblemSolvingStudio.tsx`. Verified sites
  begin at lines 148 (`border-[var(--hub-border)]`), 158 (three in one className:
  `border-[var(--hub-border)]`, `bg-[var(--hub-panel)]`, `hover:bg-[var(--hub-sunken)]`), 211
  (`border-[var(--hub-border)]`), 222 (`bg-[var(--hub-sunken)]`), and continue to the end of the
  file. Note line 158 is a conditional className string, so both branches need the light half.
- **Done when:** the file has zero unprefixed dark tokens; its row (`25`) is deleted from
  `design-laws-dark-token-baseline.json`; the studio in light mode has white/cream cards with a
  `neutral-200` hairline and its dark-mode appearance is unchanged.
- **Verify:** `npm run test:dom -- tests/design-laws.test.ts` green with the row gone; a light 1280
  and a light 360 shot of the studio with a card loaded, plus the dark 1280 shot for comparison.
- **Depends on:** nothing.
- **Size:** one PR, mechanical but long; ~1.5 hours of reading plus the gate.

#### DT-2: The template renderer stops painting dark cards on light pages [broken]

- **Why:** 19 sites. `TemplateRender` is what a marketplace template and a published page render
  through, so this one file decides whether every user-authored template looks broken in light mode.
- **What to change:** `apps/web/src/components/template-runtime/TemplateRender.tsx`. Sites verified
  at lines 114, 160, 172, 176, 192, 217 and onward, all in the shorthand form `border-(--hub-border)`
  and friends. Because these are template-driven class strings, check whether the class name arrives
  from a template's own style block (in which case the fix belongs in the block's default style, not
  in the renderer): the file is the renderer, the values come from `core/template-runtime`.
- **Done when:** zero unprefixed tokens in the file; row (`19`) deleted; a rendered template in light
  mode shows light cards.
- **Verify:** design-laws green; light and dark shots of `/templates/learn` and one installed
  template at 1280 and 360.
- **Depends on:** nothing.
- **Size:** one PR.

#### DT-3: The three HUDs answer to the theme [broken]

- **Why:** 27 sites across `ComplexProblemSolvingHUD` (13), `ModelInquiryHUD` (13) and
  `SleepConsolidationHUD` (1). HUDs are the fixed overlays a learner works inside for a whole
  session, so a dark HUD on a light page is the most visible version of this bug.
- **What to change:** `apps/web/src/ui/ComplexProblemSolvingHUD.tsx` (verified sites at 85, 112, 125
  and onward: `bg-[var(--hub-sunken)]` and `border-[var(--hub-border)]` pairs),
  `apps/web/src/ui/ModelInquiryHUD.tsx` (96, 109, 123, 136 and onward), and
  `apps/web/src/ui/SleepConsolidationHUD.tsx` (one site). The two big HUDs share a shape (a sunken
  shell with panel cards inside); fix them in the same pass so the pair stays identical.
- **Done when:** zero unprefixed tokens in all three; the three rows (`13`, `13`, `1`) are deleted.
- **Verify:** design-laws green; light 1280 shot of model inquiry with the Scenario field filled and
  the three assumption cards visible (that is the screen named in the law's own header as the one
  that shipped broken), plus a light 360 shot.
- **Depends on:** nothing.
- **Size:** one PR.

#### DT-4: The template studio's four panels paint light [broken]

- **Why:** 15 sites across the template editor and its side panels. The studio is where a template is
  authored, so a dark-on-light editor is the screen a creator sees while writing the thing other
  people install.
- **What to change:** `apps/web/src/components/template-studio/TemplateEditor.tsx` (verified at 268,
  769, 836, 862, 877, 981 and onward, all `border-(--hub-border)`),
  `src/components/template-studio/StyleSection.tsx` (78, 273, 323, 338, 394),
  `InstalledPanel.tsx` (1 site), `ReleasePanel.tsx` (1 site).
- **Done when:** zero unprefixed tokens in the four files; rows `8`, `5`, `1`, `1` deleted.
- **Verify:** design-laws green; light 1280 and light 360 shots of `/templates` (editor) and the
  installed list; dark shots unchanged.
- **Depends on:** nothing. Land it after DT-2 if both are in flight, because the studio previews
  through the renderer and one screenshot then covers both.
- **Size:** one PR.

#### DT-5: The dashboard shell and the planner paint light [broken]

- **Why:** 17 sites across the dashboard's layout switcher and next-up card and the planner's five
  sheets and banners. `/` and `/planner` are the two screens the user sees most; the planner's day
  banners are the surfaces a learner reads all day.
- **What to change:** `src/components/dashboard/layout/LayoutSwitcher.tsx` (verified at 172, 196,
  228, 298, 310, 330, all `hover:bg-(--hub-panel-2)`; the light half is `hover:bg-neutral-100`),
  `src/components/dashboard/NextUpCard.tsx` (3), `src/components/planner/CloseDaySheet.tsx` (1),
  `DayBanners.tsx` (3), `DayBlockList.tsx` (2), `ExamWindowCard.tsx` (1), `NightGuardSheet.tsx` (1).
- **Done when:** zero unprefixed tokens in the seven files; the seven rows deleted.
- **Verify:** design-laws green; light 1280 and light 360 shots of `/` and `/planner` with at least
  one block, one banner and the exam window visible; dark shots unchanged.
- **Depends on:** nothing. The planner sheet contents also appear in the focus lane's work; if that
  lane edits the same files, coordinate rather than both touching them.
- **Size:** one PR.

#### DT-6: The learning-method routes paint light (18 pages, 47 sites) [broken]

- **Why:** 47 sites across 18 route files. These are the method screens (analogy, deliberate
  practice, equilibrium, flexibility, interactivity, motivation, scaffolding, skills, workload,
  weekly, online, mindmap, graph, games, decks, templates/learn, voice-tutor, world). Every one of
  them is a page a learner lands on from the menu, and none of them has ever been shot in light mode
  (see RV-1 and RV-8), which is why the debt survived.
- **What to change:** `apps/web/app/analogy/page.tsx` (3), `deliberate` (3), `equilibrium` (3),
  `flexibility` (3), `interactivity` (3), `motivation` (2), `scaffolding` (3), `skills` (1),
  `workload` (1), `weekly` (1), `online` (5), `mindmap` (6, verified at 273, 303, 316, 399, 435, 545,
  all `bg-(--hub-panel-2)`), `graph` (4), `games` (3), `decks` (2), `templates/learn` (2),
  `voice-tutor` (1), `world` (1).
- **Done when:** zero unprefixed tokens in all 18; 18 rows deleted from the baseline.
- **Verify:** design-laws green; a light 1280 and light 360 shot of each of the 18 routes (these
  shots are also RV-8's deliverable, so take them once and use them for both).
- **Depends on:** nothing for the code; RV-1 for the shots if you want them in one sweep.
- **Size:** one PR for the code, one for the shots if the PR gets large.

#### DT-7: The focus, reading, analytics and settings pages paint light (6 pages, 16 sites) [broken]

- **Why:** 16 sites. `/focus` (6) and `/reading` (5) are two of the four routes the sweep already
  shoots in light mode, so this is the only block of the debt a light screenshot has ever covered and
  it still shipped; that is worth saying in the PR, because it means a light shot alone does not
  catch it. The two settings sections (1 each) are the only settings files in the debt.
- **What to change:** `app/focus/page.tsx` (verified at 1139 `to-(--hub-panel)`, 1157, 1177, 1278,
  1316, 1376, all `bg-(--hub-panel-2)` except the gradient stop), `app/reading/page.tsx` (5),
  `app/analytics/page.tsx` (2), `app/courses/authoring/outlines/page.tsx` (1),
  `app/settings/sections/CachedReadsSection.tsx` (1),
  `app/settings/sections/PerformanceSection.tsx` (1).
- **Done when:** zero unprefixed tokens in the six; six rows deleted.
- **Verify:** design-laws green; light 1280 and light 360 shots of `/focus` and `/reading` and a
  light 1280 shot of `/settings/performance` and `/settings/storage`; the existing dark sweep shots
  of `/focus` and `/reading` compared side by side.
- **Depends on:** nothing. `/focus` is the focus lane's screen; if that lane is editing
  `app/focus/page.tsx`, hand it this row rather than both touching the file.
- **Size:** one PR.

#### DT-8: The reading panels paint light (11 files, 17 sites) [broken]

- **Why:** 17 sites across the lists, multidoc and studio panels. `/reading/studio` is the largest
  route in the bundle (2419 KB strict, per `check:route-bytes`) and its panels are the surfaces a
  reader uses for an hour at a time.
- **What to change:** `src/components/reading/lists/{ListExportPanel,ListViewsPanel,ListsPanel,NextUpPanel}.tsx`
  (1 each), `src/components/reading/multidoc/{ComparePanel,SplitPanel}.tsx` (1 each),
  `src/components/reading/studio/AnnotationsPanel.tsx` (3), `LayoutPanel.tsx` (1),
  `ReaderDisplayPanel.tsx` (2), `ShelfPanel.tsx` (3), `WordsPanel.tsx` (2).
- **Done when:** zero unprefixed tokens in the 11; 11 rows deleted.
- **Verify:** design-laws green; light 1280 and light 360 shots of `/reading/studio` with the shelf,
  words, annotations and layout panels open (the sweep cannot open a tab: use the state hook from
  RV-2 or the harness), and a light shot of `/reading/lists` and `/reading/split`.
- **Depends on:** RV-2 if the panels are behind tabs and you want one shot per state; otherwise the
  component harness.
- **Size:** one PR.

#### DT-9: The nineteen single-use files paint light (21 sites) [broken]

- **Why:** 21 sites spread over 18 files, one or two each: the tail of the debt. Left alone it never
  gets done, and it is what keeps the ratchet file alive after the big clusters land.
- **What to change:** `src/components/MaxFocusAllowlistEditor.tsx` (2), `MaxFocusExitGate.tsx` (1),
  `MaxFocusPrecheck.tsx` (1), `OutlineProgressView.tsx` (2), `PrivacyNetworkPanel.tsx` (1),
  `ScrollToFirstMatch.tsx` (1), `VaultActivity.tsx` (1), `WorkedExampleStudio.tsx` (1),
  `ambient/BackgroundPicker.tsx` (1), `ambient/ScenePreferencesSheet.tsx` (1),
  `cards/CardScheduleStudio.tsx` (2), `course-authoring/CourseAuthoringStudio.tsx` (1),
  `course-authoring/DanglingFixes.tsx` (1), `course-authoring/DuplicateDismissals.tsx` (1),
  `share/CardReportSheet.tsx` (1), `tasks/RepeatConfigDialog.tsx` (1), `ui/dropdown-menu.tsx` (1),
  `src/ui/CodeBlock.tsx` (1).
- **Done when:** zero unprefixed tokens in the 18; all 18 rows deleted; the baseline JSON is `{}` and
  the design-laws dark-token case passes on an empty baseline.
- **Verify:** design-laws green; one light 1280 shot per component that has a route (max-focus gate on
  `/focus`, background picker and scene preferences on `/scene`, card report sheet on a share, repeat
  dialog on `/tasks`, dropdown menu anywhere), and the code block in light mode on a page with a
  fenced block.
- **Depends on:** DT-1 to DT-8 for the "baseline is empty" ending; the file itself is independent.
- **Size:** one PR.

---

### MO-1 to MO-4: the motion system's honesty [broken / missing]

Context, so nobody re-derives it: the registry is two files. `apps/web/src/motion/surfaces.ts` holds
what the browser reads (`archetype`, and `tier`/`reduced` when they differ from the default) and is
imported by `MotionSurface`, so it ships on every page that renders one. `apps/web/src/motion/surface-notes.ts`
holds the reviewer prose (`purpose`, `note`, `implementedIn`) and is type-only from the barrel, which
is what took 45,761 bytes off 233 routes (`docs/motion-summary.md` §2). `MotionSurface` is
`apps/web/src/motion/MotionSurface.tsx`; the legacy constants are `apps/web/src/lib/motion.tsx`
(`claySpring` 220/30/1, `clayEase` `[0.16, 1, 0.3, 1]`, `staggerDelay` capped at 0.26 s, `motionOK`).

---

#### MO-1: The motion report tells the truth about the 26 ids it calls unrendered [broken]

- **Why:** `node scripts/motion-report.mjs` says **266 registered, 240 rendered, 26 with no render
  site**, and calls that list "the adoption worklist". Every one of the 26 declares `implementedIn`
  in `surface-notes.ts`, and `tests/motion-audit.test.ts:166` accepts an `implementedIn` in place of a
  `MotionSurface` call. The report only counts `<MotionSurface …>` tags and `motionSurfaceSpec('…')`
  lookups (`scripts/motion-report.mjs`, `surfaceTags` + `ID_TOKEN` + `SPEC_LOOKUP`), so it cannot see
  the very field the audit trusts. The consequence: the worklist is wrong in one direction (it names
  26 ids that do render, through CSS or a kit component) and blind in the other (it would not notice
  an `implementedIn` that points at a file which does not render that surface at all). A reader who
  trusts the number cannot tell "this surface has no motion" from "this surface's motion is written
  in a place the script does not parse".
- **What to change:**
  1. `scripts/motion-report.mjs`: read `SURFACE_NOTES` for `implementedIn` (the notes file is already
     parsed there for `purpose`, `notesRe`), and give each row a third state. Print three buckets:
     `rendered` (a `<MotionSurface>` tag or a `motionSurfaceSpec` lookup), `declared` (an
     `implementedIn`, with the path), `unrendered` (neither). Keep `--strict` exiting non-zero on
     `unrendered` only, so it can become a gate later.
  2. `scripts/motion-report.mjs --json`: add `declared` and `unrendered` arrays and keep `unused` as
     the union of the last two for compatibility, or rename it and update its one consumer.
  3. `apps/web/tests/motion-report.test.ts`: the existing cases assert `used = registered - unused`;
     change them to the three-bucket arithmetic and add a planted case, in the file's own style, that
     a made-up id with an `implementedIn` lands in `declared` and one with nothing lands in
     `unrendered`.
  4. `apps/web/tests/motion-audit.test.ts`, the `implementedIn` case at lines 173 to 181: today it
     only checks the path exists (`existsSync`). Add: an `implementedIn` whose surface id is
     `*.page` must name that route's own `app/<route>/page.tsx`; a hook, a lib file or another
     page's file is not a render site for a page surface. That single rule is what MO-2 needs and what
     stops the claim from rotting again.
  5. Re-read the four kit entries whose note says the component has **no motion of its own** and make
     the archetype match the class. Verified today: `src/ui/Sheet.tsx` has no `motion`, `animate-` or
     `transition` at all (matches `kit.sheet` = `static`); `src/components/ui/chip-picker.tsx:105` is
     `transition-colors duration-(--duration-fast)` and nothing else, so `kit.chip-picker`'s
     archetype `press` is wrong and should be `static` (a `press` archetype promises `scale.press`);
     `src/ui/Button.tsx:37` carries `active:scale-[0.97]`, so `kit.button` = `press` is right;
     `src/ui/StatCard.tsx:184` is `transition-[width] duration-500` (see MO-3 for the number).
- **Done when:** the report prints three buckets and its total still adds to 266; the audit fails a
  page-surface `implementedIn` that names a shared hook; the four kit archetypes match what their
  components actually do.
- **Verify:** `node scripts/motion-report.mjs` and `--json` both agree with each other and with
  `tests/motion-report.test.ts`; `npm run test:dom -- tests/motion-audit.test.ts tests/motion-report.test.ts`
  green; plant a bad `implementedIn` locally and watch the audit go red before you take it out.
- **Depends on:** nothing. MO-2 depends on this.
- **Size:** one PR.

#### MO-2: The six ids that claim a render site they do not have [broken]

- **Why:** six page surfaces declare `implementedIn: 'src/lib/useGsapReveal.ts (useGsapReveal)'`:
  `canvas.page`, `games.page`, `ingest.page`, `palace.page`, `palace-3d.page`, `pretest.page`. A hook
  shared by about thirty routes is not a render site for any of them, and `useGsapReveal` is a second
  motion engine (GSAP + ScrollTrigger) doing what `MotionSurface` exists to do. A reader of the
  registry cannot tell which of those pages moves, how far, or under which reduced-motion rule. The
  audit passes this today only because the file exists.
- **What to change:** verified against the pages:
  - `app/ingest/page.tsx` is 35 lines and `app/pretest/page.tsx` is 71: each mounts one container with
    `const pageRef = useGsapReveal()` and one `ref={pageRef}`. Convert both to
    `<MotionSurface id="ingest.page" as="div" …>` / `id="pretest.page"` (both ids are already
    registered with archetype `entrance`), delete the `useGsapReveal` import and call, and drop their
    `implementedIn`. That is the registry's own rule applied: a page's first paint is an `entrance`.
  - `app/canvas/page.tsx` (532 lines, hook at 26 and 79), `app/games/page.tsx` (1125),
    `app/palace/page.tsx` (493), `app/palace-3d/page.tsx` (490) sequence per-child scroll reveals
    over their own tiles. Do not convert these by hand in this task: register **one** shared surface,
    `gsap.reveal` (archetype `entrance`, `reduced: 'instant'`), with
    `implementedIn: 'src/lib/useGsapReveal.ts (useGsapReveal)'` and a note that names the four pages
    and the stagger cap the hook applies (`min(index * 0.04, 0.26)`, gated by `motionOK()`), then
    delete the four page ids.
  - `docs/motion-blueprint.md` §6.2: the rows for `/canvas`, `/games`, `/palace`, `/palace-3d` point
    at `gsap.reveal`. `tests/motion-coverage.test.ts` fails if a row names an id the registry does not
    have, so the row edit is mandatory in the same PR.
- **Done when:** no `*.page` id carries an `implementedIn` that names a shared hook; `gsap.reveal`
  exists once and is referenced by the blueprint's four rows; the registry still passes
  `tests/motion-coverage.test.ts` in both directions (every route has a row, every row has an id).
- **Verify:** the four motion test files plus `check:motion`; a shot of `/ingest` and `/pretest` at
  360 and 1280 before and after the conversion, to prove the entrance is unchanged, and a shot of
  `/palace-3d` scrolled to a tile that used to reveal.
- **Depends on:** MO-1 (the audit rule and the three-bucket report).
- **Size:** one PR for ingest/pretest, one for the `gsap.reveal` registration and the blueprint rows.

#### The 26 ids, and what each one should become

Read this before starting MO-1 or MO-2; it is the decision table the report's output does not give you.

| Id | Archetype | What renders it today | Verdict |
| --- | --- | --- | --- |
| `shell.route` | entrance | `app/template.tsx:11` `<div className="page-enter">`, rule at `globals.css:1003` | **Keep.** Real render site, CSS not JS. `implementedIn` is honest. |
| `review.grade-commit` | press | `app/review/page.tsx:1884` `GRADES.map`, fills at 266 to 271 (`bg-rose-500 hover:bg-rose-400`), haptics imported at 48 to 50 | **Keep, and fix the page:** there is no `active:` class and no transition on those buttons, so the declared press does not exist. Add `transition-transform duration-(--duration-press) active:scale-[0.97]` (or `pressScale`) to the grade buttons. This is a real UI gap, not a registry tidy-up. |
| `review.session-complete` | entrance | `ClayPop` at `app/review/page.tsx:144`, summary at 1489, `.celebrate` at `globals.css:752` | **Keep.** Honest. |
| `notes.reader` | static | `app/notes/page.tsx` exists and is static by decision | **Keep.** A `static` surface needs no call site; the note is the decision. |
| `kit.tabs` | shared-layout | `src/ui/Tabs.tsx:160` `layoutId`, 163 `duration.micro` / `ease.move` | **Keep.** Verified. |
| `kit.sheet` | static | `src/ui/Sheet.tsx`, no motion of its own | **Keep** as documentation; verified no motion. |
| `kit.modal` | entrance | `src/ui/Modal.tsx:122` `.animate-scale-in` | **Keep.** |
| `kit.dialog` | entrance | `src/components/ui/dialog.tsx` | **Keep.** |
| `kit.alert-dialog` | entrance | `src/components/ui/alert-dialog.tsx` | **Keep.** |
| `kit.popover` | entrance | `src/components/ui/popover.tsx` | **Keep.** |
| `kit.dropdown-menu` | entrance | `src/components/ui/dropdown-menu.tsx` (also one dark-token site, DT-9) | **Keep.** |
| `kit.tooltip` | entrance | `src/components/ui/tooltip.tsx` | **Keep.** |
| `kit.accordion` | masked-reveal | `src/components/ui/accordion.tsx` | **Keep.** |
| `kit.chip-picker` | press | `src/components/ui/chip-picker.tsx:105` colour only | **Keep the id, change the archetype to `static`** (no press scale exists). |
| `kit.toast` | entrance | `src/ui/Feedback.tsx` | **Keep.** |
| `kit.button` | press | `src/ui/Button.tsx:37` `active:scale-[0.97]` | **Keep.** Verified. |
| `kit.stat-card` | press | `src/ui/StatCard.tsx:184` width transition, no press | **Keep, archetype `static`**, and fix the 500 ms number (MO-3). |
| `canvas.page` | entrance | `useGsapReveal` in `app/canvas/page.tsx:79` | **Remove the id; the route's row points at `gsap.reveal`** (MO-2). |
| `games.page` | entrance | same hook | **Remove**, as above. |
| `ingest.page` | entrance | same hook, 35-line page | **Keep the id and mount `MotionSurface`** (MO-2). |
| `palace.page` | entrance | same hook | **Remove**, as above. |
| `palace-3d.page` | entrance | same hook | **Remove**, as above. |
| `pretest.page` | entrance | same hook, 71-line page | **Keep the id and mount `MotionSurface`** (MO-2). |
| `arena-3d.page` | static | `app/arena-3d/page.tsx` (1553 lines), no entrance by decision | **Keep.** Its `implementedIn` names its own page, which is what a `static` page surface should do. |
| `tasks.page` | static | `app/tasks/page.tsx` (731 lines), no entrance by decision | **Keep.** |
| `world.page` | static | `app/world/page.tsx` (996 lines), no entrance by decision | **Keep.** |

Net: 26 ids → 23. Four page ids are removed (`canvas.page`, `games.page`, `palace.page`,
`palace-3d.page`), one shared id is added (`gsap.reveal`), two archetypes are corrected
(`kit.chip-picker` and `kit.stat-card` are `static`, not `press`), and one page gets a real fix
(`review.grade-commit` has no press today).

#### MO-3: The motion law has no gate for its own numbers [missing]

- **Why:** the law lives in `docs/motion-blueprint.md` §3 and in `apps/web/src/motion/tokens.ts`
  (`duration.press 120`, `micro 160`, `base 240`, `slow 400`, `ambient.cycleS 18`), and nothing checks
  that a component uses it. Verified today:
  - `src/ui/StatCard.tsx:184` types `duration-500` for a progress fill whose token is `duration.slow`
    (400 ms). Its registry note says "duration.slow", so the note and the code disagree.
  - `globals.css` has exactly three infinite animations and none at the ambient cycle the token asks
    for: `breathe 8s` (769), `glow-pulse 2s` (1682), `shimmer 3s` (1701).
  - `ambient` (`tokens.ts:119`) is referenced by nothing outside `tokens.ts`.
  - `useAmbientPause` and `globals.css:1058` (`[data-ambient][data-ambient-paused='true']`) do the
    pausing correctly; the rule that a loop is slow enough in the first place is what is missing.
  This is blueprint finding F9 and F10, still open, and it is the difference between a motion system
  and a set of suggestions.
- **What to change:** add one gate script and one test, in the shape this repo already uses
  (`scripts/check-*.mjs` plus a `*.test.mjs` in `scripts/`):
  1. `scripts/check-motion-numbers.mjs`: scan `apps/web/app/**/*.css` and `apps/web/src/**/*.{ts,tsx}`
     for (a) a `duration-<n>` Tailwind class or a `duration: <n>` literal inside a `motion`/`transition`
     object whose value is not one of the token numbers, and (b) an `animation: … infinite` whose
     duration is below `ambient.cycleS` unless the class is on a documented exception list. Every
     exemption row carries file, class, reason and the condition that removes it, and the gate fails
     when a row stops matching (the `CONFIRM_EXEMPTIONS` pattern in `apps/web/tests/design-laws.test.ts`).
     The three CSS loops are the initial exception set, each with its reason: `breathe` is the focus
     ring and is pausable (`useAmbientPause`), `glow-pulse` is a status dot, `shimmer` is a skeleton.
  2. Fix `src/ui/StatCard.tsx:184` to `duration-(--duration-slow)` in the same PR, so the exception
     list starts with only the loops.
  3. `scripts/check-motion-numbers.test.mjs`: a planted `duration-450`, a planted `animation: 2s
     infinite`, and the assertion that an exception row which matches nothing fails.
  4. Wire it into `package.json` `check:members` (after `check:copy-literals`, next to the other
     `scripts/check-*` entries) so it runs in CI's `static` job with the rest.
- **Done when:** the gate is red on a planted violation and green on `main`; `StatCard` uses the token;
  the three loops are documented exceptions with reasons rather than silent debt.
- **Verify:** the new test file, plus `npm run check:members`; no shot is needed, but take a 360 shot of
  the stat card's progress fill to prove the 400 ms change is invisible.
- **Depends on:** nothing.
- **Size:** one PR.

#### MO-4: Seven motion rule modules have no reader at all [missing]

- **Why:** `packages/core/src/motion/{budget,claims,cues,degradation,reduced-motion,shared-display,transitions}.ts`
  are seven tested rule modules with **no production importer** (verified by `grep` across `apps` and
  `packages`, excluding `packages/core/tests`). They are not decoration: `cues.ts` says every
  meaningful motion is paired with a cue that is not motion; `shared-display.ts` says a display other
  people can see keeps the calmest motion the scene allows; `transitions.ts` says a scene change is a
  600 ms crossfade and never a slide or a strobe; `degradation.ts` says motion degrades before the
  session does. The app meanwhile implements its own tier logic in `apps/web/src/motion/capability.ts`
  (`readMotionCapability`, `off/low/std/high`) and its own reduced-motion fallback in
  `platform-accessibility`. So the rule and the behaviour are two things, and only one of them is
  real. `docs/wiring-backlog.md` lists all seven as "as group note", which is the backlog's way of
  saying no reader was found.
- **What to change:** decide per module, and write the decision in the PR body:
  - `cues.ts` → **wire it**: add a required `cue` to the registry note type in
    `apps/web/src/motion/surface-notes.ts` for every non-`static` archetype, and fail
    `tests/motion-audit.test.ts` when a moving surface has no cue. That is a gate that makes the rule
    true instead of a document nobody reads.
  - `degradation.ts` and `budget.ts` → **wire or delete**: compare their thresholds with
    `capability.ts` and `core/ambient/budget.ts` (which `SceneQualityNotice` already reads). If they
    disagree, one of them is wrong and the live one wins; delete the dead copy and say so.
  - `shared-display.ts` and `transitions.ts` → **wire to the scene screen** (`app/scene`,
    `SceneScreen.tsx`) if the scene has a public/display mode today; if it does not, delete them and
    record the rule in the blueprint so it is not re-invented.
  - `claims.ts` and `reduced-motion.ts` → **delete** if `scripts/check-copy-literals.mjs` and
    `platform-accessibility` already carry the same rules; a second copy of a rule is the debt this
    repo keeps paying twice.
- **Done when:** all seven are either imported by production code or deleted, with the reason in the
  PR; nothing is left in the "tested and uncalled" state.
- **Verify:** `npm run check:callers` shows the seven gone from the unread list (or the deletion
  recorded); the new `cue` gate red on a planted moving surface without a cue.
- **Depends on:** MO-1 for the notes type it extends.
- **Size:** one PR for the `cue` gate, one for the delete/wire decisions.

---

### RV-1 to RV-10: the render harness and the 240 routes nobody has looked at [unseen / missing]

The rule this whole group serves is `docs/render-verification.md`: a page can pass typecheck, lint,
format and every unit test and still be wrong on screen, and "a page handed to a merger without that
line has not been rendered". Nothing in CI enforces it, and the tool that is supposed to make it cheap
covers 18 of 258 routes.

What the sweep does today (`scripts/ux-shots.mjs`): a hand-written `ROUTES` list of 18 routes plus a
deliberate 404; desktop at 1440×900 in dark for all of them; light for four (`LIGHT_PAGES`:
dashboard, review, settings, decks); phone at 390×844 in **dark only**; `waitUntil: 'load'`, 1.8 s
settle, a scroll to the bottom and back, a full-page PNG written to `os.tmpdir()/ux-shots`; no state
hooks, no theme other than dark/light, no reduced motion, no Arabic, no assertion of any kind. Its one
test (`scripts/ux-shots.test.mjs`) checks the route inventory, the localhost guard and the readiness
wait.

---

#### RV-1: One sweep that covers every route, at 360 and 1280, in both themes [missing]

- **Why:** 240 of 258 routes have never been shot. The 18 in the list are the ones somebody thought
  of, and the list is the ceiling: `routeInventoryErrors` fails when a listed route has no page file,
  which protects the list from going stale but cannot grow it. So a new page is never shot, and a page
  nobody listed is never shot. The two widths that matter are 360 (the narrowest Android width the
  app ships to) and 1280 (the desktop the design is drawn at); the sweep uses 390 and 1440, and the
  36 Playwright shot specs use 1280/390/900/420 with no 360 anywhere.
- **What to change:**
  1. `scripts/ux-shots.mjs`: derive the route list from the app tree instead of `ROUTES`. Walk
     `apps/web/app` for `page.tsx` (258 today, `routeInventoryErrors`'s `existsSync` logic is the
     start), and keep `ROUTES` only as an ordered override for the routes that need a name, a fixture
     or a skip. Print the count it derived and the count it shot, so a silent drop is visible.
  2. Widths: `[{w:360,h:800},{w:1280,h:900}]` for every route, and the phone pass becomes a light
     phone pass as well as a dark one. Themes: dark and light for every route (the light pass is what
     would have caught the 204), and keep the `addInitScript` that sets `lh-theme`, which is the way
     the app reads the theme (`app/layout.tsx:103`).
  3. A committed manifest, `docs/render-shots.json` (or `apps/web/tests/render-shots.json`): one row
     per route with the commit sha, the widths shot, the themes, and `verdict: 'rendered' | 'not
     rendered'`. The PNGs stay out of the repo (they are gitignored today, `.gitignore:123-125`); the
     manifest is the record, and RV-9 reads it.
  4. `scripts/ux-shots.test.mjs`: assert the derived list is not smaller than the number of
     `page.tsx` files, that every route appears once, and that a planted extra `page.tsx` in a temp
     tree shows up in the list. That is the test that keeps this from regressing to a hand list.
- **Done when:** one command shoots all 258 routes at two widths in two themes and writes the
  manifest; the run prints `258 routes, 1032 shots`; a page added tomorrow is in the next run without
  anyone editing a list.
- **Verify:** run it against a dev server and open at least 12 of the shots (a person must read the
  pixels, per `docs/render-verification.md`); the new test file; and a second run proving the manifest
  updates its commit sha.
- **Depends on:** nothing. Everything else in RV depends on it.
- **Size:** one PR for the sweep and the manifest; expect the first full run to take a while (258
  routes × 4 = 1032 full-page PNGs), so give it a timeout and a `--only` filter.

#### RV-2: The states the sweep cannot reach: tabs, empty, error, e-ink, reduced motion, Arabic, dynamic routes [missing]

- **Why:** the sweep loads a route and shoots it. That leaves out every state that needs a click or a
  fixture, and those are where the bugs are:
  - **Behind a tab.** `/reading/studio`'s shelf, words, annotations and layout panels, the settings
    sections, the diagnostics panels: none of them are visible on load. The sweep cannot click, so
    these need a temporary initial state (`?panel=shelf`) or a harness entry, and the shot's name must
    say which state it is, so nobody reads it as the default screen.
  - **Empty and refused.** An empty list, a refused write, a page with no data: the states where copy
    and layout break first.
  - **e-ink.** A third theme (`html.theme-e-ink`, 16 rules in `globals.css`, handled in
    `THEME_INIT_SCRIPT`) that **no shot anywhere has ever taken**. It is a real user setting.
  - **Reduced motion.** `prefers-reduced-motion: reduce` is the state that must show the final
    composed layout with no travel; nothing in the sweep or the 36 shot specs sets it.
  - **Arabic.** `docs/render-verification.md` requires every shipped language including RTL, and it
    documents the trap: the locale is JSON in `localStorage`, so it is `JSON.stringify('ar')`, and the
    Arabic catalog must be registered or the page renders English with RTL layout and looks like a
    translation bug.
  - **Dynamic routes.** Eight of the 258 cannot be shot without a fixture:
    `/p/[token]`, `/s/[publicId]/[[...path]]`, `/share/[token]`, `/invite/[token]`,
    `/courses/shared/[token]`, `/reading/[id]`, `/reading/book/[id]`, `/community/raid/[id]`.
- **What to change:** extend `scripts/ux-shots.mjs` with a `STATES` table per route (a query string, a
  `localStorage` payload, a media-feature flag) and a `FIXTURES` map for the eight dynamic routes,
  seeded through the same `addInitScript` path the theme already uses. Set reduced motion with
  `browser.newContext({ reducedMotion: 'reduce' })` (Playwright supports it) and e-ink with
  `document.documentElement.classList.add('theme-e-ink')`. Arabic with
  `localStorage.setItem('language.locale', JSON.stringify('ar'))` plus the catalog registration the
  doc names (`registerCatalog('ar', arabicCatalog)`), and shoot `dir=rtl` on the same routes.
  File names must carry the state: `light-settings-360-ar.png`, not `settings.png`.
- **Done when:** one route's worth of each state exists end to end (a tab state, an empty state, e-ink,
  reduced motion, Arabic, one dynamic route with a fixture), each shot named for its state, and the
  manifest records which states each route was shot in.
- **Verify:** open the shots; compare the e-ink shot against the light shot (they must differ), the
  Arabic shot against English (the layout must mirror and the text must be Arabic, not English), and
  the reduced-motion shot against the default (the same final layout, no mid-animation frame).
- **Depends on:** RV-1.
- **Size:** two PRs: the mechanism, then the first pass of states over the ten routes that matter most.

#### RV-3: The settings cluster, 30 routes, shot and judged at 360 and 1280 in both themes [unseen]

- **Why:** 30 of the 30 `/settings/*` routes have never been shot. Settings is where the theme switch,
  the motion sensitivity switch, the palette picker and the storage controls live, so it is both the
  most-changed area and the place a user goes when something looks wrong.
- **What to change:** shoot and read every one of these, in dark and light, at 360 and 1280, and write
  a verdict line for each in the PR body (rendered / what it looked like / what was found):
  `/settings/about`, `/settings/account`, `/settings/admin`, `/settings/billing`, `/settings/browser`,
  `/settings/capture`, `/settings/compliance`, `/settings/deletions`, `/settings/developer`,
  `/settings/device`, `/settings/devices`, `/settings/direction`, `/settings/log-redaction`,
  `/settings/performance`, `/settings/platform-failures`, `/settings/platform-intake`,
  `/settings/platform-runtime`, `/settings/policy`, `/settings/privacy`, `/settings/residency`,
  `/settings/security`, `/settings/shortcuts`, `/settings/storage`, `/settings/sub-processors`,
  `/settings/support`, `/settings/telemetry`, `/settings/updates`, `/settings/vault-erasure`,
  `/settings/vault-metadata`, `/settings/windows`.
- **Done when:** 30 verdict lines, and every defect found is either fixed in the same PR or filed as
  its own task with the shot attached.
- **Verify:** the shots themselves, at both widths and both themes; the specific checks in
  `docs/render-verification.md` (raw i18n keys, `dir="auto"` on user content in RTL, contrast in dark,
  `scrollWidth` vs `clientWidth` at 360, a page with no container of its own).
- **Depends on:** RV-1 (and RV-2 for the sections behind a tab: `/settings` itself renders sections
  through tabs, so the 30 sub-routes are the way around it).
- **Size:** one PR, and it is mostly looking. Expect to find work; file it, do not fix everything here.

#### RV-4: The courses and reading clusters, 44 routes [unseen]

- **Why:** 44 unseen routes over the two areas with the most user content. `/reading/studio` is the
  largest route in the bundle and `/courses/course` is the screen a course is read on.
- **What to change:** shoot and judge, dark and light, 360 and 1280:
  - courses (23): `/course-authoring`, `/course-authoring/hand-marks`, `/courses/assignments`,
    `/courses/authoring/import`, `/courses/authoring/outlines`, `/courses/bank`, `/courses/banks`,
    `/courses/catalogue`, `/courses/certificate`, `/courses/certificates`, `/courses/course`,
    `/courses/course/progress`, `/courses/course/syllabus`, `/courses/dependencies`, `/courses/exam`,
    `/courses/gradebook`, `/courses/lesson`, `/courses/moderation`, `/courses/new`, `/courses/preview`,
    `/templates`, `/templates/learn` (and `/courses/shared/[token]` with a fixture).
  - reading (21): `/bookmarks`, `/collections`, `/exports`, `/notes/graph`, `/notes/graph/history`,
    `/notes/paths`, `/notes/transfer`, `/reading`, `/reading/highlights`, `/reading/lists`,
    `/reading/split`, `/reading/studio`, `/reading/tools`, `/resurface`, `/review-ahead`, `/search`,
    `/search/result`, `/sources`, `/tags` (and `/reading/[id]`, `/reading/book/[id]` with fixtures).
- **Done when:** 44 verdict lines; `/reading/studio` shot with each of its four panels open (RV-2's tab
  state), because its default view hides them.
- **Verify:** as RV-3.
- **Depends on:** RV-1, RV-2.
- **Size:** two PRs (courses, reading), or one with the verdict table split in two.

#### RV-5: The exam, practice and public-share clusters, 27 routes [unseen]

- **Why:** 27 routes, and they include the ones with the worst failure mode: a timed sitting, a public
  page a stranger sees, and a print layout. A dark box on a light page in a stranger's public page is
  the kind of thing that ends a demo.
- **What to change:** shoot and judge: `/exam-sim`, `/exam-sim/dates`, `/exam-sim/history`,
  `/exam-sim/packs`, `/exam-sim/profiles`, `/exam-sim/sitting`, `/exam-prep`, `/exam-profiles`,
  `/practice`, `/practice-studio`, `/pretest`, `/readiness`, `/triage`, `/verify`, `/study-session`,
  `/study-session/timer`, `/sessions`, `/session-regions`, `/print`, plus the public and share routes
  `/p`, `/p/[token]`, `/s/[publicId]/[[...path]]`, `/share/[token]`, `/invite/[token]`, `/f`, and the
  access pair `/access` and `/permissions`.
- **Done when:** 27 verdict lines; the sitting shot taken mid-timer and at reduced motion (an exam is
  the one place a stray animation costs a user time); `/print` shot as a print layout, not a screen.
- **Verify:** as RV-3, plus the print layout opened as a PDF.
- **Depends on:** RV-1, RV-2 (fixtures for the token routes).
- **Size:** two PRs.

#### RV-6: The system, admin and diagnostics clusters, 41 routes [unseen]

- **Why:** 41 unseen routes that no user story covers, which is exactly why nobody has looked: the
  diagnostics panels, the backup screens, the workspace administration pages, the marketplace, the
  themes harness. They are also the screens a bug report arrives from.
- **What to change:** shoot and judge: `/analytics`, `/automations`, `/backup`, `/backup/legacy-scan`,
  `/backup/safety`, `/billing`, `/design`, `/design/layouts`, `/dev/accessibility-controls`,
  `/dev/accessibility-overlays`, `/diagnostics/data-integrity`, `/diagnostics/duplicates`,
  `/diagnostics/note-card-links`, `/diagnostics/outbound`, `/diagnostics/platform-edges`,
  `/diagnostics/platform-server`, `/diagnostics/verify`, `/file-quarantine`, `/forms`, `/ink`,
  `/leagues`, `/marketplace`, `/nearby`, `/notifications`, `/pages/canvas`, `/pages/designer`,
  `/pages/print`, `/private-vault`, `/shared`, `/shared/detail`, `/shared/join`, `/sites`, `/terms`,
  `/themes/collections`, `/themes/harness`, `/vault-health`, `/workspace-admin`, `/workspace-audit`,
  `/workspace-members`, `/workspace-roles`, `/community/raid/[id]` (with a fixture).
- **Done when:** 41 verdict lines. `/themes/harness` is the interesting one: it exists to show every
  palette, so its shot is the fastest way to see all seven palettes in light mode at once.
- **Verify:** as RV-3. For `/themes/harness`, shoot it once per palette (`localStorage 'lh-palette'`)
  so the light-mode shot of each palette exists somewhere.
- **Depends on:** RV-1.
- **Size:** two PRs.

#### RV-7: The canvas, 3D and world cluster, 18 routes [unseen]

- **Why:** 18 unseen routes, and they are the ones most likely to be visually wrong and least likely
  to have been looked at: `/arena-3d`, `/canvas`, `/constellation`, `/graph`, `/mindmap`, `/palace`,
  `/palace-3d`, `/scene`, `/spatial`, `/representations`, `/knowledge-space`, `/embodied-learning`,
  `/world`, `/world/coins`, `/curriculum`, `/course-path`, `/blueprints`, `/ingest`. Four of these
  render through the GSAP reveal hook (MO-2), so a shot is the only proof the reveal lands on the
  final state.
- **What to change:** shoot and judge each at 360 and 1280, dark and light, plus one shot of a 3D
  route after a scroll (the reveal is scroll-triggered) and one at reduced motion (the hook gates on
  `motionOK()`, so the content must be visible, not hidden).
- **Done when:** 18 verdict lines; the reduced-motion shot of `/palace-3d` and `/canvas` shows content,
  not an empty container.
- **Verify:** as RV-3; the reduced-motion shots are the ones to read twice.
- **Depends on:** RV-1, RV-2.
- **Size:** one PR.

#### RV-8: The learning-method long tail, 80 routes [unseen]

- **Why:** 80 unseen routes: the method screens, the inbox family, the task sub-screens, the idea
  tools. They are the product's content and the least-verified surface. This is the batch where the
  "has never been shot at 360" line in the brief is literally true for every route.
- **What to change:** shoot and judge: `/analogy`, `/anchored`, `/apprenticeship`, `/argumentation`,
  `/audio-commute`, `/capture/share`, `/card-schedule`, `/cards`, `/categorization`, `/causal`,
  `/chunks`, `/cognitive-load`, `/collaborative`, `/comments`, `/complex-problem-solving`,
  `/conceptual-change`, `/consistency`, `/context-variability`, `/contrasting`, `/curiosity`,
  `/databases`, `/debate`, `/deliberate`, `/difficulty`, `/dual-coding`, `/dual-process`,
  `/elaborative-interrogation`, `/epistemic`, `/equilibrium`, `/feedback-studio`, `/feynman`,
  `/flexibility`, `/focus/goals`, `/free-recall`, `/generation`, `/habits`, `/ideas`,
  `/implementation-intentions`, `/inbox`, `/inbox/automation`, `/inbox/digest`, `/inbox/organize`,
  `/inbox/rules`, `/inquiry`, `/interactivity`, `/interference`, `/interleaving`, `/journal`,
  `/model-inquiry`, `/motivation`, `/online`, `/pair`, `/peer-instruction`, `/physiology`,
  `/productive-failure`, `/prototype-exemplar`, `/quotes`, `/reciprocal-teaching`,
  `/retention-planner`, `/retrieval-forgetting`, `/scaffolding`, `/self-explanation`, `/skills`,
  `/sleep-tmr`, `/srl`, `/step-up`, `/successive-relearning`, `/system-dynamics`,
  `/tasks/finish-day`, `/tasks/projects`, `/tasks/projects/detail`, `/tasks/tags`,
  `/tasks/tags/detail`, `/threshold`, `/tutor`, `/voice-tutor`, `/weakness`, `/weekly`, `/workload`,
  `/zpd`.
- **Done when:** 80 verdict lines, grouped by area in the PR body so a reader can scan them; every
  defect either fixed or filed with its shot.
- **Verify:** as RV-3. Because this batch is large, the PR body's table is the deliverable; a
  screenshot without a line is not a render (`docs/render-verification.md`, "Record the result").
- **Depends on:** RV-1. Overlaps DT-6: the 18 method pages in DT-6 are 18 of these 80, so land DT-6
  first and these shots then cover the fixed state.
- **Size:** four PRs of about 20 routes each.

#### RV-9: A render job that runs in CI and keeps the pictures [missing]

- **Why:** there is no job in `.github/workflows/ci.yml` that opens a browser on a page and keeps what
  it saw. The `ui` and `ui-dev-share` jobs run Playwright for behaviour; the 36 `*-shots.spec.ts` files
  write to `/tmp/shots` and die with the runner. `docs/render-verification.md` states the rule ("no gate
  in CI opens a browser on a page, so a page that merges without a render has never been seen by
  anyone") and then relies on a person remembering. The consequence is measurable: 240 of 258 routes,
  and the whole light mode of the 204 files.
- **What to change:**
  1. A `render` job in `ci.yml`, in the same path-aware shape as the others (`scripts/ci-changes.mjs`
     already decides which jobs run; a change under `apps/web/app/**` or `apps/web/src/**` earns this
     one). It runs the sweep from RV-1 against a production build (`next start`, not `next dev`, so
     the `NODE_ENV`-gated readouts do not appear in a shot that is supposed to be the shipped app;
     `docs/render-verification.md` documents that trap) and uploads the PNGs with
     `actions/upload-artifact`, retention 14 days.
  2. A pixel baseline: `expect(page).toHaveScreenshot()` on a fixed set of ten routes (dashboard,
     review, focus, planner, reading, settings, courses, tasks, notes, decks) at 1280 and 360, dark
     and light. Commit the baselines under `apps/web/tests/ui/__screenshots__/` and let Playwright's
     `maxDiffPixelRatio` be the threshold. Ten routes is enough to catch a token regression; 258 would
     make every PR red for a copy change.
  3. The manifest from RV-1 (`docs/render-shots.json`) checked by a small script in the `static` job:
     fail when a route has `verdict: 'not rendered'` and its `page.tsx` changed since the last commit
     that touched the manifest. That is the mechanical version of "a page handed to a merger without
     that line has not been rendered", and it is the only version that survives a busy night.
- **Done when:** a PR that changes a page gets a render artifact and a pixel diff; a PR that changes a
  page without a shot gets a red check with the route named.
- **Verify:** run the job on a branch with a deliberately broken token (`bg-[var(--hub-panel)]` added
  to a page) and watch the pixel diff fail; then on a clean branch and watch it pass.
- **Depends on:** RV-1 (the sweep and the manifest).
- **Size:** two PRs: the job plus artifact, then the baseline and the manifest check. The baseline PR
  is the one that needs care, because a baseline taken from a broken screen locks the bug in.

#### RV-10: One runner for the component harness, and the four entries that never shoot 360 [missing]

- **Why:** `apps/web/render-preview` is the only way to photograph a component that is not a route,
  and it has grown to 16 entries, 20 `shoot-*.cjs` runners and 25 HTML shells, each hand-copied from
  the last. Verified gaps: `shoot-admin.cjs`, `shoot-capacity.cjs`, `shoot-exam-a11y.cjs` and
  `shoot-tax.cjs` set no viewport width at all, so they shoot Playwright's default and not 360;
  `schedule-entry.tsx` and `schedule.html` exist but there is no `shoot-schedule.cjs`, so the one
  screen the RUN.md documents as "shoot it with the same runner shape" has never been shot by its own
  harness. And `RUN.md` is a prose list of esbuild commands, which is how the four runners drifted.
- **What to change:** one `apps/web/render-preview/shoot.mjs` that takes `--entry`, `--out`,
  `--widths 360,1280`, `--themes light,dark`, `--state`, prints the same probes the runners print
  today (sideways scroll, table width, resolved `--hub-bg`/`--hub-panel`, console errors) and exits
  non-zero on a sideways scroll. Port the 20 runners to it, add the missing schedule runner, and
  replace `RUN.md`'s per-entry esbuild blocks with one `build.mjs` invocation per entry. Keep the
  `file://` design: it is what makes the harness work where `next dev` cannot boot (2 GB box,
  Turbopack panic on `node:dgram`).
- **Done when:** every existing runner has an equivalent invocation of the one script, the four
  widthless runners shoot 360 and 1280, `/schedule` has a shot, and RUN.md has one command per entry
  instead of five.
- **Verify:** re-shoot `billing-screen` and `public-reader` with the new runner and diff against the
  old output; the numbers the runners print (overflow, table width, contrast) must be identical.
- **Depends on:** nothing.
- **Size:** one PR.

---

### What I could not verify, and what to re-check before starting

- **The `stale` half of the dark-token ratchet.** I read the test and the baseline and summed the rows
  (69 files, 204 sites) but did not run `vitest`: this box has Node 22 and the repo asks for Node 24,
  and `docs/motion-summary.md` §7 records the same failure. The arithmetic is from the file itself, so
  the counts are exact; whether the gate is currently green on `main` is the first thing to check.
- **Which of the 240 routes render a registered motion surface.** The blueprint's §6.2 map has 258
  rows and every row names an archetype, but I did not cross-check row by row against what each page
  mounts. MO-1's three-bucket report is what makes that checkable; do not take the map as proof.
- **The public/display mode of the scene screen.** MO-4's verdict for `shared-display.ts` depends on
  whether `/scene` has a mode other people can see. I did not read `SceneScreen.tsx` closely enough to
  say; read it before deciding to wire or delete.
- **`/settings/direction` and `/settings/windows`.** Both are in RV-3's list and both are new to me;
  I do not know what they render, so the verdict lines are genuinely unknown rather than assumed.
- **The four widthless runners.** I verified they set no `viewport`, not that their shots are useless;
  they may be shooting element screenshots, where the viewport matters less. Read each before porting.

