# 11.93 Who opened an item

A person asks who has looked at an item. These entries say what the product records and what it refuses to claim.

### PRM-970 The product records opens and not reads

- **Parent / sub-features:** children PRM-971 (record), PRM-976 (report), PRM-979 (limits)
- **What it does:** The product records that an item was opened, by whom and when, and it says plainly that an open is not proof of reading.
- **Rules and edge cases:**
  - 1. An open is recorded when the item's view renders for a person with access, with the person and the time to the second.
  - 2. A repeated open within the same ten minutes is one open, which is our number.
  - 3. The report says opens and never says read, seen, or viewed in full.
  - 4. A test asserts that the report's wording contains no reading claim.
  - 5. The record is written by the server on the render request, so a client cannot write it.
  - 6. The record carries no time spent and no scroll position, since those are surveillance.
  - 7. The limits say that an open can be an accident, a preview, or a bot, and the record is a fact about a request.
- **Data:** the open record.
- **API and events:** the item opened event.
- **UI:** The report.
- **Repo placement:** `packages/core/src/permissions/access-log.ts` (new).
- **Dependencies:** PRM-470, PRM-010, PRM-971.
- **Acceptance:**
  - [ ] Opens are recorded with a person and a time.
  - [ ] Ten minutes folds repeats.
  - [ ] No reading claim appears.
  - [ ] The wording test exists.
  - [ ] The server writes it.
  - [ ] No duration is recorded.
  - [ ] The accident limit is stated.
- **Test plan:** an open test, a fold test, a wording test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has `PERMISSION_IDS` and no access log.
- **Arabic and RTL:** The report is Arabic.

### PRM-971 What the open record holds

- **Parent / sub-features:** parent PRM-970
- **What it does:** The record holds the person, the item, the time, the device kind, and whether the open came from a link.
- **Rules and edge cases:**
  - 1. The five fields are the person id, the item id, the time, a device kind from a short fixed list, and a link flag.
  - 2. The device kind is desktop, phone, or tablet, and no model or address is stored.
  - 3. The link flag says whether the open came from a share link rather than the app, since a link open may be someone else.
  - 4. A test asserts that the record holds exactly those five fields.
  - 5. The address is not stored, since an address is a person's location trail (PRM-470).
  - 6. The record is written once per folded open and updated only by a later open.
  - 7. The limits say that a link open may be a person other than the grantee, and the flag is the only signal.
- **Data:** the five fields.
- **API and events:** none.
- **UI:** The report rows.
- **Repo placement:** `packages/core/src/permissions/access-log.ts` (new).
- **Dependencies:** PRM-970, PRM-470, PRM-040.
- **Acceptance:**
  - [ ] Five fields are recorded.
  - [ ] The device kind is from a fixed list.
  - [ ] The link flag is recorded.
  - [ ] The field test exists.
  - [ ] No address is stored.
  - [ ] One row per folded open.
  - [ ] The link open limit is stated.
- **Test plan:** a field test, a privacy scan test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The rows are Arabic.

### PRM-972 A report that the item's owner can read

- **Parent / sub-features:** parent PRM-970
- **What it does:** The item's owner and its admins read the report, and a reader with access to the item does not.
- **Rules and edge cases:**
  - 1. The report needs the item's manage grant, which the owner and an admin hold (PRM-410).
  - 2. A person with only read access sees no report and no count.
  - 3. A test asserts that a reader cannot open the report.
  - 4. The report shows opens by people who have since lost access, marked as former.
  - 5. A guest's open appears with the guest marker (PRM-812).
  - 6. The owner can turn the report off for the item, and turning it off stops new records.
  - 7. The limits say that the report is itself sensitive, since it says who is interested in an item.
- **Data:** the report setting per item.
- **API and events:** none.
- **UI:** The report view.
- **Repo placement:** `packages/core/src/permissions/access-log.ts` (new).
- **Dependencies:** PRM-970, PRM-410, PRM-812.
- **Acceptance:**
  - [ ] The manage grant is required.
  - [ ] Readers see nothing.
  - [ ] The reader test exists.
  - [ ] Former people are marked.
  - [ ] Guests are marked.
  - [ ] The report can be turned off.
  - [ ] The report sensitivity limit is stated.
- **Test plan:** a grant test, a former person test, a setting test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The view is Arabic.

### PRM-973 A person who asks whether they were recorded

