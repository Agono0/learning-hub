# 11.65 Permissions on a saved search

A saved search runs again later for someone else. These entries say whose access it uses and what happens when the author leaves.

### PRM-690 A saved search runs as the viewer

- **Parent / sub-features:** children PRM-691 (alerts), PRM-694 (author leaves), PRM-699 (limits)
- **What it does:** A saved search runs with the access of the person looking at it, so it never becomes a way to read past a permission check.
- **Rules and edge cases:**
  - 1. The result set is computed per viewer at view time, and no result list is stored with the search.
  - 2. A person who can open the saved search but cannot read some matching items sees only the ones they can read.
  - 3. The result count shown is the viewer's count, and a shared search shows different counts to different people.
  - 4. The search stores its query, its filters, and its name, and no snapshot of results.
  - 5. A test asserts that two viewers with different access get different result sets from one saved search.
  - 6. A saved search cannot be shared with a link that runs as the author, because that would be a permanent bypass.
  - 7. The share screen states that results follow each viewer's access, in one sentence.
- **Data:** the saved query only.
- **API and events:** none.
- **UI:** The share screen line.
- **Repo placement:** `packages/core/src/search/saved.ts` (new).
- **Dependencies:** PRM-340, PRM-010, PRM-691.
- **Acceptance:**
  - [ ] Results are computed per viewer.
  - [ ] Unreadable matches are excluded.
  - [ ] Counts differ per viewer.
  - [ ] Only the query is stored.
  - [ ] The two viewer test exists.
  - [ ] No run as author share exists.
  - [ ] The line is shown on the share screen.
- **Test plan:** a two viewer test, a stored field check, a share refusal test.
- **Sources:** our design.
- **Baseline:** `[ ]` no saved search module exists.
- **Arabic and RTL:** The share line is one Arabic sentence.

### PRM-691 An alert built on a saved search

- **Parent / sub-features:** parent PRM-690
- **What it does:** An alert runs as its owner and sends a count and a link, never a title, so an alert cannot leak content to its subscribers.
- **Rules and edge cases:**
  - 1. The alert runs as the person who created it, because a scheduled job has no viewer.
  - 2. The alert stops when its creator loses access to the workspace, and the subscribers are told once.
  - 3. The message carries the count of new matches and a link to the search, and no titles.
  - 4. A subscriber who cannot read some matches sees a lower count when they open the link, and the message says the count is the creator's.
  - 5. A test asserts that the alert payload contains no item title.
  - 6. A subscriber cannot make the alert run as themselves, so an alert is never a way to watch content they cannot read.
  - 7. The alert's owner is shown on the alert, so a subscriber knows whose access produced the count.
- **Data:** the alert record with its owner.
- **API and events:** the alert run.
- **UI:** The owner shown on the alert.
- **Repo placement:** `packages/core/src/search/saved.ts` (new).
- **Dependencies:** PRM-690, PRM-014, PRM-699.
- **Acceptance:**
  - [ ] The alert runs as its creator.
  - [ ] It stops when the creator loses access.
  - [ ] No titles in the payload.
  - [ ] The count difference is explained.
  - [ ] The no title test exists.
  - [ ] A subscriber cannot rerun it as themselves.
  - [ ] The owner is shown.
- **Test plan:** a payload test, an access loss test, an owner display test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The alert message is Arabic with the count in Arabic digits.

### PRM-692 A saved search shared with a group

- **Parent / sub-features:** parent PRM-690; children PRM-580
- **What it does:** A saved search shared with a group follows the group's membership, and a departing member keeps no copy of the query.
- **Rules and edge cases:**
  - 1. The share names the group and follows the group share rules (PRM-580).
  - 2. A person who leaves the group loses the saved search on their next request.
  - 3. A person who copied the query into their own saved search keeps their copy, because it is theirs.
  - 4. A test asserts that a group share of a saved search does not carry results.
  - 5. The query text is visible to anyone who can open the saved search, since the query is not content the person wrote privately.
  - 6. A query that names a person, such as an author filter, does not grant access to that person's items.
  - 7. The limits say that a query text can reveal what the author was looking for.
- **Data:** none new.
- **API and events:** none.
- **UI:** The saved search in the group's list.
- **Repo placement:** `packages/core/src/search/saved.ts` (new).
- **Dependencies:** PRM-580, PRM-690, PRM-699.
- **Acceptance:**
  - [ ] Group shares follow PRM-580.
  - [ ] A departing member loses it.
  - [ ] A personal copy stays.
  - [ ] The no results test exists.
  - [ ] The query is visible to openers.
  - [ ] A person filter grants nothing.
  - [ ] The query text limit is stated.
- **Test plan:** a group membership test, a copy test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The saved search name is shown in its own script.

### PRM-693 A saved search that matches a lot

