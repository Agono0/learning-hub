# 11.66 Pinning something to the top

A pinned item sits at the top of a workspace for everyone. These entries say who may pin, what a pin grants, and what a viewer without access sees.

### PRM-700 A pin is not a share

- **Parent / sub-features:** children PRM-701 (who sees), PRM-704 (stale pins), PRM-709 (limits)
- **What it does:** Pinning changes where an item appears and never who can read it, so a pin on an item a viewer cannot read shows nothing.
- **Rules and edge cases:**
  - 1. The pin is a placement record with the item id, the pinner, and the time.
  - 2. A viewer without access to the pinned item sees no entry, and the pinned area does not show a placeholder.
  - 3. The pin count shown to an admin is the count of pins, not of visible items, and it is suppressed under the person threshold (PRM-570) where it could identify a reader.
  - 4. A pin cannot be used to grant access, and the pin screen has no share control.
  - 5. A test asserts that a pinned item the viewer cannot read produces no entry and no error.
  - 6. A pin is per workspace and not per person, so a person cannot pin privately.
  - 7. The pin record carries no title, so a listing of pins does not leak titles to someone who can see the list but not the item.
- **Data:** the pin record.
- **API and events:** none.
- **UI:** The pinned area.
- **Repo placement:** `packages/core/src/workspace/pins.ts` (new).
- **Dependencies:** PRM-010, PRM-701, PRM-570.
- **Acceptance:**
  - [ ] The pin is a placement record.
  - [ ] No access means no entry.
  - [ ] The count rule and threshold are applied.
  - [ ] No share control on the pin screen.
  - [ ] The invisible pin test exists.
  - [ ] Pins are per workspace.
  - [ ] No title on the pin record.
- **Test plan:** an invisible pin test, a count test, a field check.
- **Sources:** our design.
- **Baseline:** `[ ]` no pinning exists.
- **Arabic and RTL:** The pinned area heading is Arabic.

### PRM-701 Who may pin and unpin

- **Parent / sub-features:** parent PRM-700
- **What it does:** Pinning needs edit rights on the item or manage rights on the workspace, and unpinning is available to the pinner and to an admin.
- **Rules and edge cases:**
  - 1. A person with edit rights on the item can pin it, and a workspace admin can pin any item they can read.
  - 2. An admin cannot pin an item they cannot read, because the pin would confirm the item exists to people who can read it.
  - 3. Unpinning is available to the pinner and to an admin.
  - 4. A person who loses edit rights keeps their pins in place, and an admin can remove them.
  - 5. A test asserts that an admin without item access cannot pin.
  - 6. A pin by a person who has left stays until an admin removes it, and it is listed with the departed label (PRM-694).
  - 7. The pin action is recorded with the actor, so a wall of pins can be traced.
- **Data:** the pin actor.
- **API and events:** none.
- **UI:** The pin and unpin actions.
- **Repo placement:** `packages/core/src/workspace/pins.ts` (new).
- **Dependencies:** PRM-700, PRM-010, PRM-694.
- **Acceptance:**
  - [ ] Edit rights or admin can pin.
  - [ ] An admin needs item access to pin.
  - [ ] Unpinning is pinner or admin.
  - [ ] Pins survive a rights loss.
  - [ ] The admin refusal test exists.
  - [ ] A departed pinner is labelled.
  - [ ] The actor is recorded.
- **Test plan:** a rights matrix test, a refusal test, an actor test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The departed label is a short Arabic phrase.

### PRM-702 How many pins a workspace can have

- **Parent / sub-features:** parent PRM-700
- **What it does:** A workspace has a pin limit, and reaching it asks a person to unpin rather than silently dropping the oldest.
- **Rules and edge cases:**
  - 1. The limit is 20 pins per workspace, and the pin action is refused at the limit with a stated reason.
  - 2. The refusal names the pin count and offers the pin list.
  - 3. Nothing is ever unpinned automatically, because a pin is a person's decision.
  - 4. A test asserts that the 21st pin is refused and no pin is removed.
  - 5. The pin list is ordered by pin time with the newest first.
  - 6. A workspace admin can raise the limit to 50 in the workspace settings, and the change is recorded.
  - 7. The limit is stated on the pin screen before the action.
- **Data:** the pin limit setting.
- **API and events:** none.
- **UI:** The limit line and the pin list.
- **Repo placement:** `packages/core/src/workspace/pins.ts` (new).
- **Dependencies:** PRM-700, PRM-701, PRM-709.
- **Acceptance:**
  - [ ] The limit is 20.
  - [ ] The refusal names count and list.
  - [ ] Nothing is auto unpinned.
  - [ ] The 21st pin test exists.
  - [ ] Ordering is newest first.
  - [ ] The limit can be raised to 50 and is recorded.
  - [ ] The limit is shown before the action.
- **Test plan:** a limit test, an ordering test, a settings test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The limit line is Arabic with the number in Arabic digits.

### PRM-703 A pinned item that is deleted

