# Section 5 render verdicts (RV-5a)

Base `66ae67aa1` (section 5 tip; first measured on `9381ade2c`, and the pinned `/reading` list was re-taken after the tip translated "All kinds", "All statuses" and "N sources loaded"). Node 22, Chromium `/usr/bin/google-chrome`, vitest 5.1 in happy-dom. Nothing here was run on a device or on pen hardware.

## 1. Arabic `/reading` and `/reading/studio`

Method: DOM test, not a screenshot. The sweep loads `file://`, drops seeded storage and shoots English, so no sweep frame is used as an Arabic verdict. No genuine Arabic screenshot was produced (not rendered).

Command:

    cd apps/web && npx vitest run tests/dom/reading-routes-locale.test.tsx

Test file: `apps/web/tests/dom/reading-routes-locale.test.tsx` (3 tests, pass). The pages mount against the sweep's own transport stub so the shelf has data. All lane catalogs (`LANE_FILES`) are registered in `en` and `ar`.

Important finding about the locale source: the two routes do not read the same setting. `/reading` (`app/reading/page.tsx:165`) reads the stored `language.locale`. The reading panels, including the whole studio (`useReadingTranslator`, `src/components/reading/reading-locale.ts`), read `document.documentElement.lang`. A page that sets only one of them comes out half English. The test sets both.

