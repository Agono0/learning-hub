# 09.56 Reporting an error in a shared card

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (decks, noteBullets with `cardId`), COL-163 (reviewing a shared deck's content), COL-036 (assignments and review requests), COL-250 to COL-255 (moderation and reporting), HIS-500 (card edit record). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A member studying a shared deck finds a wrong answer. They should be able to flag it without editing someone else's card. These entries state the flag, who sees it and how it closes.

### COL-590 Flagging a card

- **Parent / sub-features:** parent COL-163, children COL-590.1 to COL-590.3
- **What it does:** Lets a reader flag a card as wrong, unclear or outdated.
- **Rules and edge cases:**
  1. A flag holds the card id, a reason (wrong, unclear, outdated), an optional note of at most 500 characters (proposal) and the reporter.
  2. Any member with read access on the deck can flag; guests cannot.
  3. One member has at most one open flag per card; a second replaces the first.
  4. Flagging never changes the card or the member's study state.
  5. A flag during a study session does not interrupt the session.
  6. A test asserts the one-open-flag rule and the guest refusal.
- **Data:** flag rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/cards/:id/flags`; event `card.flagged`.
- **UI:** a flag action on the card in study and edit views.
- **Repo placement:** `packages/core/src/cards/flags.ts` (new).
- **Dependencies:** COL-163, COL-250.
- **Acceptance:**
  - [ ] Three reasons exist.
  - [ ] Guests cannot flag.
  - [ ] A second flag replaces the first.
  - [ ] Study is not interrupted.
- **Test plan:** unit tests per rule.
- **Sources:** none external; the 500-character note is our proposal.
- **Baseline:** [ ] No card flag exists; COL-250 covers moderation of comments only.
- **Arabic and RTL:** The note keeps its own direction.

### COL-591 Who sees a flag

- **Parent / sub-features:** parent COL-590, children COL-591.1 to COL-591.2
- **What it does:** States which members see flags and how many.
- **Rules and edge cases:**
  1. The deck's editors and owners see flags with reporter names.
  2. Other members see only that a card has open flags, as a count with no names.
  3. A reporter sees their own flags and their status.
  4. A flag from a member who left shows the name as text (HIS-431).
  5. The count shown to non-editors is capped at "9+" so one card cannot be shamed with a number.
  6. A test asserts the name hiding and the cap.
- **Data:** none.
- **API and events:** read paths filter by role; no new event.
- **UI:** a flag count on the card and a flags panel for editors.
- **Repo placement:** `packages/core/src/cards/flag-visibility.ts` (new).
- **Dependencies:** COL-590, HIS-431.
- **Acceptance:**
  - [ ] Editors see names.
  - [ ] Others see counts only.
  - [ ] Counts cap at 9+.
  - [ ] Reporters see their own.
- **Test plan:** unit tests per role.
- **Sources:** none external.
- **Baseline:** [ ] No flag visibility exists.
- **Arabic and RTL:** The count uses Western digits.

### COL-592 Closing a flag

- **Parent / sub-features:** parent COL-590, children COL-592.1 to COL-592.2
- **What it does:** States how an editor resolves a flag.
- **Rules and edge cases:**
  1. An editor closes a flag as fixed, not a problem, or duplicate.
  2. Fixing links the flag to the card edit row that fixed it (HIS-500).
  3. Closing sends one notification to the reporter with the outcome and no editor note unless the editor wrote one.
  4. A closed flag cannot reopen; the reporter can flag again.
  5. Flags on a card deleted from the deck close as the card was removed.
  6. A test asserts the edit link and the no-reopen rule.
- **Data:** none.
- **API and events:** `POST /api/flags/:id/close`; event `card.flag_closed`.
- **UI:** a close menu on each flag.
- **Repo placement:** `packages/core/src/cards/flag-close.ts` (new).
- **Dependencies:** COL-590, HIS-500.
- **Acceptance:**
  - [ ] Three outcomes exist.
  - [ ] Fixes link to the edit row.
  - [ ] The reporter is told once.
  - [ ] Closed flags do not reopen.
- **Test plan:** unit tests per outcome.
- **Sources:** none external.
- **Baseline:** [ ] No flag closing exists.
- **Arabic and RTL:** The outcome notice is Arabic-ready.

### COL-593 Flags and notifications

- **Parent / sub-features:** parent COL-590, children COL-593.1 to COL-593.2
- **What it does:** States how editors learn about flags without a flood.
- **Rules and edge cases:**
  1. A new flag notifies deck editors in a digest, not instantly (COL-097).
  2. The first flag on a card in 7 days notifies at the next digest; later ones add to a count.
  3. Editors in a muted workspace get no flag notifications (COL-099).
  4. A flag never counts as a mention.
  5. A deck owned by a group sends to the group's leads.
  6. A test asserts the digest path and the mute rule.
- **Data:** none.
- **API and events:** notification path; no new event.
- **UI:** none beyond the digest.
- **Repo placement:** `packages/core/src/cards/flag-notify.ts` (new).
- **Dependencies:** COL-590, COL-097, COL-099.
- **Acceptance:**
  - [ ] Flags go to the digest.
  - [ ] Repeats add to a count.
  - [ ] Muted workspaces send none.
  - [ ] Flags are never mentions.
- **Test plan:** unit tests per rule.
- **Sources:** none external; the 7-day window is our proposal.
- **Baseline:** [ ] No flag notification class exists.
- **Arabic and RTL:** The digest line is Arabic-ready.

### COL-594 Flags in shares, exports and copies

- **Parent / sub-features:** parent COL-590, children COL-594.1 to COL-594.2
- **What it does:** States whether flags travel with the deck.
- **Rules and edge cases:**
  1. A deck share never carries flags (COL-165).
  2. A deck export omits flags by default and can add them as a JSON sidecar for editors.
  3. A copied deck starts with no flags.
  4. The workspace bundle includes flags for owners (COL-441).
  5. An import never creates flags.
  6. A test asserts the share and copy exclusions.
- **Data:** none.
- **API and events:** none.
- **UI:** an include-flags option on export for editors.
- **Repo placement:** `packages/core/src/cards/flag-portability.ts` (new).
- **Dependencies:** COL-590, COL-165, COL-441.
- **Acceptance:**
  - [ ] Shares carry no flags.
  - [ ] Export is opt-in.
  - [ ] Copies start empty.
  - [ ] Imports create none.
- **Test plan:** unit tests per path.
- **Sources:** none external.
- **Baseline:** [ ] No flags exist to travel.
- **Arabic and RTL:** None.

### COL-595 Abuse of the flag

- **Parent / sub-features:** parent COL-590, children COL-595.1 to COL-595.2
- **What it does:** States limits that stop flag spam.
- **Rules and edge cases:**
  1. A member can open at most 20 flags per day per workspace (proposal).
  2. At the limit the action states the reset time and nothing else is blocked.
  3. An editor can mute flags from one reporter on one deck for 30 days.
  4. A muted reporter is not told.
  5. Owners see mute actions in the settings record (HIS-220).
  6. A test asserts the daily limit and the silent mute.
- **Data:** none.
- **API and events:** none.
- **UI:** a mute reporter action for editors.
- **Repo placement:** `packages/core/src/cards/flag-limits.ts` (new).
- **Dependencies:** COL-590, HIS-220.
- **Acceptance:**
  - [ ] The daily limit is 20.
  - [ ] The reset time is stated.
  - [ ] Mutes last 30 days and are silent.
  - [ ] Owners see mutes.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits are our proposals.
- **Baseline:** [ ] No flag limits exist.
- **Arabic and RTL:** Times use Western digits.
