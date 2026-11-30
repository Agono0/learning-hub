# 18.30 Progress, plans and reading modes

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover library progress, pace, plans, lists, skim and study modes, focus, minimap and export. Core reading is 18.4.

### PRG-001 Library progress view

- **Parent / sub-features:** PRG-000 progress. Children PRG-002 to PRG-008.
- **What it does:** A library view shows each document's progress as a bar with text, and sorts by it.
- **Rules and edge cases:**
  1. Progress is pages read or percent of text.
  2. Text states the number.
  3. Documents finished show a mark.
  4. Sort by progress, title or last opened.
  5. Marking finished or unread is one action.
  6. Progress is local first and syncs.
- **Data:** progress fields.
- **API and events:** none.
- **UI:** a library list.
- **Repo placement:** `packages/core/src/reading/library-progress.ts` (new), tests `packages/core/tests/library-progress.test.ts` (new)
- **Dependencies:** BMK-004
- **Acceptance:**
  - [ ] Bar with text.
  - [ ] Sorts.
  - [ ] Manual finish.
  - [ ] Syncs.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** bars fill from the leading side.

### PRG-002 Reading time estimates

- **Parent / sub-features:** PRG-001.
- **What it does:** Documents show an estimated time left based on the user's own pace.
- **Rules and edge cases:**
  1. Pace is computed from the user's past sessions.
  2. With no data a default is used and labeled default.
  3. Estimates update after each session.
  4. They are hidden if the user turns them off.
  5. Estimates never appear in exams.
  6. Pace is local.
- **Data:** computed.
- **API and events:** none.
- **UI:** a time line.
- **Repo placement:** `packages/core/src/reading/pace.ts` (new), tests `packages/core/tests/pace.test.ts` (new)
- **Dependencies:** BMK-006
- **Acceptance:**
  - [ ] Own pace used.
  - [ ] Default labeled.
  - [ ] Can be off.
  - [ ] Local.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PRG-003 Reading plans for a document

- **Parent / sub-features:** PRG-001.
- **What it does:** A user can set a finish date and the app splits pages into daily portions.
- **Rules and edge cases:**
  1. Portions can skip days.
  2. Missed days redistribute by choice.
  3. Portions show as a list.
  4. Reminders follow notification rules.
  5. Plans link to the study plan.
  6. Plans can be paused.
- **Data:** `reading_plans`, migration `075` (placeholder).
- **API and events:** event `reading.plan_set`.
- **UI:** a plan card.
- **Repo placement:** `packages/core/src/reading/plans.ts` (new), tests `packages/core/tests/plans.test.ts` (new)
- **Dependencies:** BMK-005
- **Acceptance:**
  - [ ] Daily portions.
  - [ ] Redistribute choice.
  - [ ] Pause.
  - [ ] Study plan link.
- **Test plan:** unit.
- **Sources:** `packages/core/src/study-plan.ts` (verified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PRG-004 Series and reading lists

- **Parent / sub-features:** PRG-001.
- **What it does:** Documents can be put in ordered lists such as a syllabus and tracked together.
- **Rules and edge cases:**
  1. Order is manual.
  2. List progress is the sum of items.
  3. Next item opens from the list.
  4. Lists sync.
  5. A list can be shared read only.
  6. Deleting a list keeps documents.
- **Data:** `reading_lists`, migration `075` (placeholder).
- **API and events:** none.
- **UI:** a list page.
- **Repo placement:** `packages/core/src/reading/lists.ts` (new), tests `packages/core/tests/lists.test.ts` (new)
- **Dependencies:** EPB-007
- **Acceptance:**
  - [ ] Manual order.
  - [ ] Sum progress.
  - [ ] Share read only.
  - [ ] Delete safe.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PRG-005 Reading modes: skim and study

- **Parent / sub-features:** PRG-001.
- **What it does:** Skim and study modes change what the reader shows: skim shows headings and highlights, study shows notes beside text.
- **Rules and edge cases:**
  1. Mode is per document.
  2. Skim collapses body text by choice.
  3. Study opens the notes pane.
  4. Mode switch keeps position.
  5. Modes are named in text.
  6. Keyboard toggle exists.
- **Data:** per doc pref.
- **API and events:** none.
- **UI:** a mode toggle.
- **Repo placement:** `packages/core/src/reading/modes.ts` (new), tests `packages/core/tests/modes.test.ts` (new)
- **Dependencies:** BMK-008
- **Acceptance:**
  - [ ] Two modes.
  - [ ] Position kept.
  - [ ] Per document.
  - [ ] Keyboard.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PRG-006 Focus mode for reading

- **Parent / sub-features:** PRG-001.
- **What it does:** A focus mode hides chrome and notifications for the session and restores them after.
- **Rules and edge cases:**
  1. Hides toolbars and badges.
  2. Notifications queue silently.
  3. Exit is always visible on tap or Escape.
  4. Timer is optional.
  5. State restores after leaving.
  6. Never active in other apps.
- **Data:** session.
- **API and events:** none.
- **UI:** a focus toggle.
- **Repo placement:** `packages/core/src/reading/focus.ts` (new), tests `packages/core/tests/focus.test.ts` (new)
- **Dependencies:** NFH-001
- **Acceptance:**
  - [ ] Chrome hidden.
  - [ ] Queue silent.
  - [ ] Exit visible.
  - [ ] Restores.
- **Test plan:** UI test.
- **Sources:** OS focus integration is unverified.
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PRG-007 Annotation counts and density view

- **Parent / sub-features:** PRG-001.
- **What it does:** A minimap shows where marks are dense in a document.
- **Rules and edge cases:**
  1. Minimap is a vertical strip.
  2. Colors map to kinds with patterns.
  3. Tap jumps.
  4. Strip is reachable by keyboard.
  5. It handles 10,000 marks by binning.
  6. Hidden on compact widths.
- **Data:** derived.
- **API and events:** none.
- **UI:** a minimap.
- **Repo placement:** `packages/core/src/reading/minimap.ts` (new), tests `packages/core/tests/minimap.test.ts` (new)
- **Dependencies:** ARV-003
- **Acceptance:**
  - [ ] Strip shows density.
  - [ ] Patterns.
  - [ ] Binning.
  - [ ] Keyboard.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** the strip sits on the trailing side in RTL.

### PRG-008 Progress data export

- **Parent / sub-features:** PRG-001.
- **What it does:** Progress, plans and lists export as CSV and JSON.
- **Rules and edge cases:**
  1. Fields documented.
  2. Dates in ISO form.
  3. Deleted items excluded.
  4. Large exports in the background.
  5. Import matches by file hash.
  6. Round trip tested.
- **Data:** none.
- **API and events:** `GET /api/reading/progress.csv`.
- **UI:** an export action.
- **Repo placement:** `packages/core/src/reading/progress-export.ts` (new), tests `packages/core/tests/progress-export.test.ts` (new)
- **Dependencies:** EPB-008
- **Acceptance:**
  - [ ] Fields documented.
  - [ ] ISO dates.
  - [ ] Round trip.
  - [ ] Background.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
