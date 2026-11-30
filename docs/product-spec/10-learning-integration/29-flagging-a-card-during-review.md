# 10.29 Flagging a card during review

Header: repo read at branch head `1dcc051d` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the one-tap way to mark a card as wrong, unclear or outdated while reviewing, without stopping the session, and what happens to flagged cards afterwards. The review session is `02-review-session.md` (SES-001 to SES-010); editing a card is `04-card-editing.md` (CRD-001 to CRD-010); suspension is CRD-007.

Read in the tree before writing:

- `packages/db/src/schema.ts` `cards` holds `state`, `due` and `suspended`; there is no flag or note column, so the flag rows here are `[ ]` new with a migration placeholder.
- `02-review-session.md` SES-004 owns what a rating does; a flag is not a rating and must not touch scheduling, and this file states that rule where it matters.
- `04-card-editing.md` CRD-007 owns suspending a card; flagging is lighter than suspending and does not hide the card from future sessions unless the owner chooses to suspend from the flagged list.

### FLG-001 A flag is one tap, needs no typing, and never changes the schedule

- **Parent / sub-features:** root of 10.29. Children FLG-002 (the flagged list), FLG-003 (fixing a flagged card).
- **What it does:** During a review session the owner can flag the current card with one tap and an optional reason, and the session continues exactly as if nothing happened.
- **Rules and edge cases:**
  - 1. The flag action is one tap on the answer side, always in the same place, and it never requires typing; an optional reason can be added later from the flagged list.
  - 2. Flagging does not rate the card, does not write a `revlog` row and does not change `due`, `state` or any scheduling field; the owner still rates the card normally, and a flag with no rating is possible and means "come back to this later".
  - 3. Flagging a card that is already flagged updates its flag time and keeps it flagged once, so the flagged list has no duplicates.
  - 4. The flag action is available in every review mode, including exam prep and simulation (XPR-001, `apps/web/app/exam-sim/page.tsx`), because a bad card found in a simulation is still a bad card.
  - 5. The flag survives the session's end and sync, and it is per-workspace, not per-device, so a card flagged on the phone is flagged everywhere.
  - 6. A flagged card stays in rotation; flagging never hides or suspends the card on its own, and the flagged list says so in one line, because an invisible flag would be a silent suspension.
  - 7. A test flags a card mid-session and asserts `due`, `state` and the `revlog` count are unchanged.
  - 8. A test flags the same card twice and asserts one flag exists with the newer time.
  - 9. A test flags a card and asserts the next session still serves it.
- **Data:** `card_flags(card_id PK, flagged_at, reason text nullable)` (`new`), migration number placeholder.
- **API and events:** `POST /api/cards/:id/flag`, `DELETE /api/cards/:id/flag` (`new`). Events `card.flagged`, `card.unflagged`.
- **UI:** the flag action on the answer side.
- **Repo placement:** core `packages/core/src/cards/flags.ts` (`new`), web and mobile affordance (`new`), tests (`new`).
- **Dependencies:** SES-001, SES-004, CRD-001.
- **Acceptance:**
  - [ ] One tap, no typing required, same place every time.
  - [ ] No scheduling field, rating or revlog row is touched.
  - [ ] Re-flagging updates rather than duplicates.
  - [ ] The flag is per-workspace and survives sync.
  - [ ] The card stays in rotation and the list says so.
- **Test plan:** a no-schedule-change test; a dedupe test; a persistence test; a still-served test.
- **Sources:** `packages/db/src/schema.ts` read for the `cards` fields a flag must not touch.
- **Baseline:** `[ ]` no flag table exists.
- **Arabic and RTL:** The action is an icon with a translated label; reasons keep their own script.

### FLG-002 The flagged list is a work queue, sorted by how long the card has waited

