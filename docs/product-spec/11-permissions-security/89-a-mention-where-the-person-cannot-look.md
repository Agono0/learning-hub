# 11.89 A mention where the person cannot look

A mention sends a notice about a place the person may not be able to open. These entries say what the notice reveals and what it withholds.

### PRM-930 A mention notice does not confirm the item exists

- **Parent / sub-features:** children PRM-931 (notice), PRM-936 (record), PRM-939 (limits)
- **What it does:** A mention of a person who cannot read the item sends them a notice that says only that someone mentioned them, with no item name.
- **Rules and edge cases:**
  - 1. The notice for a person without access names the person who mentioned them and nothing about the item.
  - 2. The notice offers an access request action, per the request rule (ENC-743).
  - 3. A person with access gets the full notice with the item name, since they can open it.
  - 4. A test asserts that a notice to a person without access contains no item name.
  - 5. The mention is recorded on the item with the person's id, so a later share makes the mention visible in their list.
  - 6. The person who wrote the mention sees one line saying the mentioned person cannot open the item.
  - 7. The limits say that the mention itself reveals a relationship, and the product cannot hide that someone mentioned someone.
- **Data:** the mention record with the person id.
- **API and events:** the mention noticed event.
- **UI:** The notice and the access request action.
- **Repo placement:** `packages/core/src/permissions/mention.ts` (new).
- **Dependencies:** PRM-010, PRM-040, PRM-931.
- **Acceptance:**
  - [ ] The limited notice names the mentioner only.
  - [ ] An access request is offered.
  - [ ] Full notice for readers.
  - [ ] The no name test exists.
  - [ ] The mention is recorded on the item.
  - [ ] The writer sees one line.
  - [ ] The relationship limit is stated.
- **Test plan:** a notice test, an access test, a record test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has `PERMISSION_IDS` and no mention model.
- **Arabic and RTL:** The notice is Arabic.

### PRM-931 What a mention notice may carry

- **Parent / sub-features:** parent PRM-930
- **What it does:** A notice carries the mentioner, the workspace, and the time, and nothing else when the person cannot read the item.
- **Rules and edge cases:**
  - 1. The three fields are the mentioner's name, the workspace name, and the time.
  - 2. The notice carries no excerpt, no item type, and no folder name.
  - 3. A test asserts that a limited notice has exactly those three fields.
  - 4. The workspace name is included because the person may be in several workspaces.
  - 5. The time is to the minute, since a person needs it to judge whether to act.
  - 6. The notice is sent once per mention and not again when the item changes.
  - 7. The limits say that a mentioner's name is itself information, and the product does not offer an anonymous mention.
- **Data:** none new.
- **API and events:** none.
- **UI:** The notice body.
- **Repo placement:** `packages/core/src/permissions/mention.ts` (new).
- **Dependencies:** PRM-930, PRM-614, PRM-040.
- **Acceptance:**
  - [ ] Three fields only.
  - [ ] No excerpt, type or folder.
  - [ ] The three field test exists.
  - [ ] The workspace is named.
  - [ ] The time is to the minute.
  - [ ] One notice per mention.
  - [ ] The anonymous mention limit is stated.
- **Test plan:** a field test, a body scan test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice is Arabic.

### PRM-932 A mention in a comment on an item the person lost access to

- **Parent / sub-features:** parent PRM-930
- **What it does:** A person who loses access after a mention keeps the notice and cannot open the item, and the notice does not change.
- **Rules and edge cases:**
  - 1. The notice stays as sent and is not updated when access changes.
  - 2. The item's mention record stays, so the person's name is still on an item they cannot read.
  - 3. The person can ask for access, and the request reaches the owner (ENC-743).
  - 4. A test asserts that the notice is unchanged after access is removed.
  - 5. The person's list does not show the item, and the notice is the only trace.
  - 6. An admin can remove a mention, which removes the name from the item and does not unsend the notice.
  - 7. The limits say that a name on an item can be seen by readers after the person left, and removal is the remedy.
- **Data:** the mention record.
- **API and events:** none.
- **UI:** The unchanged notice.
- **Repo placement:** `packages/core/src/permissions/mention.ts` (new).
- **Dependencies:** PRM-930, PRM-740, ENC-743.
- **Acceptance:**
  - [ ] The notice is not updated.
  - [ ] The mention record stays.
  - [ ] An access request works.
  - [ ] The unchanged test exists.
  - [ ] The list hides the item.
  - [ ] An admin can remove a mention.
  - [ ] The name limit is stated.
- **Test plan:** an access loss test, a removal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice is Arabic.

### PRM-933 A mention of a guest

