# 11.57 Who can see that someone was denied

A denial is a fact about a person. These entries say who else may learn it, what an admin may count, and what the product refuses to show even to an owner.

### PRM-610 A denial is visible to the person who was denied

- **Parent / sub-features:** children PRM-611 (admins), PRM-614 (the subject), PRM-619 (limits)
- **What it does:** The person who was denied is told, in the denial itself, and no one else is told by default.
- **Rules and edge cases:**
  - 1. The denial message goes to the requester only, with the reason class (PRM-420).
  - 2. The item owner is not notified of a denial by default, because a notification per denial would become noise and a way to probe interest.
  - 3. The person's own activity list shows their denials, so they can find the item they could not open.
  - 4. A denial is never shown in a shared surface such as a comment thread or a meeting, where others could read it.
  - 5. A person can hide their own denials from their activity list, and hiding does not remove the audit row.
  - 6. The denial is recorded in the audit log with the actor, the item, and the reason class (PRM-040).
  - 7. A test asserts that no notification is created for the owner on a denial.
- **Data:** the denial row.
- **API and events:** none.
- **UI:** The denial message and the activity list.
- **Repo placement:** `packages/core/src/permissions/denial-visibility.ts` (new).
- **Dependencies:** PRM-420, PRM-040, PRM-611.
- **Acceptance:**
  - [ ] The message goes to the requester only.
  - [ ] The owner is not notified.
  - [ ] The requester sees it in their activity list.
  - [ ] It never appears in a shared surface.
  - [ ] Hiding is possible and keeps the audit row.
  - [ ] The audit row has actor, item and class.
  - [ ] The no owner notification test exists.
- **Test plan:** a notification test, a shared surface test, a hide test.
- **Sources:** our design.
- **Baseline:** `[ ]` no denial visibility rules exist.
- **Arabic and RTL:** The denial message is Arabic and the reason class has its own Arabic label.

### PRM-611 What an admin may count, not read

- **Parent / sub-features:** parent PRM-610
- **What it does:** An admin can see denial counts per item and per reason class, and never the person behind a single denial.
- **Rules and edge cases:**
  - 1. The admin view shows counts per item, per reason class, and per day.
  - 2. The view applies the person threshold (PRM-570) and suppresses any bucket below five.
  - 3. The view never lists people, and there is no drill down from a count to a person in this view.
  - 4. A count of denials on an item the admin cannot read is still shown, because a count is not content.
  - 5. The view is available to workspace admins only, and not to item owners.
  - 6. The view is audited as an admin read, once per view, not once per row.
  - 7. A test asserts that no response from the view contains a person id.
- **Data:** aggregated denial counts.
- **API and events:** none.
- **UI:** The counts table.
- **Repo placement:** `packages/core/src/permissions/denial-visibility.ts` (new).
- **Dependencies:** PRM-610, PRM-570, PRM-040.
- **Acceptance:**
  - [ ] Counts by item, class and day.
  - [ ] The threshold suppresses small buckets.
  - [ ] No person list and no drill down.
  - [ ] Counts show for items the admin cannot read.
  - [ ] Admins only, not owners.
  - [ ] The view is audited once.
  - [ ] The no person id test exists.
- **Test plan:** a suppression test, an admin only test, a response scan test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The table headers are Arabic and counts use Arabic digits.

### PRM-612 The owner asking who tried to open their item

- **Parent / sub-features:** parent PRM-610
- **What it does:** An owner can ask, and the answer is a count and a reason class, not a name, unless a security incident is opened.
- **Rules and edge cases:**
  - 1. The owner sees the denial count on their own item and the reason classes, with the same threshold.
  - 2. The owner cannot see names through the normal view, because a name would turn every shared item into a way to watch colleagues.
  - 3. A security incident opened by an admin (PRM-150) can name people to the incident responders, and the owner is not a responder by default.
  - 4. The incident route requires a stated reason and is audited with the responder list.
  - 5. A test asserts that the owner view never returns a person id.
  - 6. The help says why the name is withheld, in one sentence, so the limit reads as a rule and not as a bug.
  - 7. An owner who is also a workspace admin sees the admin view, and the two views are never merged into one that names people.
- **Data:** none new.
- **API and events:** the incident open event.
- **UI:** The owner count and the one sentence.
- **Repo placement:** `packages/core/src/permissions/denial-visibility.ts` (new).
- **Dependencies:** PRM-610, PRM-611, PRM-150.
- **Acceptance:**
  - [ ] The owner sees counts and classes.
  - [ ] No names in the normal view.
  - [ ] The incident route exists with a reason.
  - [ ] The incident route is audited with responders.
  - [ ] The owner response scan test exists.
  - [ ] The one sentence is shown.
  - [ ] The two views are not merged.
- **Test plan:** an owner view test, an incident route test, a merged view test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The one sentence is a single Arabic sentence.

### PRM-613 When the denied person is a guest