- **Parent / sub-features:** FLG-001. Children FLG-002.1 (the list), FLG-002.2 (counts).
- **What it does:** Flagged cards collect in one list per workspace, oldest first, with the flag reason and the deck each card belongs to, and the count is visible where the owner starts a session.
- **Rules and edge cases:**
  - 1. The list shows each flagged card's front, its deck, its flag reason if one was written, and how long ago it was flagged, oldest first, because the card that has waited longest is the one most likely to be wrong right now.
  - 2. The flagged count appears next to the session start, so the owner sees the queue before starting today's reviews; a zero count shows nothing, never a badge.
  - 3. The list is filterable by deck, so a flagged card from a shared deck can be handled with that deck's owner.
  - 4. A card whose flag reason is empty is grouped at the top under "no reason given", because those are the ones that need the owner to remember what was wrong.
  - 5. Unflagging from the list removes the card from the queue and writes no audit row; a flag is a scratch mark, not a record.
  - 6. A test flags cards at different times and asserts the order is oldest first.
  - 7. A test asserts the count appears at session start and disappears at zero.
  - 8. A test filters by deck and asserts only that deck's cards appear.
- **Data:** the flag row (FLG-001).
- **API and events:** `GET /api/cards/flagged` (`new`). No new events.
- **UI:** the flagged list and the session-start count.
- **Repo placement:** core `packages/core/src/cards/flags.ts` (`new`), tests (`new`).
- **Dependencies:** FLG-001, DKC-001.
- **Acceptance:**
  - [ ] The list is oldest first with front, deck, reason and age.
  - [ ] The count shows at session start and vanishes at zero.
  - [ ] Deck filtering works.
  - [ ] Reasonless flags group at the top.
- **Test plan:** an ordering test; a count test; a filter test.
- **Sources:** our design.
- **Baseline:** `[ ]` no flagged list exists.
- **Arabic and RTL:** The list mirrors; card fronts keep their own direction.

### FLG-003 Fixing a flagged card is edit, suspend or dismiss, and the flag clears itself

- **Parent / sub-features:** FLG-001. Children FLG-003.1 (the three outcomes), FLG-003.2 (the clear).
- **What it does:** From the flagged list the owner edits the card, suspends it, or dismisses the flag, and any of the three clears the flag, so the queue only holds cards still waiting for a decision.
- **Rules and edge cases:**
  - 1. Editing opens the card editor (CRD-001) with the flag reason visible, and saving the edit clears the flag, because the reason for the flag has been acted on.
  - 2. Suspending from the list uses CRD-007 and clears the flag, because a suspended card is out of rotation and needs no scratch mark.
  - 3. Dismissing clears the flag with no change to the card, for the case where the card turned out to be fine; the confirm says the card stays as it is.
  - 4. Deleting the card removes its flag row with it, so no flag can outlive its card.
  - 5. A flag cleared by any path is gone, not archived; the flagged list is a queue, and its only history is the audit trail a content edit already writes (CRD-001).
  - 6. A test edits a flagged card and asserts the flag is gone and the edit landed.
  - 7. A test suspends a flagged card and asserts the flag is gone and the card leaves rotation.
  - 8. A test deletes a flagged card and asserts the flag row is gone.
- **Data:** the flag row (FLG-001).
- **API and events:** part of FLG-001's routes plus CRD routes. Events `card.flagged`, `card.unflagged` only.
- **UI:** the three actions on each flagged row.
- **Repo placement:** core `packages/core/src/cards/flags.ts` (`new`), tests (`new`).
- **Dependencies:** FLG-001, FLG-002, CRD-001, CRD-007.
- **Acceptance:**
  - [ ] Edit, suspend and dismiss each clear the flag.
  - [ ] The editor shows the flag reason.
  - [ ] Deleting the card removes the flag.
  - [ ] No flag archive exists.
- **Test plan:** an edit-clears test; a suspend-clears test; a delete-clears test.
- **Sources:** our design.
- **Baseline:** `[ ]` no flag outcomes exist.
- **Arabic and RTL:** The actions are translated; the editor keeps its own rules.
