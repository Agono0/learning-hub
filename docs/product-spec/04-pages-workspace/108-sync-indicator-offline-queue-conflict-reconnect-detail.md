# 04.108 State and error detail for the sync indicator, offline queue, conflict dialog and reconnect

Per state and per error detail that deepens PGS-350, PGS-351, PGS-352 and PGS-353. Where this file and a parent differ, this file governs and the parent is the summary.

Research: ../research/gap7-pkm-accessibility-offline-performance.md. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-350 to 353 give the main rules; indicator timing, queue limits, conflict raise rules and remote delete handling are not written out.

### PGS-1220 [ ] Indicator states and timing

- **Parent / sub-features:** deepens PGS-350. Children .1 rules, .2 states, .3 errors.
- **What it does:** Saved shows after the last local change is acknowledged, per PGS-350 rule 1.
- **Rules and edge cases:**
  1. Saved shows after the last local change is acknowledged, per PGS-350 rule 1.
  2. Saving shows only if the acknowledgement takes over 800 ms, per rule 2.
  3. Offline shows when the network check fails twice in 5 seconds with the pending count, per rule 3.
  4. Conflict shows when the server reports a divergent version, per rule 4.
  5. Error shows after 3 retries with backoff of 1, 3 and 9 seconds and offers retry, per rule 5.
  6. A new local change while in error restarts the retries.
  7. Offline that recovers returns to saving then saved.
  8. The timings are labeled proposals.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/` sync client (new).
- **Dependencies:** PGS-350
- **Acceptance:**
  - [ ] No flicker under 800 ms.
  - [ ] Error after 3 retries.
  - [ ] Offline count.
- **Test plan:** indicator state tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` and `../research/obsidian-inventory-05-sync.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1221 [ ] Popover, announcements and non color cues

- **Parent / sub-features:** deepens PGS-350. Children .1 rules, .2 states, .3 errors.
- **What it does:** The indicator is a button that opens a popover with state, last saved time and pending count, per PGS-350 rule 6.
- **Rules and edge cases:**
  1. The indicator is a button that opens a popover with state, last saved time and pending count, per PGS-350 rule 6.
  2. The last saved time uses the user locale.
  3. Pressing Escape closes the popover and returns focus.
  4. State changes are announced politely and error assertively, per rule 7.
  5. A rapid sequence of states announces only the last one.
  6. Each state has an icon and a word, per rule 8.
  7. The popover offers retry only in error.
  8. The word is translated and the icon has a text alternative.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/` sync client (new).
- **Dependencies:** PGS-350
- **Acceptance:**
  - [ ] Popover content.
  - [ ] Error assertive.
  - [ ] Icon and word.
- **Test plan:** indicator accessibility tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` and `../research/obsidian-inventory-05-sync.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1222 [ ] Queue storage and order

- **Parent / sub-features:** deepens PGS-351. Children .1 rules, .2 states, .3 errors.
- **What it does:** Each change is appended to a local queue with a monotonic number and page id, per PGS-351 rule 1.
- **Rules and edge cases:**
  1. Each change is appended to a local queue with a monotonic number and page id, per PGS-351 rule 1.
  2. The queue is stored in the browser database and survives reload and a closed tab, per rule 2.
  3. On reconnect the queue sends in order per page, per rule 3.
  4. Pages send in parallel up to 4, a labeled proposal.
  5. A browser database that is unavailable shows an error and edits stay in memory with a warning.
  6. The pending count is changes not yet acknowledged, per rule 7.
  7. Two tabs editing one page share one queue.
  8. A queue number never repeats after a reload.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/` sync client (new).
- **Dependencies:** PGS-351
- **Acceptance:**
  - [ ] Survives reload.
  - [ ] Order per page.
  - [ ] Shared by tabs.
- **Test plan:** queue tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` and `../research/obsidian-inventory-05-sync.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1223 [ ] Limits, rejection and attachments

- **Parent / sub-features:** deepens PGS-351. Children .1 rules, .2 states, .3 errors.
- **What it does:** A queue over 5000 changes or 20 MB shows a warning and keeps the queue, per PGS-351 rule 4.
- **Rules and edge cases:**
  1. A queue over 5000 changes or 20 MB shows a warning and keeps the queue, per PGS-351 rule 4.
  2. The limits are labeled proposals.
  3. A rejected change moves to a rejected list with the reason and the person is told once, per rule 5.
  4. The rejected list lets the person copy the change text.
  5. An attachment waits in a separate upload queue and uploads after its page changes, per rule 6.
  6. A failed attachment upload keeps the page change and shows the attachment as pending.
  7. Clearing site data with a non empty queue warns that unsent changes are lost, per rule 8.
  8. The warning shows the pending count.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/` sync client (new).
