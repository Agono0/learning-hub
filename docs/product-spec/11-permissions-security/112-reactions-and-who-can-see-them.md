# 11.112 Reactions and who can see them

A reaction is a small act that reveals a person. These entries say who sees a reaction and who can make one.

### PRM-1146 A reaction needs the right to read

- **Parent / sub-features:** children PRM-1147, PRM-1148, PRM-1149, PRM-1153
- **What it does:** A person can react to an item or comment only if they can read it, and the reaction shows to everyone who can read the same thing.
- **Rules and edge cases:**
  - 1. A reaction is not a comment right and a viewer role can react unless the workspace turns it off.
  - 2. A reaction shows the person and the symbol to readers of the item.
  - 3. A reaction on a comment follows that comment's visibility.
  - 4. A test asserts that a reaction on a narrow comment is not shown to a wider audience.
  - 5. Removing a person's access hides their reactions from the display and keeps the count text honest.
  - 6. A guest can react only if the share allows it.
  - 7. The limits say that a reaction can still tell the author that a person read it.
- **Data:** a reaction row with item, person, and symbol.
- **API and events:** reaction added event.
- **UI:** The reaction bar.
- **Repo placement:** `packages/core/src/permissions/reactions.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1147, PRM-1148, PRM-1149, PRM-1153
- **Acceptance:**
  - [ ] A reaction needs read.
  - [ ] Viewers can react unless off.
  - [ ] Comments set the audience.
  - [ ] The narrow comment test exists.
  - [ ] Removed people leave the display.
  - [ ] Guests follow the share.
  - [ ] The read tell limit is stated.
- **Test plan:** an audience test, a guest test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no reaction module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1147 Who reacted

- **Parent / sub-features:** parent PRM-1146
- **What it does:** The list of who reacted is shown to readers, and a workspace can hide names and show counts only.
- **Rules and edge cases:**
  - 1. The setting is per workspace with names shown by default.
  - 2. With names hidden the author still sees names, and others see counts.
  - 3. A test asserts that a non author reader sees no names when hidden.
  - 4. A count never rounds a single reaction into a larger number.
  - 5. The setting change applies at once to old reactions.
  - 6. The limits say that the author can tell others who reacted.
- **Data:** the display setting.
- **API and events:** display setting changed event.
- **UI:** The setting.
- **Repo placement:** `packages/core/src/permissions/reactions.ts` (new).
- **Dependencies:** PRM-1146
- **Acceptance:**
  - [ ] The default shows names.
  - [ ] Authors always see names.
  - [ ] The hidden test exists.
  - [ ] Counts are exact.
  - [ ] Changes apply to old reactions.
  - [ ] The author limit is stated.
- **Test plan:** a hidden test, a count test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1148 A reaction as a vote

- **Parent / sub-features:** parent PRM-1146
- **What it does:** A reaction used as a vote counts once per person and the tally is visible to those who may see it.
- **Rules and edge cases:**
  - 1. A person holds one reaction of each symbol on an item.
  - 2. A vote symbol set by a workspace is limited to five.
  - 3. A test asserts that a second tap removes the reaction and does not duplicate it.
  - 4. A tally shows who voted only when the setting shows names.
  - 5. Voting closes when the item is locked.
  - 6. The limits say that a tally is not a secret ballot.
- **Data:** the vote symbol set.
- **API and events:** vote cast event.
- **UI:** The vote bar.
- **Repo placement:** `packages/core/src/permissions/reactions.ts` (new).
- **Dependencies:** PRM-1146, PRM-1147
- **Acceptance:**
  - [ ] One reaction per symbol.
  - [ ] The set holds five.
  - [ ] The toggle test exists.
  - [ ] The names rule holds.
  - [ ] Locking closes voting.
  - [ ] The ballot limit is stated.
- **Test plan:** a toggle test, a lock test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1149 Reactions in notifications

- **Parent / sub-features:** parent PRM-1146
- **What it does:** A reaction notifies the author only when the author asked, and the notice names no one when names are hidden.
- **Rules and edge cases:**
  - 1. The default is a daily summary for the author and not one notice each.
  - 2. A notice follows the names setting.
  - 3. A test asserts that a hidden names workspace sends a count.
  - 4. A reactor can see that a notice may be sent before they react.
  - 5. Muting an item stops reaction notices for the person.
  - 6. The limits say that a summary can still arrive late.
- **Data:** the notice setting.
- **API and events:** reaction notice event.
- **UI:** The notice.
- **Repo placement:** `packages/core/src/permissions/reactions.ts` (new).
- **Dependencies:** PRM-1146, PRM-1147
- **Acceptance:**
  - [ ] The default is a summary.
  - [ ] The notice follows names.
  - [ ] The count test exists.
  - [ ] The reactor is told.
  - [ ] Muting works.
  - [ ] The late limit is stated.
- **Test plan:** a notice test, a mute test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1150 Reactions by the assistant or a rule

- **Parent / sub-features:** parent PRM-1146
- **What it does:** A rule or an assistant that reacts is labelled as such and holds no more right than its owner.
- **Rules and edge cases:**
  - 1. A reaction by a rule shows the rule's name.
  - 2. A rule can react only where its owner can.
  - 3. A test asserts that a rule reaction is labelled.
  - 4. A rule reaction is removed when the rule is deleted.
  - 5. Rule reactions are never counted as votes.
  - 6. The limits say that a label can be missed.
- **Data:** a source field on the reaction.
- **API and events:** rule reaction event.
- **UI:** The rule label.
- **Repo placement:** `packages/core/src/permissions/reactions.ts` (new).
- **Dependencies:** PRM-1146
- **Acceptance:**
  - [ ] The label shows the rule.
  - [ ] The owner's right bounds it.
  - [ ] The label test exists.
  - [ ] Deletion removes reactions.
  - [ ] Votes exclude rules.
  - [ ] The missed label limit is stated.
- **Test plan:** a label test, a vote test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1151 Reactions on shared pages

- **Parent / sub-features:** parent PRM-1146
- **What it does:** On a page shared by a link, a reader without an account cannot react.
- **Rules and edge cases:**
  - 1. An anonymous reader sees counts and no names.
  - 2. An anonymous reader cannot add a reaction.
  - 3. A test asserts that the reaction call is refused for an anonymous session.
  - 4. A page owner can allow anonymous counts or hide them.
  - 5. A guest with an account follows the guest rules.
  - 6. The limits say that counts can show interest to the public.
- **Data:** the page setting.
- **API and events:** none.
- **UI:** The page footer.
- **Repo placement:** `packages/core/src/permissions/reactions.ts` (new).
- **Dependencies:** PRM-1146, PRM-800
- **Acceptance:**
  - [ ] Anonymous readers see counts.
  - [ ] They cannot react.
  - [ ] The refusal test exists.
  - [ ] The owner chooses.
  - [ ] Guests follow rules.
  - [ ] The interest limit is stated.
- **Test plan:** a session test, a setting test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1152 Removing and keeping a record

- **Parent / sub-features:** parent PRM-1146
- **What it does:** A person can remove their reaction at any time, and the record of it is kept only as long as the audit period.
- **Rules and edge cases:**
  - 1. Removal hides the reaction at once.
  - 2. The audit record notes the add and the removal with the time.
  - 3. A test asserts that a removed reaction does not appear in the item payload.
  - 4. A request to be forgotten removes the person's name from the record (PRM-1130 covers the audit label).
  - 5. A bulk removal after a person leaves is one entry.
  - 6. The limits say that an author may have seen the reaction before.
- **Data:** the removed time.
- **API and events:** reaction removed event.
- **UI:** The reaction bar.
- **Repo placement:** `packages/core/src/permissions/reactions.ts` (new).
- **Dependencies:** PRM-1146, PRM-1130
- **Acceptance:**
  - [ ] Removal is immediate.
  - [ ] The record has both events.
  - [ ] The payload test exists.
  - [ ] Forgotten names are replaced.
  - [ ] Bulk removal is one entry.
  - [ ] The seen limit is stated.
- **Test plan:** a payload test, a forgotten test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1153 What this cannot promise

- **Parent / sub-features:** parent PRM-1146
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A reaction cannot hide that a person read an item.
  - 2. A reaction cannot be recalled once seen.
  - 3. A reaction cannot make a tally secret.
  - 4. A reaction cannot show more than the item's audience.
  - 5. A reaction cannot stop a screenshot.
  - 6. A reaction cannot tell why a person reacted.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/reactions.ts` (new).
- **Dependencies:** PRM-1146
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
