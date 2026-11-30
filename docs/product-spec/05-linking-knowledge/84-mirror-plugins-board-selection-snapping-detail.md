# 05.84 State and error detail for the plain files mirror, plugin APIs, board selection and snapping

Per state and per error detail that deepens KNW-050, KNW-052, KNW-067 and KNW-068. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-05-sync.md`. Comparison only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-050, 052, 067 and 068 give the main rules; sync conflict, capability refusal, mixed value and guide limit states are not written out.

### KNW-1000 [ ] Mirror enable and naming

- **Parent / sub-features:** deepens KNW-050. Children .1 rules, .2 states, .3 errors.
- **What it does:** Enabling needs an explicit acknowledgement that content will exist as plain files and the text cannot be skipped, per KNW-050 rule 1.
- **Rules and edge cases:**
  1. Enabling needs an explicit acknowledgement that content will exist as plain files and the text cannot be skipped, per KNW-050 rule 1.
  2. File names come from titles with a stable sanitizer and a content id suffix on collision, per rule 2.
  3. The mirror never writes outside its folder and skips symlinks with a warning, per rule 6.
  4. A folder that is not empty asks to continue and lists the count of existing files.
  5. A title that sanitizes to empty uses the page id.
  6. A name over 120 characters is cut at a word boundary.
  7. Disabling the mirror deletes nothing and says so.
  8. A reserved system file name gets a suffix.
- **Data:** none new.
- **API and events:** mirror endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/mirror/enable.ts` (new).
- **Dependencies:** KNW-050
- **Acceptance:**
  - [ ] Acknowledgement required.
  - [ ] No write outside folder.
  - [ ] Disable deletes nothing.
- **Test plan:** mirror enable tests.
- **Sources:** `../research/obsidian-inventory-05-sync.md` (comparison only); `../research/obsidian-inventory-03-plugins.md`; `../research/obsidian-inventory-02-canvas.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1001 [ ] Sync state, conflicts and large files

- **Parent / sub-features:** deepens KNW-050. Children .1 rules, .2 states, .3 errors.
- **What it does:** A state file records the last synced hash per page so deletions are detected, per KNW-050 rule 3.
- **Rules and edge cases:**
  1. A state file records the last synced hash per page so deletions are detected, per KNW-050 rule 3.
  2. A conflict writes a .conflict copy of the losing side and never overwrites and the log lists it, per rule 4.
  3. A file changed outside is imported on the next scan and a file deleted outside marks its page for review, per rule 5.
  4. Attachments over 50 MB are not mirrored and the report lists them, per rule 7.
  5. A damaged state file triggers a full compare and never a delete.
  6. The scan reports files imported, conflicted and skipped.
  7. A file with no read access is skipped and listed.
  8. The review mark clears when the user keeps or deletes the page.
- **Data:** none new.
- **API and events:** mirror endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/mirror/sync-state.ts` (new).
- **Dependencies:** KNW-050
- **Acceptance:**
  - [ ] Conflict copy kept.
  - [ ] External delete marks review.
  - [ ] Large files listed.
- **Test plan:** mirror sync tests.
- **Sources:** `../research/obsidian-inventory-05-sync.md` (comparison only); `../research/obsidian-inventory-03-plugins.md`; `../research/obsidian-inventory-02-canvas.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1002 [ ] Capabilities and registration

- **Parent / sub-features:** deepens KNW-052. Children .1 rules, .2 states, .3 errors.
- **What it does:** A plugin declares the capabilities it needs and an undeclared call fails with a typed error, per KNW-052 rule 1.
- **Rules and edge cases:**
  1. A plugin declares the capabilities it needs and an undeclared call fails with a typed error, per KNW-052 rule 1.
  2. Block types, widgets, property types and commands are namespaced by plugin id, per rule 2.
  3. The install screen shows capabilities in plain language and an update adding one needs a new confirmation, per rule 4.
  4. A registration with an id outside the namespace is refused naming the id.
  5. A declined update leaves the old version running.
  6. A plugin that declares nothing can only read its own data.
  7. The typed error names the capability.
  8. Capability names are stable keys with translated text.
- **Data:** none new.
- **API and events:** plugin host API.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/plugin-capabilities.ts` (existing area).
- **Dependencies:** KNW-052
- **Acceptance:**
  - [ ] Undeclared call fails typed.
  - [ ] Namespaced ids.
  - [ ] Update asks again.
- **Test plan:** capability tests.
- **Sources:** `../research/obsidian-inventory-05-sync.md` (comparison only); `../research/obsidian-inventory-03-plugins.md`; `../research/obsidian-inventory-02-canvas.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1003 [ ] Isolation, access, uninstall and network

- **Parent / sub-features:** deepens KNW-052. Children .1 rules, .2 states, .3 errors.
- **What it does:** A failing plugin is isolated with an error state in its UI while the app keeps working, per KNW-052 rule 3.
- **Rules and edge cases:**
  1. A failing plugin is isolated with an error state in its UI while the app keeps working, per KNW-052 rule 3.
  2. A plugin cannot read a page the user cannot read and the check is in the host API, per rule 5.
  3. Uninstalling keeps data from its block types as an unknown block placeholder, per rule 6.
  4. A plugin cannot open a connection to an undeclared host and declared hosts show at install, per rule 7.
  5. A plugin that fails three times in a minute is disabled until the user re-enables it as a proposal.
  6. A placeholder block shows the plugin name and can be removed by the user.
  7. A refused connection reports the host to the user once.
  8. Reinstalling restores the block types over the placeholders.
- **Data:** none new.
- **API and events:** plugin host API.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/plugin-isolation.ts` (existing area).
- **Dependencies:** KNW-052
- **Acceptance:**
  - [ ] Failure isolated.
  - [ ] Host checks access.
  - [ ] Uninstall keeps content.
