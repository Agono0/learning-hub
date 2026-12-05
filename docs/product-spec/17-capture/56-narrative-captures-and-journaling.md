# 17.56 Journal and daily note captures

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover a daily journal style capture and reflection prompts. Core capture is 17.1 to 17.16.

### NRT-001 Daily note

- **Parent / sub-features:** NRT-000 journal. Children NRT-002 to NRT-008.
- **What it does:** One note per day opens by default for quick writing.
- **Rules and edge cases:**
  1. Created on first open.
  2. Zone aware day.
  3. Template optional.
  4. Links to captures of the day.
  5. Past days list.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/journal/daily.ts` (new), tests `packages/core/tests/daily.test.ts` (new)
- **Dependencies:** DRF-001
- **Acceptance:**
  - [ ] One note per day.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### NRT-002 Prompts for reflection

- **Parent / sub-features:** NRT-001.
- **What it does:** Optional prompts such as what did I learn today.
- **Rules and edge cases:**
  1. Own prompts.
  2. Edit list.
  3. Skip.
  4. Random or fixed.
  5. Both languages.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/journal/prompts.ts` (new), tests `packages/core/tests/prompts.test.ts` (new)
- **Dependencies:** NRT-001
- **Acceptance:**
  - [ ] Prompts editable.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### NRT-003 Mood and energy tags

- **Parent / sub-features:** NRT-001.
- **What it does:** Optional simple tags with text labels.
- **Rules and edge cases:**
  1. Off default.
  2. Local.
  3. Chart not required.
  4. Export.
  5. No medical claims.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/journal/mood.ts` (new), tests `packages/core/tests/mood.test.ts` (new)
- **Dependencies:** NRT-001
- **Acceptance:**
  - [ ] Off by default.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### NRT-004 Journal privacy lock

- **Parent / sub-features:** NRT-001.
- **What it does:** Journal can require device unlock to open.
- **Rules and edge cases:**
  1. Per journal.
  2. Uses device biometric.
  3. No password stored by app.
  4. Hidden from search when locked.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/journal/lock.ts` (new), tests `packages/core/tests/lock.test.ts` (new)
- **Dependencies:** NRT-001
- **Acceptance:**
  - [ ] Hidden when locked.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### NRT-005 Calendar view of notes

- **Parent / sub-features:** NRT-001.
- **What it does:** A month view shows days with notes.
- **Rules and edge cases:**
  1. Dots with text count.
  2. Keyboard grid.
  3. Week start setting.
  4. Open day.
  5. Jump to date.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/journal/calendar.ts` (new), tests `packages/core/tests/calendar.test.ts` (new)
- **Dependencies:** RGN-002
- **Acceptance:**
  - [ ] Dots match notes.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### NRT-006 Weekly reflection

- **Parent / sub-features:** NRT-001.
- **What it does:** A weekly page gathers daily notes for a short review.
- **Rules and edge cases:**
  1. Auto links.
  2. Editable.
  3. Prompt.
  4. Export.
  5. Off option.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/journal/weekly.ts` (new), tests `packages/core/tests/weekly.test.ts` (new)
- **Dependencies:** NRT-001
- **Acceptance:**
  - [ ] Links daily notes.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### NRT-007 Journal export

- **Parent / sub-features:** NRT-001.
- **What it does:** Export journal as markdown files by date.
- **Rules and edge cases:**
  1. File per day.
  2. Front matter.
  3. Media folder.
  4. Encoding.
  5. Round trip.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/journal/export.ts` (new), tests `packages/core/tests/export.test.ts` (new)
- **Dependencies:** BCK-001
- **Acceptance:**
  - [ ] File per day.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### NRT-008 On this day

- **Parent / sub-features:** NRT-001.
- **What it does:** A view shows past entries on the same date.
- **Rules and edge cases:**
  1. Local only.
  2. Off option.
  3. Years list.
  4. Private entries excluded when locked.
  5. Empty state.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/journal/onthisday.ts` (new), tests `packages/core/tests/onthisday.test.ts` (new)
- **Dependencies:** NRT-001
- **Acceptance:**
  - [ ] Locked entries excluded.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
