# 11.114 A poll and who sees the answers

A poll asks people to choose. These entries say who may vote and who may see how each person voted.

### PRM-1162 A poll has an audience for voting and one for results

- **Parent / sub-features:** children PRM-1163, PRM-1164, PRM-1165, PRM-1169
- **What it does:** The audience that can vote and the audience that can see results are set apart, and results can be shown after the poll closes.
- **Rules and edge cases:**
  - 1. The voting audience is a subset of those who can read the item.
  - 2. The results audience defaults to the voters.
  - 3. A result can be hidden until close.
  - 4. A test asserts that a reader outside the voting audience cannot cast a vote.
  - 5. A person votes once, and a change before close replaces the earlier vote.
  - 6. A guest can vote only if the share allows it.
  - 7. The limits say that a voter can tell others how they voted.
- **Data:** a poll row with two audience values and a close time.
- **API and events:** poll created event.
- **UI:** The poll setup.
- **Repo placement:** `packages/core/src/permissions/polls.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1163, PRM-1164, PRM-1165, PRM-1169
- **Acceptance:**
  - [ ] Two audiences exist.
  - [ ] Results can wait.
  - [ ] The outsider test exists.
  - [ ] Votes are replaced before close.
  - [ ] Guests follow the share.
  - [ ] The voter limit is stated.
  - [ ] Setup shows both audiences.
- **Test plan:** an audience test, a replace test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no poll module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1163 Anonymous polls

- **Parent / sub-features:** parent PRM-1162
- **What it does:** An anonymous poll stores a vote apart from the voter, and results never show names.
- **Rules and edge cases:**
  - 1. The service stores that a person voted and a vote with no person link.
  - 2. The two records share no id that joins them.
  - 3. A test asserts that no query joins a person to a choice.
  - 4. An anonymous poll cannot be turned into a named one after votes exist.
  - 5. A vote cannot be changed after submit in an anonymous poll.
  - 6. The setup screen says that small groups can reveal a vote by elimination.
  - 7. The limits say that a poll with one voter is not anonymous.
- **Data:** two tables with no join key.
- **API and events:** anonymous vote event with no person.
- **UI:** The anonymous switch.
- **Repo placement:** `packages/core/src/permissions/polls.ts` (new).
- **Dependencies:** PRM-1162
- **Acceptance:**
  - [ ] Votes and voters are stored apart.
  - [ ] No join id exists.
  - [ ] The join test exists.
  - [ ] The mode cannot change after votes.
  - [ ] Votes are final.
  - [ ] The elimination note is shown.
  - [ ] The one voter limit is stated.
- **Test plan:** a join test, a change test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1164 Showing small counts

- **Parent / sub-features:** parent PRM-1162
- **What it does:** A choice with fewer than three votes shows a range in an anonymous poll.
- **Rules and edge cases:**
  - 1. The threshold is three, our number.
  - 2. A range reads fewer than three.
  - 3. A test asserts that a choice with two votes shows the range.
  - 4. The total still shows the exact number of voters.
  - 5. A tie is shown as equal and not as a rank.
  - 6. The limits say that a total and a range can narrow a vote.
- **Data:** none new.
- **API and events:** none.
- **UI:** The result bars.
- **Repo placement:** `packages/core/src/permissions/polls.ts` (new).
- **Dependencies:** PRM-1162, PRM-1163
- **Acceptance:**
  - [ ] The threshold is three.
  - [ ] The range wording is fixed.
  - [ ] The test exists.
  - [ ] Totals are exact.
  - [ ] Ties show equal.
  - [ ] The narrowing limit is stated.
- **Test plan:** a threshold test, a tie test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1165 Closing a poll

- **Parent / sub-features:** parent PRM-1162
- **What it does:** A poll closes at its time or when the owner closes it, and nothing changes after.
- **Rules and edge cases:**
  - 1. Close fixes the votes and the result.
  - 2. Reopening needs the owner and clears the fixed result.
  - 3. A test asserts that a vote after close is refused.
  - 4. A close time is stored in UTC and shown in the viewer's zone.
  - 5. The owner can extend a close time before it passes.
  - 6. The limits say that a late voter has no appeal in the product.
- **Data:** the closed flag.
- **API and events:** poll closed event.
- **UI:** The close button.
- **Repo placement:** `packages/core/src/permissions/polls.ts` (new).
- **Dependencies:** PRM-1162
- **Acceptance:**
  - [ ] Close fixes the result.
  - [ ] Reopening needs the owner.
  - [ ] The late vote test exists.
  - [ ] Times are UTC.
  - [ ] Extension is allowed before close.
  - [ ] The late voter limit is stated.
- **Test plan:** a close test, a zone test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1166 Polls in a shared page

- **Parent / sub-features:** parent PRM-1162
- **What it does:** A poll on a public page counts votes by a device token and says it cannot prevent repeated votes.
- **Rules and edge cases:**
  - 1. Votes from an anonymous reader are limited by a device token.
  - 2. The token is a random value with no personal data.
  - 3. A test asserts that the token carries no address of the caller.
  - 4. The owner sees that votes from tokens are soft.
  - 5. A public poll can be switched to members only at any time.
  - 6. The limits say that a person can vote again with a new browser.
- **Data:** a device token.
- **API and events:** public vote event.
- **UI:** The page poll.
- **Repo placement:** `packages/core/src/permissions/polls.ts` (new).
- **Dependencies:** PRM-1162, PRM-800
- **Acceptance:**
  - [ ] Tokens limit repeats.
  - [ ] Tokens hold no personal data.
  - [ ] The test exists.
  - [ ] The owner sees the soft label.
  - [ ] The audience can narrow.
  - [ ] The new browser limit is stated.
- **Test plan:** a token test, a switch test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1167 Export of results

- **Parent / sub-features:** parent PRM-1162
- **What it does:** Results can be exported by the owner, and an anonymous poll exports counts only.
- **Rules and edge cases:**
  - 1. A named poll exports voter names and choices to the owner.
  - 2. An anonymous poll exports counts and the total.
  - 3. A test asserts that an anonymous export has no names.
  - 4. The export is logged with the owner and the time.
  - 5. The export respects the small count rule.
  - 6. The limits say that an owner can read names on screen in a named poll.
- **Data:** none.
- **API and events:** poll exported event.
- **UI:** The export button.
- **Repo placement:** `packages/core/src/permissions/polls.ts` (new).
- **Dependencies:** PRM-1162, PRM-1164
- **Acceptance:**
  - [ ] Named exports include names.
  - [ ] Anonymous exports do not.
  - [ ] The test exists.
  - [ ] The log has two facts.
  - [ ] The small count rule applies.
  - [ ] The screen limit is stated.
- **Test plan:** an export test, a count test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1168 A poll that moves with its item

- **Parent / sub-features:** parent PRM-1162
- **What it does:** When the item is moved or copied, the poll keeps its votes in the move and starts empty in a copy.
- **Rules and edge cases:**
  - 1. A move keeps votes and audiences.
  - 2. A copy keeps the question and the choices and clears votes.
  - 3. A test asserts that a copy has zero votes.
  - 4. A copy takes the audience of the new place and not the old one.
  - 5. A copy to another workspace drops the voting audience to members of that workspace.
  - 6. The limits say that a copy can be made by a voter.
- **Data:** none.
- **API and events:** none.
- **UI:** The copy dialog.
- **Repo placement:** `packages/core/src/permissions/polls.ts` (new).
- **Dependencies:** PRM-1162
- **Acceptance:**
  - [ ] Moves keep votes.
  - [ ] Copies clear them.
  - [ ] The zero test exists.
  - [ ] The audience follows the place.
  - [ ] Cross workspace copies narrow.
  - [ ] The voter copy limit is stated.
- **Test plan:** a move test, a copy test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1169 What this cannot promise

- **Parent / sub-features:** parent PRM-1162
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A poll cannot prove who voted for what in a small group.
  - 2. A poll cannot stop a repeat vote on a public page.
  - 3. A poll cannot hide a vote from a person who saw it cast.
  - 4. A poll cannot make a result fair.
  - 5. A poll cannot prevent a voter from saying how they voted.
  - 6. A poll cannot protect a vote from a screenshot.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/polls.ts` (new).
- **Dependencies:** PRM-1162
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The limits text is Arabic.
