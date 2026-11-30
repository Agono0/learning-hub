# 14.75 Archiving old responses

Header: repo read at branch head `52520c40` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the long tail: keeping a fast inbox when a form has ten thousand responses, without deleting anything. The response inbox is FRS-002's family; export is FRS-007; deletion and its rules are 16's file.

Read in the tree before writing:

- FRS-002's inbox assumes the working set is recent; nothing states what "old" responses do. Deleting is 16's file and is the owner's explicit act; archiving here is storage behavior, never disposal.

### RAR-001 The owner can archive responses by age or filter; archived responses leave the default inbox view and nothing is deleted

- **Parent / sub-features:** root of 14.75. Children RAR-002 (reading and searching the archive), RAR-003 (unarchiving and the counts).
- **What it does:** The owner archives responses individually, by filter or by an age rule; archived rows leave the inbox's default view behind a stated filter state.
- **Rules and edge cases:**
  - 1. Archiving changes a flag, never the bytes: the response, its files (FFU-002's family) and its history stay exactly, because archive is a view decision and deletion is 16's file, and the two must never share a code path.
  - 2. An age rule ("archive responses older than a stated span") runs on a stated schedule with the count it will touch previewed first, because an unattended rule with no preview is a deletion that learned plausible deniability.
  - 3. Bulk archiving by filter names the count and the filter on the confirm, per the bulk-action discipline used across the folders, because "archive the filtered set" is one mis-filter away from an empty inbox.
  - 4. Archiving never affects the response counts the form reports publicly (FRS-008's close-by-count reads all responses, stated on the rule), because a form that stays open by hiding its count is a lie to every future respondent.
  - 5. A test archives by filter and asserts the flag, the default view and the untouched counts.
  - 6. A test previews an age rule and asserts the count matches the run.
- **Data:** `responses.archived_at` (`new` column, migration placeholder); the age rule on the form definition.
- **API and events:** the responses write path. Events `form.responses_archived`.
- **UI:** the archive action, the rule editor with its preview, and the inbox's filter state.
- **Repo placement:** the inbox beside FRS-002's family (`new`), tests (`new`).
- **Dependencies:** FRS-002, FRS-008, FFU-002.
- **Acceptance:**
  - [ ] Flag, never bytes.
  - [ ] Rules previewed before running.
  - [ ] Public counts unaffected.
- **Test plan:** a filter-archive test; a rule-preview test.
- **Sources:** our design.
- **Baseline:** `[ ]` no archiving exists.
- **Arabic and RTL:** The action, rule editor and confirms are translated and mirrored.

### RAR-002 The archive is readable and searchable like the inbox, one filter away, with exports stating whether it is included

- **Parent / sub-features:** RAR-001. Children RAR-002.1 (the view), RAR-002.2 (the export statement).
- **What it does:** The inbox's filter row offers "archived" as a stated state; search and filtering cover archived rows when it is on; exports state whether archived rows are in the file.
- **Rules and edge cases:**
  - 1. The archived view is the same inbox with the same columns and the same per-response screens, because an archive that reads differently is a second product to learn and a first place for bugs to hide.
  - 2. Search covers archived rows only when the archived state is on, and the result count says which states it searched, because a search that silently skips the archive is how "we never received it" tickets are born.
  - 3. Export includes or excludes archived rows by a stated toggle on the export screen, recorded in the file per FRS-007's stated-filter discipline, because a spreadsheet that silently omits half the responses is a compliance incident in a hurry.
  - 4. Uploads of archived responses stay downloadable under FFU-003's rules, because archiving the row must not strand its files.
  - 5. A test searches with the state on and off and asserts the counts and their labels.
  - 6. A test exports both ways and asserts the statement in the file.
- **Data:** no new storage.
- **API and events:** the responses and export read paths.
- **UI:** the filter state, the search label and the export toggle.
- **Repo placement:** the inbox and export beside FRS-002's and FRS-007's families, tests (`new`).
- **Dependencies:** RAR-001, FRS-002, FRS-007, FFU-003.
- **Acceptance:**
  - [ ] Same views, one state away.
  - [ ] Search labels its scope.
  - [ ] Export states inclusion.
- **Test plan:** a search test; an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no archive reading exists.
- **Arabic and RTL:** The state labels and statements are translated.

### RAR-003 Unarchiving is the same flag the other way, and the inbox always shows its counts honestly

- **Parent / sub-features:** RAR-001. Children RAR-003.1 (the restore), RAR-003.2 (the counts).
- **What it does:** The owner unarchives any selection; the inbox header always shows both counts - active and archived - so the flag's effect is never a mystery.
- **Rules and edge cases:**
  - 1. Unarchiving restores the row to the default view with no other change, because a flag is a flag and round-tripping it must be boring.
  - 2. The inbox header shows "N active, M archived" whenever M is nonzero, per the inbox's honesty discipline, because a hidden archive is indistinguishable from lost data at a glance.
  - 3. An age rule never re-archives a row the owner unarchived by hand: manual restores are remembered, per the rule's stated exception, because a rule that fights the owner every night is automation turning hostile (`proposal`).
  - 4. The audit view records bulk archives and rule runs with counts, per the workspace's audit discipline, because ten thousand rows moving states is exactly the kind of event that needs a trail.
  - 5. A test archives, unarchives and asserts the round trip and the header counts.
  - 6. A test asserts a hand-restored row survives the rule's next run.
- **Data:** the flag and the manual-restore marker (RAR-001's column plus `new` marker).
- **API and events:** the responses write path. Event `form.responses_unarchived`.
- **UI:** the header counts and the unarchive action.
- **Repo placement:** the inbox beside FRS-002's family (`new`), tests (`new`).
- **Dependencies:** RAR-001, RAR-002, FRS-002.
- **Acceptance:**
  - [ ] Boring round trip.
  - [ ] Both counts visible.
  - [ ] Hand-restores survive the rule.
- **Test plan:** a round-trip test; a rule-exception test.
- **Sources:** our design.
- **Baseline:** `[ ]` no unarchive path exists.
- **Arabic and RTL:** The counts and actions are translated with localized numerals.
