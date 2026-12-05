# 08.304 Ambient focus: the record of sessions the user deleted

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A note the user writes during a session is AMB-27600, a session's own record a family member sees is AMB-26600, and the record lives in `packages/db/src/repos/focus-extras.ts`.

### AMB-30400 The record of sessions the user deleted

- **Parent / sub-features:** child of AMB-26600, children AMB-30400.1 (the deletion), AMB-30400.2 (the listener), AMB-30400.3 (limits)
- **What it does:** Keeps a deleted session out of the record the user sees, and never leaves a count that hints at it.
- **Rules and edge cases:**
  - 1. A deleted session leaves the user's own record at once, on the rule in AMB-26600.
  - 2. The app never leaves a count that includes a deleted session, on the rule in AMB-30404.
  - 3. A user who deletes a session sees the record's own totals change with it, on the rule in AMB-30400.
  - 4. The app never shows a deleted session's own note anywhere in the record, on the rule in AMB-30400.
  - 5. A user who had shared the record sees the deleted session gone from it, on the rule in AMB-30401.
  - 6. The app never counts a deletion as a lost session, on the rule in AMB-30404.
  - 7. A user who deletes the last session sees an empty record with one plain line, on the rule in AMB-30400.
- **Data:** the user's own sessions and their record.
- **API and events:** none.
- **UI:** the record; states: session deleted.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the record.
- **Dependencies:** AMB-26600.
- **Acceptance:**
  - [ ] Session gone at once.
  - [ ] Counts match.
  - [ ] Notes gone.
  - [ ] Shared record updated.
  - [ ] Empty record stated.
- **Test plan:** unit (delete path), manual script (delete a session and open the record).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds the record at commit 37105ab and no rule covers sessions the user deleted.
- **Arabic and RTL:** The record's own words read in the user's direction.

### AMB-30401 A record the user shared before deleting a session

- **Parent / sub-features:** child of AMB-30400, children AMB-30401.1 (the share), AMB-30401.2 (the listener), AMB-30401.3 (limits)
- **What it does:** Takes a deleted session out of a shared record, and never lets a share keep a copy of it.
- **Rules and edge cases:**
  - 1. A shared record shows no deleted session after the deletion, on the rule in AMB-30400.
  - 2. The app never keeps a copy of a deleted session inside a share, on the rule in AMB-30404.
  - 3. A user who deletes after sharing sees the share's own totals change, on the rule in AMB-30401.
  - 4. The app never tells the person the record was shared with what was deleted, on the rule in AMB-30401.
  - 5. A user who ends the share sees the record private again, on the rule in AMB-30400.
  - 6. The app never counts an ended share as a deleted record, on the rule in AMB-30404.
  - 7. A person who opens the share again sees the record without the session, on the rule in AMB-30401.
- **Data:** the user's own share.
- **API and events:** none.
- **UI:** the record; states: shared then deleted.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the record.
- **Dependencies:** AMB-30400.
- **Acceptance:**
  - [ ] Share updated.
  - [ ] No copy kept.
  - [ ] Totals changed.
  - [ ] Nothing said about the deletion.
  - [ ] Private again on ending.
- **Test plan:** unit (share path), manual script (share the record, delete a session, open the share).
- **Sources:** our design.
- **Baseline:** no rule covers a record shared before a deletion at commit 37105ab.
- **Arabic and RTL:** The share's own words read in the user's direction.

### AMB-30402 A session deleted by mistake

- **Parent / sub-features:** child of AMB-30400, children AMB-30402.1 (the mistake), AMB-30402.2 (the listener), AMB-30402.3 (limits)
- **What it does:** Offers one plain way to bring back a session deleted by mistake, and never brings back one the user meant to lose.
- **Rules and edge cases:**
  - 1. A user who deletes a session sees one plain line with a way to undo, on the rule in AMB-30400.
  - 2. The app never brings back a session the user meant to delete, on the rule in AMB-30404.
  - 3. A user who undoes sees the session and its own note back in place, on the rule in AMB-30402.
  - 4. The app never keeps a deleted session anywhere after the undo window, on the rule in AMB-30402.
  - 5. A user who deletes several sessions undoes them one at a time, on the rule in AMB-30400.
  - 6. The app never counts an undo as a new session, on the rule in AMB-30404.
  - 7. A user who undoes sees the record's own totals as they were, on the rule in AMB-30402.
