# 69.1 The accessibility sweep and the reachability fixes behind it (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: code read at origin/main `f3ce0e6cfb76f317fc0b0686caec3c748345e9ae` (PR #315, "accessibility pass, axe sweep, focus and touch-target e2e"). Template: `../00-entry-template.md`. The sweep is `apps/web/tests/ui/axe-a11y.spec.ts` (138 lines), and the shape rules it forced are in `apps/web/src/components/tasks/TaskPlannerBoard.tsx` and `apps/web/src/ui/IconButton.tsx`. The component contracts live elsewhere and are not re-specified here: IconButton is PLAT-1848, the shell is PLAT-1857 and DISC-1267, and the dev accessibility fixtures are out of scope for this folder. Nothing here was run; the file, the two components and the CI job were read. The unverified list is at the end.

### AXS-101 The axe sweep: eight routes, two themes, serious and critical only

- **Parent / sub-features:** AXS (accessibility sweep as built). Children: AXS-102, AXS-103, AXS-104. Contract: 16.1 core accessibility rules, `../00-README.md` accessibility rule.
- **What it does:** a Playwright spec loads eight routes, runs axe-core against each one in light and dark, writes every violation to a JSON artifact, and fails the test on serious or critical findings only.
- **Rules and edge cases:**
  1. The route list is a const tuple of eight entries: `/` as dashboard, `/courses`, `/decks`, `/review`, `/planner`, `/reading`, `/settings`, `/metrics` (lines 14 to 23). Adding a page means editing that array.
  2. The run set is 16 tests, one per route and theme, at a 1280x900 viewport.
  3. `settle()` sets `reducedMotion: reduce` through `emulateMedia`, waits for `networkidle`, toggles the `dark` class on the document element, and then waits 400ms so the page fade and list entrances have finished. Nothing is measured mid-animation.
  4. The theme is applied by toggling the class, not by writing the theme setting, so the stored preference is untouched and the two runs differ only in the class.
  5. axe runs with the tag set `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` (line 41), so best-practice rules are not run.
  6. Every violation is written to `ui-screenshots/a11y/axe-{route}-{theme}.json` with the rule id, impact, help text, and up to six nodes carrying the target selector, the first 200 characters of the element HTML and the first failure message (lines 43 to 60). The CI ui job uploads `apps/web/ui-screenshots/` (`.github/workflows/ci.yml` lines 411 to 414), so a failure is readable from the artifact.
  7. Only `serious` and `critical` violations fail the test (lines 61 to 75). Moderate and minor findings are recorded in the artifact and never block a merge.
  8. Only the resting page is measured. No dialog, sheet, menu, toast or hover state is opened first, so a violation that exists only inside an overlay is invisible to the sweep.
  9. The sweep runs in the default locale and direction. It never sets `dir` or a stored locale, so no run measures an RTL layout.
- **Data:** none stored. The artifact JSON is the only output.
- **API and events:** none.
- **UI:** the eight routes listed in rule 1, at one desktop viewport.
- **Repo placement:** `apps/web/tests/ui/axe-a11y.spec.ts` lines 13 to 78; artifact directory `apps/web/ui-screenshots/a11y`; CI upload `.github/workflows/ci.yml` lines 411 to 414.
- **Dependencies:** `@axe-core/playwright` (in `package-lock.json` after this commit), the Playwright `tests/ui` project (`apps/web/playwright.config.ts` line 14).
- **Acceptance:**
  - [ ] Each of the 16 runs writes its artifact whether it passes or fails.
  - [ ] A serious violation fails the test with the selector, the HTML and the message in the failure output.
  - [ ] A moderate violation is recorded and does not fail the test.
  - [ ] Target: the sweep covers an overlay state and an RTL run, not only the resting LTR page.
- **Test plan:** the sweep is the test. Add a deliberate violation on a scratch route and confirm the failure text names the node, then confirm the artifact appears under `ui-screenshots/a11y/`.
- **Sources:** the spec file and the CI job above (read).
- **Baseline:** [x] ships at `f3ce0e6`; [ ] 8 of 127 routes at that commit (128 at `main` `1db8b51b1e086bbe087b8551c52a36b1514de84a`; `find apps/web/app -name page.tsx`), one viewport, no overlay state, no RTL run.
- **Arabic and RTL:** no direction-specific behavior. The sweep never sets a direction, so an RTL-only contrast or name failure is not covered.

