# 09.38 One owner and many readers

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (membership rows with a role), COL-031 (roles and permission matrix), COL-030 (members, groups and invitations), COL-039 (collaboration digest), COL-214 (ownership when a member is removed), HIS-152 (membership entries). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A course workspace has one teacher and forty readers. Every owner control assumes a handful of members, and every reader notification assumes a few people care. These entries state the behaviour of a workspace shaped like a class: one owner, many readers, little writing.

### COL-410 An owner's actions at reader scale

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-410.1 to COL-410.3
- **What it does:** Makes each owner action state its effect on readers before it runs, because one click reaches forty people.
- **Rules and edge cases:**
  1. An action that changes what readers see names the reader count in its confirmation.
  2. Publishing, moving a page into the workspace, archiving and changing a default role each show that count.
  3. A bulk invite names how many invites will be sent and the workspace's member cap.
  4. The confirmation is one sentence plus the count, not a modal with a list of names.
  5. An action with no reader-visible effect shows no count.
  6. A test asserts the count appears on the four listed actions and not on a rename.
- **Data:** none.
- **API and events:** none.
- **UI:** confirmation sentences with counts on the four actions.
- **Repo placement:** `packages/core/src/classroom/confirm.ts` (new); components in `apps/web/src/components/workspace/`.
- **Dependencies:** COL-031, COL-030, COL-184.
- **Acceptance:**
  - [ ] Four actions state the reader count.
  - [ ] A rename states no count.
  - [ ] Bulk invite states the invite count and cap.
  - [ ] No modal lists names.
- **Test plan:** component tests per action; a negative test for rename.
- **Sources:** none external.
- **Baseline:** [ ] Owner actions show no effect count.
- **Arabic and RTL:** Counts use Western digits with Arabic plural forms.

### COL-411 Readers who write once

- **Parent / sub-features:** parent COL-410, children COL-411.1 to COL-411.2
- **What it does:** States what happens when a reader posts one comment in a workspace of forty, so the owner is not flooded and the reader is not lost.
- **Rules and edge cases:**
  1. A reader's comment notifies the page's owner once and no other reader.
  2. A reader's comment appears in the digest under the page, not as a separate entry per comment.
  3. A reader cannot mention more than five members in one comment; the sixth is refused with the limit.
  4. A reader's own comment thread replies notify them, and stop after they leave the thread (COL-313 pattern for follows).
  5. An owner can turn off reader comments for a page, and the composer is then absent with one sentence.
  6. A test asserts the single owner notification and the mention limit.
- **Data:** page setting `reader_comments`.
- **API and events:** notification routing; no new event.
- **UI:** composer absent when reader comments are off.
- **Repo placement:** `packages/core/src/classroom/reader-comments.ts` (new).
- **Dependencies:** COL-410, COL-028, COL-039, COL-025.
- **Acceptance:**
  - [ ] One owner notification per reader comment.
  - [ ] The digest groups comments per page.
  - [ ] The five-mention limit is enforced.
  - [ ] Reader comments can be turned off per page.
- **Test plan:** notification-count tests; a mention-limit test; a setting test.
- **Sources:** none external.
- **Baseline:** [ ] No reader-specific comment behaviour is stated.
- **Arabic and RTL:** The off sentence is Arabic-ready.

### COL-412 A roster that changes every term

- **Parent / sub-features:** parent COL-410, children COL-412.1 to COL-412.2
- **What it does:** Lets an owner replace a whole cohort at once, with a stated effect on what the departing readers keep.
- **Rules and edge cases:**
  1. A cohort replace removes every member with the reader role and adds the new list, in one transaction.
  2. Departing readers lose access on their next request and keep their own contributions list rows as names only (HIS-293).
  3. Content they wrote stays with the workspace and keeps attribution (HIS-294).
  4. The action states both counts before it runs and requires typing the workspace name.
  5. Assignments addressed to a departing reader are cleared, and the owner sees the count.
  6. A test asserts one transaction, the cleared assignments and the stated counts.
- **Data:** none.
- **API and events:** `POST /api/workspaces/:id/cohort`; event `member.cohort_replaced`.
- **UI:** a replace action with the two counts and a name confirmation.
- **Repo placement:** `packages/core/src/classroom/cohort.ts` (new).
- **Dependencies:** COL-410, COL-035, HIS-293, HIS-294.
- **Acceptance:**
  - [ ] The replace is one transaction.
  - [ ] Departing readers keep names only.
  - [ ] Assignments are cleared with a count.
  - [ ] The name confirmation is required.