- **Test plan:** isolation tests.
- **Sources:** `../research/obsidian-inventory-05-sync.md` (comparison only); `../research/obsidian-inventory-03-plugins.md`; `../research/obsidian-inventory-02-canvas.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1004 [ ] Marquee and shared inspector

- **Parent / sub-features:** deepens KNW-067. Children .1 rules, .2 states, .3 errors.
- **What it does:** A marquee selects nodes it intersects and a modifier switches to full containment, per KNW-067 rule 1.
- **Rules and edge cases:**
  1. A marquee selects nodes it intersects and a modifier switches to full containment, per KNW-067 rule 1.
  2. With several nodes selected the inspector shows shared properties and a mixed placeholder for differing values, per rule 2.
  3. Editing a shared property writes to every selected node in one transaction so a failure changes none, per rule 3.
  4. A selection of one hundred or more nodes states the count.
  5. A locked node is skipped by the marquee and counted as skipped.
  6. The mixed placeholder is text and not blank.
  7. A failed edit reports how many nodes were unchanged.
  8. An edit is one undo step.
- **Data:** none new.
- **API and events:** board endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/board/selection.ts` (new).
- **Dependencies:** KNW-067
- **Acceptance:**
  - [ ] Intersect by default.
  - [ ] Mixed placeholder.
  - [ ] All or none write.
- **Test plan:** selection tests.
- **Sources:** `../research/obsidian-inventory-05-sync.md` (comparison only); `../research/obsidian-inventory-03-plugins.md`; `../research/obsidian-inventory-02-canvas.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1005 [ ] Persistence, toggle and menus

- **Parent / sub-features:** deepens KNW-067. Children .1 rules, .2 states, .3 errors.
- **What it does:** Selection survives pan and zoom and clears on opening another board, per KNW-067 rule 4.
- **Rules and edge cases:**
  1. Selection survives pan and zoom and clears on opening another board, per KNW-067 rule 4.
  2. Ctrl or Cmd click toggles without moving and Alt drag duplicates leaving originals, per rule 5.
  3. Right click on empty board opens the board menu and on a node the node menu and a multi selection stays, per rule 6.
  4. A remote edit never touches local selection, per rule 7.
  5. A node deleted remotely leaves the selection and says so once.
  6. Duplicate by drag is one undo step.
  7. The menus open from the keyboard menu key.
  8. Selection count is announced politely.
- **Data:** none new.
- **API and events:** board endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/board/selection-state.ts` (new).
- **Dependencies:** KNW-067
- **Acceptance:**
  - [ ] Survives pan and zoom.
  - [ ] Remote edit keeps selection.
  - [ ] Multi selection kept on menu.
- **Test plan:** selection state tests.
- **Sources:** `../research/obsidian-inventory-05-sync.md` (comparison only); `../research/obsidian-inventory-03-plugins.md`; `../research/obsidian-inventory-02-canvas.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1006 [ ] Snapping and guides

- **Parent / sub-features:** deepens KNW-068. Children .1 rules, .2 states, .3 errors.
- **What it does:** The snapping threshold is 6 screen pixels at any zoom, per KNW-068 rule 1.
- **Rules and edge cases:**
  1. The snapping threshold is 6 screen pixels at any zoom, per KNW-068 rule 1.
  2. Guides show for edge, center and equal spacing and at most six at once, per rule 2.
  3. Alt disables snapping for the current drag only, per rule 3.
  4. Snapping changes position only and never size, per rule 6.
  5. A guide has a text description for assistive technology.
  6. Reduced motion shows guides without fade.
  7. Snapping applies to the nearest of several candidates.
  8. Touch drags use the same threshold.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/board/snap.ts` (new).
- **Dependencies:** KNW-068
- **Acceptance:**
  - [ ] 6 pixel threshold.
  - [ ] Six guides max.
  - [ ] Bypass per drag.
- **Test plan:** snap tests.
- **Sources:** `../research/obsidian-inventory-05-sync.md` (comparison only); `../research/obsidian-inventory-03-plugins.md`; `../research/obsidian-inventory-02-canvas.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1007 [ ] Align, distribute and grid

- **Parent / sub-features:** deepens KNW-068. Children .1 rules, .2 states, .3 errors.
- **What it does:** Align uses the selection bounding box with two or more nodes and distribute needs three or more and refuses fewer with a message, per KNW-068 rule 4.
- **Rules and edge cases:**
  1. Align uses the selection bounding box with two or more nodes and distribute needs three or more and refuses fewer with a message, per KNW-068 rule 4.
  2. Distribute gaps equalizes gaps and the center option equalizes centers, per rule 5.
  3. Grid size is a board setting of 8, 16, 32 or off and the board remembers it, per rule 7.
  4. A refusal names the number of nodes selected.
  5. Align and distribute are one undo step.
  6. Locked nodes are left in place and counted.
  7. A grid change does not move existing nodes.
  8. Both commands are available from the keyboard.
- **Data:** none new.
- **API and events:** board endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/board/align.ts` (new).
- **Dependencies:** KNW-068
- **Acceptance:**
  - [ ] Distribute needs three.
  - [ ] Gaps vs centers.
  - [ ] Grid remembered.
- **Test plan:** align tests.
- **Sources:** `../research/obsidian-inventory-05-sync.md` (comparison only); `../research/obsidian-inventory-03-plugins.md`; `../research/obsidian-inventory-02-canvas.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