### AXS-102 The keyboard pass: fourteen tab stops on the dashboard

- **Parent / sub-features:** AXS-101. Children: none. Contract: 16.1, WCAG 2.4.7 visible focus.
- **What it does:** one test presses Tab fourteen times on `/` and asserts that every stop shows a visible focus ring and that focus never falls to the document body mid-sequence.
- **Rules and edge cases:**
  1. The test runs once, on `/` only, at 1280x900 in light mode after the same `settle()` (lines 80 to 85).
  2. For each stop it records the name as `aria-label`, then text content, then the tag name, cut to 40 characters, plus the element's top and left (lines 89 to 104).
  3. A stop passes the ring check when `outline-style` is not `none` with an `outline-width` of at least 2px, or when `box-shadow` is not `none` (lines 95 and 96). Any shadow counts, including a decorative one that carries no ring.
  4. Every stop must pass the ring check, and the failure message lists the names that did not (lines 106 and 107).
  5. At most one stop may land on `body` (line 109), so a sequence that leaves the document fails.
  6. The test name says the order follows the page, but no assertion checks order: the recorded `top` and `left` values are never compared. Only ring presence and the body count are asserted.
  7. The pass is forward only. There is no Shift+Tab reverse run and no check that focus returns to the trigger after a dialog closes.
- **Data:** the `stops` array (name, ring, top, left), local to the test.
- **API and events:** none.
- **UI:** the first fourteen tab stops of the dashboard.
- **Repo placement:** `apps/web/tests/ui/axe-a11y.spec.ts` lines 80 to 110.
- **Dependencies:** AXS-101 for `settle()`.
- **Acceptance:**
  - [ ] A stop with no outline and no shadow fails the test and is named in the message.
  - [ ] A sequence that drops to `body` twice fails.
  - [ ] Target: the order claim in the test name is asserted, not only described.
- **Test plan:** extend the same test with an order assertion over the recorded `top` values and a reverse pass of fourteen Shift+Tab presses.
- **Sources:** the spec file above (read).
- **Baseline:** [x] ships at `f3ce0e6`; [ ] one route, forward only, no order assertion (rule 6).
- **Arabic and RTL:** no direction-specific behavior. In an RTL page the visual order of a row reverses while the DOM order does not, so an order assertion written for LTR would need a direction-aware reading.

### AXS-103 The touch pass: 44px targets on six routes at 390px

- **Parent / sub-features:** AXS-101. Children: none. Contract: 16.1, the touch law in `../00-README.md`.
- **What it does:** six tests load the first six routes at 390x844 with touch and mobile emulation and fail when any interactive element measures under 44px on its smaller side.
- **Rules and edge cases:**
  1. The viewport is 390x844 with `hasTouch` and `isMobile` (line 113), and the routes are the first six of the sweep list: dashboard, courses, decks, review, planner, reading (line 114). Settings and metrics are not measured.
  2. The selector is `button`, `[role="button"]`, `input:not([type="hidden"])`, `select`, `textarea` and `summary` (line 120). Anchors are not in the list, so a text link smaller than 44px is not caught.
  3. Elements with a zero width or height, or with `visibility: hidden`, are skipped (line 124).
  4. Checkboxes and radios are skipped because they are hit through their label (line 126).
  5. The failure threshold is `min(width, height) < 43.5` (line 127), a half-pixel tolerance so a 43.5px measurement from fractional layout does not fail.
  6. The measured box is the element's own rect. A control that is clipped by a parent, or that relies on a wrapper for its hit area, still measures its own size.
  7. The message lists each small element as tag, name and the rounded width and height, so the failure names what to fix.
- **Data:** the `small` list, local to each test.
- **API and events:** none.
- **UI:** the six routes above on a phone viewport.
- **Repo placement:** `apps/web/tests/ui/axe-a11y.spec.ts` lines 112 to 138.
- **Dependencies:** AXS-101 for `settle()`.
- **Acceptance:**
  - [ ] A 32px icon button on any of the six routes fails with its name and size.
  - [ ] A hidden or zero-size control does not fail.
  - [ ] Target: the pass covers every swept route and includes links.
