# 11.80 Flagging an item for review

A flag is a person saying something is wrong. These entries say who sees it, whether the reporter is named, and what a flag can and cannot start.

### PRM-840 A flag is a private note to the admins

- **Parent / sub-features:** children PRM-841 (reporter), PRM-846 (outcome), PRM-849 (limits)
- **What it does:** A flag on an item reaches the workspace admins and the item's owner, and it is not visible to other readers.
- **Rules and edge cases:**
  - 1. The flag row carries the item, the reporter, the reason from a fixed list, an optional note, and the state.
  - 2. The flag is visible to admins and to the item's owner, and to no one else.
  - 3. A comment on a flag is visible only in the same group, so a discussion does not leak to readers.
  - 4. A test asserts that a reader without admin or ownership cannot see a flag.
  - 5. The item does not show a public mark, so a reader is not told an item was flagged.
  - 6. A flag on an item the reporter cannot read is refused, since a flag is about something seen.
  - 7. The limits say that a flag is a request for a look and not a decision, and the product does not remove anything on its own.
- **Data:** the flag row.
- **API and events:** the item flagged event.
- **UI:** The flag action on an item.
- **Repo placement:** `packages/core/src/permissions/flag.ts` (new).
- **Dependencies:** PRM-010, PRM-040, PRM-841.
- **Acceptance:**
  - [ ] The row has five fields.
  - [ ] Admins and the owner see it.
  - [ ] Flag comments stay in the group.
  - [ ] The visibility test exists.
  - [ ] No public mark appears.
  - [ ] A flag needs read access.
  - [ ] The no auto removal limit is stated.
- **Test plan:** a visibility test, a comment test, a read check test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has `PERMISSION_IDS` and no flag state.
- **Arabic and RTL:** The reason list is Arabic.

### PRM-841 Whether the reporter is named

- **Parent / sub-features:** parent PRM-840
- **What it does:** The reporter chooses to be named or not, and the admins always know, since a flag nobody can ask about is hard to act on.
- **Rules and edge cases:**
  - 1. The flag form offers named and unnamed, with named as the default.
  - 2. An unnamed flag hides the reporter from the item's owner and shows it to admins.
  - 3. An unnamed flag shows as unnamed on every surface, including the flag's own history.
  - 4. A test asserts that an unnamed flag's owner view has no reporter field.
  - 5. The admins can ask the reporter a question, and the question reaches them without revealing them to the owner.
  - 6. A reporter cannot become unnamed later, since the owner may already have seen the name.
  - 7. The limits say that the content of a flag can identify the reporter, and the product cannot prevent that.
- **Data:** the named flag on the flag row.
- **API and events:** none.
- **UI:** The named or unnamed choice.
- **Repo placement:** `packages/core/src/permissions/flag.ts` (new).
- **Dependencies:** PRM-840, PRM-040, PRM-614.
- **Acceptance:**
  - [ ] The default is named.
  - [ ] Unnamed hides from the owner and not admins.
  - [ ] Every surface respects it.
  - [ ] The owner view test exists.
  - [ ] Admins can ask a question.
  - [ ] It cannot change to unnamed later.
  - [ ] The content limit is stated.
- **Test plan:** a named test, an unnamed test, a question test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The choice labels are Arabic.

### PRM-842 A flag about a person rather than an item

- **Parent / sub-features:** parent PRM-840
- **What it does:** A flag can point at a comment, and the flag is about that comment rather than the whole item.
- **Rules and edge cases:**
  - 1. The flag form offers the item, a comment, or an attachment, and the chosen one is recorded with its id.
  - 2. A flag on a comment reaches the item's owner and admins, and not the comment's author.
  - 3. The comment is not hidden while the flag is open, so a flag cannot be used to silence a person.
  - 4. A test asserts that a flagged comment stays visible while the flag is open.
  - 5. The outcome for a comment flag can be a removal of that comment, which is a separate act by an admin.
  - 6. A removed comment keeps its text in the flag's record, so the reviewer's evidence survives.
  - 7. The limits say that a flag cannot stop a person from commenting again, and only a membership change does that.
- **Data:** the target kind and id on the flag.
- **API and events:** none.
- **UI:** The target choice.
- **Repo placement:** `packages/core/src/permissions/flag.ts` (new).
- **Dependencies:** PRM-840, PRM-520, PRM-040.
- **Acceptance:**
  - [ ] Three target kinds exist.
  - [ ] The author is not a recipient.
  - [ ] The comment stays visible.
  - [ ] The visibility test exists.
  - [ ] Removal is a separate act.
  - [ ] The record keeps the text.
  - [ ] The repeat limit is stated.
- **Test plan:** a target test, a visibility test, a removal test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The choice is Arabic.

### PRM-843 A flag from someone outside the workspace