| Case                                                     | Verdict                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/reading/studio` chrome (back link, title, description) | PASS, Arabic. The Arabic values live in `l6d-reading-studio.ts` itself (there is no `.ar.ts` file for that lane), and they resolve.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `/reading/studio` English catalog copy left in the tree  | PASS. Only "English" remains, the language's own name in the language options (`AnnotationsPanel.tsx:424`, `WordsPanel.tsx:565`), which is correct.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `/reading/studio` Latin text left                        | FAIL (2 defects, pinned in the test as `KNOWN_LATIN_ON_STUDIO`). (a) The page-corner sentence reads "تقع العلامات على الحافة right." because `LayoutPanel.tsx:392` passes `cornerFor(direction)`, a raw `left`/`right`, into `l6d.layout.corner`. Fix: map it through `l6d.layout.sideLeft` / `sideRight`. (b) The font options show raw ids `arabic-naskh` and `arabic-sans` (`ReaderDisplayPanel.tsx:218`, `<option key={font.id}>`). Fix: label by a catalog key. The rest (APA, MLA, CSV, the `(main)` landmark names) are acronyms or landmark labels inside Arabic copy and are listed only because the filter is by script.                  |
| `/reading` catalog copy (title, subtitle, nav)           | PASS, Arabic.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `/reading` English literals                              | FAIL (pinned in the test as `KNOWN_ENGLISH_LITERALS_ON_READING`). Typed into JSX instead of a catalog: "Add source" (`app/reading/page.tsx:685`), "Daily resurfacing" (`:756`), "No highlights to resurface." (`:776`), the empty-state sentence at `:1460`; and in `src/components/reading/ReadingLibraryPanel.tsx`: "Reading library, by priority" (`:35`), "End of matching sources." (`:173`), and the row summary "pdf · 62% · priority 2 · reading" (`:143`). Raw enum values (`paste`, `youtube`, `queued`) show as stored. Smallest fix: move each to a `l6.*` key with an Arabic value and render the kind and status through a label map. |

The pinned lists are exact on purpose: fixing a literal changes the page, the test fails, and the entry is deleted in the same change.

## 2. `/scene` states

Commands (from `apps/web`, after `node render-preview/sweep/build-css-sweep.mjs`):

    node render-preview/sweep/sweep.cjs --pages=app/scene/ --shoot
    node render-preview/sweep/sweep.cjs --pages=app/scene/ --shoot --state=<name>

States: `list-failed`, `low-battery`, `saved-missing`, `small-screen`, plus the default. Each ran at 1280 and 360, light and dark; `small-screen` also at 300x640 and 200x250. Every run: no crash, not empty, no page errors, no horizontal overflow, no raw catalog keys. Each state's `expectText` probe returned true. Full-size frames are in `/downloads/sweep/` on the box that ran this; the committed contact sheets (left to right: 1280 light, 1280 dark, 360 light, 360 dark) are:

| State         | Should look like                                                                 | Does look like                                                                                                                                                        | Verdict                                    | Sheet                                                             |
| ------------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------- |
| default       | Timer, clock, date, controls, tasks card, quality line                           | As expected. In the light theme the bottom-left "Room scene" button is dark indigo text on the dark scene, almost unreadable (1280 and 360). Dark theme: white, fine. | FAIL on light-theme contrast, rest pass    | `scene-default-sheet.jpg`, crop `room-scene-label-light-1280.png` |
| list-failed   | "Scenes could not be loaded." and a "Try again" button                           | Both present at all four frames. The clock card's "Got it" hint button sits on the card's bottom edge and is clipped at 1280.                                         | PASS for the state; minor clip of "Got it" | `scene-list-failed-sheet.jpg`                                     |
| low-battery   | Notice "The battery is low and this session may end." plus a power-saving line   | Both notices shown above the controls, particle and fps numbers drop at 360. Same light-theme "Room scene" contrast defect.                                           | PASS for the state; same contrast defect   | `scene-low-battery-sheet.jpg`                                     |
| saved-missing | "The scene you used last is not installed any more." and "Show installed scenes" | Both present at all four frames. Same "Got it" edge clip.                                                                                                             | PASS for the state; minor clip             | `scene-saved-missing-sheet.jpg`                                   |
| small-screen  | Controls remain reachable down to 200x250; "Pause" present                       | 360: full controls. 300x640: pause, close, "More". 200x250: large timer, pause and close only, no overflow.                                                           | PASS                                       | `scene-small-screen-sheet.jpg`                                    |

Defect, light-theme contrast of "Room scene": `src/components/ambient/RoomScenePanel.tsx:189-192` renders the floating toggle as `<Button variant="ghost">`, which takes the page's themed foreground. The scene is a dark full-bleed surface in both themes, so the label must use a fixed light colour (as the pinned controls in `app/scene/page.tsx:195` do with `text-white/90 bg-black/50`). Smallest fix: pass a className with `bg-black/50 text-white/90 backdrop-blur` to that button. Not fixed here (file is not owned by this slice).

Defect, "Got it" clip in the error states: the hint button in the clock card overlaps the card's bottom edge at 1280 (seen in the list-failed and saved-missing sheets). Not measured further; I did not locate the source line.

## 3. Pen and stylus

What I did: a DOM test, not a real render and not hardware.

    cd apps/web && npx vitest run tests/dom/reading-pen-render.test.tsx

`apps/web/tests/dom/reading-pen-render.test.tsx` (4 tests, pass). It mounts `VectorInkPad` (`src/ui/VectorInkPad.tsx:252-330`, the annotation surface) with a pressure-enabled preset and dispatches `pointerdown`, three `pointermove` and `pointerup` events with `pointerType: "pen"`, then asserts the committed stroke:

- a pen at pressure 0.9 keeps 0.9 on every point and commits width `widthAtPressure(...)`, thinner than base;
- pressure 1 draws wider than pressure 0.2;
- a pen reporting pressure 0 falls back to 0.5 per point and the base width;
- a mouse stroke is not pressure-scaled even with a pressure-enabled preset.

Not verified without hardware: real digitizer event rate, tilt, hover distance, palm rejection, the pen-button eraser, and pen input on `PdfReader.tsx` (not tested). The pen settings sheet's own test pad is covered by the existing `reading-pen-settings.test.tsx`.

Observation, not a defect I can prove: on a freshly mounted pad with a `presets` list, the first stroke uses the pad's default width 3, not the first preset's width, because a preset's width applies only when the reader picks it. The test pins the current behaviour.

## 4. What the sweep now covers, and which claims still have no picture

The sweep was extended so a section 5 claim can be answered by one command instead of a guess. Two
things changed in the instrument, and both are about what a shot is allowed to claim:

- **A state is only shot when it was reached.** Every state file's `probe`, `expect.selector`,
  `expect.text`, `focus` and `click` must hold after the page settles. A miss writes the row with
  `reached: false`, prints `STATE NOT REACHED` with the selector and what it saw, and exits 1. The
  old `expectText` was recorded and never enforced; it is enforced now.
- **Every shot names the claim that asked for it.** `claims.json` maps each board task to its routes
  and states; `--plan` prints the matrix and the one command per claim, and a baseline row written
  through `--claim` carries `claim: "<id>"`.

The states are `e-ink` (the third theme, never shot before), `reduced-motion` (with a probe that
fails if a reveal left text at opacity 0), `arabic` (RTL at 360 and 1280), `empty`, `error`, `print`,
`scroll`, the four reading-studio panels, and the ambient states that already existed
(`list-failed`, `saved-missing`, `low-battery`, `small-screen`, `arabic-numerals`).

**No new frames were taken in this change.** The box that wrote it does not run builds or suites, and
the sweep needs `build-css-sweep.mjs` and esbuild before it can shoot; so every number below is what
the one command will produce, and the committed column is what `baseline.json` holds today (68 rows,
twelve reading and scene pages, default variants only, taken 2026-12-04).

| claim | what it asks for | routes | a shot can mount | server components | states | shots | committed frames today |
| --- | --- | --- | --- | --- | --- | --- | --- |
| RV-1 | every route, 360 and 1280, both themes | 296 | 216 | 80 | 1 | 864 | 68 |
| RV-2 | the states a plain load cannot reach | 10 | 10 | 0 | 10 | 164 | 32 |
| AMB-4 | the ambient screen's failure and edge states | 1 | 1 | 0 | 10 | 37 | 24 |
| READ-6 | the reading routes, in the record | 11 | 11 | 0 | 4 | 154 | 44 |
| DT-1 | the Complex Problem Solving studio in light | 1 | 1 | 0 | 1 | 4 | 0 |
| DT-2 | the template renderer in light | 2 | 2 | 0 | 1 | 8 | 0 |
| DT-3 | the three HUDs in light | 3 | 3 | 0 | 1 | 12 | 0 |
| DT-4 | the template studio's panels in light | 1 | 1 | 0 | 1 | 4 | 0 |
| DT-5 | the dashboard shell and planner in light | 2 | 2 | 0 | 1 | 8 | 0 |
| DT-6 | the 18 learning-method pages in light | 18 | 18 | 0 | 1 | 72 | 0 |
| DT-7 | focus, reading, analytics, settings in light | 6 | 6 | 0 | 1 | 24 | 4 |
| DT-8 | the reading panels in light, per panel | 3 | 3 | 0 | 5 | 28 | 12 |
| DT-9 | the single-use files in light | 4 | 4 | 0 | 1 | 16 | 24 |
| MO-1 | the motion report's three buckets, on screen | 6 | 6 | 0 | 3 | 72 | 0 |
| MO-2 | the four GSAP pages, reduced and scrolled | 6 | 6 | 0 | 3 | 72 | 0 |
| RV-3 | the settings cluster | 31 | 12 | 19 | 1 | 48 | 0 |
| RV-4 | the courses and reading clusters | 43 | 36 | 7 | 1 | 144 | 20 |
| RV-5 | the exam, practice and public-share clusters | 26 | 16 | 10 | 2 | 66 | 0 |
| RV-6 | the system, admin and diagnostics clusters | 40 | 25 | 15 | 1 | 100 | 0 |
| RV-7 | the canvas, 3D and world cluster | 18 | 16 | 2 | 1 | 64 | 24 |
| RV-8 | the learning-method long tail | 80 | 72 | 8 | 1 | 288 | 0 |

2249 shots in all, of which 564 are on routes no run will take (section 5).

Three limits a reader of a frame has to keep in mind:

- **80 of the 296 pages are server components** and cannot be mounted by this harness at all. They
  are recorded as `server-component`, never dropped, and no shot can answer a claim for them.
  Section 5 lists them per claim and says what that costs. `/p/[token]` is the one dynamic route
  that is a client page; the other five dynamic routes are server files.
- **The harness mounts the page, not the shell.** A frame is evidence about the page's own painting
  and overflow, not about spacing inside `AppShell` (`docs/render-verification.md`).
- **A page with no empty or refused surface fails its `empty`/`error` state** rather than passing.
  That failure is the finding the board's "a failed read drawn as empty" tasks are about, not a
  harness defect.

## 5. The routes no shot in this harness can answer

`--plan` now prints two route columns: `routes`, everything a claim's selectors match, and `mount`,
the pages this harness can render. The difference is the part of section 5 no frame will ever cover:
80 pages and 564 shots across seven of the twenty-one claims.

| claim | routes | a shot can mount | server components | shots that will happen | shots that will not |
| --- | --- | --- | --- | --- | --- |
| RV-1 | 296 | 216 | 80 | 864 | 320 |
| RV-3 | 31 | 12 | 19 | 48 | 76 |
| RV-4 | 43 | 36 | 7 | 144 | 28 |
| RV-5 | 26 | 16 | 10 | 66 | 40 |
| RV-6 | 40 | 25 | 15 | 100 | 60 |
| RV-7 | 18 | 16 | 2 | 64 | 8 |
| RV-8 | 80 | 72 | 8 | 288 | 32 |

No claim is out of reach altogether: the thinnest is RV-3, where 12 of its 31 routes can be shot.
But the holes are not spread evenly, and they sit where the claims are widest: 19 of RV-3's 31
routes are the settings cluster, 15 of RV-6's are the system, admin and diagnostics clusters, 10 of
RV-5's are exam, practice and public-share screens.

A server component has no client root, so there is nothing to mount into a div. 78 of the 80 are
short shells whose whole content is a client panel, most under fifteen lines and none over
sixty-three: `settings/account` is a header and a section, `exam-sim/packs` is one studio inside a
`MotionSurface`, `settings/widgets` loads its panel through `next/dynamic`. Those are one
`CLIENT_CHILD` entry away from being shootable, and that is not the same as being answered. The
entry would mount the panel, not the route, so the shell's own layout would be missing from the
frame; and most of these panels read session, workspace or transport state that the sweep stubs, so
without a seed the shot is the panel's empty state. A frame like that looks like evidence and
answers nothing.

Two are not shells. `dev/accessibility-controls` and `dev/accessibility-overlays` await server work
and have no client half at all. They are the only routes here that no entry in this harness could
ever reach.

The list, so nobody has to run the sweep to know it. `--plan` prints the same thing, from the tree:

```
RV-1  80 of 296: access/grants, access, anchored, argumentation, audio-packs, billing,
                 blueprints, bookmarks, card-schedule, collections, comments,
                 course-authoring/changelog, course-authoring/hand-marks, course-authoring,
                 course-authoring/report, course-path, courses/dependencies, databases,
                 dev/accessibility-controls, dev/accessibility-overlays, diagnostics/direction,
                 diagnostics/flags, diagnostics/platform-edges, diagnostics/translations,
                 exam-sim/board, exam-sim/dates, exam-sim/disputes, exam-sim/history,
                 exam-sim/packs, exam-sim/profiles, exam-sim/statistics, file-quarantine, forms,
                 inquiry, nearby, p, pages/canvas, pages/designer, pages, pages/print,
                 pages/trash, practice-studio, reciprocal-teaching, review-ahead,
                 s/[publicId]/[[...path]], secrets, session-regions, sessions,
                 settings/account-deletion, settings/account, settings/billing, settings/browser,
                 settings/capture, settings/compliance, settings/device, settings/devices,
                 settings/direction, settings/embeds, settings/log-redaction, settings/operator,
                 settings/platform-failures, settings/platform-intake, settings/platform-runtime,
                 settings/policy, settings/residency, settings/shortcuts, settings/telemetry,
                 settings/vault-erasure, settings/vault-metadata, settings/widgets,
                 settings/windows, share/[token], share/plan/[token], step-up, tags, terms,
                 vault-health, workspace-audit, workspace-members, workspace-roles