- **Test plan:** add the two missing routes and `a[href]` to the selector, then confirm the run still passes.
- **Sources:** the spec file above (read).
- **Baseline:** [x] ships at `f3ce0e6`; [ ] 6 of 8 routes and no links (rule 2).
- **Arabic and RTL:** no direction-specific behavior. Target size is physical, so it does not change with direction.

### AXS-104 The two reachability rules the sweep forced: a scroller is focusable, a hit area cannot be squeezed

- **Parent / sub-features:** AXS-101. Children: none. Contract: 16.1, WCAG 2.1.1 keyboard.
- **What it does:** the planner's horizontal day strip became a labelled, focusable region so it can be scrolled from the keyboard, and the icon button gained a minimum width on coarse pointers so a flex parent cannot squeeze its 44px target.
- **Rules and edge cases:**
  1. The day strip is `role="region"`, `aria-label="Planner days"`, `tabIndex={0}` on the `scroll-x` container (`TaskPlannerBoard.tsx` lines 257 to 261), which makes the horizontal scroller a keyboard stop that the arrow keys can scroll.
  2. `.scroll-x` is `overflow-x: auto` with `-webkit-overflow-scrolling: touch` and `overscroll-behavior-x: contain` (`globals.css` lines 807 to 811), so the strip scrolls sideways without chaining the scroll to the page.
  3. The loading branch that used to carry `scroll-x` is now `overflow-hidden` and keeps `aria-hidden`, so a skeleton strip is neither scrollable nor a focus stop while the real strip is absent.
  4. Each day column carries an `aria-label` that names the day and then the instruction "drop or tap a selected task here to schedule", but the element is a plain `div` with no role and no `tabIndex`, and the same element carries `onClick` and `onDrop`. A generic div's `aria-label` is not exposed as a control name, and the click path has no keyboard equivalent of its own; the tray and the selection flow are the keyboard route.
  5. `IconButton` adds `[@media(pointer:coarse)]:min-w-11` and `[@media(pointer:coarse)]:shrink-0` for every size except `lg` (`IconButton.tsx` line 74), so a flex row can no longer compress the 44px coarse-pointer hit area. The fine-pointer sizes are unchanged.
  6. Rule 5 is what makes AXS-103 pass on rows that hold an icon button: before it, the 44px height was set but the width could be squeezed below it by `flex-shrink`.
- **Data:** none.
- **API and events:** none.
- **UI:** the planner day strip, its loading skeleton, and every icon button inside a flex row.
- **Repo placement:** `apps/web/src/components/tasks/TaskPlannerBoard.tsx` lines 250 to 275; `apps/web/app/globals.css` lines 807 to 811; `apps/web/src/ui/IconButton.tsx` lines 72 to 76.
- **Dependencies:** `scroll-x` in globals.css; PLAT-1848 for the IconButton contract.
- **Acceptance:**
  - [ ] The day strip receives focus with Tab and scrolls with the arrow keys.
  - [ ] The skeleton strip is not a focus stop.
  - [ ] An icon button inside a narrow flex row still measures 44px wide on a coarse pointer.
  - [ ] Target: the day column is a real control with a keyboard path, not a div with a click handler.
- **Test plan:** a Playwright case that tabs to the strip and presses ArrowRight, and one that narrows a flex row to 200px at 390px width and measures the icon button.
- **Sources:** the files above (read).
- **Baseline:** [x] ships at `f3ce0e6`; [ ] the day column's label sits on a non-semantic div (rule 4).
- **Arabic and RTL:** the strip scrolls on the horizontal axis and its columns are laid out in flex order, so in RTL the first day sits at the right edge and the same ArrowRight press moves toward the later days only if the browser flips the scroll axis; this was not run.

## Unverified

- Whether a given CI shard includes `axe-a11y.spec.ts`: the ui job runs the `tests/ui` project sharded with a computed `UI_SPECS` value that was not read.
- The Playwright projects and their browsers beyond the `chromium` install step in the same job.
- The contrast token changes in the same commit (`--text-tertiary`, `--text-faint`, `--ac-text`, `--status-success-text` and `--n-700`) were read as diffs only; the contrast test files that pin them were not run.
- The RTL scroll behavior of the day strip in AXS-104 rule 6.