- **Parent / sub-features:** parent PRM-610; children PRM-110
- **What it does:** A guest's denials follow the same rules, and a guest never learns whether an item exists.
- **Rules and edge cases:**
  - 1. A guest denial uses the same not found response as any other, so existence is not confirmed (PRM-421).
  - 2. A guest's denials are counted in the workspace aggregates, because the guest is acting inside the workspace.
  - 3. A guest cannot see their own denial history after their guest access ends, because they can no longer sign in.
  - 4. The workspace admin sees the guest's denials only as counts, under the same threshold.
  - 5. A pattern of denials from one guest is a reason to end guest access, and the decision is recorded with a reason.
  - 6. A test asserts that a guest denial response is byte identical to a not found response.
  - 7. The limits say that a guest can still learn from timing whether a name exists, and that the product does not claim otherwise.
- **Data:** none new.
- **API and events:** the guest access end event.
- **UI:** The same not found response.
- **Repo placement:** `packages/core/src/permissions/denial-visibility.ts` (new).
- **Dependencies:** PRM-110, PRM-421, PRM-611.
- **Acceptance:**
  - [ ] The guest sees not found.
  - [ ] Guest denials are counted.
  - [ ] No history after access ends.
  - [ ] Counts only for admins.
  - [ ] Ending access is recorded with a reason.
  - [ ] The byte identical test exists.
  - [ ] The timing limit is stated.
- **Test plan:** a response comparison test, a counts test, an access end test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The not found text is Arabic.

### PRM-614 Telling a person they were removed from an item

- **Parent / sub-features:** parent PRM-610; children PRM-460
- **What it does:** A removal is told to the person once, without a reason, and it never becomes a channel for the remover to explain.
- **Rules and edge cases:**
  - 1. The person is told that their access to an item ended, with the item name, once.
  - 2. The notice carries no reason and no free text from the remover.
  - 3. The notice is sent for a direct share removal and not for a group membership change, where the group owner explains it.
  - 4. A person removed from a workspace is told by the workspace flow, not by a per item notice.
  - 5. The notice is a normal notice class and is not repeated if the person is removed from several items in one action, which produces one summary line.
  - 6. A test asserts that no free text field exists on the removal notice.
  - 7. The person can still see the item's name in the notice and cannot open it, and a tap opens a not found page.
- **Data:** none new.
- **API and events:** the removal event.
- **UI:** The notice and the summary line.
- **Repo placement:** `packages/core/src/permissions/denial-visibility.ts` (new).
- **Dependencies:** PRM-460, PRM-610, PRM-014.
- **Acceptance:**
  - [ ] One notice per person.
  - [ ] No reason and no free text.
  - [ ] Group removals do not send it.
  - [ ] Workspace removal uses its own flow.
  - [ ] Multiple removals merge into one line.
  - [ ] The no free text test exists.
  - [ ] A tap opens not found.
- **Test plan:** a notice test, a merge test, a tap target test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice is one Arabic sentence with the item name in its own script.

### PRM-615 A denial caused by a policy, not a person

- **Parent / sub-features:** parent PRM-610; children PRM-100
- **What it does:** A policy denial names the policy class to the person, and the policy author is never named.
- **Rules and edge cases:**
  - 1. The denial says a workspace policy blocked the action and names the policy class, not the author.
  - 2. The policy class is one of a fixed set, such as external sharing or download, and each has a short label.
  - 3. The person is told who can change it: a workspace admin, with a path to ask.
  - 4. The policy author and the last editor are recorded in the audit log and not shown in the denial.
  - 5. A test asserts that no denial text contains a person name for a policy denial.
  - 6. An admin who changes a policy sees the count of recent denials by class, so the change can be judged (PRM-611).
  - 7. The denial is the same whether the policy is workspace wide or set on one item, and the class differs.
- **Data:** the policy class on the denial.
- **API and events:** none.
- **UI:** The policy denial text and the ask an admin path.
- **Repo placement:** `packages/core/src/permissions/denial-visibility.ts` (new).
- **Dependencies:** PRM-100, PRM-420, PRM-611.
- **Acceptance:**
  - [ ] The class is named, not the author.
  - [ ] The class set is fixed with labels.
  - [ ] The ask an admin path exists.
  - [ ] Author and editor stay in the audit log.
  - [ ] The no name test exists.
  - [ ] Admins see counts by class.
  - [ ] The two scopes differ only by class.
- **Test plan:** a copy test per class, an audit test, a scope test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each class label is a short Arabic phrase.

### PRM-616 Denials that reveal an item exists

- **Parent / sub-features:** parent PRM-610; children PRM-421
- **What it does:** Some denials must confirm the item exists, and the product uses a confirming denial only where the person already knows.
- **Rules and edge cases:**
  - 1. A confirming denial is used only when the person had access and lost it, or when they were invited to the item.
  - 2. Every other denial is a not found response, including for an item the person once saw in a search snippet that has since been removed.
  - 3. The rule is one function that takes the access history and returns one of the two responses, and there is no other place that decides.
  - 4. A confirming denial says access ended and never says why.
  - 5. A test asserts that a person with no history gets not found for an existing item.
  - 6. The choice is recorded on the audit row, so a reviewer can see which response was given.
  - 7. The limits state that a confirming denial does confirm existence, and that this is a deliberate trade for a better experience for a person who lost access.