- **Parent / sub-features:** parent PRM-690; children PRM-012
- **What it does:** A saved search has a result cap and a run budget, so a broad query does not become a scan of the workspace.
- **Rules and edge cases:**
  - 1. The cap is 1,000 results per run, and the screen says the result is capped.
  - 2. An alert run has a smaller cap of 200 matches, because a message with 1,000 matches is not useful.
  - 3. A run that exceeds the time budget returns partial results with a stated marker rather than failing.
  - 4. A person can narrow a query that hits the cap, and the screen offers the filters that would narrow it.
  - 5. A test asserts that the cap marker appears and that partial results are labelled.
  - 6. The budget is per person per hour, so one person cannot exhaust the search capacity.
  - 7. The limits say that a saved search is not an export and cannot be used to dump a workspace.
- **Data:** none new.
- **API and events:** none.
- **UI:** The cap marker and the narrowing hint.
- **Repo placement:** `packages/core/src/search/saved.ts` (new).
- **Dependencies:** PRM-012, PRM-690, PRM-340.
- **Acceptance:**
  - [ ] The cap is 1,000.
  - [ ] The alert cap is 200.
  - [ ] Partial results are marked.
  - [ ] Narrowing hints are offered.
  - [ ] The marker test exists.
  - [ ] The budget is per person per hour.
  - [ ] The not an export limit is stated.
- **Test plan:** a cap test, a budget test, a partial result test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The marker and hint are Arabic.

### PRM-694 When the author of a saved search leaves

- **Parent / sub-features:** parent PRM-690; children PRM-631
- **What it does:** A saved search survives its author's departure for its viewers, and its alerts stop.
- **Rules and edge cases:**
  - 1. The saved search stays in the workspace, and viewers keep using it with their own access.
  - 2. Alerts built on it stop, because the alert runs as the author (PRM-691).
  - 3. The subscribers are told once that the alert stopped and who can restart it.
  - 4. An admin can take over the alert, which makes the admin the new owner and is recorded.
  - 5. A test asserts that the saved search remains usable and the alert stops.
  - 6. The takeover does not change the query, and the new owner can edit it afterwards.
  - 7. The saved search shows its author as departed rather than removing the name, so the history is clear.
- **Data:** the author field and the alert owner.
- **API and events:** the takeover event.
- **UI:** The departed author label.
- **Repo placement:** `packages/core/src/search/saved.ts` (new).
- **Dependencies:** PRM-631, PRM-690, PRM-691.
- **Acceptance:**
  - [ ] The search stays usable.
  - [ ] Alerts stop.
  - [ ] Subscribers are told once.
  - [ ] An admin takeover is possible and recorded.
  - [ ] The stays and stops test exists.
  - [ ] The query is unchanged by takeover.
  - [ ] The departed label is shown.
- **Test plan:** a departure test, a takeover test, a label test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The departed label is a short Arabic phrase.

### PRM-695 A saved search on an encrypted workspace

- **Parent / sub-features:** parent PRM-690; children ENC-250
- **What it does:** A saved search over encrypted content runs on the device, and the service never sees the query.
- **Rules and edge cases:**
  - 1. The query is sent to the device's local index and not to the service.
  - 2. A saved search on an encrypted workspace therefore returns results only for content the device has indexed.
  - 3. The saved search stores the query encrypted with the workspace key.
  - 4. An alert on such a workspace runs only while a device is unlocked, and the alert says it is device dependent.
  - 5. A test asserts that no query text reaches the service for an encrypted workspace.
  - 6. A person with no unlocked device gets no alert, and the alert screen states that.
  - 7. The limits say that alerts on encrypted content are best effort, because they need a device.
- **Data:** the encrypted query.
- **API and events:** none.
- **UI:** The device dependent line on the alert.
- **Repo placement:** `packages/core/src/search/saved.ts` (new).
- **Dependencies:** ENC-250, PRM-690, PRM-691.
- **Acceptance:**
  - [ ] The query runs on the device.
  - [ ] Results cover indexed content only.
  - [ ] The query is stored encrypted.
  - [ ] Alerts need an unlocked device and say so.
  - [ ] The no query to service test exists.
  - [ ] No device means no alert, stated.
  - [ ] The best effort limit is stated.
- **Test plan:** a query path test, an alert test, a storage test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is one Arabic sentence.

### PRM-696 A saved search used by an integration

- **Parent / sub-features:** parent PRM-690; children PRM-630
- **What it does:** An integration can run a saved search only with the access of the person who installed it, and the search is listed on the connection.
- **Rules and edge cases:**
  - 1. The integration runs the search as its installer, and the connection record lists the saved searches it may run.
  - 2. A saved search not on the list is refused, even if the installer can read it.
  - 3. When the installer leaves, the connection suspends and the searches stop (PRM-631).
  - 4. The results returned to the integration are the installer's results, so the integration cannot see past them.
  - 5. A test asserts that an unlisted search is refused.
  - 6. The list is edited on the connection, and each change is recorded with the actor.
  - 7. The limits say that an integration with a broad scope can read what its installer can read, and the search list is not a security boundary by itself.