- **Parent / sub-features:** parent PRM-700; children ENC-620
- **What it does:** A deleted item's pin is removed at the same time, and the pinned area does not keep a dead entry.
- **Rules and edge cases:**
  - 1. The pin is removed in the same transaction as the deletion.
  - 2. A person looking at the pinned area when the deletion happens sees the entry disappear on the next refresh, with no notice.
  - 3. A restore of the item does not restore the pin, because the pin was a decision that was removed with the item.
  - 4. A test asserts that a deleted item leaves no pin.
  - 5. The deletion record does not mention the pin, and the pin removal is not separately audited.
  - 6. A pinned item whose key is destroyed becomes unreadable and its pin stays, showing as unavailable to people who could read it before.
  - 7. The pin list shows the unavailable state rather than removing the entry, so an admin can see a broken pin.
- **Data:** none new.
- **API and events:** none.
- **UI:** The unavailable pinned entry.
- **Repo placement:** `packages/core/src/workspace/pins.ts` (new).
- **Dependencies:** ENC-620, PRM-700, ENC-580.
- **Acceptance:**
  - [ ] The pin goes with the deletion.
  - [ ] No notice to viewers.
  - [ ] A restore does not restore the pin.
  - [ ] The no pin test exists.
  - [ ] The pin is not separately audited.
  - [ ] A destroyed key keeps the pin as unavailable.
  - [ ] The pin list shows the state.
- **Test plan:** a deletion test, a restore test, a destroyed key test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The unavailable label is a short Arabic phrase.

### PRM-704 A pin that has been there too long

- **Parent / sub-features:** parent PRM-700
- **What it does:** A pin older than 90 days is flagged to the pinner, and the flag is a prompt and not an automatic removal.
- **Rules and edge cases:**
  - 1. The flag appears on the pin after 90 days and says the pin is old, in one line.
  - 2. The flag is visible to the pinner and to admins, and not to other viewers.
  - 3. The prompt offers to unpin, and doing nothing keeps the pin.
  - 4. A test asserts that the pin stays after 90 days without action.
  - 5. The flag is computed from the pin time and not stored, so a clock change does not create a permanent flag.
  - 6. An admin can clear the flag for a pin the workspace intends to keep, and the clear is recorded with the time.
  - 7. The limits say that a stale pin can make a workspace look out of date, and the prompt is the whole remedy.
- **Data:** the flag clear record.
- **API and events:** none.
- **UI:** The old pin line and the unpin offer.
- **Repo placement:** `packages/core/src/workspace/pins.ts` (new).
- **Dependencies:** PRM-700, PRM-701, PRM-709.
- **Acceptance:**
  - [ ] The flag starts at 90 days.
  - [ ] It is visible to pinner and admins only.
  - [ ] Doing nothing keeps the pin.
  - [ ] The stays test exists.
  - [ ] The flag is computed.
  - [ ] An admin can clear it and the clear is recorded.
  - [ ] The limit is stated.
- **Test plan:** a flag timing test, a clear test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The old pin line is one Arabic sentence.

### PRM-705 A pin on an item in a folder the viewer cannot open

- **Parent / sub-features:** parent PRM-700; children PRM-010
- **What it does:** A pin never reveals a folder path, so a viewer who can read the item but not its folder sees the item without a location.
- **Rules and edge cases:**
  - 1. The pinned entry shows the title and the item type, and no folder path when the viewer cannot open the folder.
  - 2. The entry works and opens the item, because access to the item is enough to read it.
  - 3. The breadcrumb inside the item omits the folder for the same reason.
  - 4. A test asserts that a viewer with item access and no folder access sees no path.
  - 5. A viewer with neither sees no entry, per PRM-700.
  - 6. Moving the item to another folder updates the pin's path for viewers who can see it, and the pin record itself holds no path.
  - 7. The limits say that a title alone can hint at a folder's contents.
- **Data:** none new.
- **API and events:** none.
- **UI:** The pinned entry and the breadcrumb.
- **Repo placement:** `packages/core/src/workspace/pins.ts` (new).
- **Dependencies:** PRM-010, PRM-700, PRM-709.
- **Acceptance:**
  - [ ] No path without folder access.
  - [ ] The item still opens.
  - [ ] The breadcrumb omits the folder.
  - [ ] The no path test exists.
  - [ ] No entry with neither access.
  - [ ] The pin record holds no path.
  - [ ] The title hint limit is stated.
- **Test plan:** a path test, a breadcrumb test, a move test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The breadcrumb renders right to left.

### PRM-706 A pin by an integration

- **Parent / sub-features:** parent PRM-700; children PRM-630
- **What it does:** An integration can pin only if its connection lists the pin scope, and its pins carry the connection as the actor.
- **Rules and edge cases:**
  - 1. The pin scope is a separate scope on the connection, and a connection without it is refused.
  - 2. A pin by a connection names the connection and the installer as the actor.
  - 3. When the connection suspends, its pins stay and are listed with the connection label.
  - 4. A test asserts that a connection without the scope cannot pin.
  - 5. The pin list shows the connection label so a person can see why an item is pinned.
  - 6. A connection cannot unpin a person's pin, because unpinning needs the pinner or an admin.
  - 7. The limits say that an integration with the pin scope can change what everyone sees at the top of a workspace.
