# 11.86 A checkbox that changes who can see

Some items carry a toggle that widens or narrows the audience. These entries say what such a toggle may change and what it must never do quietly.

### PRM-900 A visibility toggle names its audience

- **Parent / sub-features:** children PRM-901 (states), PRM-906 (record), PRM-909 (limits)
- **What it does:** A toggle that changes who can see an item states the audience on each side, so nobody flips it without knowing who gains access.
- **Rules and edge cases:**
  - 1. Each state carries a short label and one line naming who can see the item in that state.
  - 2. The toggle shows the current state and the state it will change to, both with their audience lines.
  - 3. A toggle with more than two states is a select and not a switch, since a switch implies two.
  - 4. A test asserts that both audience lines are rendered before a change applies.
  - 5. The change is applied on save and not on toggle, so a person can look at both lines first.
  - 6. A toggle that widens the audience shows one extra line about what the new readers will see.
  - 7. The limits say that the lines describe the audience and not the consequences, and a reader can still copy the content.
- **Data:** the toggle state on the item.
- **API and events:** the visibility changed event.
- **UI:** The two audience lines.
- **Repo placement:** `packages/core/src/permissions/toggle.ts` (new).
- **Dependencies:** PRM-010, PRM-040, PRM-901.
- **Acceptance:**
  - [ ] Each state has a label and a line.
  - [ ] Both states are shown before the change.
  - [ ] More than two states uses a select.
  - [ ] The render test exists.
  - [ ] The change applies on save.
  - [ ] Widening adds one line.
  - [ ] The consequences limit is stated.
- **Test plan:** a render test, a save test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has `PERMISSION_IDS` and no item level visibility state.
- **Arabic and RTL:** Both lines are Arabic.

### PRM-901 What a toggle may switch between

- **Parent / sub-features:** parent PRM-900
- **What it does:** A toggle switches between two sets of people that the workspace already defined, and it cannot invent a new audience.
- **Rules and edge cases:**
  - 1. The states are named sets, such as the workspace and a named group, and each is a real share target.
  - 2. A toggle cannot set a public link, since a link is a separate action with its own expiry (PRM-761).
  - 3. A toggle cannot remove a direct share, and a direct share stays through every state.
  - 4. A test asserts that a toggle state cannot be a public link.
  - 5. A state that names a group uses the group's current membership, so a later member sees the item when the state is on.
  - 6. The states are set by an admin in the workspace's item settings, and a person cannot add a state.
  - 7. The limits say that a toggle widens to a whole group at once, and the group's membership is the audience.
- **Data:** the states on the item type.
- **API and events:** none.
- **UI:** The state names in settings.
- **Repo placement:** `packages/core/src/permissions/toggle.ts` (new).
- **Dependencies:** PRM-900, PRM-580, PRM-761.
- **Acceptance:**
  - [ ] States are real share targets.
  - [ ] A public link is not a state.
  - [ ] Direct shares survive.
  - [ ] The link test exists.
  - [ ] A group state follows membership.
  - [ ] Only an admin sets states.
  - [ ] The group reach limit is stated.
- **Test plan:** a state test, a direct share test, a group test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** State names are Arabic.

### PRM-902 A toggle flipped by a person who cannot widen

- **Parent / sub-features:** parent PRM-900
- **What it does:** A person who can edit an item but not share it cannot flip a toggle to a wider state, and the refusal names the missing permission.
- **Rules and edge cases:**
  - 1. Each state carries the permission it needs, and a widening state needs the share permission.
  - 2. The refusal is the confirming denial rule (PRM-616), with the permission named.
  - 3. A narrowing flip needs only the update permission, since it removes access and does not add it.
  - 4. A test asserts that a widening flip without the share permission is refused.
  - 5. The toggle renders the widening state as unavailable with the reason, rather than hiding it.
  - 6. The refusal is recorded, so an admin can see repeated attempts.
  - 7. The limits say that a person may not understand why a state is unavailable, and the reason line is the only explanation.
- **Data:** none new.
- **API and events:** the flip refused event.
- **UI:** The unavailable state with a reason.
- **Repo placement:** `packages/core/src/permissions/toggle.ts` (new).
- **Dependencies:** PRM-900, PRM-616, PRM-040.
- **Acceptance:**
  - [ ] Each state names its permission.
  - [ ] A widening refusal names the permission.
  - [ ] Narrowing needs only update.
  - [ ] The refusal test exists.
  - [ ] The state is shown as unavailable.
  - [ ] The refusal is recorded.
  - [ ] The explanation limit is stated.
- **Test plan:** a widening test, a narrowing test, a render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The reason is Arabic.

### PRM-903 A toggle that is on when an item is created

