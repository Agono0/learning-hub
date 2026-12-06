# 13.145 Recent items and recall lists (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RCL-001, RCL-002, RCL-003, RCL-004, RCL-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RCL block: recent-items lists across the app (home, search, palette), their retention and clearing behavior. Related: sidebar recent section (SBR-004). Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RCL-001 Recent-items retention

- **Parent / sub-features:** Parent surface: Settings -> General -> Recents.
- **What it does:** the learner chooses how long records stay in recent-items lists: 7 days, 30 days, 90 days or until cleared.
- **Rules and edge cases:**
  1. The default is 30 days.
  2. Retention applies to all recent lists uniformly (home, sidebar, palette, search).
  3. Retention counts from last open, updated on each open.
  4. Expiry removes entries silently; the lists never show expired placeholders.
  5. The choice persists per device; the lists themselves never sync, documented.
- **Data:** Per-device retention flag; local recent lists.
- **API and events:** Local persistence.
- **UI:** Retention chooser.
- **Repo placement:** Settings -> General -> Recents.
- **Dependencies:** SBR-004, SRH-002.
- **Acceptance:**
  - [ ] Uniform application (unit test).
  - [ ] Silent expiry (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### RCL-002 Recent-items clearing

- **Parent / sub-features:** Parent surface: Settings -> General -> Recents.
- **What it does:** the learner clears recent lists globally or per list surface; clearing is immediate and irreversible, stated.
- **Rules and edge cases:**
  1. Global clear lives in Settings; per-surface clear lives on each list.
  2. Clearing asks confirmation with the affected entry count (DLG rules).
  3. Clearing recents never touches the records themselves, stated in the confirmation.
  4. Privacy-driven clears (history clear, lock events) cascade to recents immediately (LCK rules).
  5. The action logs locally in diagnostics without content (DTA-002 pattern).
- **Data:** Local recent lists.
- **API and events:** Local persistence.
- **UI:** Clear actions.
- **Repo placement:** Settings -> General -> Recents; list surfaces.
- **Dependencies:** DLG-002, DTA-002, LCK-001, RCL-001.
- **Acceptance:**
  - [ ] Cascade on privacy clears (unit test).
  - [ ] Records untouched (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### RCL-003 Recents on the home surface

- **Parent / sub-features:** Parent surface: Settings -> General -> Recents.
- **What it does:** the home surface's recent rail follows the global recents settings with one additional choice: rail position (top or after-continue).
- **Rules and edge cases:**
  1. Position choice is per device, default after the continue-studying card.
  2. The rail shows record type icons with titles, masked per LCK rules for locked records.
  3. The rail hides entirely when recents are empty, never showing an empty box.
  4. The rail length follows SBR-004 length choices.
  5. The docs state the rail reads the same list as the sidebar section.
- **Data:** Per-device position flag.
- **API and events:** Reads the local recent list.
- **UI:** Position chooser.
- **Repo placement:** Settings -> General -> Recents; home surface.
- **Dependencies:** LCK-001, RCL-001, SBR-004.
- **Acceptance:**
  - [ ] Shared list source (code review check).
  - [ ] Empty-state hiding (UI test).
- **Test plan:** Code review; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Rail direction flips per ARE-033.

### RCL-004 Search-field recents

- **Parent / sub-features:** Parent surface: Settings -> General -> Recents.
- **What it does:** search surfaces can suggest recent queries; the learner chooses whether query history is kept at all.
- **Rules and edge cases:**
  1. The default keeps recent queries; turning history off clears existing entries immediately.
  2. Recent queries are local-only, never synced and never sent to any search backend, stated.
  3. Query history length caps at 10, documented.
  4. Clearing follows RCL-002 rules.
  5. The suggestion list distinguishes recent queries from recent records by icon, documented.
- **Data:** Local query history.
- **API and events:** Local persistence.
- **UI:** History toggle.
- **Repo placement:** Settings -> General -> Recents; search surfaces.
- **Dependencies:** RCL-001, RCL-002, SRH-001.
- **Acceptance:**
  - [ ] Off-clears-immediately (unit test).
  - [ ] Local-only (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic queries store verbatim; normalization happens at match time only (ARE-018 pattern).

### RCL-005 Recents exclusion rules

- **Parent / sub-features:** Parent surface: Settings -> General -> Recents.
- **What it does:** certain surfaces never enter recents by design: exam players during attempts, private-mode sessions, and locked records while locked; the exclusion list is documented.
- **Rules and edge cases:**
  1. Exam attempts add their result to recents only after submission, never during, documented.
  2. Private-mode (guest) sessions write no recents at all.
  3. Locked records enter recents only while unlocked; locking removes their entries immediately.
  4. The exclusion list renders in settings help (HLP block).
  5. The rules are invariant: no preference re-enables recents for excluded surfaces.
- **Data:** None beyond recent lists.
- **API and events:** Local persistence.
- **UI:** Exclusion list in help.
- **Repo placement:** Settings -> General -> Recents; help.
- **Dependencies:** GST-001, HLP-003, LCK-001, RCL-001.
- **Acceptance:**
  - [ ] Attempt-time exclusion (unit test).
  - [ ] Lock-removal immediacy (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