RV-3  19 of 31: settings/account, settings/billing, settings/browser, settings/capture,
                settings/compliance, settings/device, settings/devices, settings/direction,
                settings/log-redaction, settings/platform-failures, settings/platform-intake,
                settings/platform-runtime, settings/policy, settings/residency,
                settings/shortcuts, settings/telemetry, settings/vault-erasure,
                settings/vault-metadata, settings/windows
RV-4  7 of 43: bookmarks, collections, course-authoring/hand-marks, course-authoring,
               courses/dependencies, review-ahead, tags
RV-5  10 of 26: access, exam-sim/dates, exam-sim/history, exam-sim/packs, exam-sim/profiles, p,
                practice-studio, session-regions, sessions, share/[token]
RV-6  15 of 40: billing, dev/accessibility-controls, dev/accessibility-overlays,
                diagnostics/platform-edges, file-quarantine, forms, nearby, pages/canvas,
                pages/designer, pages/print, terms, vault-health, workspace-audit,
                workspace-members, workspace-roles
RV-7  2 of 18: blueprints, course-path
RV-8  8 of 80: anchored, argumentation, card-schedule, comments, databases, inquiry,
               reciprocal-teaching, step-up
```

Five pages were being called server components by mistake until this was written down:
`conceptual-change`, `dual-process`, `representations`, `spatial` and `zpd` put `'use client'` under
a header comment, and the check read only the first three lines of the file. They mount now, which
is why this section counts 80 server components and the table above says 216 mountable rather than
211 and 85. That is the shape of mistake this section exists to prevent: a page dropped from every
shot reads exactly like a page that passed.

`scripts/sweep-baseline.test.mjs` fails if a claim's routes stop including at least one page a shot
can answer, so a claim cannot quietly become unanswerable.

The gap above is this harness's, not the app's. A real browser on the built app can shoot all 80:
they are server components, not unrenderable screens. `sweep/COVERAGE.md` and `sweep/coverage.json`
now carry the requirement for a lab that shoots the built app, those 80 first, and say what each
frame has to show. Nothing in this section stops being true; it stops being the end of the story.
