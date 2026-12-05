# 08.42 Ambient focus: session history and records

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/focus`, `apps/worker/src/study-room.ts` and `packages/core/src/focus-lock/battery.ts`. Everything below is our design unless a Sources line says otherwise.

### AMB-4000 The record a session leaves

- **Parent / sub-features:** child of AMB-900, children AMB-4000.1 (fields), AMB-4000.2 (writing), AMB-4000.3 (limits)
- **What it does:** Defines the small set of facts a finished session records, so history is honest and cheap to keep.
- **Rules and edge cases:**
  - 1. A record holds: start time, end time, planned length, actual focused time, pauses with their lengths, the scene used, and whether the session was completed or ended early.
  - 2. Actual focused time excludes pauses and is never rounded up to the planned length.
  - 3. The record holds no audio, no screenshots and no keystroke or app usage data.
  - 4. A session that was abandoned without an end action is recorded as ended early at its last known time, and marked as such.
  - 5. The scene is recorded by name and version, so a later pack update does not rewrite history (AMB-3801).
  - 6. A record is written once and is not edited afterwards by the app.
  - 7. A test asserts no field exists for audio, screenshots or usage data.
- **Data:** session records.
- **API and events:** none.
- **UI:** none beyond the session end summary.
- **Repo placement:** focus session, records.
- **Dependencies:** AMB-900.
- **Acceptance:**
  - [ ] Seven facts per record.
  - [ ] Actual time never rounded up.
  - [ ] No audio or usage data.
  - [ ] Abandoned sessions recorded honestly.
- **Test plan:** unit (record schema), integration (abandoned session path).
- **Sources:** our design.
- **Baseline:** `[ ]` no session record.
- **Arabic and RTL:** Times use locale formats; the record has no direction of its own.

### AMB-4001 Reading the history

- **Parent / sub-features:** child of AMB-4000, children AMB-4001.1 (list), AMB-4001.2 (ranges), AMB-4001.3 (limits)
- **What it does:** Shows past sessions in a plain list and a simple weekly total, without gamifying them.
- **Rules and edge cases:**
  - 1. The list shows sessions newest first with date, length and scene, one row each, 30 per page.
  - 2. A weekly total is shown as focused minutes for the current week, with the number of sessions it covers.
  - 3. There is no streak, no badge, no score and no goal comparison.
  - 4. A week with no sessions shows an empty line, never a zero with a sad state.
  - 5. The total counts focused time only, excluding pauses, matching the record (AMB-4000 rule 2).
  - 6. Rows can be filtered by scene, and the filter is not saved between visits.
  - 7. A test asserts the weekly total equals the sum of focused minutes for the week's records.
- **Data:** session records.
- **API and events:** none.
- **UI:** a history list with a weekly total.
- **Repo placement:** focus history.
- **Dependencies:** AMB-4000.
- **Acceptance:**
  - [ ] Rows newest first, 30 per page.
  - [ ] Weekly total with session count.
  - [ ] No streaks or badges.
  - [ ] Empty week shown as empty.
- **Test plan:** unit (total equals sum), integration (filter by scene).
- **Sources:** our design.
- **Baseline:** `[ ]` no history view.
- **Arabic and RTL:** The table mirrors; minutes use locale digits.

### AMB-4002 Changing or deleting a record

- **Parent / sub-features:** child of AMB-4000, children AMB-4002.1 (delete), AMB-4002.2 (edit), AMB-4002.3 (limits)
- **What it does:** Lets a user delete a session they did not mean to record, and keeps the app from rewriting what happened.
- **Rules and edge cases:**
  - 1. A user can delete any record, one at a time or by date range, with one confirmation naming the count.
  - 2. Deleting is permanent after the confirmation, and the confirmation says so.
  - 3. No field of a record can be edited, because a record of what happened is not an input form.
  - 4. A record deleted by mistake can be restored only from an export the user made before deleting.
  - 5. Deleting records never changes the scene list, the packs installed or any habit linked to a scene (AMB-400).
  - 6. Deleting a range is capped at 500 records per action, and the count is stated before the action.
  - 7. A test asserts a delete never touches linked habit state.
- **Data:** delete operations.
- **API and events:** none.
- **UI:** delete actions with a count confirmation.
- **Repo placement:** focus history.
- **Dependencies:** AMB-4001.
- **Acceptance:**
  - [ ] Single and range delete with a count.
  - [ ] Permanent, and stated.
  - [ ] No editable fields.
  - [ ] Habits and packs untouched.
- **Test plan:** unit (range cap), integration (delete with a linked habit).
- **Sources:** our design.
- **Baseline:** `[ ]` no delete path.
- **Arabic and RTL:** Confirmations translated; counts use locale digits.

### AMB-4003 Records across devices

- **Parent / sub-features:** child of AMB-4000, children AMB-4003.1 (sync), AMB-4003.2 (conflict), AMB-4003.3 (limits)
- **What it does:** Decides how session records from two devices end up in one history without duplicates.
- **Rules and edge cases:**
  - 1. Records sync when a device is online and the user is signed in, one record at a time.
  - 2. Each record carries a device local identifier, so the same session is never recorded twice.
  - 3. Two sessions on two devices at the same time are both kept, since both happened.
  - 4. A record edited nowhere cannot conflict, so conflicts are only possible on deletion.
  - 5. Deleting a record on one device deletes it on the others at the next sync, and the deletion is stated once.
  - 6. A device that has been offline for a long time syncs without prompting the user for each record.
  - 7. A test asserts a record synced twice appears once.
- **Data:** records with device identifiers.
- **API and events:** none.
- **UI:** none beyond a sync state.
- **Repo placement:** focus records, sync.
- **Dependencies:** AMB-4001.
- **Acceptance:**
  - [ ] One record per session across devices.
  - [ ] Simultaneous sessions both kept.
  - [ ] Deletions propagate, stated once.
  - [ ] No per record prompts on reconnect.
- **Test plan:** unit (dedupe), integration (two device fixture).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/history/record-merge.ts` holds the same id taken once, the same session from two devices inside a five minute window folded into one and never summed, two sessions from one device kept apart, the later correction winning a disagreement with the conflict recorded rather than a value dropped silently, a stable oldest-first order, the same answer when the same pair is merged twice, and the check that a merged list carries no duplicate session; the sync transport and the strings are not built.
- **Arabic and RTL:** Not applicable beyond dates.

