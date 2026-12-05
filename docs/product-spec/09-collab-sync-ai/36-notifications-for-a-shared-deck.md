# 09.36 Notifications for a shared deck

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (`decks` and card tables), COL-090 (event classes that may notify), COL-091 (default channel per class), COL-160 (what is shared when a deck is shared), COL-162 (assigning study to a member), COL-097 (coalescing and digest). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A shared deck changes quietly: a card is rewritten, a review is requested, a session is scheduled. Members hear about it only if some page-level event happens to fire. These entries state which deck events notify, at what volume and to whom, so a shared deck does not become noise either.

### COL-390 Which deck events notify

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-390.1 to COL-390.3
- **What it does:** Declares a closed set of deck events that may notify, with a default channel for each.
- **Rules and edge cases:**
  1. The set is: deck shared with you, study assigned to you, review requested from you, review decided, deck published to a channel, deck archived.
  2. A single card edit notifies nobody, because a deck changes constantly.
  3. A card comment notifies the thread's participants only (COL-020).
  4. Each event has a default channel: in-app for all, push for an assignment and a review request.
  5. A deck owner cannot add an event to the set; it is declared in code.
  6. A test asserts the six events and that a card edit notifies nobody.
- **Data:** event set declared in code; no table.
- **API and events:** emits the declared events; no new class.
- **UI:** preference rows per event in member settings.
- **Repo placement:** `packages/core/src/decks/notify.ts` (new); notification module.
- **Dependencies:** COL-090, COL-091, COL-160, COL-162.
- **Acceptance:**
  - [ ] Six events may notify.
  - [ ] A card edit notifies nobody.
  - [ ] Each event has a default channel.
  - [ ] The set cannot be extended by an owner.
- **Test plan:** unit tests per event; a negative test for card edits; a channel test.
- **Sources:** none external.
- **Baseline:** [~] Deck sharing and assignments emit events; there is no declared set and no per-event default.
- **Arabic and RTL:** Event labels are Arabic-ready; deck names keep their own direction.

### COL-391 Volume for a big deck

- **Parent / sub-features:** parent COL-390, children COL-391.1 to COL-391.2
- **What it does:** Coalesces deck notifications so a bulk change produces one message, not one per card.
- **Rules and edge cases:**
  1. Changes to one deck within 10 minutes coalesce into one in-app message with a count (proposal).
  2. An assignment and a review request never coalesce, because each needs an action.
  3. A coalesced message names the deck and the count, and opens the deck's recent changes.
  4. A deck with more than 200 card changes in a day sends one summary at the daily boundary.
  5. Coalescing never drops an action-required event.
  6. A test asserts one message for five changes in ten minutes and that a review request stays separate.
- **Data:** none.
- **API and events:** coalescing in the notification writer.
- **UI:** one message with a count and a link.
- **Repo placement:** `packages/core/src/decks/notify.ts`; notification writer.
- **Dependencies:** COL-390, COL-097, COL-092.
- **Acceptance:**
  - [ ] Changes coalesce within 10 minutes.
  - [ ] Action events never coalesce.
  - [ ] The daily summary fires past 200 changes.
  - [ ] The message names the count.
- **Test plan:** unit tests with fixed clocks; a no-drop test; a summary test.
- **Sources:** none external; the 10-minute and 200-change numbers are our proposals.
- **Baseline:** [ ] Deck events notify individually with no coalescing and no daily summary.
- **Arabic and RTL:** Counts use Western digits with Arabic plural forms.

### COL-392 Who hears about a shared deck

- **Parent / sub-features:** parent COL-390, children COL-392.1 to COL-392.2
- **What it does:** States the recipient set per event, so a member is not told about a deck they never opened.
- **Rules and edge cases:**
  1. Deck shared with you: the invited member only.
  2. Study assigned: the assigned member, and the deck owner once.
  3. Review requested: the reviewer; review decided: the deck owner and the requester.
  4. Deck published: subscribers of the channel, not every workspace member.
  5. A member who muted the deck's workspace gets no push and still sees the in-app message (COL-099).
  6. A deck with no owner after a member leaves notifies the workspace owners (COL-214).
  7. A test asserts each recipient set and the no-owner fallback.
- **Data:** none.
- **API and events:** recipient resolution in the writer.
- **UI:** the message names the deck and the reason.
- **Repo placement:** `packages/core/src/decks/notify.ts`.
- **Dependencies:** COL-390, COL-099, COL-214, COL-160.
- **Acceptance:**
  - [ ] Each event has a stated recipient set.
  - [ ] Publishing notifies subscribers only.
  - [ ] A muted member gets no push.
  - [ ] A deck with no owner falls back to workspace owners.