- **Data:** the allowed search list.
- **API and events:** none.
- **UI:** The search list on the connection.
- **Repo placement:** `packages/core/src/search/saved.ts` (new).
- **Dependencies:** PRM-630, PRM-631, PRM-690.
- **Acceptance:**
  - [ ] The integration runs as its installer.
  - [ ] Unlisted searches are refused.
  - [ ] Departure stops them.
  - [ ] Results are the installer's.
  - [ ] The refusal test exists.
  - [ ] List edits are recorded.
  - [ ] The scope limit is stated.
- **Test plan:** a list test, a refusal test, an edit record test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The list labels are Arabic.

### PRM-697 A saved search that names a person

- **Parent / sub-features:** parent PRM-690
- **What it does:** A query naming a person is allowed and grants nothing, and the result set is still filtered by the viewer's access.
- **Rules and edge cases:**
  - 1. A query can filter by author or by mention, and it returns only items the viewer can read.
  - 2. A viewer cannot learn from the count whether the named person has content they cannot see, beyond the count of what they can.
  - 3. The count shown is the viewer's count, per PRM-690.
  - 4. A test asserts that a query naming a person returns nothing for a viewer with no access to that person's items.
  - 5. The saved search name is visible, and a name like a person's name is the author's choice.
  - 6. A person cannot see that they are named in someone else's saved search, and the limits say so.
  - 7. The query is recorded in the audit log only when it is saved or edited, and not per run.
- **Data:** none new.
- **API and events:** none.
- **UI:** The query line.
- **Repo placement:** `packages/core/src/search/saved.ts` (new).
- **Dependencies:** PRM-690, PRM-340, PRM-699.
- **Acceptance:**
  - [ ] Author and mention filters exist.
  - [ ] Counts are the viewer's.
  - [ ] No extra inference from the count.
  - [ ] The no access test exists.
  - [ ] The name is the author's choice.
  - [ ] Being named is not disclosed, stated.
  - [ ] The audit rule is stated.
- **Test plan:** a no access test, a count test, an audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The query line renders right to left with names in their own script.

### PRM-698 The record of a saved search

- **Parent / sub-features:** parent PRM-690; children PRM-040
- **What it does:** Creating, editing, and sharing a saved search are recorded, and running one is not, which the limits explain.
- **Rules and edge cases:**
  - 1. The record covers creation, edits to the query, share changes, and deletion.
  - 2. A run is not recorded per run, because the volume would be large and the value low.
  - 3. An alert run is recorded once per send with the count, since a send is an outbound action.
  - 4. The record holds the query text on creation and edits, and a later reader can see what was searched.
  - 5. A test asserts that a run produces no audit row and an alert send produces one.
  - 6. The record is readable by the author and by workspace admins.
  - 7. The query text in the record is subject to the same retention as the audit log.
- **Data:** the audit rows.
- **API and events:** the audit class.
- **UI:** The saved search history.
- **Repo placement:** `packages/core/src/search/saved.ts` (new).
- **Dependencies:** PRM-040, PRM-690, PRM-691.
- **Acceptance:**
  - [ ] Four kinds of change are recorded.
  - [ ] Runs are not recorded.
  - [ ] Alert sends are recorded with a count.
  - [ ] The query text is in the record.
  - [ ] The run and send test exists.
  - [ ] Author and admins can read it.
  - [ ] Retention applies.
- **Test plan:** an audit test, a run absence test, a retention test.
- **Sources:** our design.
- **Baseline:** `[ ]` no audit class exists.
- **Arabic and RTL:** The history is Arabic and query text keeps its own script.

### PRM-699 What a saved search cannot promise

- **Parent / sub-features:** parent PRM-690
- **What it does:** The limits are stated, because a shared saved search looks like a shared view and is not.
- **Rules and edge cases:**
  - 1. It cannot show two people the same results, since results follow each viewer's access.
  - 2. It cannot be used to find content a person cannot read, and the count reflects only what they can.
  - 3. It cannot run as its author for a viewer, so there is no shared snapshot.
  - 4. It cannot be exported as a list of results, and it is not an export tool.
  - 5. It cannot keep an alert running after its author leaves, and a takeover is needed.
  - 6. It cannot work on an encrypted workspace without a device, so an alert there may be missed.
  - 7. Nothing here weakens a permission check, and a conflict between a shared view and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the search help.
- **Repo placement:** `packages/core/src/search/saved.ts` (new).
- **Dependencies:** PRM-690, PRM-691, PRM-694.
- **Acceptance:**
  - [ ] The per viewer limit is stated.
  - [ ] The no find limit is stated.
  - [ ] The no snapshot limit is stated.
  - [ ] The not an export limit is stated.
  - [ ] The alert limit is stated.
  - [ ] The encrypted alert limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
