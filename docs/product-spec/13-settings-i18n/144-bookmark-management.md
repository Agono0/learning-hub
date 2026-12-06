# 13.144 Bookmark management (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: BMR-001, BMR-002, BMR-003, BMR-004, BMR-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the BMR block: learner bookmarks on records (cards, notes, decks, exam questions) and their list surfaces. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### BMR-001 Bookmark scope and model

- **Parent / sub-features:** Parent surface: Settings -> Library -> Bookmarks.
- **What it does:** bookmarks attach to any record with a stable id; the bookmark stores the record reference and an optional learner note.
- **Rules and edge cases:**
  1. Bookmarks are per learner, local-first, syncing per the library sync choice.
  2. A bookmark never copies content; it references the record, stated in help.
  3. The optional note is plain text up to a documented length (500 characters), private to the learner.
  4. Bookmark counts show on the library surface, capped display per SBR-003 rules.
  5. The model documents that deleted records leave broken bookmarks, which report in place (per CHP-005 pattern).
- **Data:** Bookmark rows: record ref, note, created time.
- **API and events:** Local persistence; sync envelope when enabled.
- **UI:** Bookmark toggles on records.
- **Repo placement:** Settings -> Library -> Bookmarks; record surfaces.
- **Dependencies:** BKS-001, CHP-005, SYN-001.
- **Acceptance:**
  - [ ] Reference-not-copy (code review check).
  - [ ] Broken bookmark reporting (UI test).
- **Test plan:** Code review; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notes accept Arabic text; direction auto-detects per ARE-033.

### BMR-002 Bookmark list surfaces

- **Parent / sub-features:** Parent surface: Settings -> Library -> Bookmarks.
- **What it does:** the bookmark list offers sorting (recent, by type, alphabetical) and filtering by record type; choices persist per device.
- **Rules and edge cases:**
  1. Sort and filter state persists per device.
  2. Filtering by type uses the record-type taxonomy from the library, documented.
  3. The list renders note previews where present, truncated to two lines.
  4. Bulk actions are remove and export; bulk remove confirms with counts per DLG rules.
  5. The list is keyboard navigable per KBD-004.
- **Data:** Per-device list state.
- **API and events:** Reads bookmark rows.
- **UI:** List sort and filter controls.
- **Repo placement:** Settings -> Library -> Bookmarks; library surfaces.
- **Dependencies:** BMR-001, DLG-002, KBD-004.
- **Acceptance:**
  - [ ] Persisted state (unit test).
  - [ ] Bulk confirm with counts (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Sort orders use locale collation (ARE-018 pattern).

### BMR-003 Bookmark export format

- **Parent / sub-features:** Parent surface: Settings -> Library -> Bookmarks.
- **What it does:** bookmarks export as a structured list with record titles, types, links-into-app and learner notes; the format versions.
- **Rules and edge cases:**
  1. The export states that app links resolve only on devices with the same library, in plain words.
  2. Learner notes export verbatim with their language preserved.
  3. The export includes the bookmark creation times in ISO with offset (DTM rules).
  4. The export excludes records the learner no longer can access, listing them as inaccessible by type only.
  5. Format version marks in the file header.
- **Data:** Export document.
- **API and events:** Reads bookmark rows.
- **UI:** Export action.
- **Repo placement:** Settings -> Library -> Bookmarks.
- **Dependencies:** BMR-001, DTM-001.
- **Acceptance:**
  - [ ] Inaccessible-record handling (unit test).
  - [ ] Timestamp format (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic notes export as UTF-8, verified in test.

### BMR-004 Bookmark suggestions

- **Parent / sub-features:** Parent surface: Settings -> Library -> Bookmarks.
- **What it does:** the app can suggest bookmarking on surfaces the learner revisits often; suggestions are dismissible and the feature toggles off entirely.
- **Rules and edge cases:**
  1. The default is off; suggestions require opt-in.
  2. Suggestions compute locally from open counts, never from content analysis, stated.
  3. A dismissed suggestion for a record never repeats for that record.
  4. The suggestion renders as a quiet inline affordance, never a dialog.
  5. Turning the feature off clears the suggestion state, documented.
- **Data:** Suggestion dismissal records, local only.
- **API and events:** Reads local open counts.
- **UI:** Suggestion affordance; feature toggle.
- **Repo placement:** Settings -> Library -> Bookmarks; record surfaces.
- **Dependencies:** BMR-001, OVL-005.
- **Acceptance:**
  - [ ] Opt-in default (unit test).
  - [ ] Local-only computation (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### BMR-005 Bookmark privacy rules

- **Parent / sub-features:** Parent surface: Settings -> Library -> Bookmarks.
- **What it does:** bookmarks and their notes never appear in shared views, workspace surfaces or exports the learner did not initiate; locked records mask in bookmark lists.
- **Rules and edge cases:**
  1. Workspace surfaces never see learner bookmarks, including on shared decks, stated.
  2. Locked records show type only in the bookmark list until unlocked (LCK rules).
  3. Bookmarks exclude from any teacher-facing export by design, documented.
  4. The learner's own export includes bookmarks only when the bookmarks category is selected (DTA rules).
  5. The privacy statement lists in Settings -> Privacy with a pointer to this surface.
- **Data:** None beyond bookmark rows.
- **API and events:** Local persistence.
- **UI:** Privacy copy.
- **Repo placement:** Settings -> Library -> Bookmarks; Settings -> Privacy.
- **Dependencies:** BMR-001, DTA-001, LCK-001.
- **Acceptance:**
  - [ ] No workspace leakage (code review check).
  - [ ] Category-gated export (unit test).
- **Test plan:** Code review; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
