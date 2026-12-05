# 06.392 Page designer: a board deleted and the sync key it leaves

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page deleted while it is open is 06.75, the page is gone on the next save is DSG-7500, and the delete is `deleteCanvas` in `packages/db/src/repos/canvas.ts` with `pendingTombstone` and `computeRecordNaturalKey` in `packages/db/src/sync.ts`.

### DSG-39200 Two boards with one title and scope

- **Parent / sub-features:** child of DSG-7500, children DSG-39200.1 (the shared key), DSG-39200.2 (the user), DSG-39200.3 (limits)
- **What it does:** Records that a board's sync key is its title, scope and scope id, so two boards with the same three share one key, and that a delete writes a tombstone for that key, and sets the rule that deleting one never deletes the other on another device.
- **Rules and edge cases:**
  - 1. Two boards with one title and scope are kept apart on every device, on the rule in DSG-7500.
  - 2. The app never lets the delete of one board remove the other on sync, on the rule in DSG-39204.
  - 3. A user who makes a second board with the same title is shown that a twin exists, on the rule in DSG-39200.
  - 4. The app never merges two boards because their titles match, on the rule in DSG-39200.
  - 5. A user who deletes one twin finds the other still there after a sync, on the rule in DSG-39202.
  - 6. The app never uses the numeric id as the sync key, since it differs per device, on the rule in DSG-39204.
  - 7. A test deletes one of two twins and finds the other after a sync, on the rule in DSG-39201.
- **Data:** the board's own title, scope and scope id.
- **API and events:** none.
- **UI:** the board list; states: twin titles.
- **Repo placement:** `packages/db/src/sync.ts` for `computeRecordNaturalKey`.
- **Dependencies:** DSG-7500.
- **Acceptance:**
  - [ ] Twins kept apart.
  - [ ] No cross delete.
  - [ ] Twin shown.
  - [ ] No merge.
  - [ ] Other twin survives.
- **Test plan:** unit (delete one of two twins and sync), manual script (make two boards with one title and delete one).
- **Sources:** `packages/db/src/sync.ts`, `packages/db/src/repos/canvas.ts`.
- **Baseline:** `[ ]` `packages/db/src/sync.ts` builds the board key as `title:scope:sid` at commit 37105ab, so twins share it.
- **Arabic and RTL:** Direction independent.

### DSG-39201 A board renamed before it is deleted

- **Parent / sub-features:** child of DSG-39200, children DSG-39201.1 (the new key), DSG-39201.2 (the user), DSG-39201.3 (limits)
- **What it does:** Records that `updateCanvas` changes the title and so the sync key, and `deleteCanvas` reads the row at delete time, and sets the rule that a rename never leaves the old key alive on another device.
- **Rules and edge cases:**
  - 1. A rename moves the board's identity on every device, on the rule in DSG-7500.
  - 2. The app never leaves a copy under the old title on a second device, on the rule in DSG-39204.
  - 3. A user who renames and then deletes finds the board gone everywhere, on the rule in DSG-39201.
  - 4. The app never writes a tombstone for the old title only, on the rule in DSG-39201.
  - 5. A user who renames on one device sees one board on another, on the rule in DSG-39202.
  - 6. The app never counts a rename as a delete plus a create, on the rule in DSG-39204.
  - 7. A test renames then deletes and finds no board on a synced device, on the rule in DSG-39200.
- **Data:** the board's own title.
- **API and events:** none.
- **UI:** the board title field; states: renamed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for `updateCanvas`.
- **Dependencies:** DSG-39200.
- **Acceptance:**
  - [ ] Identity moves.
  - [ ] No old copy.
  - [ ] Gone everywhere.
  - [ ] Both keys covered.
  - [ ] Not delete plus create.
