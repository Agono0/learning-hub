# 10.56 Practising a card without changing its schedule

**Status:** reachable - `packages/core/src/cards/practice.ts` exists and the import graph reaches it; `packages/core/tests/card-practice.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `7566b517` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the "try this card now" preview: answering a card outside the review queue with no effect on scheduling. The review session and its grading are `04-review-session-and-card-state.md` (SES-001's family); the interval preview is SES-003, which previews what a real grade would do, the opposite of this file.

Read in the tree before writing:

- `packages/core/src/db.ts` `cards` carries all scheduling fields; this file's rule is that none of them change, and no review-log row is written, so 20's sync file has nothing to move.
- SES-003's `previewGrades` runs the real scheduler; PRC-002 reuses it read-only to show "if this were a real rep" without writing.
- The card browser (17's file, CBR-001's family) is the natural home of the action, alongside the flag (29's file) and the bookmark (37's file).

### PRC-001 Any card can be practised on the spot, and the practice leaves no trace on the schedule

- **Parent / sub-features:** root of 10.56. Children PRC-002 (what the practice shows), PRC-003 (the honest record that stays local).
- **What it does:** From the browser or the card's own screen, the learner can run the card once, front then back, and grade themselves for feedback only; no scheduling field, state or log changes.
- **Rules and edge cases:**
  - 1. A practice run never writes a review-log row and never touches `due`, `stability`, `difficulty`, `state`, `reps`, `lapses`, `lastReview` or `learningStep`, because a practice that moved the schedule would be a review lying about being one.
  - 2. The practice screen is visually distinct from the review screen in one stated way, so the learner always knows which kind of run they are in (contrast SES-002's session chrome).
  - 3. A suspended, buried or retired card can still be practised; the practice never changes that status, and the screen names the status once, because practising a retired card (RTD-001's family) is a legitimate check, not a resurrection.
  - 4. Practice works offline and leaves nothing to sync, per 20's sync discipline: there is simply no event to carry.
  - 5. A test practises a card and asserts every scheduling field and the log are unchanged.
  - 6. A test practises a suspended and a retired card and asserts both work and neither status changes.
  - 7. A test practises offline and asserts no pending sync item appears.
- **Data:** no new columns on `cards`; the practice's own ephemeral state lives in memory.
- **API and events:** a read-only run of the card's content plus `previewGrades` (SES-003). No new events; the absence of a review-log event is the contract.
- **UI:** a "practice" action on the card screen and in the browser's card menu (CBR-003's bulk menu excludes it, because practice is one card at a time).
- **Repo placement:** `apps/flutter` practice screen (`new`), core `packages/core/src/cards/practice.ts` (`new`), tests (`new`).
- **Dependencies:** SES-002, SES-003, RTD-001, CBR-001.
- **Acceptance:**
  - [ ] No scheduling field and no log row changes.
  - [ ] The practice chrome is distinct from review chrome.
  - [ ] Suspended, buried and retired cards can be practised.
  - [ ] Offline practice creates no sync item.
- **Test plan:** a no-change test; a status test; an offline test.
- **Sources:** our design.
- **Baseline:** `[ ]` no practice mode exists; SES-002's session is the only run.
- **Arabic and RTL:** The practice chrome is translated and mirrors.

### PRC-002 The practice shows what a real rep would have done, marked as pretend

- **Parent / sub-features:** PRC-001. Children PRC-002.1 (the pretend intervals), PRC-002.2 (the self-grade).
- **What it does:** During practice, the learner may see each rating's would-be interval from `previewGrades`, always marked as pretend, so practice also teaches the schedule.
- **Rules and edge cases:**
  - 1. The pretend intervals come from the same `previewGrades` call SES-003 uses, so the numbers agree with the real buttons, per its rule that a shown interval is a real interval.
  - 2. Every pretend interval carries a stated marker that no grade was recorded, and the marker survives until the practice ends, because a number that outlives its context gets quoted as fact.
  - 3. The learner's self-grade in practice is for their own feedback and is never aggregated into stats, forecasts or readiness (12's file reads only the real log), because a practice grade counted as a rep would corrupt every model the log feeds.
  - 4. A learner who wants the grade to count is offered the real action instead: flag the card (29's file) or set its date by hand (51's file), and the practice screen links both rather than pretending to be a shortcut.
  - 5. A test asserts the pretend marker on every interval and the stats' exclusion of the practice.
  - 6. A test follows the "make it count" path and asserts it lands on RSC-001's flow.
- **Data:** none.
- **API and events:** `previewGrades` read-only. No new events.
- **UI:** the practice grading row with its pretend marker.
- **Repo placement:** `apps/flutter` practice screen (`new`), tests (`new`).
- **Dependencies:** PRC-001, SES-003, RSC-001, FLG-001.
- **Acceptance:**
  - [ ] Pretend intervals come from `previewGrades`.
  - [ ] The pretend marker survives the practice.
  - [ ] Stats and forecasts read only the real log.
  - [ ] The real alternatives are linked.
- **Test plan:** a marker test; a stats-exclusion test; a handoff test.
- **Sources:** our design.
- **Baseline:** `[ ]` no pretend-interval surface exists outside SES-003's real preview.
- **Arabic and RTL:** The marker is translated.

### PRC-003 A practice count lives on the card's screen, local and resettable, and never leaves the device

- **Parent / sub-features:** PRC-001. Children PRC-003.1 (the count), PRC-003.2 (why it stays out of sync).
- **What it does:** The card's screen may show how many times it was practised on this device, resettable by the learner, and this count is never synced, exported or read by stats.
- **Rules and edge cases:**
  - 1. The count is per device and stated as such, because a synced practice count would be a review log by another name, and the log belongs to real reps (20's file).
  - 2. The learner can reset the count from the same screen, and the reset needs no confirmation beyond the tap, because the count is a private scratch mark, not data.
  - 3. An export (15's XAR family) never contains the practice count, and the export's stated contents (XAR-001) say so, because a local scratch mark that leaked into an archive would surprise its owner later.
  - 4. The count is reset by the same actions that reset real progress (RST-001's family), and the reset screen says so, because a practice mark that outlives a full reset reads as a bug.
  - 5. A test practises, exports and asserts the count is absent from the archive.
  - 6. A test resets progress and asserts the practice count clears.
- **Data:** `card_practice_counts (card_id, count)` (`new` table, local-only, excluded from sync), migration number placeholder.
- **API and events:** local reads and writes only. No events.
- **UI:** the count line on the card screen with its reset.
- **Repo placement:** core `packages/core/src/cards/practice.ts` (`new`), tests (`new`).
- **Dependencies:** PRC-001, XAR-001, RST-001.
- **Acceptance:**
  - [ ] The count is per device and says so.
  - [ ] One tap resets it.
  - [ ] Exports never contain it.
  - [ ] A progress reset clears it.
- **Test plan:** an export test; a reset test.
- **Sources:** our design.
- **Baseline:** `[ ]` no practice count exists.
- **Arabic and RTL:** The line is translated; numerals use the locale's digits.