- **Parent / sub-features:** parent PRM-970
- **What it does:** A person can see their own opens on any item, so the record is not one sided.
- **Rules and edge cases:**
  - 1. The person's own activity view lists their opens with the item names they can still read.
  - 2. An item they can no longer read appears as an item they opened, with no name.
  - 3. A test asserts that a person sees their own opens and no one else's.
  - 4. The view is available even when the item's report is turned off, since the record is about the person.
  - 5. The person can ask the owner to delete their opens, and the owner decides.
  - 6. The view does not show who else opened the item.
  - 7. The limits say that a person cannot delete their own open record, since a record a subject can erase is not a record.
- **Data:** none new.
- **API and events:** none.
- **UI:** The own activity view.
- **Repo placement:** `packages/core/src/permissions/access-log.ts` (new).
- **Dependencies:** PRM-970, PRM-972, PRM-520.
- **Acceptance:**
  - [ ] Own opens are listed.
  - [ ] Unreadable items show no name.
  - [ ] The own only test exists.
  - [ ] It works with the report off.
  - [ ] A deletion request is possible.
  - [ ] Others' opens are hidden.
  - [ ] The no self delete limit is stated.
- **Test plan:** an own view test, a name test, a request test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The view is Arabic.

### PRM-974 An open by an admin

- **Parent / sub-features:** parent PRM-970; children PRM-410
- **What it does:** An admin's open is recorded like any other, and the report marks it so a person can tell support from a colleague.
- **Rules and edge cases:**
  - 1. The open is recorded, since an admin's access is real access.
  - 2. The report marks the row with the admin role the person held at the time.
  - 3. The mark comes from the grant at open time, so a later role change does not rewrite the row.
  - 4. A test asserts that an admin open carries the mark.
  - 5. An admin cannot hide their own open, and the product offers no such action.
  - 6. The admin's support access is itself recorded in the audit log before the open, per the support rule (PRM-480).
  - 7. The limits say that an admin's open is visible to the owner, which is the point of recording it.
- **Data:** none new.
- **API and events:** none.
- **UI:** The admin mark.
- **Repo placement:** `packages/core/src/permissions/access-log.ts` (new).
- **Dependencies:** PRM-970, PRM-410, PRM-480.
- **Acceptance:**
  - [ ] Admin opens are recorded.
  - [ ] The role at the time marks the row.
  - [ ] The mark is not rewritten.
  - [ ] The mark test exists.
  - [ ] No hiding action.
  - [ ] Support access is audited first.
  - [ ] The visible limit is stated.
- **Test plan:** an admin open test, a mark test, an audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The mark is Arabic.

### PRM-975 An open that came from a notification

- **Parent / sub-features:** parent PRM-970
- **What it does:** An open from a notice's link is recorded and flagged, since a person who taps a notice may not have meant to open the item.
- **Rules and edge cases:**
  - 1. The notice's link carries a marker, and the open records the notice as its source.
  - 2. The report shows the source as a notice and not a name.
  - 3. A test asserts that a notice open is flagged.
  - 4. A person who taps and closes within two seconds still has an open recorded, and the report says nothing about the time spent.
  - 5. The marker is in the link and not in the notice body, so the body stays clean.
  - 6. The notice's own record and the open record are separate rows, so a reader can tell a delivery from an open.
  - 7. The limits say that a notice open is weak evidence of interest, and the flag lets a reader weigh it.
- **Data:** the source on the open record.
- **API and events:** none.
- **UI:** The source column.
- **Repo placement:** `packages/core/src/permissions/access-log.ts` (new).
- **Dependencies:** PRM-970, PRM-931, PRM-520.
- **Acceptance:**
  - [ ] Notice links carry a marker.
  - [ ] The source is recorded.
  - [ ] The flag test exists.
  - [ ] A quick close is still an open.
  - [ ] The marker is in the link only.
  - [ ] Delivery and open are separate rows.
  - [ ] The weak evidence limit is stated.
- **Test plan:** a link test, a source test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The column is Arabic.

### PRM-976 The report's summary line

- **Parent / sub-features:** parent PRM-970
- **What it does:** The report opens with a count of distinct people who opened the item and the time of the last open.
- **Rules and edge cases:**
  - 1. The count is distinct people and not opens, since a person opening twice is one person.
  - 2. The last open time is to the minute.
  - 3. A test asserts that the count is distinct people.
  - 4. The summary says opens and not readers, per the wording rule (PRM-970).
  - 5. A person with no opens shows nothing rather than a zero that reads as a negative.
  - 6. The summary appears above the rows and is the same for every reader of the report.
  - 7. The limits say that a count of opens is not a measure of interest, and the summary says so in one line.
