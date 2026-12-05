# 19.19 Accessibility in the planning and review surfaces

**Status:** reachable - `packages/core/src/a11y/wcag.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on PLN-270..277. Grounded in `packages/core/src/a11y/wcag.ts` (`CONTRAST_THRESHOLDS`, `checkWcagContrast`, `getWcagConformance`, `isTargetSizeCompliant` with the `'learning-hub'` 44px standard, `createRovingTabindexState`, `moveRovingIndex`, `handleRovingKey`, `createAnnouncerQueue` with a 1500ms default dedupe window, `enqueueAnnouncement`, `dequeueAnnouncement`, `createFlashcardA11yState`, `flipCardA11y`, `getFlashcardA11yAttributes`, `validateAriaAttributes`) and in `packages/core/src/focus-lock/tiers.ts` for the permission tiers named in PLN-283. The repo has the a11y primitives and one test file, `packages/core/tests/a11y-wcag.test.ts`; it has no accessibility statement page, no third-party audit, and no automated contrast check in the CI gate. The counts of `aria-*` attributes in the web app are real (222 `aria-label`, 31 `aria-live`, 21 `prefers-reduced-motion`), but a count is not conformance and this file does not treat it as one.

### PLN-278 Contrast and target size are rules with numbers, checked in one place

- **Parent / sub-features:** area 19. Children PLN-279 (keyboard), PLN-280 (announcements).
- **What it does:** Text and controls in the planner, review and journal surfaces meet stated contrast and size numbers, and the numbers live in one module rather than in each screen.
- **Rules and edge cases:**
  - 1. Body text meets 4.5:1 against its background, and large text (24px, or 18.66px bold) meets 3:1, per `CONTRAST_THRESHOLDS.AA_NORMAL` and `AA_LARGE`.
  - 2. A control boundary, icon or graph line meets 3:1, per `AA_UI_COMPONENT`, and this is the same number at both levels.
  - 3. Every coarse-pointer target is at least 44 by 44 CSS pixels, which is the `'learning-hub'` standard in `isTargetSizeCompliant`, stricter than the WCAG 2.2 AA minimum of 24.
  - 4. A screen that fails either check cannot ship, and the check runs over the surface's own tokens rather than a sample of elements.
  - 5. A heatmap cell or progress bar that carries meaning meets the non-text contrast rule and also carries a text equivalent, so color is never the only channel.
  - 6. A dimmed or disabled state still meets contrast for the text that must be read, and a disabled action states why in text rather than only in a lighter color.
  - 7. The thresholds are imported, not retyped: a test asserts a hard-coded 4.5 or 44 in a surface file fails a lint rule.
  - 8. A test asserts `checkWcagContrast(4.49)` is false for normal text and `checkWcagContrast(3.0, 'AA', { isLargeText: true })` is true.
- **Data:** none.
- **API and events:** none.
- **UI:** tokens and the shared target wrapper.
- **Repo placement:** `packages/core/src/a11y/wcag.ts` (exists).
- **Dependencies:** PLN-140 area UI baseline.
- **Acceptance:**
  - [ ] Body text meets 4.5:1 and large text 3:1 from the shared constants.
  - [ ] Coarse targets are at least 44px.
  - [ ] A meaning-bearing graphic has a text equivalent.
  - [ ] A retyped threshold fails a lint rule.
- **Test plan:** boundary tests at 4.49 and 3.0; a target-size test at 43 and 44; a lint-rule test.
- **Sources:** `packages/core/src/a11y/wcag.ts:17` (thresholds), `:101` (target size), `packages/core/tests/a11y-wcag.test.ts`.
- **Baseline:** `[~]` the constants and functions exist and are tested; no surface lint rule and no CI contrast step.
- **Arabic and RTL:** Contrast is direction-neutral; the target-size wrapper mirrors padding but not the minimum.

### PLN-279 Keyboard and focus order in a planner grid and a card list

- **Parent / sub-features:** PLN-278. Children PLN-280.
- **What it does:** A person using a keyboard or a switch moves through a week grid, a card list and a review queue in a stated order, with no trap and a visible focus ring.
- **Rules and edge cases:**
  - 1. A composite widget (week grid, tag list, review queue) uses one tab stop and a roving tabindex, per `createRovingTabindexState`, so tab does not walk every cell.
  - 2. Arrow keys move within the widget in the stated orientation, and `handleRovingKey` handles the four arrows plus Home and End.
  - 3. Tab moves out of the widget to the next region and never lands in a cycle, so there is no keyboard trap (SC 2.1.2).
  - 4. Focus is visible on every focusable element, and a focus ring is never removed without a replacement that meets the non-text contrast rule.
  - 5. Reordering a plan block by keyboard is possible with the same move actions the pointer uses, and the move is announced per PLN-280.
  - 6. A dialog returns focus to the element that opened it on close, and a sheet that traps focus releases it when dismissed.
  - 7. A skipped day or an empty cell is reachable and announces itself as empty rather than being silently skipped.
  - 8. A test moves right three times in a 7-column grid and asserts the index wraps at the edge as configured, and a test tabs through a dialog and asserts focus returns to the opener.
- **Data:** none.
- **API and events:** none.
- **UI:** grid and list widgets.
- **Repo placement:** `packages/core/src/a11y/wcag.ts` (exists); widget wiring in `apps/web/src/` (new work).
- **Dependencies:** PLN-278.
- **Acceptance:**
  - [ ] One tab stop per composite widget.
  - [ ] Arrow, Home and End keys move within the widget.
  - [ ] No trap, and focus returns to the opener.
  - [ ] An empty cell is reachable and announces itself.
- **Test plan:** a wrap-at-edge test; a dialog focus-return test; a tab-cycle test.
- **Sources:** `packages/core/src/a11y/wcag.ts:138`, `:164`, `:214`.
- **Baseline:** `[~]` the state machine exists and is tested; the planner grid is not wired to it.
- **Arabic and RTL:** In RTL the left and right arrows follow reading order, so ArrowLeft moves forward and ArrowRight moves back; the widget reads direction from the document, not a hard-coded key map.

### PLN-280 Announcements that do not repeat themselves

- **Parent / sub-features:** PLN-279. Children PLN-281.
- **What it does:** A screen reader hears a change once, in priority order, and a repeated state does not fill the queue with the same sentence.
- **Rules and edge cases:**
  - 1. A status change is announced through the queue in `createAnnouncerQueue`, never by moving focus.
  - 2. A message identical to one announced within the dedupe window (1500ms by default) is dropped, per `enqueueAnnouncement`.
  - 3. An assertive announcement goes to the front of the queue and a polite one to the back, and the queue drains in order.
  - 4. A timer that ticks every second announces at stated intervals (per PLN-283) rather than every tick, and the interval is named in the entry that owns the timer.
  - 5. A save, an error and a deletion each announce once, and an error that persists is not re-announced on every retry.
  - 6. Text announced is the same text shown, so a person reading along hears what they see.
  - 7. The queue has a stated maximum and drops the oldest polite item when full, keeping assertive items.
  - 8. A test enqueues the same message twice inside the window and asserts one item, then enqueues it again after the window and asserts two.
- **Data:** none.
- **API and events:** none.
- **UI:** a live region mounted once per surface.
- **Repo placement:** `packages/core/src/a11y/wcag.ts` (exists).
- **Dependencies:** PLN-279.
- **Acceptance:**
  - [ ] A status change announces without moving focus.
  - [ ] A duplicate inside the window is dropped.
  - [ ] Assertive items go first.
  - [ ] The queue has a maximum and a stated drop rule.
- **Test plan:** the dedupe test; a priority-order test; a full-queue test.
- **Sources:** `packages/core/src/a11y/wcag.ts:246`, `:281`, `:323`.
- **Baseline:** `[~]` the queue exists; no per-surface live region policy.
- **Arabic and RTL:** The announced text is the localized text, and a mixed numeral and word string is announced in the document direction.

### PLN-281 A card face read the way it is shown

- **Parent / sub-features:** PLN-280. Children PLN-282.
- **What it does:** A screen reader reads a card's front, then its back after a flip, with the face state exposed rather than only drawn.
- **Rules and edge cases:**
  - 1. The card exposes its face through `getFlashcardA11yAttributes`, so a listener hears "question" or "answer" rather than inferring from position.
  - 2. Flipping is a state change through `flipCardA11y` and announces the new face once, per PLN-280.
  - 3. The answer text is present in the accessibility tree only when the back is showing, so a listener cannot read the answer before flipping.
  - 4. The rating buttons are reachable without a pointer, and each states its interval in text, not only as a color.
  - 5. An auto-advance is pausable (SC 2.2.2), and pausing does not end the session.
  - 6. A card with an image carries alt text that was written by the author, and a card with no alt text announces that the image has none rather than reading a filename.
  - 7. The reading order is question, then answer, then ratings, and it matches the visual order in both directions.
  - 8. A test flips a card and asserts the answer text is absent before the flip and present after it.
- **Data:** none.
- **API and events:** none.
- **UI:** the review card.
- **Repo placement:** `packages/core/src/a11y/wcag.ts:350` (exists).
- **Dependencies:** PLN-280.
- **Acceptance:**
  - [ ] The face state is exposed.
  - [ ] The answer is not in the tree before a flip.
  - [ ] Auto-advance is pausable.
  - [ ] Rating buttons state their interval in text.
- **Test plan:** a before-and-after-flip tree test; a pause test; a missing-alt-text test.
- **Sources:** `packages/core/src/a11y/wcag.ts:378`, `:390`, `:403`.
- **Baseline:** `[~]` the state machine exists; the review card is not wired to it.
- **Arabic and RTL:** The reading order follows the document direction, and an Arabic card's Latin term keeps its own direction inside the sentence.

### PLN-282 Text size and motion are settings, not assumptions

- **Parent / sub-features:** PLN-281. Children PLN-283.
- **What it does:** The app follows the system text size and the reduced-motion setting, and the planner stays usable at the largest size it supports.
- **Rules and edge cases:**
  - 1. The app follows the system text scale up to a stated maximum (`proposal`: 200%) and lays out without clipping at that maximum.
  - 2. A cell in the week grid shows its time and title at the largest size, and a block too small for its text opens a readable sheet rather than truncating to nothing.
  - 3. With reduced motion set, transitions are removed, the streak flame does not animate, and a card flip is instant.
  - 4. Motion that carries meaning, such as a progress fill, still shows its end state when reduced motion is set.
  - 5. No animation loops for more than a stated duration (`proposal`: 5 seconds) without a way to stop it (SC 2.2.2).
  - 6. Haptics and sound are separate settings from motion, so turning one off does not turn off the others.
  - 7. A layout test at the maximum scale asserts no text is clipped and no control falls below the 44px target.
  - 8. A test sets reduced motion and asserts no transition duration is applied to the flip and that the progress fill still shows its value.
- **Data:** a settings row for text scale and reduced motion, following the existing settings shape.
- **API and events:** none.
- **UI:** settings and the shared layout wrappers.
- **Repo placement:** `apps/web/src/` (new work); the 44px rule is `packages/core/src/a11y/wcag.ts:101`.
- **Dependencies:** PLN-278, PLN-281.
- **Acceptance:**
  - [ ] System text scale is followed to the stated maximum.
  - [ ] Reduced motion removes transitions and keeps meaning.
  - [ ] No loop runs past the stated duration unstoppable.
  - [ ] Haptics, sound and motion are separate settings.
- **Test plan:** a max-scale layout test; a reduced-motion flip test; a loop-duration test.
- **Sources:** `packages/core/src/a11y/wcag.ts:101`; the 21 `prefers-reduced-motion` uses in the web app are a starting point, not a policy.
- **Baseline:** `[~]` reduced-motion rules exist in places; no text-scale maximum is stated and no max-scale test exists.
- **Arabic and RTL:** Text scale applies equally in both directions, and an Arabic layout at the maximum size wraps rather than widening a row past the viewport.

### PLN-283 A focus session for someone who cannot use it the standard way

- **Parent / sub-features:** PLN-282. Children PLN-284.
- **What it does:** A person who cannot take a locked session, or who needs to stop one, is offered a stated alternative rather than a wall.
- **Rules and edge cases:**
  - 1. A session can run in a light mode with no lock and no permission requirement, and the mode is chosen before the session starts.
  - 2. The locked tiers in `TIER_REQUIREMENTS` are never required to use the planner or the review queue, and no planning feature is gated behind a lock.
  - 3. A session can be ended early through a stated action that is always available, and the ending is recorded as ended early rather than as abandoned.
  - 4. A person using a switch or a screen reader gets the same timer controls, and the timer is not the only way to end a session.
  - 5. A timer tick announces at a stated interval (`proposal`: every 5 minutes, and the last minute) rather than every second, per PLN-280.
  - 6. A session that cannot start because a permission is missing states which permission, in plain words, and offers the light mode.
  - 7. An accessibility service used by a person for their own device is not treated as a tamper signal, and the entry that owns tamper checks states that plainly.
  - 8. A test starts a session with no permissions granted and asserts it runs in light mode and ends early without an abandoned record.
- **Data:** a session mode column on the existing session table (`proposal`).
- **API and events:** events `session.mode.light`, `session.ended.early` (`new`).
- **UI:** the pre-session mode choice and an always-available end action.
- **Repo placement:** `packages/core/src/focus-lock/tiers.ts` (exists) and the session model.
- **Dependencies:** PLN-282.
- **Acceptance:**
  - [ ] Light mode needs no permission and no lock.
  - [ ] Ending early is always available and recorded as such.
  - [ ] A missing permission names itself and offers light mode.
  - [ ] A personal accessibility service is not a tamper signal.
- **Test plan:** a no-permission light-mode test; an end-early test; a tick-interval test.
- **Sources:** `packages/core/src/focus-lock/tiers.ts:28` (`TIER_REQUIREMENTS`), `:36` (`TIER_STRENGTH`).
- **Baseline:** `[~]` the tier matrix exists; no light mode and no end-early record.
- **Arabic and RTL:** The mode choice and the end action mirror, and the permission explanation is written in both languages rather than only English.

### PLN-284 What mirrors in Arabic, and what does not

- **Parent / sub-features:** PLN-283. Children PLN-285.
- **What it does:** The Arabic layout mirrors the interface, and the things that must not mirror are named so a mirrored chart or number is not shipped by accident.
- **Rules and edge cases:**
  - 1. Navigation, lists, icons with direction (back, next) and progress direction mirror in Arabic.
  - 2. Numerals follow the user's setting, and a numeral is never mirrored or reversed.
  - 3. A time axis on a chart reads in the same chronological direction in both languages, and a chart that mirrors states it.
  - 4. A mixed string, such as an English card term inside an Arabic sentence, keeps the term's own direction and does not break the sentence.
  - 5. A percentage, a date and a duration render in the user's format with the zone named, per PLN-270.
  - 6. An icon that is a logo, a checkmark or a clock does not mirror; an arrow does.
  - 7. A truncated string truncates at the reading end, which is the left in Arabic and the right in English.
  - 8. A test renders the planner in Arabic and asserts the back arrow points right and a date string keeps its digits unmirrored.
- **Data:** none.
- **API and events:** none.
- **UI:** direction-aware icons and layout.
- **Repo placement:** `apps/web/src/` (new work).
- **Dependencies:** PLN-283, PLN-270.
- **Acceptance:**
  - [ ] Directional icons mirror and logos do not.
  - [ ] Numerals are not mirrored.
  - [ ] A chart's time direction is stated.
  - [ ] A mixed string keeps the embedded term's direction.
- **Test plan:** an Arabic render test for the back arrow; a numeral test; a truncation-side test.
- **Sources:** our design; the zone rule is PLN-270.
- **Baseline:** `[ ]` no mirroring policy and no Arabic render test.
- **Arabic and RTL:** This entry is the policy; every other entry's Arabic line applies it.

### PLN-285 What accessibility conformance we do not claim

- **Parent / sub-features:** PLN-284.
- **What it does:** The app states what it has tested and what it has not, so nobody reads an internal checklist as a certification.
- **Rules and edge cases:**
  - 1. The statement names the standard it aims at (WCAG 2.2 AA for the planning, review and journal surfaces) and does not claim AAA across the app.
  - 2. It states that the a11y module's thresholds and state machines are unit tested, and that a tested function is not a tested screen.
  - 3. It states that no third-party audit has been done and names the date of the last internal pass, or says there has been none.
  - 4. It states which screen readers and browsers have been tried by hand, and a screen not in that list is stated as untried rather than assumed to work.
  - 5. It gives a route to report an accessibility problem, using the support path in REL-1507, with no account required.
  - 6. It states that the CI gate does not run a contrast or a11y check, per REL-402, and that the checks are manual until that changes.
  - 7. It states that the extension and the native focus tiers have their own, narrower coverage.
  - 8. A test asserts the statement's date is present and that a claim of AAA does not appear in the page text.
- **Data:** none.
- **API and events:** none.
- **UI:** an accessibility statement page.
- **Repo placement:** `apps/web/src/` (new work).
- **Dependencies:** PLN-278, REL-402, REL-1507.
- **Acceptance:**
  - [ ] The standard aimed at is named and AAA is not claimed.
  - [ ] The absence of an audit is stated with a date or with none.
  - [ ] Untried combinations are named as untried.
  - [ ] A no-account route to report a problem is given.
- **Test plan:** a statement-content test; a no-AAA-claim test; a date-present test.
- **Sources:** `packages/core/src/a11y/wcag.ts` (what exists); `packages/core/tests/a11y-wcag.test.ts` (the only a11y test); `.github/workflows/ci.yml` (no a11y step).
- **Baseline:** `[ ]` no statement page.
- **Arabic and RTL:** The statement exists in both languages, and the Arabic version is written rather than machine-translated from the English.
