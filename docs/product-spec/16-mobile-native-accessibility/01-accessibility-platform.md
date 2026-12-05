# 16. Mobile, native, accessibility and performance

**Status:** reachable - `apps/web/app/layout.tsx` exists and the import graph reaches it; `packages/core/tests/a11y-settings.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab and at branch head `docs/product-spec-1`. Template: `../00-entry-template.md`. Research: `../research/gap7-platform-accessibility-performance.md` (official help pages, nothing tested, vendor policy is not conformance), `../research/obsidian-inventory-17-mobile.md` (docs only), `../research/android-platform-07.md` (flagged provisional). These entries are tests for our design, not claims about other products. Nothing was run against other products. A product that had no accessibility statement in the pages fetched is not proof of absence.

## 16.0 What the repo has today

- `packages/core/src/a11y/wcag.ts` holds the conformance logic: `CONTRAST_THRESHOLDS` (AA normal 4.5, AA large 3.0, AA UI component 3.0, AAA normal 7.0, AAA large 4.5), `checkWcagContrast`, target size checks against the 44 px rule, a roving tabindex state machine, ARIA live region announcement queuing with deduplication, and a screen-reader flashcard state machine. `packages/core/src/a11y/index.ts` re-exports it.
- `apps/web/src/platform/accessibility-watcher.ts` watches the OS accessibility signals in the browser. `apps/web/app/globals.css` honors `prefers-reduced-motion` (lines 824 and 1036).
- `apps/web/public/manifest.webmanifest` has `display: standalone`, name and icons. `apps/web/public/sw.js` and `apps/web/public/offline.html` exist. `apps/web/src/platform/pwa.ts` handles install.
- `apps/native/src-tauri/src/lib.rs` registers focus, idle, update and Android session commands. `apps/native/src-tauri/capabilities/default.json` grants dialogs, `fs:allow-write-file`, notifications, logging and broad HTTP.
- Nothing in the repo records a tested screen reader and browser matrix, a text scaling control, or an accessibility statement page.

### A11-001 Accessibility settings cluster

- **Parent / sub-features:** A11-000 accessibility. Children A11-002 motion, A11-003 captions, A11-004 contrast, A11-009 text scaling.
- **What it does:** One settings group holds reduce motion, captions on by default, high contrast, larger text and a screen reader hint mode. It is a first-class settings section, not a sub-page inside a feature.
- **Rules and edge cases:**
  1. Each toggle has a stored value, a default and an OS signal it reads; the resolution order is explicit value, then OS signal, then product default.
  2. An OS signal change applies live without a reload and without overwriting a stored explicit value.
  3. Settings survive sign-out on the same device and travel with the account on another device only for the toggles marked portable.
  4. A toggle that cannot work on the current platform renders disabled with the reason text, never hidden.
  5. Every control is reachable by keyboard, announces its state and is in the accessibility tree under the group heading.
  6. Reset to defaults is one action and lists what will change.
- **Data:** `user_settings` JSON gains an `accessibility` object with `motion`, `captions`, `contrast`, `textScale`, `srHints`. No new table; no migration if the JSON column exists, otherwise migration `040` (placeholder).
- **API and events:** `PATCH /api/settings` with the `accessibility` patch object; event `settings.accessibility.changed` carrying the changed keys only.
- **UI:** Settings page, Accessibility group, switch rows with a live preview line under each. States: default, changed, disabled with reason, saving, save failed with retry.
- **Repo placement:** core `packages/core/src/a11y/settings.ts` (new), export in `packages/core/src/a11y/index.ts` (existing), page `apps/web/app/settings/accessibility/page.tsx` (new), platform read `apps/web/src/platform/accessibility-watcher.ts` (existing), tests `packages/core/tests/a11y-settings.test.ts` (new).
- **Dependencies:** A11-002, A11-004, I18N-001, LAN-002.
- **Acceptance:**
  - [ ] Each toggle changes the surface without a reload.
  - [ ] OS reduced motion is honored when no explicit value exists.
  - [ ] A stored explicit value wins over the OS signal after a restart.
  - [ ] A platform-unsupported toggle is disabled with a reason.
  - [ ] Reset lists its changes before applying.
- **Test plan:** unit (resolution order table over 3 inputs), handler (patch merge, unknown key rejected with 422), UI (keyboard-only run), manual (one device with OS reduce motion on).
- **Sources:** our design; `../research/gap7-platform-accessibility-performance.md` sections 2.1 to 2.3 (official help pages, nothing tested) for the settings vocabulary only.
- **Baseline:** `[~]` `prefers-reduced-motion` is honored in `apps/web/app/globals.css`; the settings cluster is `[ ]`.
- **Arabic and RTL:** labels from the catalog in 13, switches mirror in RTL, state text follows the page language, and the group heading is a landmark in both directions.

### A11-002 Motion control with three values

- **Parent / sub-features:** A11-001.
- **What it does:** Motion has three values: system, reduce, allow. Every animated surface reads one shared flag so a new animation cannot bypass the setting.
- **Rules and edge cases:**
  1. The flag is exposed as a React context value and as a plain module read for non-React canvas code.
  2. CSS transitions, GSAP timelines, confetti, progress rings, ambient backgrounds and 3D camera moves all read the flag.
  3. Essential motion becomes a static equivalent, for example a timer ring rendered as a numeric countdown.
  4. Under reduce, no tween longer than one frame runs; a test fails if a tween is scheduled.
  5. A third-party embed that cannot honor the flag is labeled with a static preview and a play control the user presses.
- **Data:** `accessibility.motion` enum `system|reduce|allow`.
- **API and events:** none new; the setting rides the `settings.accessibility.changed` event.
- **UI:** three-way segmented control under A11-001 with a sample animation beside it that follows the choice.
- **Repo placement:** `apps/web/src/lib/motion.tsx` (existing), `apps/web/src/lib/gsap.ts` (existing), `apps/web/app/globals.css` (existing), `apps/web/src/lib/useGsapReveal.ts` (existing), test `apps/web/tests/motion-flag.test.ts` (new).
- **Dependencies:** A11-001.
- **Acceptance:**
  - [x] CSS honors the OS reduced-motion signal.
  - [ ] A page with the flag set to reduce schedules no GSAP tween.
  - [ ] The focus timer shows a static ring under reduce.
  - [ ] `useGsapReveal` reads the flag, not only the media query.
- **Test plan:** unit on the flag resolver, e2e with emulated media, manual visual check of the timer and the arena view.
- **Sources:** our design; the OS preference is the platform signal read in `accessibility-watcher.ts` (existing code, verified).
- **Baseline:** `[~]` CSS side exists, JS paths unverified.
- **Arabic and RTL:** mirrored animation direction is covered by I18N-004; the flag itself has no direction behavior.

### A11-003 Captions and transcripts for authored media

- **Parent / sub-features:** A11-001, A11-030 media.
- **What it does:** Every audio or video item that ships with a course or deck carries a caption track or a transcript. Captions default on, and the transcript is downloadable as text.
- **Rules and edge cases:**
  1. Publishing a lesson with an uncaptioned video is refused, and the refusal lists each item by title.
  2. A transcript is generated from the caption file, never from a separate summary, so the two cannot disagree.
  3. Captions follow the language of the content; the interface language changes only the control labels.
  4. A caption file with a gap longer than 5 seconds or overlapping cues fails validation with the cue number.
  5. The caption toggle is per item and remembered per user.
- **Data:** `media_captions(id, media_id, lang, format, bytes, created_at)` and `media_transcripts(media_id, lang, text)` in migration `040` (placeholder).
- **API and events:** `GET /api/media/:id/transcript?lang=`, `PUT /api/media/:id/captions`; event `media.captions.added`.
- **UI:** caption toggle in the player, transcript panel with a copy action, fix list in the course publish dialog.
- **Repo placement:** core `packages/core/src/media/captions.ts` (new), authoring check `packages/core/src/curriculum/authoring.ts` (existing), handler `apps/web/src/server/handlers/media/captions/route.ts` (new), player component `apps/web/src/components/MediaPlayer.tsx` (new).
- **Dependencies:** A11-001, area 14 authoring, area 20 publishing.
- **Acceptance:**
  - [ ] Publish refuses an uncaptioned video and names it.
  - [ ] Transcript download produces plain text with one cue per line.
  - [ ] Captions default on for a new user.
  - [ ] A malformed cue file reports the cue number.
- **Test plan:** unit on cue validation, handler on the publish check, manual with one Arabic and one English item.
- **Sources:** our design; caption policy framing in `../research/gap7-platform-accessibility-performance.md` sections 2.2 and 2.3 (official help pages, nothing tested).
- **Baseline:** `[ ]` no caption or transcript storage exists in `packages/db/src/schema.ts`.
- **Arabic and RTL:** Arabic cues render right to left with a font that has full diacritic coverage; Latin terms inside an Arabic cue keep left-to-right runs.

### A11-004 High contrast mode and locked contrast tests

- **Parent / sub-features:** A11-001.
- **What it does:** A high contrast display mode raises text, icon and border contrast in light, dark and e-ink themes. Token pairs are tested in CI so a new color cannot ship below the threshold.
- **Rules and edge cases:**
  1. Normal text meets 4.5:1, large text 3:1, UI components 3:1 in every theme, using `checkWcagContrast` from `packages/core/src/a11y/wcag.ts`.
  2. High contrast never changes layout, only color and border weight.
  3. Focus rings keep 3:1 against both the control and the page background.
  4. The e-ink theme keeps a pure background and a single ink color; high contrast in e-ink only thickens borders.
  5. A token pair that fails is a build failure with the token names, not a warning.
- **Data:** `accessibility.contrast` enum `normal|high`; token sets live in `apps/web/app/globals.css`.
- **API and events:** none.
- **UI:** contrast switch with a preview card showing text, an icon button, a table row and a focus ring.
- **Repo placement:** `packages/core/src/a11y/wcag.ts` (existing), tokens `apps/web/app/globals.css` (existing), tests `packages/core/tests/design-token-contrast.test.ts` and `packages/core/tests/token-contrast.test.ts` (existing), high contrast set test `packages/core/tests/token-contrast-high.test.ts` (new).
- **Dependencies:** A11-001, area 06 tokens.
- **Acceptance:**
  - [x] `checkWcagContrast` and the target size check exist with tests.
  - [ ] A high contrast token set passes AA in all three themes.
  - [ ] Focus ring contrast is asserted per theme.
  - [ ] A failing token pair fails the build.
- **Test plan:** extend token tests, visual diff of the preview card, manual on an e-ink device profile.
- **Sources:** our design; high contrast mode presence noted in `../research/gap7-platform-accessibility-performance.md` section 2 (release note, official help page).
- **Baseline:** `[x]` contrast functions and AA tests exist; high contrast mode `[ ]`.
- **Arabic and RTL:** check Arabic glyph weight and diacritic legibility in high contrast, and that the preview card mirrors.

### A11-005 Published screen reader and browser matrix

- **Parent / sub-features:** A11-000.
- **What it does:** The project publishes the screen reader and browser pairs it tests, with the date of the last run, and runs one learning flow on each pair per release line.
- **Rules and edge cases:**
  1. The matrix names NVDA with Chrome, VoiceOver with Safari on iOS and macOS, TalkBack with Chrome on Android and JAWS with Chrome, at minimum once per release line.
  2. Each cell records pass, fail with an issue link, or not run; a cell is never blank.
  3. Math and chemistry notation state how they are read and which reader version was used.
  4. The statement says what is tested and does not claim conformance to a standard it has not audited.
  5. A failure that blocks a core flow blocks the release, at the same priority as a functional loss.
- **Data:** docs only; the matrix is a markdown table checked in with dates.
- **API and events:** none.
- **UI:** an accessibility statement page that renders the matrix from the docs file at build time.
- **Repo placement:** `docs/accessibility.md` (new), page `apps/web/app/accessibility/page.tsx` (new), contract tests `apps/web/tests/a11y-contract.test.ts` (existing) stay in CI.
- **Dependencies:** A11-001, A11-010.
- **Acceptance:**
  - [ ] The matrix file exists with a date per row.
  - [ ] One learning flow script exists per pair.
  - [ ] The statement page renders the same table as the file.
  - [ ] No cell is blank in a released version.
- **Test plan:** manual scripts with dated results, a build check that the page and file agree.
- **Sources:** our design; edX accessibility statement framing in `../research/gap7-platform-accessibility-performance.md` section 2.2 (official policy page, not a conformance proof).
- **Baseline:** `[~]` contract and compliance tests exist; the matrix is `[ ]`.
- **Arabic and RTL:** each pair is also run once with an Arabic page; whether the platform voice reads Arabic well is `[unverified]` until tested.

### A11-006 Focus order, landmarks and skip targets

- **Parent / sub-features:** A11-000 navigation.
- **What it does:** Every page has one main landmark, a skip link to it, a heading order that never skips a level, and a focus order that follows reading order in both directions.
- **Rules and edge cases:**
  1. The first tab stop on every page is the skip link; it becomes visible on focus.
  2. The main landmark receives focus after a route change and the page title is announced once.
  3. Heading levels increase by one at a time; a level skip fails a lint rule in CI.
  4. Focus order follows the visual order in LTR and RTL; a test compares tab sequence with the DOM order of the main column.
  5. Opening a modal moves focus into it, traps it, and returns it to the trigger on close.
  6. A route change never leaves focus on `body`.
- **Data:** none.
- **API and events:** none.
- **UI:** skip link component, focus sentinel in the layout, route announcer.
- **Repo placement:** `apps/web/app/layout.tsx` (existing), `apps/web/src/ui/SkipLink.tsx` (new), `apps/web/src/ui/RouteAnnouncer.tsx` (new), lint rule `apps/web/tests/heading-order.test.ts` (new).
- **Dependencies:** A11-001, I18N-001.
- **Acceptance:**
  - [ ] Skip link is the first tab stop and visible on focus.
  - [ ] Focus lands in main after every route change.
  - [ ] No page skips a heading level in the lint run.
  - [ ] Modal focus returns to its trigger.
- **Test plan:** keyboard-only e2e across 10 routes, axe run for landmarks, manual with NVDA.
- **Sources:** our design; the roving tabindex machine in `packages/core/src/a11y/wcag.ts` (existing) is reused for composite widgets.
- **Baseline:** `[~]` roving tabindex state machine exists in core; skip link and route announcer `[ ]`.
- **Arabic and RTL:** the skip link sits at the reading start side, mirrored in RTL, and its label is translated.

### A11-007 Live region policy for async results

- **Parent / sub-features:** A11-000 announcements.
- **What it does:** Async results that change without a user action are announced once through one queue, with polite and assertive channels and deduplication.
- **Rules and edge cases:**
  1. A save, a sync result, an autosave failure and a review card change are polite; a lost connection during an exam is assertive.
  2. Two identical messages inside 1 second collapse into one announcement.
  3. Announcements never contain markup, only text and a count.
  4. An announcement that repeats more than 5 times a minute is throttled and replaced with a single summary.
  5. The queue drains in order and clears a message after it is read.
- **Data:** none; the queue is in memory per tab.
- **API and events:** the existing live region helpers in `packages/core/src/a11y/wcag.ts` (verified: queuing and deduplication exist).
- **UI:** two visually hidden live regions, one polite and one assertive, mounted once in the layout.
- **Repo placement:** `packages/core/src/a11y/wcag.ts` (existing), `apps/web/src/ui/LiveRegions.tsx` (new), tests `packages/core/tests/a11y-live-region.test.ts` (existing or new).
- **Dependencies:** A11-006.
- **Acceptance:**
  - [x] Deduplication and queuing exist in core.
  - [ ] Only one polite and one assertive region is mounted.
  - [ ] A repeated failure announces once with a count.
  - [ ] No announcement carries HTML.
- **Test plan:** unit on the queue, manual with NVDA and VoiceOver.
- **Sources:** our design, on the existing core module.
- **Baseline:** `[~]` core helpers exist; the layout mount is `[ ]`.
- **Arabic and RTL:** announcement text follows the page language, and numbers use the locale numeral system set in 13.

### A11-008 Target size and spacing floor

- **Parent / sub-features:** A11-000 pointer.
- **What it does:** Every interactive control meets a 44 by 44 px hit area with at least 8 px between adjacent targets, including icon buttons, chips, table row actions and the ink toolbar.
- **Rules and edge cases:**
  1. The hit area may be larger than the visual control; the visual size can stay small.
  2. Dense views (tables, calendars) use a compact mode where the target is still 44 px tall but the visible glyph is smaller.
  3. Adjacent destructive and safe actions keep 12 px between them.
  4. The rule is checked by `isTargetSizeCompliant` in core and by a UI test on rendered boxes.
  5. A control that fails is listed with its selector in the test output.
- **Data:** none.
- **API and events:** none.
- **UI:** shared `IconButton` and `Chip` components with a minimum box.
- **Repo placement:** `packages/core/src/a11y/wcag.ts` (existing), `apps/web/src/ui/IconButton.tsx` (new), `apps/web/tests/target-size.test.ts` (new).
- **Dependencies:** A11-004, area 06.
- **Acceptance:**
  - [x] `isTargetSizeCompliant` exists.
  - [ ] All icon buttons render at least 44 px.
  - [ ] Row actions in tables meet the floor in compact mode.
  - [ ] Destructive spacing is 12 px or more.
- **Test plan:** unit on the helper, DOM box measurement test over the component gallery.
- **Sources:** our design; the 44 px rule is stated in `packages/core/src/a11y/wcag.ts` (verified code).
- **Baseline:** `[~]` helper exists, component floor is `[ ]`.
- **Arabic and RTL:** mirrored padding keeps the same hit area; the rule is direction independent.

### A11-009 Text scaling to 200 percent without loss

- **Parent / sub-features:** A11-001.
- **What it does:** The interface stays usable at 200 percent browser zoom and at the platform text size setting, with no clipped labels, no overlapping controls and no horizontal scroll on a phone.
- **Rules and edge cases:**
  1. Type sizes use relative units; a lint rule rejects fixed pixel font sizes in components.
  2. A row of controls wraps instead of clipping at 200 percent.
  3. Tables switch to a stacked card layout below a width threshold instead of scrolling sideways.
  4. The editor toolbar collapses into an overflow menu when it cannot fit.
  5. A test renders 20 key routes at 200 percent and fails on a scroll width larger than the viewport.
- **Data:** `accessibility.textScale` number 100 to 200 in steps of 10.
- **API and events:** rides `settings.accessibility.changed`.
- **UI:** a text size slider in A11-001 with an immediate sample.
- **Repo placement:** `apps/web/src/ui/TextScaleProvider.tsx` (new), `apps/web/app/globals.css` (existing), test `apps/web/tests/text-scale.test.ts` (new).
- **Dependencies:** A11-001, area 06 tokens.
- **Acceptance:**
  - [ ] 20 routes pass the no-horizontal-scroll check at 200 percent.
  - [ ] No component uses a fixed pixel font size.
  - [ ] The toolbar collapses instead of clipping.
  - [ ] The setting persists per device.
- **Test plan:** e2e at 3 zoom levels, visual diff at 200 percent, manual on a phone.
- **Sources:** our design; the text scaling requirement follows WCAG 1.4.4, adopted here as a product rule.
- **Baseline:** `[ ]` no text scale control exists.
- **Arabic and RTL:** Arabic line height is raised at large scale so diacritics do not collide; the sample text is Arabic in an Arabic locale.

### A11-010 Accessibility statement page

- **Parent / sub-features:** A11-000.
- **What it does:** One page states what the product supports, what it does not, the last audit date, how to report a barrier and how fast a report is answered.
- **Rules and edge cases:**
  1. The page lists known gaps with an issue link and a target release, not only successes.
  2. The report path is a form that works without JavaScript and without sign-in.
  3. The response commitment is a stated number of working days, marked as a proposal until set.
  4. The page names the standard used for testing and the version.
  5. The page is reachable from the footer on every surface, including the offline page.
- **Data:** docs file plus a `barrier_reports` table in migration `040` (placeholder) with `id, surface, description, contact, created_at, status`.
- **API and events:** `POST /api/a11y/report` (no auth), event `a11y.report.created`.
- **UI:** statement page, report form with a text field and an optional contact, success state with a reference number.
- **Repo placement:** page `apps/web/app/accessibility/page.tsx` (new), handler `apps/web/src/server/handlers/a11y/report/route.ts` (new), footer link in `apps/web/src/ui/Footer.tsx` (new).
- **Dependencies:** A11-005.
- **Acceptance:**
  - [ ] The report form submits without JavaScript and without sign-in.
  - [ ] A submitted report returns a reference number.
  - [ ] The page lists at least one known gap when one exists.
  - [ ] The footer link exists on every surface.
- **Test plan:** handler test, no-JS form test, manual from the offline page.
- **Sources:** our design; statement structure follows the edX policy page shape in `../research/gap7-platform-accessibility-performance.md` section 2.2 (official page, not a conformance claim).
- **Baseline:** `[ ]` no statement page or report path exists.
- **Arabic and RTL:** the statement is available in Arabic and English; the Arabic version is the default in an Arabic locale and the report form keeps the same fields.