- **Dependencies:** PGS-351
- **Acceptance:**
  - [ ] Never drops silently.
  - [ ] Rejected listed.
  - [ ] Clear data warns.
- **Test plan:** queue limit tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` and `../research/obsidian-inventory-05-sync.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1224 [ ] When a conflict is raised

- **Parent / sub-features:** deepens PGS-352. Children .1 rules, .2 states, .3 errors.
- **What it does:** A conflict is raised only for a change the automatic merge cannot resolve, per PGS-352 rule 1.
- **Rules and edge cases:**
  1. A conflict is raised only for a change the automatic merge cannot resolve, per PGS-352 rule 1.
  2. Text edits in the same block merge by the sync engine and never reach the dialog, per rule 2.
  3. Until chosen the page shows my version and keeps the other as a draft, per rule 5.
  4. A conflict left open for 7 days keeps the later edit and shows a notice, per rule 7.
  5. The 7 days is a labeled proposal.
  6. Two conflicts on one page are queued and shown one at a time.
  7. A conflict on a page the person lost access to is dropped with a notice.
  8. Closing the dialog leaves the conflict open.
- **Data:** none new.
- **API and events:** none; sync path.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-352
- **Acceptance:**
  - [ ] Text merges silently.
  - [ ] Draft kept.
  - [ ] Seven day rule.
- **Test plan:** conflict raise tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` and `../research/obsidian-inventory-05-sync.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1225 [ ] Dialog and choices

- **Parent / sub-features:** deepens PGS-352. Children .1 rules, .2 states, .3 errors.
- **What it does:** The dialog shows my and the other version side by side with author and time, per PGS-352 rule 3.
- **Rules and edge cases:**
  1. The dialog shows my and the other version side by side with author and time, per PGS-352 rule 3.
  2. Choices are keep mine, keep theirs and for text properties combine both, per rule 4.
  3. Combine both puts both values in one field for editing.
  4. A choice applies as one change and saves the loser as a named version Conflict, per rule 6.
  5. The dialog is a modal with focus trap and the first choice focused, per rule 8.
  6. A choice that fails to save keeps the dialog open with the reason.
  7. Author names of removed people show as removed.
  8. Arabic values keep their direction in both columns.
- **Data:** none new.
- **API and events:** POST resolve conflict.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-352
- **Acceptance:**
  - [ ] Loser saved as version.
  - [ ] Combine for text.
  - [ ] First choice focused.
- **Test plan:** conflict dialog tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` and `../research/obsidian-inventory-05-sync.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1226 [ ] Reconnect order and summary

- **Parent / sub-features:** deepens PGS-353. Children .1 rules, .2 states, .3 errors.
- **What it does:** On reconnect the app sends the queue first, then pulls changes since the last known version, per PGS-353 rule 1.
- **Rules and edge cases:**
  1. On reconnect the app sends the queue first, then pulls changes since the last known version, per PGS-353 rule 1.
  2. The summary says how many pages changed while away, up to 99+, and links to a list, per rule 2.
  3. The pull is paged at 200 changes per request, per rule 7.
  4. A pull that fails part way resumes from the last page.
  5. Reconnect uses backoff capped at 30 seconds and a manual retry button, per rule 6.
  6. A manual retry resets the backoff.
  7. Reconnect events are logged locally and not sent to the server, per rule 8.
  8. The local log keeps the last 100 events.
- **Data:** none new.
- **API and events:** none; sync path.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/` sync client (new).
- **Dependencies:** PGS-353
- **Acceptance:**
  - [ ] Queue first.
  - [ ] Paged pull.
  - [ ] Backoff capped.
- **Test plan:** reconnect tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` and `../research/obsidian-inventory-05-sync.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1227 [ ] Open pages and remote deletes

- **Parent / sub-features:** deepens PGS-353. Children .1 rules, .2 states, .3 errors.
- **What it does:** An open page updates in place and a changed block flashes for 1.5 seconds unless reduced motion is on, per PGS-353 rule 3.
- **Rules and edge cases:**
  1. An open page updates in place and a changed block flashes for 1.5 seconds unless reduced motion is on, per PGS-353 rule 3.
  2. With reduced motion the changed block gets a static mark instead.
  3. A page changed while the person had unsent edits shows a banner with a compare action, per rule 4.
  4. The compare action opens the compare view of PGS-331.
  5. A page deleted remotely while open shows a gone state and keeps the local draft for 30 days, per rule 5.
  6. The gone state offers to save the draft as a new page.
  7. A draft older than 30 days is removed with a notice before removal.
  8. A change to the caret block does not move the caret.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/` sync client (new).
- **Dependencies:** PGS-353
- **Acceptance:**
  - [ ] Flash or static mark.
  - [ ] Compare banner.
  - [ ] Draft kept 30 days.
- **Test plan:** catch up tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` and `../research/obsidian-inventory-05-sync.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
