# 12.58 History of study defaults and hard card counts

**Status:** reachable - `apps/web/app/settings/sections/StudyDefaultsSection.tsx` exists and the import graph reaches it; `packages/core/tests/doctor.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 9e1c04be4 (origin/main, read 02:07:17 EET, 2026-12-02) against `decks` (`packages/db/src/schema.ts:112`, with `desiredRetention` at `:120` and `maxReviewsPerDay` at `:132`), the global default on `user_settings` (`:1515`), the settings surface `StudyDefaultsSection` (`apps/web/app/settings/sections/StudyDefaultsSection.tsx:92`), the derived hard-card count in `packages/core/src/doctor.ts` (`LEECH_LAPSE_THRESHOLD` at `:85`, health score at `:110`-`:125`), the absence of any aggregate table in `schema.ts`, and the sync lists (`packages/db/src/sync.ts:81`-`:82`, `:99`-`:127`). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States what is recorded and how COL-810 defaults and COL-820 aggregates sync.

### HIS-640 Defaults record

- **Parent / sub-features:** parent HIS-000, children HIS-640.1 to HIS-640.2
- **What it does:** States the record of default changes.
- **Rules and edge cases:**
  1. Each change keeps old and new values, actor and time.
  2. Owners and editors see it.
  3. Kept 1 year (proposal).
  4. Member choices (accept or keep mine) are not in the record.
  5. A removed member's name stays as text (HIS-431).
  6. A test asserts that member choices are not recorded.
- **Data:** defaults history rows.
- **API and events:** none.
- **UI:** a history link.
- **Repo placement:** `packages/core/src/history/study-defaults.ts` (new).
- **Dependencies:** COL-810, HIS-431
- **Acceptance:**
  - [ ] Values recorded.
  - [ ] Choices private.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] Defaults exist as columns and no change to them is recorded. A deck carries `desiredRetention` (`packages/db/src/schema.ts:120`), `maxReviewsPerDay` (`:132`), `fsrsWeights` and `pausedUntil`; a member's global fallback is `user_settings.desiredRetention` (`:1515`); the settings surface is `StudyDefaultsSection` (`apps/web/app/settings/sections/StudyDefaultsSection.tsx:92`). A change overwrites the column, so the old value, the actor and the time are gone, and rules 1, 2 and 3 have nothing to read. Rule 4's "member choices are not in the record" is trivially true because no choice is recorded at all.
- **Arabic and RTL:** Numbers use Western digits.

### HIS-641 Syncing defaults

- **Parent / sub-features:** parent HIS-640, children HIS-641.1 to HIS-641.2
- **What it does:** States merge.
- **Rules and edge cases:**
  1. Defaults merge by latest edit time per field.
  2. A member's own settings sync to the member's devices only.
  3. A device offline sees the last known suggestion with an age note.
  4. A deleted deck drops its suggestion and member choices.
  5. Resolution of effective values happens at read on the device.
  6. A test asserts per-field last write.
- **Data:** none.
- **API and events:** sync path.
- **UI:** an age note.
- **Repo placement:** `packages/core/src/sync/study-defaults.ts` (new).
- **Dependencies:** COL-810, HIS-034
- **Acceptance:**
  - [ ] Per-field merge.
  - [ ] Resolution at read.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] Defaults do sync, as columns of rows that sync, and they resolve per row rather than per field. `decks` and `user_settings` are in neither the append-only list nor the skip list (`packages/db/src/sync.ts:81`-`:82`, `:99`-`:127`), so merge reconciles them by row timestamp (`:1613` `rowTimestamp`), which means two devices editing different defaults on the same deck resolve by whichever row is newer, not field by field as rule 1 asks. Rules 2, 3 and 4 have no mechanism: there is no per-device split and no suggestion row to age or drop.
- **Arabic and RTL:** The note is Arabic-ready.

### HIS-642 Aggregates are derived

- **Parent / sub-features:** parent HIS-640, children HIS-642.1 to HIS-642.2
- **What it does:** States that hard card counts are not synced as truth.
- **Rules and edge cases:**
  1. The aggregate is recomputed on the server and never merged from clients.
  2. A client only reads the result when it is an editor.
  3. A client never receives per-member rows.
  4. A backup carries the last aggregate for editors without member data.
  5. A restore recomputes and ignores restored aggregates.
  6. A test asserts recompute on restore.
- **Data:** none.
- **API and events:** read path.
- **UI:** none.
- **Repo placement:** `packages/core/src/sync/hard-derived.ts` (new).
- **Dependencies:** COL-820, HIS-050
- **Acceptance:**
  - [ ] Derived only.
  - [ ] No per-member rows.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] Aggregates are derived and never stored, which satisfies rule 1 by construction and makes rules 4 and 5 vacuous. No aggregate table exists in `packages/db/src/schema.ts`; the hard-card count is computed from review history in `packages/core/src/doctor.ts`, with `LEECH_LAPSE_THRESHOLD = 8` at `:85` and the deck health score at `:110`-`:125`. Because nothing is stored there is nothing to merge, nothing to back up and nothing to recompute on restore, and rule 3's "a client never receives per-member rows" is a property of what is never built.
- **Arabic and RTL:** None.

### HIS-643 Aggregate history

- **Parent / sub-features:** parent HIS-640, children HIS-643.1 to HIS-643.2
- **What it does:** States retention.
- **Rules and edge cases:**
  1. Daily aggregates are kept 90 days (proposal).
  2. Only totals and shares are kept, never member ids.
  3. Editors see a trend per card as rounded shares.
  4. A card edit marks a point on the trend (HIS-500).
  5. Deleting the deck deletes the aggregates.
  6. A test asserts that no member ids are stored.
- **Data:** aggregate history rows.
- **API and events:** none.
- **UI:** a trend line.
- **Repo placement:** `packages/core/src/history/hard-trend.ts` (new).
- **Dependencies:** COL-820, HIS-500
- **Acceptance:**
  - [ ] 90 days.
  - [ ] No member ids.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No aggregate history exists: with no aggregate table there are no daily totals, no shares and no trend to keep for 90 days, and nothing to delete when a deck is deleted. The derived count in `packages/core/src/doctor.ts` is recomputed from `revlog` each time it is asked for.
- **Arabic and RTL:** The trend runs from the start side.

### HIS-644 Opt-out and history

- **Parent / sub-features:** parent HIS-640, children HIS-644.1 to HIS-644.2
- **What it does:** States how exclusion interacts with history.
- **Rules and edge cases:**
  1. Exclusion applies from the next computation and does not rewrite past aggregates.
  2. Past aggregates age out by the 90-day rule.
  3. A member's leaving does not change stored aggregates.
  4. Account deletion removes the member's reviews at source (HIS-430).
  5. The floor is checked at computation time only.
  6. A test asserts that past aggregates are not rewritten.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/history/hard-optout.ts` (new).