- **Parent / sub-features:** parent PRM-900
- **What it does:** A new item takes the workspace's default state, and the creation screen shows that state and its audience before the item exists.
- **Rules and edge cases:**
  - 1. The workspace sets a default state per item type, and the default is the narrowest state.
  - 2. The creation screen shows the default with its audience line, so a person sees who will read the new item.
  - 3. Changing the default is an admin act and is recorded, and it applies to items created afterwards.
  - 4. A test asserts that a new item takes the default state.
  - 5. An item created from a template takes the workspace default and not the template's state, since a template carries no shares (PRM-831).
  - 6. The person creating the item can flip the toggle before saving, subject to PRM-902.
  - 7. The limits say that a wide default makes every new item wide, and the creation screen line is the only warning each time.
- **Data:** the default state per type.
- **API and events:** the default changed event.
- **UI:** The default line on creation.
- **Repo placement:** `packages/core/src/permissions/toggle.ts` (new).
- **Dependencies:** PRM-900, PRM-831, PRM-020.
- **Acceptance:**
  - [ ] A default exists per type and is the narrowest.
  - [ ] The creation screen shows it.
  - [ ] Changes are admin only and recorded.
  - [ ] The default test exists.
  - [ ] Templates do not carry a state.
  - [ ] The creator can flip before saving.
  - [ ] The wide default limit is stated.
- **Test plan:** a default test, a template test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-904 A toggle flipped on many items

- **Parent / sub-features:** parent PRM-900; children PRM-880
- **What it does:** A bulk edit cannot flip a visibility toggle, and the bulk action says so, since a bulk widening is the widest mistake available.
- **Rules and edge cases:**
  - 1. The bulk edit types do not include visibility, and the help says why (PRM-882).
  - 2. A person who wants to widen many items does it one at a time, with each flip recorded.
  - 3. The item list can show the current state as a column, so a person can find items to change.
  - 4. A test asserts that no bulk action changes visibility.
  - 5. Narrowing in bulk is also refused, since a bulk narrowing can remove access people rely on.
  - 6. The list column is visible to people who can read the item, since the state is not a secret to readers.
  - 7. The limits say that a person with many items to widen has a slow job, and the product prefers slow to a bulk share.
- **Data:** none.
- **API and events:** none.
- **UI:** The state column in the list.
- **Repo placement:** `packages/core/src/permissions/toggle.ts` (new).
- **Dependencies:** PRM-900, PRM-882, PRM-880.
- **Acceptance:**
  - [ ] No bulk visibility action exists.
  - [ ] Widening is one at a time.
  - [ ] A state column exists.
  - [ ] The no bulk test exists.
  - [ ] Narrowing in bulk is refused too.
  - [ ] Readers can see the state.
  - [ ] The slow job limit is stated.
- **Test plan:** a bulk scan test, a column test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The column is Arabic.

### PRM-905 A toggle on an item under a hold

- **Parent / sub-features:** parent PRM-900; children PRM-790
- **What it does:** A held item's toggle can be flipped, since a hold freezes deletion and not the audience, and the flip is recorded with the hold note.
- **Rules and edge cases:**
  - 1. The flip is allowed on a held item, per the hold rule that edits are allowed.
  - 2. The record notes the hold, so a reviewer sees that the audience changed while the item was held.
  - 3. A widening flip on a held item shows one extra line, since the audience of a preserved item is more sensitive.
  - 4. A test asserts that a held item can be widened and that the record notes the hold.
  - 5. The hold's placer is told once if the audience widens, since the placer chose to preserve the item as it was.
  - 6. A narrowing flip does not notify the placer.
  - 7. The limits say that a hold cannot freeze the audience, and a person who needs that must not allow edits.
- **Data:** the hold note on the record.
- **API and events:** none.
- **UI:** The extra line on a held item.
- **Repo placement:** `packages/core/src/permissions/toggle.ts` (new).
- **Dependencies:** PRM-900, PRM-790, PRM-902.
- **Acceptance:**
  - [ ] Flipping is allowed on a held item.
  - [ ] The record notes the hold.
  - [ ] Widening adds one line.
  - [ ] The held flip test exists.
  - [ ] The placer is told once on widening.
  - [ ] Narrowing sends nothing.
  - [ ] The freeze limit is stated.
- **Test plan:** a held flip test, a notice test, a record test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-906 The record of a flip

- **Parent / sub-features:** parent PRM-900
- **What it does:** Every flip records the from state, the to state, the actor, and the time, and the item's activity shows one line.
- **Rules and edge cases:**
  - 1. The record has the from state, the to state, the actor, and the time.
  - 2. The activity line reads as one sentence naming both states, and it is visible to readers.
  - 3. The record does not list the people who gained or lost access, since that would be a membership listing on the item.
  - 4. A test asserts that the record has four fields and no people list.
  - 5. The record is kept with the item's history for the item's life.
  - 6. An admin can filter the workspace audit by flips, which shows a widening pattern.
  - 7. The limits say that the record shows the state change and not whether the new readers opened the item.