- **Data:** the user's own sessions.
- **API and events:** none.
- **UI:** the record; states: undo offered.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the record.
- **Dependencies:** AMB-30400.
- **Acceptance:**
  - [ ] Undo offered.
  - [ ] Nothing back on its own.
  - [ ] Note restored.
  - [ ] Nothing kept past the window.
  - [ ] Totals as before.
- **Test plan:** unit (undo path), manual script (delete a session, undo, check the note).
- **Sources:** our design.
- **Baseline:** no rule covers a session deleted by mistake at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's direction.

### AMB-30403 A session the user deleted on one phone

- **Parent / sub-features:** child of AMB-30400, children AMB-30403.1 (the second phone), AMB-30403.2 (the listener), AMB-30403.3 (limits)
- **What it does:** Keeps a deletion the same on a second phone the user owns, and never shows the deleted session there.
- **Rules and edge cases:**
  - 1. A session deleted on one phone is gone from the record on the second, on the rule in AMB-30400.
  - 2. The app never shows a deleted session on a phone that was offline, on the rule in AMB-30404.
  - 3. A user who opens the second phone sees the record without the session, on the rule in AMB-30403.
  - 4. The app never asks the user to delete the same session twice, on the rule in AMB-30403.
  - 5. A user who deleted on a phone they no longer have sees the record clean on the new one, on the rule in AMB-30400.
  - 6. The app never counts a second phone as a second record, on the rule in AMB-30404.
  - 7. A user who undoes on one phone sees the session back on both, on the rule in AMB-30403.
- **Data:** the user's own sessions.
- **API and events:** none.
- **UI:** the record; states: two phones.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the record.
- **Dependencies:** AMB-30400.
- **Acceptance:**
  - [ ] Deletion reaches the second phone.
  - [ ] Offline phone shows nothing stale.
  - [ ] No second delete asked.
  - [ ] One record.
  - [ ] Undo on both.
- **Test plan:** unit (second-phone path), manual script (delete on one phone and open the other).
- **Sources:** our design.
- **Baseline:** no rule covers a session deleted on one phone at commit 37105ab.
- **Arabic and RTL:** Direction follows the record's own text.

### AMB-30404 What a deletion never changes

- **Parent / sub-features:** child of AMB-30400, children AMB-30404.1 (the limits), AMB-30404.2 (the listener), AMB-30404.3 (limits)
- **What it does:** Keeps a deletion a removal from the user's own record, and never a change to their scenes, their timer settings or anyone else's record.
- **Rules and edge cases:**
  - 1. A deletion never changes the user's own scenes, on the rule in AMB-30404.
  - 2. A deletion never changes the timer's own settings, on the rule in `packages/core/src/focus-timer.ts`.
  - 3. A deletion never changes the volume the user set, on the rule in AMB-30303.
  - 4. A deletion never changes another session's own record, on the rule in AMB-30404.
  - 5. A deletion never changes a record shared with the user by someone else, on the rule in AMB-30401.
  - 6. A deletion never changes the app's own totals for anything but the user's own sessions, on the rule in AMB-30404.
  - 7. A deletion never changes what the app stores about the user beyond their sessions, on the rule in AMB-30404.
- **Data:** none.
- **API and events:** none.
- **UI:** the record; states: any deletion.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the record.
- **Dependencies:** AMB-30400.
- **Acceptance:**
  - [ ] Scenes kept.
  - [ ] Timer settings kept.
  - [ ] Volume kept.
  - [ ] Other sessions kept.
  - [ ] Other people's records kept.
- **Test plan:** unit (no stored change), manual script (delete a session and compare scenes and settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a deletion never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