- **Parent / sub-features:** parent PRM-840; children PRM-800
- **What it does:** A guest can flag an item they can read, and their flag goes to the admins and not to the item's owner when the owner is a guest too.
- **Rules and edge cases:**
  - 1. A guest flag is accepted on an item they can read, with the same reasons and the same privacy choice.
  - 2. When the item's owner is a member, the owner sees the flag as with any other.
  - 3. When the owner is a guest, the flag goes to the workspace admins only, since a guest cannot act on it.
  - 4. A test asserts that a guest owner does not receive a guest reporter's flag.
  - 5. The admins can act on a guest's item only through the workspace's own share, which is a revoke or a removal.
  - 6. A guest cannot see the flag's outcome, since the outcome is the workspace's business.
  - 7. The limits say that a guest reporter has no way to learn what happened, and the product does not send them an outcome.
- **Data:** the recipient set on the flag.
- **API and events:** none.
- **UI:** The guest flag form.
- **Repo placement:** `packages/core/src/permissions/flag.ts` (new).
- **Dependencies:** PRM-840, PRM-800, PRM-841.
- **Acceptance:**
  - [ ] A guest can flag a readable item.
  - [ ] A member owner sees it.
  - [ ] A guest owner does not.
  - [ ] The recipient test exists.
  - [ ] Admins act through the share.
  - [ ] No outcome reaches a guest.
  - [ ] The outcome limit is stated.
- **Test plan:** a guest flag test, a recipient test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The form is Arabic.

### PRM-844 A flag on an item in a folder the reporter left

- **Parent / sub-features:** parent PRM-840
- **What it does:** A reporter who loses access to an item keeps the flag they raised, and it stays open for the admins.
- **Rules and edge cases:**
  - 1. The flag is not deleted when the reporter's access ends, since the review is still owed.
  - 2. The reporter cannot open the flag's item and sees only the flag's state and the reason they chose.
  - 3. The reporter's note is kept as written, and the record marks that they no longer have access.
  - 4. A test asserts that a departed reporter's flag stays open.
  - 5. An admin can still ask the reporter a question, since the question reaches their account and not the item.
  - 6. The reporter cannot withdraw a flag after losing access, and an admin can close it with a reason.
  - 7. The limits say that a review may depend on a person who has left, and the product keeps their words rather than their access.
- **Data:** the reporter access mark on the flag.
- **API and events:** none.
- **UI:** The flag state view for the reporter.
- **Repo placement:** `packages/core/src/permissions/flag.ts` (new).
- **Dependencies:** PRM-840, PRM-781, PRM-841.
- **Acceptance:**
  - [ ] The flag survives lost access.
  - [ ] The reporter sees state and reason only.
  - [ ] The access mark is recorded.
  - [ ] The open flag test exists.
  - [ ] A question still reaches them.
  - [ ] An admin can close with a reason.
  - [ ] The departed person limit is stated.
- **Test plan:** an access loss test, a question test, a close test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The state view is Arabic.

### PRM-845 A flag that arrives many times

- **Parent / sub-features:** parent PRM-840
- **What it does:** Repeated flags on one item are grouped with a count, so an admin sees one case and not twenty notifications.
- **Rules and edge cases:**
  - 1. Flags on one item and one target kind are grouped into one case, with a count and the distinct reporter count.
  - 2. The case shows the reasons chosen, counted, and the notes in time order.
  - 3. A case with more than three distinct reporters is marked as raised by several people, which is a signal and not a verdict.
  - 4. A test asserts that two flags on one item produce one case with a count of two.
  - 5. The admins get one notice per case and not per flag, and the notice updates as the count grows.
  - 6. A single reporter cannot raise the count twice on the same item within 30 days.
  - 7. The limits say that a group of flags can be a campaign, and the product does not weigh who reported.
- **Data:** the case row with its count.
- **API and events:** the case opened event.
- **UI:** The case view with counts.
- **Repo placement:** `packages/core/src/permissions/flag.ts` (new).
- **Dependencies:** PRM-840, PRM-842, PRM-614.
- **Acceptance:**
  - [ ] Grouping is by item and target kind.
  - [ ] Reasons are counted and notes are ordered.
  - [ ] Three reporters mark the case.
  - [ ] The count test exists.
  - [ ] One notice per case.
  - [ ] A 30 day per reporter limit.
  - [ ] The campaign limit is stated.
- **Test plan:** a grouping test, a notice test, a limit test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The case view is Arabic with Arabic digits.

### PRM-846 What an admin can do with a flag

- **Parent / sub-features:** parent PRM-840
- **What it does:** An admin can close a flag with one of four outcomes, and each outcome is a record and not an automatic action.
- **Rules and edge cases:**
  - 1. The four outcomes are no action, a request to edit, a removal, and an escalation to the workspace owner.
  - 2. Each outcome requires one line of reason, which the reporter sees.
  - 3. A removal outcome does not delete anything, and the admin performs the removal as a separate act with its own record.
  - 4. A test asserts that closing with a removal outcome changes no item.
  - 5. The reporter gets one line with the outcome and the reason, and no further messages.
  - 6. A closed case can be reopened by a new flag, which creates a new case with a link to the old one.
  - 7. The limits say that an outcome is one admin's judgement, and the product does not require a second admin.