- **Data:** the flip record.
- **API and events:** the flip recorded event.
- **UI:** The activity line.
- **Repo placement:** `packages/core/src/permissions/toggle.ts` (new).
- **Dependencies:** PRM-900, PRM-520, PRM-420.
- **Acceptance:**
  - [ ] Four fields are recorded.
  - [ ] The line names both states.
  - [ ] No people list is stored.
  - [ ] The field test exists.
  - [ ] The record lives with the item.
  - [ ] The audit filter exists.
  - [ ] The opens limit is stated.
- **Test plan:** a record test, an activity test, a filter test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-907 A toggle that people rely on

- **Parent / sub-features:** parent PRM-900
- **What it does:** A narrowing flip tells the people who will lose access, once, since a silent loss is the failure mode a reader notices last.
- **Rules and edge cases:**
  - 1. The narrowing tells the affected people once, with the item name and the time of the change.
  - 2. The notice does not name who narrowed it, since the actor may be an admin acting on a request.
  - 3. A person can ask for access through the item's link, which follows the access request rule (ENC-743).
  - 4. A test asserts that a narrowing produces one notice per affected person.
  - 5. The notice is sent at the change and not before, so it cannot be used to campaign against the change.
  - 6. A widening sends no notice, since a new reader did not have access to lose.
  - 7. The limits say that a person may see the notice after they already tried to open the item, and the product does not order the two.
- **Data:** none new.
- **API and events:** the access ended notice.
- **UI:** The notice.
- **Repo placement:** `packages/core/src/permissions/toggle.ts` (new).
- **Dependencies:** PRM-900, PRM-614, ENC-743.
- **Acceptance:**
  - [ ] One notice per affected person.
  - [ ] The actor is not named.
  - [ ] An access request is possible.
  - [ ] The notice test exists.
  - [ ] It is sent at the change.
  - [ ] Widening sends nothing.
  - [ ] The ordering limit is stated.
- **Test plan:** a notice test, a request test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice is Arabic.

### PRM-908 A toggle on an item in an archived workspace

- **Parent / sub-features:** parent PRM-900; children PRM-850
- **What it does:** A flip is a write and is refused in an archived workspace, and the toggle shows as read only with the state it had.
- **Rules and edge cases:**
  - 1. The toggle renders as read only in an archived workspace, showing the last state.
  - 2. A flip attempt is refused with the archived error, per PRM-850.
  - 3. The state at archive time stays, and an unarchive does not change it.
  - 4. A test asserts that a flip is refused while archived.
  - 5. The read only toggle still shows its audience line, so a reader knows who can see the item.
  - 6. An unarchive allows flips again, and the first flip after it is recorded as usual.
  - 7. The limits say that an archived item can be wider than an admin expects, and the audience line is the only sign.
- **Data:** none new.
- **API and events:** none.
- **UI:** The read only toggle with the audience line.
- **Repo placement:** `packages/core/src/permissions/toggle.ts` (new).
- **Dependencies:** PRM-900, PRM-850, PRM-906.
- **Acceptance:**
  - [ ] The toggle is read only when archived.
  - [ ] A flip is refused.
  - [ ] The state is unchanged by unarchive.
  - [ ] The refusal test exists.
  - [ ] The audience line is still shown.
  - [ ] Flips work after unarchive.
  - [ ] The wider than expected limit is stated.
- **Test plan:** an archive test, a render test, an unarchive test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-909 What a visibility toggle cannot promise

- **Parent / sub-features:** parent PRM-900
- **What it does:** The limits are stated, because a toggle looks like a permission and is only an audience.
- **Rules and edge cases:**
  - 1. It cannot grant a permission beyond the states the workspace defined.
  - 2. It cannot remove a direct share, so a person may keep access through a share after a narrowing.
  - 3. It cannot set a public link, which is a separate action with its own expiry.
  - 4. It cannot be flipped in bulk or in an archived workspace.
  - 5. It cannot hide the state from readers, who see it as a column.
  - 6. It cannot stop a reader from copying the item while their state allows it.
  - 7. Nothing here weakens a permission check, and a conflict between a quicker audience change and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the visibility help.
- **Repo placement:** `packages/core/src/permissions/toggle.ts` (new).
- **Dependencies:** PRM-900, PRM-904, PRM-907.
- **Acceptance:**
  - [ ] The permission limit is stated.
  - [ ] The direct share limit is stated.
  - [ ] The link limit is stated.
  - [ ] The bulk and archive limit is stated.
  - [ ] The visible state limit is stated.
  - [ ] The copy limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