- **Test plan:** recipient tests per event; a mute test; a fallback test.
- **Sources:** none external.
- **Baseline:** [ ] No recipient set is stated per deck event.
- **Arabic and RTL:** Names keep their own direction; reason phrases are Arabic-ready.

### COL-393 A deck notification that arrives late

- **Parent / sub-features:** parent COL-390, children COL-393.1 to COL-393.2
- **What it does:** States what a member sees when a deck notification arrives after the deck already changed again.
- **Rules and edge cases:**
  1. Opening a late notification shows the deck as it is now, with one line stating that it changed since the notification.
  2. The line names the change count, not the content.
  3. A notification for a deleted deck opens the missing state with one sentence (COL-115).
  4. A notification for a deck the member can no longer read shows the denied state.
  5. A late notification never opens an old snapshot.
  6. A test asserts the changed-since line and the denied state.
- **Data:** none.
- **API and events:** none.
- **UI:** a line above the deck with the change count.
- **Repo placement:** `packages/core/src/decks/notify.ts`; deck page component.
- **Dependencies:** COL-390, COL-115, COL-031.
- **Acceptance:**
  - [ ] The deck opens at its current state.
  - [ ] The changed-since line shows a count.
  - [ ] A deleted deck shows the missing state.
  - [ ] A lost deck shows the denied state.
- **Test plan:** unit tests per case; a component test for the line.
- **Sources:** none external.
- **Baseline:** [ ] No late-notification behaviour is stated.
- **Arabic and RTL:** The line is one Arabic-ready sentence.

### COL-394 Deck notifications and quiet hours

- **Parent / sub-features:** parent COL-390, children COL-394.1 to COL-394.2
- **What it does:** States that quiet hours delay deck pushes and never delay the in-app message, and what a member sees in the morning.
- **Rules and edge cases:**
  1. A push during quiet hours is held and delivered at the end of the window, unless it expired.
  2. A held assignment is delivered at the window's end with its original time stated.
  3. An in-app message appears immediately in every case.
  4. A held push that would arrive after the assignment's due date is dropped and the member sees the in-app message only.
  5. The daily cap counts held pushes when they are delivered, not when they were held (COL-092).
  6. A test asserts the held delivery time and the drop past a due date.
- **Data:** none.
- **API and events:** quiet hours in the writer.
- **UI:** the message states the original time when it was held.
- **Repo placement:** `packages/core/src/decks/notify.ts`.
- **Dependencies:** COL-390, COL-092, COL-162.
- **Acceptance:**
  - [ ] Pushes are held during quiet hours.
  - [ ] A held push states its original time.
  - [ ] A push past a due date is dropped.
  - [ ] The daily cap counts at delivery.
- **Test plan:** unit tests with fixed clocks; a due-date test; a cap test.
- **Sources:** none external.
- **Baseline:** [ ] Quiet hours exist; deck pushes have no stated handling.
- **Arabic and RTL:** Times follow the learner's calendar setting.

### COL-395 Turning deck notifications down

- **Parent / sub-features:** parent COL-390, children COL-395.1 to COL-395.2
- **What it does:** Gives one control per deck: everything, action only, nothing, with the effect of each stated.
- **Rules and edge cases:**
  1. Everything: all six events notify.
  2. Action only: assignments and review requests notify; the rest appear in the digest.
  3. Nothing: no push and no in-app message; the deck stays readable and the events appear in the activity log.
  4. A member who chooses nothing still receives a review request addressed to them, because it needs an answer (COL-036).
  5. The control is per member per deck and overrides the workspace default in one direction only.
  6. A test asserts the action-only set and the review-request exception.
- **Data:** `deck_notification_level` per member per deck.
- **API and events:** preference write path.
- **UI:** a control in the deck header menu with three values.
- **Repo placement:** `packages/core/src/decks/notify.ts`; preference handler.
- **Dependencies:** COL-390, COL-036, COL-099.
- **Acceptance:**
  - [ ] Three levels exist with stated effects.
  - [ ] Action only still sends assignments.
  - [ ] Nothing still delivers a review request.
  - [ ] The level overrides the workspace default one way.
- **Test plan:** unit tests per level; an exception test; a precedence test.
- **Sources:** none external.
- **Baseline:** [ ] No per-deck notification control exists.
- **Arabic and RTL:** Level names and their effect lines are Arabic-ready.