- **Data:** none new.
- **API and events:** none.
- **UI:** The connection label on the pin.
- **Repo placement:** `packages/core/src/workspace/pins.ts` (new).
- **Dependencies:** PRM-630, PRM-700, PRM-701.
- **Acceptance:**
  - [ ] The scope is separate.
  - [ ] The actor is the connection and installer.
  - [ ] Pins survive suspension with a label.
  - [ ] The no scope refusal test exists.
  - [ ] The label is shown.
  - [ ] A connection cannot unpin a person's pin.
  - [ ] The limit is stated.
- **Test plan:** a scope test, a suspension test, an unpin refusal test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The connection label is Arabic with the app name in Latin characters.

### PRM-707 The pinned area for a new member

- **Parent / sub-features:** parent PRM-700; children PRM-110
- **What it does:** A new member sees the pins they can read and no count of the ones they cannot, so the area never signals hidden content.
- **Rules and edge cases:**
  - 1. The area shows only readable pins, in pin order, with no gaps and no placeholder.
  - 2. No count of total pins appears to a non admin.
  - 3. An admin sees the total, because they can act on it.
  - 4. A test asserts that a member with one readable pin and three unreadable ones sees one entry.
  - 5. A guest sees readable pins in the same way, and the area is not hidden from guests by default.
  - 6. A workspace can turn the pinned area off for guests, and the setting is named in the help.
  - 7. The limits say that a pin order can still hint that other items exist, since positions are not renumbered.
- **Data:** none new.
- **API and events:** none.
- **UI:** The pinned area per role.
- **Repo placement:** `packages/core/src/workspace/pins.ts` (new).
- **Dependencies:** PRM-110, PRM-700, PRM-709.
- **Acceptance:**
  - [ ] Only readable pins are shown.
  - [ ] No total count for non admins.
  - [ ] Admins see the total.
  - [ ] The one of four test exists.
  - [ ] Guests see readable pins.
  - [ ] The guest off setting exists.
  - [ ] The order hint limit is stated.
- **Test plan:** a role view test, a count test, a guest test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The area heading is Arabic.

### PRM-708 The record of a pin

- **Parent / sub-features:** parent PRM-700; children PRM-040
- **What it does:** Pinning and unpinning are recorded with the actor and the item, and the record carries no title.
- **Rules and edge cases:**
  - 1. The record holds the item id, the actor, the time, and the action.
  - 2. It holds no title, so a reader of the audit log cannot learn titles from pins.
  - 3. The record is readable by admins and by the pinner.
  - 4. A test asserts that no title appears in a pin audit row.
  - 5. A pin removed by an admin records both the pinner and the remover.
  - 6. The record follows the audit retention, and a pin that is still active has no end row.
  - 7. The limits say that a pin row tells a reviewer that an item existed, which is the same exposure as any audit row.
- **Data:** the audit rows.
- **API and events:** the audit class.
- **UI:** The audit filter for pins.
- **Repo placement:** `packages/core/src/workspace/pins.ts` (new).
- **Dependencies:** PRM-040, PRM-700, PRM-701.
- **Acceptance:**
  - [ ] Four fields on the record.
  - [ ] No title.
  - [ ] Admins and the pinner can read it.
  - [ ] The no title test exists.
  - [ ] An admin removal records both people.
  - [ ] Retention applies and an active pin has no end row.
  - [ ] The exposure limit is stated.
- **Test plan:** a field test, an admin removal test, a retention test.
- **Sources:** our design.
- **Baseline:** `[ ]` no pin audit class exists.
- **Arabic and RTL:** The audit filter is Arabic.

### PRM-709 What pinning cannot promise

- **Parent / sub-features:** parent PRM-700
- **What it does:** The limits are stated, because a pin looks like a recommendation and a reader may take it as an endorsement.
- **Rules and edge cases:**
  - 1. It cannot grant access, and a pinned item a person cannot read is invisible to them.
  - 2. It cannot keep an item current, and a pin on an old document makes the workspace look authoritative when it is not.
  - 3. It cannot hide that other pins exist from an admin.
  - 4. It cannot hide the item's existence from someone who can read the pin list, since the id appears in audit rows.
  - 5. It cannot be private to one person, and there is no personal pin.
  - 6. It cannot survive the item's deletion, and a restore does not bring the pin back.
  - 7. Nothing here weakens a permission check, and a conflict between a prominent pin and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the workspace help.
- **Repo placement:** `packages/core/src/workspace/pins.ts` (new).
- **Dependencies:** PRM-700, PRM-703, PRM-704.
- **Acceptance:**
  - [ ] The no grant limit is stated.
  - [ ] The currency limit is stated.
  - [ ] The admin visibility limit is stated.
  - [ ] The id exposure limit is stated.
  - [ ] The no personal pin limit is stated.
  - [ ] The deletion limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