- **Parent / sub-features:** parent PRM-930; children PRM-800
- **What it does:** A guest can be mentioned on an item they can read, and a mention on an item they cannot read is refused.
- **Rules and edge cases:**
  - 1. The mention picker offers guests only for items they can read.
  - 2. A mention typed by hand for a guest without access is refused with a stated error.
  - 3. The refusal names the guest and says they cannot open the item.
  - 4. A test asserts that a guest without access cannot be mentioned.
  - 5. A guest mention sends a notice with the item name, since the guest can open it.
  - 6. The guest cannot mention a member who is not on the item, per the same rule.
  - 7. The limits say that a guest can learn a member's name from a mention on a shared item, and the product allows it because they share the item.
- **Data:** none new.
- **API and events:** none.
- **UI:** The refusal.
- **Repo placement:** `packages/core/src/permissions/mention.ts` (new).
- **Dependencies:** PRM-930, PRM-800, PRM-040.
- **Acceptance:**
  - [ ] The picker is access filtered.
  - [ ] A typed mention is refused.
  - [ ] The refusal names the guest.
  - [ ] The refusal test exists.
  - [ ] The notice carries the item name.
  - [ ] Guests follow the same rule.
  - [ ] The shared item limit is stated.
- **Test plan:** a picker test, a refusal test, a notice test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal is Arabic.

### PRM-934 A mention that names many people

- **Parent / sub-features:** parent PRM-930
- **What it does:** A mention of a group sends one notice per member with access, and members without access get the limited notice only if the writer chose to include them.
- **Rules and edge cases:**
  - 1. The mention offers a group and the writer sees the member count before sending.
  - 2. Members with access get the full notice, one each.
  - 3. Members without access get nothing unless the writer turns on a stated option, which the composer describes.
  - 4. A test asserts that a group mention without the option sends no notice to a member without access.
  - 5. The option is off by default, since a group mention should not become an access request to everyone.
  - 6. The record shows the group and the count of notices sent.
  - 7. The limits say that a large group mention is many notices, and the product sends them in batches (PRM-864).
- **Data:** the notice count on the mention record.
- **API and events:** none.
- **UI:** The option in the composer.
- **Repo placement:** `packages/core/src/permissions/mention.ts` (new).
- **Dependencies:** PRM-930, PRM-580, PRM-864.
- **Acceptance:**
  - [ ] The member count is shown.
  - [ ] Readers get one notice each.
  - [ ] Non readers get nothing by default.
  - [ ] The default test exists.
  - [ ] The option is off by default.
  - [ ] The record shows the count.
  - [ ] The batching limit is stated.
- **Test plan:** a group mention test, a default test, a count test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The option text is Arabic.

### PRM-935 A mention in an item that is later deleted

- **Parent / sub-features:** parent PRM-930
- **What it does:** Deleting an item removes its mention records and does not unsend the notices, and the notice's access request leads to an ended item.
- **Rules and edge cases:**
  - 1. The mention records are removed with the item.
  - 2. The notices already sent stay, since a notice is a message.
  - 3. An access request from an old notice reaches the owner and shows the item as ended.
  - 4. A test asserts that the mention records are gone after a delete.
  - 5. The person who asks for access is told once that the item is no longer available.
  - 6. A deleted item restored from a hold brings its mentions back, per the restore rule (PRM-793).
  - 7. The limits say that a person may act on a notice for an item that no longer exists, and the product cannot recall the notice.
- **Data:** none new.
- **API and events:** none.
- **UI:** The ended message on an access request.
- **Repo placement:** `packages/core/src/permissions/mention.ts` (new).
- **Dependencies:** PRM-930, PRM-793, PRM-614.
- **Acceptance:**
  - [ ] Records are removed with the item.
  - [ ] Notices stay.
  - [ ] An access request shows the item ended.
  - [ ] The removal test exists.
  - [ ] One line tells the requester.
  - [ ] A restore brings mentions back.
  - [ ] The notice recall limit is stated.
- **Test plan:** a delete test, a request test, a restore test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The message is Arabic.

### PRM-936 The record of a mention

- **Parent / sub-features:** parent PRM-930
- **What it does:** The record holds who mentioned whom, on which item, and when, and it is readable by the item's readers.
- **Rules and edge cases:**
  - 1. The record has the mentioner, the mentioned person, the item id, and the time.
  - 2. The item's activity shows one line per mention, visible to readers.
  - 3. The line names both people, since a reader can already see the comment text.
  - 4. A test asserts that the activity line appears once per mention.
  - 5. The record is removed with the item and with an admin's mention removal.
  - 6. The record is not visible to a person who cannot read the item, even when they were mentioned.
  - 7. The limits say that a person can learn they were mentioned without learning where, and the record is not for them.
