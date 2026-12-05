# 09.78 Owner study defaults for a shared deck

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (decks) and COL-131 (default role) and COL-134 (workspace AI defaults). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. An owner suggests how a deck should be studied. Members keep the last word on their own settings.

### COL-810 Suggested settings

- **Parent / sub-features:** parent COL-163, children COL-810.1 to COL-810.2
- **What it does:** An owner sets suggested study settings on a deck.
- **Rules and edge cases:**
  1. Settings are new cards per day (0 to 200), review order (as due, random) and show answer delay (0 to 10 seconds), all proposals.
  2. A suggestion is a default for members with no own setting for that deck.
  3. A member's own setting always wins.
  4. Only owners and editors can set suggestions.
  5. An out-of-range value is refused with its bounds.
  6. A test asserts that member settings win.
- **Data:** a suggestion field on decks; new migration, number assigned at implementation.
- **API and events:** `PUT /api/decks/:id/study-defaults`; event `deck.defaults_set`.
- **UI:** a study defaults panel.
- **Repo placement:** `packages/core/src/decks/study-defaults.ts` (new).
- **Dependencies:** COL-163
- **Acceptance:**
  - [ ] Three settings.
  - [ ] Member wins.
  - [ ] Bounds refused.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No deck study defaults exist.
- **Arabic and RTL:** Numbers use Western digits.

### COL-811 Telling members

- **Parent / sub-features:** parent COL-810, children COL-811.1 to COL-811.2
- **What it does:** States how members learn of defaults.
- **Rules and edge cases:**
  1. A member opening the deck the first time sees the suggestion once with accept or keep mine.
  2. Accept copies the values into the member's own settings.
  3. Keep mine stores a decline so the prompt does not return.
  4. A later change by the owner does not reprompt, but shows a small changed mark in settings.
  5. No notice goes out on change.
  6. A test asserts a single prompt.
- **Data:** member choice rows.
- **API and events:** none.
- **UI:** a one-time prompt.
- **Repo placement:** `packages/core/src/decks/defaults-prompt.ts` (new).
- **Dependencies:** COL-810
- **Acceptance:**
  - [ ] One prompt.
  - [ ] No push notice.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No prompt exists.
- **Arabic and RTL:** The prompt is Arabic-ready.

### COL-812 Defaults and copies

- **Parent / sub-features:** parent COL-810, children COL-812.1 to COL-812.2
- **What it does:** States what travels.
- **Rules and edge cases:**
  1. A shared deck link carries the suggestion.
  2. A copy carries it as the new owner's suggestion.
  3. A workspace bundle carries it (COL-441).
  4. An export file carries it as plain fields.
  5. An import of the file offers it as a suggestion only.
  6. A test asserts that import never overwrites member settings.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/decks/defaults-portability.ts` (new).
- **Dependencies:** COL-810, COL-441
- **Acceptance:**
  - [ ] Copies carry it.
  - [ ] Imports only suggest.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No defaults portability exists.
- **Arabic and RTL:** None.

### COL-813 Defaults for new members

- **Parent / sub-features:** parent COL-810, children COL-813.1 to COL-813.2
- **What it does:** States how new members start.
- **Rules and edge cases:**
  1. A new member starts with the suggestion applied but not stored as their own.
  2. If no suggestion exists, the app default applies.
  3. Changing the suggestion later changes new members' effective values until they set their own.
  4. A member who changes any one setting stores all three as their own.
  5. A member can reset to the suggestion.
  6. A test asserts that one change stores all three.
- **Data:** none.
- **API and events:** none.
- **UI:** a reset action.
- **Repo placement:** `packages/core/src/decks/defaults-new-member.ts` (new).
- **Dependencies:** COL-810, COL-131
- **Acceptance:**
  - [ ] Effective value is resolved at read.
  - [ ] Reset works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No resolution rule exists.
- **Arabic and RTL:** None.

### COL-814 Defaults across groups

- **Parent / sub-features:** parent COL-810, children COL-814.1 to COL-814.2
- **What it does:** States multiple sources.
- **Rules and edge cases:**
  1. A group can carry its own suggestion for a deck.
  2. A member in several groups gets the one with the latest change date.
  3. The deck's own suggestion applies when no group suggestion exists.
  4. The member's own setting always wins.
  5. The settings screen states the source of the effective value.
  6. A test asserts the latest-date rule.
- **Data:** none.
- **API and events:** none.
- **UI:** a source label.
- **Repo placement:** `packages/core/src/decks/defaults-sources.ts` (new).
- **Dependencies:** COL-810, COL-580
- **Acceptance:**
  - [ ] Latest group wins.
  - [ ] Source is shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No source rule exists.
- **Arabic and RTL:** The label is Arabic-ready.

### COL-815 Limits and safety

- **Parent / sub-features:** parent COL-810, children COL-815.1 to COL-815.2
- **What it does:** States guard rails.
- **Rules and edge cases:**
  1. New cards per day is capped at 200 so a suggestion cannot flood a member (proposal).
  2. A suggestion cannot change a member's schedule, only their daily intake.
  3. No suggestion can turn off a member's quiet hours (COL-092).
  4. Suggestions are shown to members as suggestions in plain words.
  5. Owners cannot see which members accepted.
  6. A test asserts that acceptance is private.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/decks/defaults-limits.ts` (new).
- **Dependencies:** COL-810, COL-092
- **Acceptance:**
  - [ ] Cap 200.
  - [ ] Acceptance private.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No defaults limits exist.
- **Arabic and RTL:** None.