### AMB-4004 How long records are kept

- **Parent / sub-features:** child of AMB-4000, children AMB-4004.1 (retention), AMB-4004.2 (export), AMB-4004.3 (limits)
- **What it does:** States how long session records are kept and how a user takes them elsewhere.
- **Rules and edge cases:**
  - 1. Records are kept until the user deletes them or the account is deleted, and there is no automatic expiry.
  - 2. The account deletion path removes records with the account, and the confirmation states the count.
  - 3. A user can export all records as a text table with the fields from AMB-4000 rule 1.
  - 4. The export is produced on the device, and no copy of it is kept by the app.
  - 5. The export states the time zone used for the times it contains.
  - 6. No copy promises a backup, since there is none beyond sync (AMB-4003).
  - 7. A test asserts the export contains exactly the record fields and nothing else.
- **Data:** retention state, export payload.
- **API and events:** none.
- **UI:** an export action and a retention line.
- **Repo placement:** focus records, export.
- **Dependencies:** AMB-4003.
- **Acceptance:**
  - [ ] No automatic expiry.
  - [ ] Account deletion removes records, count stated.
  - [ ] Export as a text table with the stated fields.
  - [ ] Time zone stated in the export.
- **Test plan:** unit (export field set), integration (delete account fixture).
- **Sources:** our design.
- **Baseline:** `[ ]` no retention statement.
- **Arabic and RTL:** Export follows the reader's direction; times keep their zone label.

### AMB-4005 What history does not promise

- **Parent / sub-features:** child of AMB-4000, children AMB-4005.1 (no judgement), AMB-4005.2 (no analysis), AMB-4005.3 (limits)
- **What it does:** Keeps history a record rather than a scorecard, and says so in one place.
- **Rules and edge cases:**
  - 1. No copy describes a session as good, bad, productive, wasted or failed.
  - 2. No copy compares a user's week to other users or to a target.
  - 3. No analysis, insight or pattern claim is drawn from history.
  - 4. A short session is shown as short, with no comment.
  - 5. The history page states in one line that it is a record of what happened, not an assessment.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no history string contains a judgement word from the list.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line on the history page.
- **Repo placement:** strings.
- **Dependencies:** AMB-4001.
- **Acceptance:**
  - [ ] No judgement wording.
  - [ ] No comparison to others.
  - [ ] No analysis claims.
  - [ ] Record not assessment, stated.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated with the same limits.
