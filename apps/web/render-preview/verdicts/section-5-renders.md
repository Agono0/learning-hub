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