- **Data:** the response kind on the audit row.
- **API and events:** none.
- **UI:** The two responses.
- **Repo placement:** `packages/core/src/permissions/denial-visibility.ts` (new).
- **Dependencies:** PRM-421, PRM-610, PRM-460.
- **Acceptance:**
  - [ ] The two conditions for a confirming denial.
  - [ ] Everything else is not found.
  - [ ] One function decides.
  - [ ] The text never gives a reason.
  - [ ] The no history test exists.
  - [ ] The response kind is audited.
  - [ ] The trade is stated in the limits.
- **Test plan:** a history matrix test, a snippet case test, an audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Both responses are single Arabic sentences.

### PRM-617 A denial in an embedded or shared surface

- **Parent / sub-features:** parent PRM-610; children PRM-300
- **What it does:** An embedded view shows the same denial to the viewer and never leaks the reason to the host page.
- **Rules and edge cases:**
  - 1. The embed shows the denial inside its own frame, with the same text as the app.
  - 2. The reason class is not sent to the host page, and the frame posts only a state of denied.
  - 3. A host page cannot query the reason, and there is no post message that carries it.
  - 4. The embed denial never includes the item name when the viewer has no history, matching PRM-616.
  - 5. A test asserts that the post message payload contains no reason field.
  - 6. The embed logs the denial with the embedding origin, so an admin can see a pattern of denials from one site.
  - 7. A refusal to embed at all is a separate response and is not a denial, and the two are not confused in the audit log.
- **Data:** the embedding origin on the denial row.
- **API and events:** none.
- **UI:** The in frame denial.
- **Repo placement:** `packages/core/src/permissions/denial-visibility.ts` (new).
- **Dependencies:** PRM-300, PRM-610, PRM-616.
- **Acceptance:**
  - [ ] The frame shows the same text.
  - [ ] Only a denied state is posted.
  - [ ] No reason query exists.
  - [ ] The name follows PRM-616.
  - [ ] The payload test exists.
  - [ ] The origin is logged.
  - [ ] Embed refusal and denial stay distinct.
- **Test plan:** a payload scan test, an origin log test, a refusal test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The in frame denial is Arabic.

### PRM-618 When a denial should have been an access

- **Parent / sub-features:** parent PRM-610; children PRM-028
- **What it does:** A person can report a wrong denial, and the report carries the reason class so support does not need the item.
- **Rules and edge cases:**
  - 1. The denial message carries a report action that sends the item id, the reason class, and the time, and no content.
  - 2. The report goes to the workspace admin, and a guest's report goes to the workspace owner.
  - 3. The admin sees the report with the reason class and the access simulation result for that person (PRM-280).
  - 4. The report is one per denial and is not repeated, and a duplicate report within an hour is merged.
  - 5. The person is told that a report was sent and who will see it.
  - 6. The report never triggers an access grant by itself, and a grant needs the normal share action.
  - 7. A test asserts that the report payload contains no item title or content.
- **Data:** the report record.
- **API and events:** the report event.
- **UI:** The report action and the sent confirmation.
- **Repo placement:** `packages/core/src/permissions/denial-visibility.ts` (new).
- **Dependencies:** PRM-028, PRM-420, PRM-280.
- **Acceptance:**
  - [ ] The payload has id, class and time only.
  - [ ] It routes to an admin or the owner.
  - [ ] The simulation result is shown to the admin.
  - [ ] Duplicates merge within an hour.
  - [ ] The confirmation names the audience.
  - [ ] No grant from a report.
  - [ ] The payload scan test exists.
- **Test plan:** a payload test, a routing test, a merge test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The report action and confirmation are Arabic.

### PRM-619 What denial visibility cannot promise

- **Parent / sub-features:** parent PRM-610
- **What it does:** The limits are stated, because people expect an owner to be able to find out who tried.
- **Rules and edge cases:**
  - 1. It cannot tell an owner who was denied, and that is a deliberate rule rather than a gap in the data.
  - 2. It cannot hide from an admin that denials happened, only who they were about, and only under the threshold.
  - 3. It cannot prevent a person inferring existence from timing on a guest path, as stated in PRM-613.
  - 4. It cannot stop a person from asking a colleague directly, which is outside the product.
  - 5. It cannot keep a denial out of the audit log, and the audit retention applies.
  - 6. It cannot make a confirming denial indistinguishable from a not found one, because it is meant to be distinguishable.
  - 7. Nothing here weakens a permission check, and a conflict between an owner's curiosity and a person's privacy resolves for privacy with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the sharing help.
- **Repo placement:** `packages/core/src/permissions/denial-visibility.ts` (new).
- **Dependencies:** PRM-610, PRM-612, PRM-616.
- **Acceptance:**
  - [ ] The owner limit is stated.
  - [ ] The admin limit is stated.
  - [ ] The timing limit is stated.
  - [ ] The outside product limit is stated.
  - [ ] The audit retention limit is stated.
  - [ ] The confirming denial point is stated.
  - [ ] Privacy wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
