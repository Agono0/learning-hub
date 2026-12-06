# 18.42 Page flow and reading layout

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/reading/auto-scroll.ts` exists and the import graph reaches it; `packages/core/tests/auto-scroll.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover scroll and page modes, tap zones, scrubber, auto scroll, margins, markers, full screen and keep awake. Core reading is 18.4.

### PTN-001 Scroll and page turn modes

- **Parent / sub-features:** PTN-000 page flow. Children PTN-002 to PTN-008.
- **What it does:** The reader offers continuous scroll, single page and paged modes, each with a name and a preview.
- **Rules and edge cases:**
  1. Three modes.
  2. Per document choice.
  3. Mode switch keeps position.
  4. Reduced motion makes page turns instant.
  5. Keyboard: arrows and Page keys.
  6. Mode names are text.
- **Data:** per doc pref.
- **API and events:** none.
- **UI:** a mode menu.
- **Repo placement:** `packages/core/src/reading/flow.ts` (new), tests `packages/core/tests/flow.test.ts` (new)
- **Dependencies:** RDG-001, MAG-006
- **Acceptance:**
  - [ ] Three modes.
  - [ ] Position kept.
  - [ ] Reduced motion instant.
  - [ ] Keyboard.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/cockpit.ts`, `packages/core/src/reading/flow.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** page turn direction follows document direction.

### PTN-002 Tap zones and swipe

- **Parent / sub-features:** PTN-001.
- **What it does:** Tap zones and swipes turn pages with configurable zones and a safe middle area.
- **Rules and edge cases:**
  1. Left and right zones swap in RTL documents.
  2. Middle toggles toolbars.
  3. Zone width setting.
  4. Swipe needs a threshold.
  5. Off option for ink pages to avoid conflict.
  6. Hint on first use.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a zones setting.
- **Repo placement:** `packages/core/src/reading/tap-zones.ts` (new), tests `packages/core/tests/tap-zones.test.ts` (new)
- **Dependencies:** SWC-007
- **Acceptance:**
  - [ ] RTL swap.
  - [ ] Middle toggles.
  - [ ] Threshold.
  - [ ] Off for ink.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/ReaderBook.tsx`, `packages/core/src/reading/tap-zones.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** zones swap for RTL documents.

### PTN-003 Page jump and scrubber

- **Parent / sub-features:** PTN-001.
- **What it does:** A scrubber jumps through pages with a preview label and returns on release if canceled.
- **Rules and edge cases:**
  1. Label shows page label and heading.
  2. Release goes to the page.
  3. Cancel returns.
  4. Keyboard go to field.
  5. Thumbnails optional.
  6. Does not save position until released.
- **Data:** none.
- **API and events:** none.
- **UI:** a scrubber.
- **Repo placement:** `packages/core/src/reading/scrubber.ts` (new), tests `packages/core/tests/scrubber.test.ts` (new)
- **Dependencies:** BMK-003, PGM-008
- **Acceptance:**
  - [ ] Label.
  - [ ] Cancel returns.
  - [ ] Keyboard.
  - [ ] No save until release.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/ReaderBook.tsx`, `apps/web/src/components/reading/ReaderNavigator.tsx`, `packages/core/src/reading/scrubber.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PTN-004 Auto scroll

- **Parent / sub-features:** PTN-001.
- **What it does:** An optional auto scroll with speed control and pause on touch.
- **Rules and edge cases:**
  1. Off by default.
  2. Speed steps.
  3. Pause on touch or key.
  4. Stops at the end.
  5. Not in exam mode.
  6. Reduced motion respected as a user opt in.
- **Data:** none.
- **API and events:** none.
- **UI:** a speed control.
- **Repo placement:** `packages/core/src/reading/auto-scroll.ts` (new), tests `packages/core/tests/auto-scroll.test.ts` (new)
- **Dependencies:** PTN-001
- **Acceptance:**
  - [ ] Off default.
  - [ ] Pause.
  - [ ] Stops at end.
  - [ ] Exam off.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/auto-scroll.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PTN-005 Margins, columns and line width

- **Parent / sub-features:** PTN-001.
- **What it does:** Margin and column settings for reflowable text with a preview.
- **Rules and edge cases:**
  1. Margins in steps.
  2. One or two columns by width.
  3. Line width cap at 80 characters (proposal).
  4. Justification option.
  5. Hyphenation option by language.
  6. Preview.
- **Data:** display prefs.
- **API and events:** none.
- **UI:** a layout panel.
- **Repo placement:** `packages/core/src/reading/margins.ts` (new), tests `packages/core/tests/margins.test.ts` (new)
- **Dependencies:** CIT-006
- **Acceptance:**
  - [ ] Steps.
  - [ ] Columns.
  - [ ] Line cap.
  - [ ] Hyphenation.
- **Test plan:** visual.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/ReaderBook.tsx`, `packages/core/src/reading/margins.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** Arabic justification uses kashida only if the platform supports it (unverified).

### PTN-006 Reading position markers

- **Parent / sub-features:** PTN-001.
- **What it does:** A visible marker shows where the eyes left off after interruptions.
- **Rules and edge cases:**
  1. Marker on the last paragraph read.
  2. Cleared on page change.
  3. Setting off option.
  4. Marker is a bar plus text for readers.
  5. Resume uses it.
  6. No tracking of eyes.
- **Data:** position.
- **API and events:** none.
- **UI:** a marker.
- **Repo placement:** `packages/core/src/reading/marker.ts` (new), tests `packages/core/tests/marker.test.ts` (new)
- **Dependencies:** BMK-004
- **Acceptance:**
  - [ ] Marker.
  - [ ] Cleared.
  - [ ] Off option.
  - [ ] Text twin.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/ReaderBook.tsx`, `apps/web/src/components/reading/ReaderResumeMarker.tsx`, `packages/core/src/reading/marker.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PTN-007 Full screen and immersive mode

- **Parent / sub-features:** PTN-001.
- **What it does:** Full screen hides chrome with a visible exit and safe areas respected.
- **Rules and edge cases:**
  1. Exit control appears on tap.
  2. Keyboard Escape.
  3. Status bar returns on request.
  4. Safe areas per DSP-001.
  5. Reading position unaffected.
  6. Screen reader can still reach controls.
- **Data:** none.
- **API and events:** none.
- **UI:** a full screen toggle.
- **Repo placement:** `packages/core/src/reading/fullscreen.ts` (new), tests `packages/core/tests/fullscreen.test.ts` (new)
- **Dependencies:** DSP-001, PRG-006
- **Acceptance:**
  - [ ] Exit visible.
  - [ ] Escape.
  - [ ] Safe areas.
  - [ ] Screen reader.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/fullscreen.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PTN-008 Keep screen on while reading

- **Parent / sub-features:** PTN-001.
- **What it does:** An option keeps the screen awake only while the reader is in the foreground.
- **Rules and edge cases:**
  1. Off by default.
  2. Releases on leaving.
  3. Battery note.
  4. Respects low power mode.
  5. Timer limit 30 minutes idle (proposal).
  6. State shown.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a setting.
- **Repo placement:** `packages/core/src/reading/keep-awake.ts` (new), tests `packages/core/tests/keep-awake.test.ts` (new)
- **Dependencies:** BTH-001
- **Acceptance:**
  - [ ] Off default.
  - [ ] Releases.
  - [ ] Low power.
  - [ ] Idle limit.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/keep-awake.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
