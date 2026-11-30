# 11.110 Who may read the record of permission changes

The record of who changed access is itself sensitive. These entries say who reads it.

### PRM-1130 The record has its own readers

- **Parent / sub-features:** children PRM-1131, PRM-1132, PRM-1133, PRM-1137
- **What it does:** The record of permission changes is readable by the workspace owner and by people given the audit grant, and by nobody else.
- **Rules and edge cases:**
  - 1. The audit grant is separate from the member management grant.
  - 2. A person can read the entries about their own access without the grant.
  - 3. A test asserts that a member without the grant cannot list other people's entries.
  - 4. An entry names the actor, the target, the change, and the time.
  - 5. An entry never holds an item's content.
  - 6. Reading the record is itself recorded.
  - 7. The limits say that the record is only as complete as the events the product emits.
- **Data:** the audit grant in the permission set.
- **API and events:** audit read event.
- **UI:** The record view.
- **Repo placement:** `packages/core/src/permissions/audit-read.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1131, PRM-1132, PRM-1133, PRM-1137
- **Acceptance:**
  - [ ] The grant is separate.
  - [ ] Own entries are readable.
  - [ ] The test exists.
  - [ ] Entries have four facts.
  - [ ] No content is held.
  - [ ] Reads are recorded.
  - [ ] The completeness limit is stated.
- **Test plan:** a grant test, a self test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no audit grant exists in PERMISSION_IDS at the time of this spec.
- **Arabic and RTL:** The view is Arabic.

### PRM-1131 What a person sees about themselves

- **Parent / sub-features:** parent PRM-1130
- **What it does:** A person sees every change to their own access, including who made it.
- **Rules and edge cases:**
  - 1. The list shows grants, removals, and role changes for the person.
  - 2. Entries older than the retention period are gone.
  - 3. A test asserts that a person sees the actor's name on a change.
  - 4. A change made by the service on a rule shows the rule's name.
  - 5. An entry about a guest the person invited shows the same.
  - 6. The limits say that a person cannot see entries about others.
- **Data:** none new.
- **API and events:** none.
- **UI:** The own access list.
- **Repo placement:** `packages/core/src/permissions/audit-read.ts` (new).
- **Dependencies:** PRM-1130
- **Acceptance:**
  - [ ] Own changes are listed.
  - [ ] Retention applies.
  - [ ] The test exists.
  - [ ] Rules are named.
  - [ ] Invited guests are shown.
  - [ ] The others limit is stated.
- **Test plan:** a self test, a rule test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The list is Arabic.

### PRM-1132 Filtering and searching the record

- **Parent / sub-features:** parent PRM-1130
- **What it does:** A reader with the audit grant filters by person, item, change, and time.
- **Rules and edge cases:**
  - 1. A filter by item shows entries only for items the reader may know exist.
  - 2. The audit grant alone does not reveal titles of items the reader cannot read.
  - 3. A test asserts that an entry for an unreadable item shows an id and not a title.
  - 4. A search is capped at 10,000 rows, our number.
  - 5. A result says when it was capped.
  - 6. The limits say that an id can still be asked about elsewhere.
- **Data:** none new.
- **API and events:** audit searched event.
- **UI:** The filter bar.
- **Repo placement:** `packages/core/src/permissions/audit-read.ts` (new).
- **Dependencies:** PRM-1130, PRM-1131
- **Acceptance:**
  - [ ] Filters cover four fields.
  - [ ] Titles stay hidden.
  - [ ] The test exists.
  - [ ] The cap is 10,000.
  - [ ] The cap is stated.
  - [ ] The id limit is stated.
- **Test plan:** a title test, a cap test, a copy review.
- **Sources:** our design, marked proposal.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The bar is Arabic.

### PRM-1133 Exporting the record

- **Parent / sub-features:** parent PRM-1130
- **What it does:** The record can be exported by the workspace owner, and the export is signed so a later change is detectable.
- **Rules and edge cases:**
  - 1. The export holds a hash of its entries and the time.
  - 2. The hash is chained so an edit breaks it.
  - 3. A test asserts that a changed row fails the check.
  - 4. An export is itself an entry.
  - 5. An export holds no content of items.
  - 6. The limits say that a signature proves the file is unchanged and not that the events were complete.
- **Data:** the chain hash on the export.
- **API and events:** audit exported event.
- **UI:** The export dialog.
- **Repo placement:** `packages/core/src/permissions/audit-read.ts` (new).
- **Dependencies:** PRM-1130
- **Acceptance:**
  - [ ] The export has a hash.
  - [ ] The hash is chained.
  - [ ] The test exists.
  - [ ] Exports are recorded.
  - [ ] No content is included.
  - [ ] The signature limit is stated.
- **Test plan:** a chain test, a record test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The dialog is Arabic.

### PRM-1134 Keeping the record

- **Parent / sub-features:** parent PRM-1130
- **What it does:** The record is kept 400 days, our number, and a hold can keep it longer.
- **Rules and edge cases:**
  - 1. The period is per workspace with a minimum of 90 days.
  - 2. A legal hold extends it for the items in scope.
  - 3. A test asserts that an entry older than the period is removed.
  - 4. Removal is by day and logs the count removed.
  - 5. A shorter period needs the owner and a second approval (PRM-1030).
  - 6. The limits say that a short period weakens later reviews.
- **Data:** the retention setting.
- **API and events:** audit purged event.
- **UI:** The setting.
- **Repo placement:** `packages/core/src/permissions/audit-read.ts` (new).
- **Dependencies:** PRM-1130, PRM-1030
- **Acceptance:**
  - [ ] The default is 400 days.
  - [ ] The minimum is 90.
  - [ ] The test exists.
  - [ ] The count is logged.
  - [ ] A shorter period needs approval.
  - [ ] The weakness limit is stated.
- **Test plan:** a time test, an approval test, a copy review.
- **Sources:** our design, marked proposal.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The days are shown in the app locale.

### PRM-1135 The record and a removed person

- **Parent / sub-features:** parent PRM-1130
- **What it does:** When a person is removed, their entries stay, with their name as of removal.
- **Rules and edge cases:**
  - 1. Entries keep the display name that applied at the time.
  - 2. A request to be forgotten replaces the name with a stated removed person label.
  - 3. A test asserts that the label replaces the name and the entry stays.
  - 4. The entry keeps the action and the time.
  - 5. The workspace owner cannot restore the name.
  - 6. The limits say that the action may still point to the person by context.
- **Data:** none new.
- **API and events:** none.
- **UI:** The label.
- **Repo placement:** `packages/core/src/permissions/audit-read.ts` (new).
- **Dependencies:** PRM-1130
- **Acceptance:**
  - [ ] Names are kept.
  - [ ] Forgotten names are replaced.
  - [ ] The test exists.
  - [ ] Actions stay.
  - [ ] Names are not restored.
  - [ ] The context limit is stated.
- **Test plan:** a name test, a forgotten test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The label is Arabic.

### PRM-1136 Alerts from the record

- **Parent / sub-features:** parent PRM-1130
- **What it does:** A workspace owner can ask to be told of sharp changes, such as a new owner or a link made public.
- **Rules and edge cases:**
  - 1. The alert list has five kinds, and each can be on or off.
  - 2. An alert holds the actor and the change and no content.
  - 3. A test asserts that no alert carries item text.
  - 4. An alert goes by the owner's chosen channel.
  - 5. An alert is sent at most once an hour per kind, our number.
  - 6. The limits say that an alert follows the event and cannot prevent it.
- **Data:** the alert settings.
- **API and events:** alert sent event.
- **UI:** The alert settings.
- **Repo placement:** `packages/core/src/permissions/audit-read.ts` (new).
- **Dependencies:** PRM-1130
- **Acceptance:**
  - [ ] Five kinds exist.
  - [ ] Alerts hold no content.
  - [ ] The test exists.
  - [ ] The channel is chosen.
  - [ ] The rate is hourly.
  - [ ] The prevention limit is stated.
- **Test plan:** an alert test, a rate test, a copy review.
- **Sources:** our design, marked proposal.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The alerts are Arabic.

### PRM-1137 What the record cannot promise

- **Parent / sub-features:** parent PRM-1130
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. The record cannot show events the product never emitted.
  - 2. The record cannot prove an actor's intent.
  - 3. The record cannot stop a change.
  - 4. The record cannot be both complete and short lived.
  - 5. The record cannot hide a person's own entries from them.
  - 6. The record cannot undo a change.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/audit-read.ts` (new).
- **Dependencies:** PRM-1130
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