- **Test plan:** transaction tests; a contribution test; an assignment test.
- **Sources:** none external.
- **Baseline:** [ ] No cohort replace exists; members are removed one at a time.
- **Arabic and RTL:** Counts use Western digits; the confirmation phrase is Arabic-ready.

### COL-413 What a reader sees of other readers

- **Parent / sub-features:** parent COL-410, children COL-413.1 to COL-413.2
- **What it does:** States whether readers see each other at all, since a class list is not always something to publish.
- **Rules and edge cases:**
  1. A reader sees the member count and the owner's name, and no list of other readers by default.
  2. The workspace can show the reader list to readers, which is off by default (proposal).
  3. A reader never sees another reader's email or phone, whatever the setting.
  4. Comment authors are visible to readers on a page, because a discussion needs names.
  5. Turning the list off does not hide comment authors.
  6. A test asserts the default, the setting and that comment authors stay visible.
- **Data:** workspace setting `readers_see_readers`.
- **API and events:** membership read checks the setting.
- **UI:** members section hidden for readers unless the setting is on.
- **Repo placement:** `packages/core/src/classroom/visibility.ts` (new).
- **Dependencies:** COL-410, COL-033, COL-032.
- **Acceptance:**
  - [ ] Readers see a count and the owner only by default.
  - [ ] The list setting is off by default.
  - [ ] Contact details are never shown to readers.
  - [ ] Comment authors stay visible.
- **Test plan:** role tests; a setting test; a privacy test.
- **Sources:** none external; the default is our proposal.
- **Baseline:** [ ] No reader visibility setting exists.
- **Arabic and RTL:** Names keep their own direction.

### COL-414 Owner workload signals

- **Parent / sub-features:** parent COL-410, children COL-414.1 to COL-414.2
- **What it does:** Shows the owner the few things only they can do: unassigned review requests, members without a role, and invites about to expire.
- **Rules and edge cases:**
  1. The list has three items: review requests addressed to the owner, members with no role, invites expiring within 7 days.
  2. Each item shows a count and at most five examples.
  3. The list appears on the workspace home for owners only.
  4. A workspace with none of the three shows nothing.
  5. The list never includes reader activity, because that is not the owner's workload.
  6. A test asserts the three items and the empty state.
- **Data:** derived; no new table.
- **API and events:** part of the home read (COL-280).
- **UI:** one section on the home for owners.
- **Repo placement:** `packages/core/src/classroom/workload.ts` (new).
- **Dependencies:** COL-410, COL-280, COL-034.
- **Acceptance:**
  - [ ] Three items appear with counts.
  - [ ] Only owners see the section.
  - [ ] An empty workspace shows nothing.
  - [ ] Reader activity is excluded.
- **Test plan:** unit tests per item; a role test; an empty-state test.
- **Sources:** none external.
- **Baseline:** [ ] No owner workload view exists.
- **Arabic and RTL:** Counts use Western digits with Arabic plural forms.

### COL-415 When the only owner leaves

- **Parent / sub-features:** parent COL-410, children COL-415.1 to COL-415.2
- **What it does:** States what happens to a class workspace when its only owner leaves or is removed, so forty readers are not stranded.
- **Rules and edge cases:**
  1. The last owner cannot leave without naming a successor, and the leave action is refused with that reason.
  2. An owner removed by an administrator leaves the workspace ownerless, and it is marked as such.
  3. An ownerless workspace keeps its readers reading and refuses owner actions with a stated reason.
  4. The platform's own support role can assign a new owner, and the assignment is recorded.
  5. An ownerless workspace is listed for the account owner in settings.
  6. A test asserts the leave refusal and the ownerless state.
- **Data:** ownerless marker derived from membership; no new table.
- **API and events:** leave path; event `workspace.ownerless`.
- **UI:** an ownerless banner with the reason and no owner controls.
- **Repo placement:** `packages/core/src/classroom/ownerless.ts` (new).
- **Dependencies:** COL-410, COL-183, COL-035.
- **Acceptance:**
  - [ ] The last owner cannot leave without a successor.
  - [ ] An ownerless workspace stays readable.
  - [ ] Owner actions are refused with a reason.
  - [ ] A support assignment is recorded.
- **Test plan:** leave tests; an ownerless read test; a support assignment test.
- **Sources:** none external.
- **Baseline:** [~] Ownership transfer exists (COL-183); there is no last-owner rule and no ownerless state.
- **Arabic and RTL:** The refusal and banner sentences are Arabic-ready.