- **Data:** the mention record.
- **API and events:** the mention recorded event.
- **UI:** The activity line.
- **Repo placement:** `packages/core/src/permissions/mention.ts` (new).
- **Dependencies:** PRM-930, PRM-520, PRM-932.
- **Acceptance:**
  - [ ] Four fields are recorded.
  - [ ] One activity line per mention.
  - [ ] Both names appear.
  - [ ] The line count test exists.
  - [ ] Removal follows the item and admin removal.
  - [ ] Non readers cannot see it.
  - [ ] The where limit is stated.
- **Test plan:** a record test, an activity test, a visibility test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-937 A mention that a person turned off

- **Parent / sub-features:** parent PRM-930
- **What it does:** A person can turn off mention notices, and the mention is still recorded so their list shows it when they open the item.
- **Rules and edge cases:**
  - 1. The setting is per person and per workspace, and it is off by default in neither direction: notices are on by default.
  - 2. With notices off, no mention notice is sent, including the limited one.
  - 3. The mention record still exists, so the item's mention list shows it.
  - 4. A test asserts that no notice is sent when the setting is off.
  - 5. The setting does not affect a direct message or an assignment, which are separate notices.
  - 6. Turning notices back on does not replay old mentions.
  - 7. The limits say that a person who turns notices off may miss a mention for days, and the item list is the fallback.
- **Data:** the setting per person and workspace.
- **API and events:** none.
- **UI:** The setting.
- **Repo placement:** `packages/core/src/permissions/mention.ts` (new).
- **Dependencies:** PRM-930, PRM-931, PRM-936.
- **Acceptance:**
  - [ ] The setting is per person and workspace.
  - [ ] Notices are on by default.
  - [ ] Off means no notice of either kind.
  - [ ] The no notice test exists.
  - [ ] Other notices are unaffected.
  - [ ] No replay on turning it back on.
  - [ ] The missed mention limit is stated.
- **Test plan:** a setting test, a no notice test, a replay test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The setting label is Arabic.

### PRM-938 A mention in an archived workspace

- **Parent / sub-features:** parent PRM-930; children PRM-850
- **What it does:** An archived workspace sends no mention notices, and a mention already sent stands.
- **Rules and edge cases:**
  - 1. The archive stops mention notices, since the workspace is read only and nothing new can be written.
  - 2. A mention written before the archive has already sent its notice, and that notice stands.
  - 3. No new mention can be created, since a comment is a write.
  - 4. A test asserts that no notice is sent after an archive.
  - 5. The mention records stay readable, so an archived item still shows who was mentioned.
  - 6. An unarchive does not replay mentions made while archived, since none could be made.
  - 7. The limits say that an archived workspace is quiet by construction, and the product does not need a separate setting.
- **Data:** none new.
- **API and events:** none.
- **UI:** The archived state.
- **Repo placement:** `packages/core/src/permissions/mention.ts` (new).
- **Dependencies:** PRM-930, PRM-850, PRM-936.
- **Acceptance:**
  - [ ] Notices stop on archive.
  - [ ] Earlier notices stand.
  - [ ] No new mention is possible.
  - [ ] The no notice test exists.
  - [ ] Records stay readable.
  - [ ] No replay on unarchive.
  - [ ] The quiet limit is stated.
- **Test plan:** an archive test, a record test, an unarchive test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The state is Arabic.

### PRM-939 What a mention cannot promise

- **Parent / sub-features:** parent PRM-930
- **What it does:** The limits are stated, because a mention feels like a private nudge.
- **Rules and edge cases:**
  - 1. It cannot reach a person without access beyond a notice that says almost nothing.
  - 2. It cannot hide the mentioner's name, which is the notice's main content.
  - 3. It cannot keep a name off an item after the person loses access, and removal is the remedy.
  - 4. It cannot unsend a notice when the item is deleted.
  - 5. It cannot reach a person who turned mention notices off.
  - 6. It cannot be anonymous, and the product does not offer it.
  - 7. Nothing here weakens a permission check, and a conflict between a reachable mention and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the mention help.
- **Repo placement:** `packages/core/src/permissions/mention.ts` (new).
- **Dependencies:** PRM-930, PRM-932, PRM-937.
- **Acceptance:**
  - [ ] The no access limit is stated.
  - [ ] The name limit is stated.
  - [ ] The lost access limit is stated.
  - [ ] The unsend limit is stated.
  - [ ] The turned off limit is stated.
  - [ ] The anonymous limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
