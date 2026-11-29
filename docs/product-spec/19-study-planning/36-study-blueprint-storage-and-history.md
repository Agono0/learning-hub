# 19.36 Study blueprint storage, library and history

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/blueprint/storage.ts` (157 lines, loader read), `history.ts` (128 lines, header and constants read), `library.ts` (list of exports read) and `directory.ts` (limits read): one versioned envelope (`STORAGE_VERSION` 2) holds the library and the history, with a one way migration from the first format, a bare library under the v1 key; loading never throws and never guesses, and corrupt JSON, a newer version or a value over `MAX_STORED_CHARS` 2,000,000 is reported as unreadable so the host keeps the raw data; v2 wins when both exist and v1 is never deleted; a save reports quota or unavailable and the caller keeps working from memory; `resetUnreadable` keeps a copy under a backup key and clears the key only when the copy worked; history keeps `MAX_HISTORY_ENTRIES` 200, newest first, no duplicate ids, and each step has source self-reported because every score is typed by the learner; `MAX_INSTALLED_BLUEPRINTS` 50; `DIRECTORY_LIMITS` 50 files, 64 KiB per file and 1 MiB in total.

### PLN-392 Load never overwrites what it cannot read

- **Parent / sub-features:** PLN-380.
- **What it does:** Unreadable stored data is kept, not replaced.
- **Rules and edge cases:**
  - 1. 1. Corrupt JSON, a newer version and a value over 2,000,000 characters are unreadable.
  - 2. 2. An unreadable load reports the reason and does not start empty over it.
  - 3. 3. The raw data stays where it was.
  - 4. 4. The host offers to keep a backup copy and then clear.
  - 5. 5. The key is cleared only if the backup copy worked.
  - 6. 6. A save failure from quota or unavailable storage is reported and work continues in memory.
  - 7. 7. Loading never throws.
  - 8. 8. A test loads corrupt, newer and oversized values and asserts three unreadable reasons and no clear.
- **Data:** the stored envelope.
- **API and events:** none.
- **UI:** a recovery dialog.
- **Repo placement:** `packages/core/src/blueprint/storage.ts:67` and `:144`.
- **Dependencies:** PLN-380.
- **Acceptance:**
  - [ ] Nothing is overwritten.
  - [ ] A failed backup clears nothing.
- **Test plan:** a three-reason test; a backup-fail test; a no-throw test.
- **Sources:** `packages/core/src/blueprint/storage.ts:1` to `:12` and `:63` to `:160`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The dialog mirrors.

### PLN-393 Version 2 and the old format

- **Parent / sub-features:** PLN-392.
- **What it does:** The studio reads the first format once and writes the second.
- **Rules and edge cases:**
  - 1. 1. The envelope version is 2.
  - 2. 2. A value with a version other than 2 is unsupported.
  - 3. 3. When only the v1 value exists, a bare library is read and migrated with an empty history.
  - 4. 4. When both exist, v2 wins.
  - 5. 5. The v1 value is never deleted.
  - 6. 6. A migrated load reports the status migrated-v1.
  - 7. 7. Entries that fail the schema are dropped and counted.
  - 8. 8. A test loads a v1 library of 3 blueprints, one invalid, and asserts 2 kept and 1 dropped.
- **Data:** none new.
- **API and events:** none.
- **UI:** a dropped-count line.
- **Repo placement:** `packages/core/src/blueprint/storage.ts:14` and `:67`.
- **Dependencies:** PLN-392.
- **Acceptance:**
  - [ ] v1 is never deleted.
  - [ ] Drops are counted.
- **Test plan:** a migration test; a v2-wins test; a drop test.
- **Sources:** `packages/core/src/blueprint/storage.ts:14` and `:63` to `:108`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### PLN-394 A bounded library

- **Parent / sub-features:** PLN-392.
- **What it does:** A learner can install up to 50 blueprints.
- **Rules and edge cases:**
  - 1. 1. The cap is 50 installed.
  - 2. 2. Installing an existing id replaces it with a clear message.
  - 3. 3. Uninstalling removes it from the library.
  - 4. 4. History of a removed blueprint is kept.
  - 5. 5. `startInLibrary` starts a session for an installed id.
  - 6. 6. A read of untrusted data drops invalid entries and counts them.
  - 7. 7. Finding: the cap of 50 is applied when the library is read (extra entries are dropped and counted); `installIntoLibrary` has no cap check, so install past 50 is not refused today. A cap on install is a proposal.
  - 8. 8. A test reads a stored library of 51 and asserts 50 kept and 1 dropped; a test of install past 50 is a proposal.
- **Data:** the library list.
- **API and events:** none.
- **UI:** a library list.
- **Repo placement:** `packages/core/src/blueprint/library.ts:68`.
- **Dependencies:** PLN-392.
- **Acceptance:**
  - [ ] The cap is 50.
  - [ ] History survives removal.
- **Test plan:** a cap test; a replace test; a history-kept test.
- **Sources:** `packages/core/src/blueprint/library.ts:22` to `:117`.
- **Baseline:** `[x]` exists, details `[unverified]`.
- **Arabic and RTL:** The list mirrors.

### PLN-395 History of sessions

- **Parent / sub-features:** PLN-392.
- **What it does:** Finished and stopped sessions are archived in a bounded list.
- **Rules and edge cases:**
  - 1. 1. The history keeps at most 200 entries, newest first.
  - 2. 2. Oldest entries are dropped first.
  - 3. 3. No duplicate ids are kept.
  - 4. 4. A session still running is not archived.
  - 5. 5. The caller supplies the id and the time.
  - 6. 6. Invalid entries on read are dropped and counted.
  - 7. 7. The history is local.
  - 8. 8. A test adds 205 entries and asserts 200 with the 5 oldest gone.
- **Data:** the history list.
- **API and events:** none.
- **UI:** a history list.
- **Repo placement:** `packages/core/src/blueprint/history.ts:15` and `:101`.
- **Dependencies:** PLN-392.
- **Acceptance:**
  - [ ] The cap is 200.
  - [ ] Running sessions are refused.
- **Test plan:** a cap test; a duplicate test; a running test.
- **Sources:** `packages/core/src/blueprint/history.ts:14` to `:128`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Dates follow the learner's calendar.

### PLN-396 Scores are marked self-reported

- **Parent / sub-features:** PLN-392.
- **What it does:** Every score in history says it was typed by the learner.
- **Rules and edge cases:**
  - 1. 1. Each step has a source field.
  - 2. 2. The only source today is self-reported.
  - 3. 3. A graded source can be added later without mixing the two.
  - 4. 4. Averages never merge sources silently.
  - 5. 5. No history view calls a score verified.
  - 6. 6. A score is never shared as proof.
  - 7. 7. History never moves coins or schedules reviews.
  - 8. 8. A test asserts every archived step has the source self-reported.
- **Data:** the source field.
- **API and events:** none.
- **UI:** a self-reported tag.
- **Repo placement:** `packages/core/src/blueprint/history.ts:18`.
- **Dependencies:** PLN-392.
- **Acceptance:**
  - [ ] Every step is tagged.
  - [ ] No view claims a verified score.
- **Test plan:** a source test; a no-verified test; a no-effect test.
- **Sources:** `packages/core/src/blueprint/history.ts:4` to `:12` and `:18`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The tag is bilingual.