- **Data:** the outcome and reason on the case.
- **API and events:** the case closed event.
- **UI:** The outcome picker with a reason field.
- **Repo placement:** `packages/core/src/permissions/flag.ts` (new).
- **Dependencies:** PRM-840, PRM-845, PRM-741.
- **Acceptance:**
  - [ ] Four outcomes exist.
  - [ ] Each needs a reason.
  - [ ] Removal is a separate act.
  - [ ] The no change test exists.
  - [ ] The reporter gets one line.
  - [ ] A new flag makes a new case.
  - [ ] The single admin limit is stated.
- **Test plan:** an outcome test, a reason test, a reopen test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The outcome names are Arabic.

### PRM-847 A flag about something the admin wrote

- **Parent / sub-features:** parent PRM-840
- **What it does:** A flag on an item an admin owns goes to the other admins, so a person does not review their own case.
- **Rules and edge cases:**
  - 1. When the item's owner is an admin, the flag goes to the other admins and not to the owner.
  - 2. A workspace with one admin sends the flag to that admin with a note that no other admin is available.
  - 3. The flag does not reach the workspace owner role when that role is the same person, and the note says so.
  - 4. A test asserts that a single admin case carries the note.
  - 5. The admin can close their own case with the note recorded, which keeps the record honest.
  - 6. The reporter is told that the case went to the workspace admins and not to the owner.
  - 7. The limits say that a workspace with one admin has no independent review, and the product says it rather than pretending.
- **Data:** the recipient set on the case.
- **API and events:** none.
- **UI:** The note on a single admin case.
- **Repo placement:** `packages/core/src/permissions/flag.ts` (new).
- **Dependencies:** PRM-840, PRM-845, PRM-020.
- **Acceptance:**
  - [ ] Other admins receive it.
  - [ ] A single admin gets the note.
  - [ ] The owner role overlap is stated.
  - [ ] The note test exists.
  - [ ] A self close keeps the note.
  - [ ] The reporter is told the recipient set.
  - [ ] The independence limit is stated.
- **Test plan:** a recipient test, a note test, a self close test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The note is Arabic.

### PRM-848 A flag that the admins never answer

- **Parent / sub-features:** parent PRM-840
- **What it does:** An open case older than 14 days gets one reminder to the admins, and its age is shown in the case list.
- **Rules and edge cases:**
  - 1. The case list shows the age in days and sorts oldest first by default.
  - 2. One reminder goes to the admins at 14 days, and no further reminders follow.
  - 3. The reporter is not told that the case is old, since that would be a message about nothing happening.
  - 4. A test asserts that exactly one reminder is sent for an old case.
  - 5. A case open for 90 days is marked stale in the list, and the mark does not close it.
  - 6. The workspace's own report shows the count of open cases, so an admin can see a backlog.
  - 7. The limits say that the product cannot make an admin act, and the reminder is the whole mechanism.
- **Data:** none new.
- **API and events:** the reminder sent event.
- **UI:** The age column and the stale mark.
- **Repo placement:** `packages/core/src/permissions/flag.ts` (new).
- **Dependencies:** PRM-840, PRM-845, PRM-420.
- **Acceptance:**
  - [ ] Age is shown and sorted oldest first.
  - [ ] One reminder at 14 days.
  - [ ] No message to the reporter.
  - [ ] The one reminder test exists.
  - [ ] A 90 day stale mark exists.
  - [ ] The open count is in the report.
  - [ ] The cannot force limit is stated.
- **Test plan:** an age test, a reminder test, a report test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The age uses Arabic digits.

### PRM-849 What a flag cannot promise

- **Parent / sub-features:** parent PRM-840
- **What it does:** The limits are stated, because flagging feels like asking for a decision.
- **Rules and edge cases:**
  - 1. It cannot remove or hide anything, and only an admin's separate act does that.
  - 2. It cannot keep the reporter anonymous when their own words identify them.
  - 3. It cannot guarantee that an admin reviews a case, and the reminder is the whole mechanism.
  - 4. It cannot stop a person flagging an item they can read many times, beyond one per 30 days per person.
  - 5. It cannot weigh a campaign of flags differently from one person's flag, and the count is shown without a verdict.
  - 6. It cannot give a guest reporter an outcome.
  - 7. Nothing here weakens a permission check, and a conflict between a faster takedown and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the flag help.
- **Repo placement:** `packages/core/src/permissions/flag.ts` (new).
- **Dependencies:** PRM-840, PRM-845, PRM-846.
- **Acceptance:**
  - [ ] The no removal limit is stated.
  - [ ] The anonymity limit is stated.
  - [ ] The review limit is stated.
  - [ ] The repeat limit is stated.
  - [ ] The campaign limit is stated.
  - [ ] The guest outcome limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