- **Test plan:** unit (rename, delete, sync), manual script (rename a board on two devices and delete it).
- **Sources:** `packages/db/src/repos/canvas.ts`.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` changes the title with no key handoff at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-39202 A tombstone that fails to write

- **Parent / sub-features:** child of DSG-39200, children DSG-39202.1 (the failure), DSG-39202.2 (the user), DSG-39202.3 (limits)
- **What it does:** Records that `pendingTombstone` is best effort, so a failed write never fails the delete, and a missing key means no tombstone at all, and sets the rule that the user is told the delete may come back.
- **Rules and edge cases:**
  - 1. A delete whose tombstone failed is told to the user as not yet synced, on the rule in DSG-7500.
  - 2. The app never fails the user's delete because the tombstone failed, on the rule in DSG-39204.
  - 3. A user whose board came back after a sync finds a note saying why, on the rule in DSG-39202.
  - 4. The app never hides a failed tombstone in silence, on the rule in DSG-39202.
  - 5. A user can delete it again, and the second try writes the tombstone, on the rule in DSG-39203.
  - 6. The app never writes a tombstone for a delete that changed no row, on the rule in DSG-39204.
  - 7. A test with a failing tombstone write finds the row deleted and a note kept, on the rule in DSG-39201.
- **Data:** the delete's own sync state.
- **API and events:** none.
- **UI:** the board list; states: delete not yet synced.
- **Repo placement:** `packages/db/src/sync.ts` for `pendingTombstone`.
- **Dependencies:** DSG-39200.
- **Acceptance:**
  - [ ] User told.
  - [ ] Delete never fails.
  - [ ] Note after return.
  - [ ] No silence.
  - [ ] Second try works.
- **Test plan:** unit (failing tombstone write), manual script (delete a board with the sync store read only).
- **Sources:** `packages/db/src/sync.ts`.
- **Baseline:** `[ ]` `packages/db/src/sync.ts` swallows a tombstone error with a comment saying best effort at commit 37105ab and no note reaches the user.
- **Arabic and RTL:** Direction independent.

### DSG-39203 A delete made on a test database

- **Parent / sub-features:** child of DSG-39200, children DSG-39203.1 (the custom database), DSG-39203.2 (the tester), DSG-39203.3 (limits)
- **What it does:** Records that `pendingTombstone` returns a no-op when a custom database is passed, and sets the rule that tests of delete cover the tombstone with the real database path.
- **Rules and edge cases:**
  - 1. A delete on a custom database writes no tombstone, on the rule in DSG-7500.
  - 2. The app never relies on a test with a custom database to prove sync, on the rule in DSG-39204.
  - 3. A tester who needs a tombstone uses the real path, on the rule in DSG-39203.
  - 4. The app never passes a custom database in production code, on the rule in DSG-39203.
  - 5. A reader of the spec finds this limit stated, on the rule in DSG-39202.
  - 6. The app never counts a no-op tombstone as written, on the rule in DSG-39204.
  - 7. A test of the custom path asserts no tombstone exists, on the rule in DSG-39201.
- **Data:** the delete's own database choice.
- **API and events:** none.
- **UI:** none; this is a test rule.
- **Repo placement:** `packages/db/src/sync.ts` for `pendingTombstone`.
- **Dependencies:** DSG-39200.
- **Acceptance:**
  - [ ] No tombstone on custom.
  - [ ] Not proof of sync.
  - [ ] Real path for sync tests.
  - [ ] Not in production.
  - [ ] Limit stated.
- **Test plan:** unit (custom database delete), manual script (read the test file for the delete path).
- **Sources:** `packages/db/src/sync.ts`.
- **Baseline:** `[x]` `packages/db/src/sync.ts` returns `() => {}` when `customDb` is true at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-39204 Limits of a board delete

- **Parent / sub-features:** child of DSG-39200, children DSG-39204.1 (the limits), DSG-39204.2 (the user), DSG-39204.3 (checks)
- **What it does:** Holds the limits for a board delete, and never lets one case widen what a delete removes.
- **Rules and edge cases:**
  - 1. A board delete follows the limits here, on the rule in DSG-7500.
  - 2. The app never removes more than the board the user chose, on the rule in DSG-39204.
  - 3. A reader of the spec finds the limits in plain words, on the rule in DSG-39204.
  - 4. The app never changes a limit for one board, on the rule in DSG-39200.
  - 5. A user who hits a limit sees which one, on the rule in DSG-39201.
  - 6. The app never counts a limit hit as a fault, on the rule in DSG-39203.
  - 7. A user who reports a limit finds it logged, on the rule in DSG-39202.
- **Data:** the delete's own limits.
- **API and events:** none.
- **UI:** none; this is a repo rule.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for `deleteCanvas`.
- **Dependencies:** DSG-39200.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] Only the chosen board.
  - [ ] Limit named.
  - [ ] Not a fault.
  - [ ] Report logged.
- **Test plan:** unit (limit path), manual script (read the limits beside the delete).
- **Sources:** `packages/db/src/repos/canvas.ts`.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the delete at commit 37105ab and no rule covers its limits.
- **Arabic and RTL:** Direction independent.