- **Dependencies:** COL-825, HIS-430
- **Acceptance:**
  - [ ] Past not rewritten.
  - [ ] Floor at compute time.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No exclusion history exists, because there is no aggregate to opt out of and no opt-out record: nothing stores a member's exclusion, so rule 1's "applies from the next computation" has no computation to attach to, and rules 2 and 3 have no stored aggregates to leave alone.
- **Arabic and RTL:** None.

### HIS-645 Export and audit

- **Parent / sub-features:** parent HIS-640, children HIS-645.1 to HIS-645.2
- **What it does:** States what appears.
- **Rules and edge cases:**
  1. The deck export carries defaults as fields and aggregates as rounded shares for editors.
  2. Member exports never carry aggregates.
  3. The workspace audit shows counts of decks with defaults.
  4. No audit row names a member or card text.
  5. Exports state what was left out.
  6. A test asserts that member exports have no aggregates.
- **Data:** none.
- **API and events:** none.
- **UI:** an export note.
- **Repo placement:** `packages/core/src/history/defaults-export.ts` (new).
- **Dependencies:** HIS-640, HIS-414
- **Acceptance:**
  - [ ] Rounded shares.
  - [ ] No names in audit.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] Nothing to export or audit: there is no defaults record and no aggregate table, so a deck export has no field history to carry, a member export has no aggregates to leave out, and an audit has no count of decks with defaults. What an export does carry is the current column values on `decks` and `user_settings`.
- **Arabic and RTL:** The note is Arabic-ready.