- **Data:** none new.
- **API and events:** none.
- **UI:** The summary line.
- **Repo placement:** `packages/core/src/permissions/access-log.ts` (new).
- **Dependencies:** PRM-970, PRM-971, PRM-972.
- **Acceptance:**
  - [ ] The count is distinct people.
  - [ ] The last open is to the minute.
  - [ ] The distinct test exists.
  - [ ] The wording follows the rule.
  - [ ] No opens shows nothing.
  - [ ] The summary is shared.
  - [ ] The interest limit is stated.
- **Test plan:** a count test, a wording test, a render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The summary is Arabic.

### PRM-977 A report that is exported

- **Parent / sub-features:** parent PRM-970
- **What it does:** An admin can export the report as a table, and the export carries the same five fields and no more.
- **Rules and edge cases:**
  - 1. The export is a comma separated file with a header row naming the five fields.
  - 2. The export uses ids and names, since a reviewer needs to match a person.
  - 3. The export records one audit line with the row count (PRM-460).
  - 4. A test asserts that the export has five columns.
  - 5. The export is limited to the last ninety days and a stated row cap, with the cap shown before the export.
  - 6. The export never includes the address, since the record does not hold it.
  - 7. The limits say that an exported file leaves the product's control, and the audit line is the trace.
- **Data:** none new.
- **API and events:** the access report exported event.
- **UI:** The export action.
- **Repo placement:** `packages/core/src/permissions/access-log.ts` (new).
- **Dependencies:** PRM-970, PRM-460, PRM-972.
- **Acceptance:**
  - [ ] The file has a header row.
  - [ ] Ids and names are included.
  - [ ] One audit line is written.
  - [ ] The column test exists.
  - [ ] Ninety days and a row cap apply.
  - [ ] No address column.
  - [ ] The export limit is stated.
- **Test plan:** a column test, a cap test, an audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The header row is Arabic and the ids are Latin.

### PRM-978 A report for a folder

- **Parent / sub-features:** parent PRM-970
- **What it does:** A folder's report lists opens of the folder's items grouped by person, and it says which item each open was.
- **Rules and edge cases:**
  - 1. The report groups by person and lists each item with its open time.
  - 2. A person who opened nothing in the folder is not listed.
  - 3. A test asserts that a folder report lists items under a person.
  - 4. The folder report needs the folder's manage grant.
  - 5. The report respects each item's own report setting, so an item with the report off does not appear.
  - 6. The folder report is capped at a stated number of rows and says when it is truncated.
  - 7. The limits say that a folder report is a summary over items and not a new record, and the per item report is the detail.
- **Data:** none new.
- **API and events:** none.
- **UI:** The folder report.
- **Repo placement:** `packages/core/src/permissions/access-log.ts` (new).
- **Dependencies:** PRM-970, PRM-972, PRM-050.
- **Acceptance:**
  - [ ] Grouping is by person.
  - [ ] Items are listed with times.
  - [ ] The grouping test exists.
  - [ ] The folder grant is required.
  - [ ] Item settings are respected.
  - [ ] The cap is stated.
  - [ ] The summary limit is stated.
- **Test plan:** a grouping test, a setting test, a cap test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The report is Arabic.

### PRM-979 What an open report cannot promise

- **Parent / sub-features:** parent PRM-970
- **What it does:** The limits are stated, because a report of opens invites conclusions it cannot support.
- **Rules and edge cases:**
  - 1. It cannot say that a person read, understood, or acted on the item.
  - 2. It cannot say who was at the keyboard, since a shared session is one account.
  - 3. It cannot see an open that the network blocked before it reached the server.
  - 4. It cannot tell a preview from a full read, since both render the view.
  - 5. It cannot recover an open that a person asked to have deleted, and the owner decides that.
  - 6. It cannot reach an item's content that was downloaded earlier, since a download is a different action.
  - 7. Nothing here weakens a permission check, and a conflict between a useful report and a privacy rule resolves for the privacy rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the report help.
- **Repo placement:** `packages/core/src/permissions/access-log.ts` (new).
- **Dependencies:** PRM-970, PRM-973, PRM-977.
- **Acceptance:**
  - [ ] The reading limit is stated.
  - [ ] The who limit is stated.
  - [ ] The blocked open limit is stated.
  - [ ] The preview limit is stated.
  - [ ] The deletion limit is stated.
  - [ ] The download limit is stated.
  - [ ] Privacy wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
