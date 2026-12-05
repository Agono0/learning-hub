# 04.65 Error and state detail for the page tree, duplicate and move, properties and sync status

**Status:** reachable - `apps/web/src/lib/use-windowed-list.ts` exists and the import graph reaches it; `packages/core/tests/pages-duplicate.test.ts` imports it; not driven in a browser.

Per state and per error detail that deepens PGS-002, PGS-005, PGS-010 and PGS-031. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/gap2a-notion-airtable-recovery-conflict-offline.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-002, 005, 010 and 031 give the main rules; refusal and failure states are not written out.

### PGS-790 [ ] Tree drag and drop states

- **Parent / sub-features:** deepens PGS-002. Children .1 rules, .2 states, .3 errors.
- **What it does:** Dropping onto a page nests, between pages reorders with fractional positions, per PGS-002 rule 1.
- **Rules and edge cases:**
  1. Dropping onto a page nests, between pages reorders with fractional positions, per PGS-002 rule 1.
  2. Dropping into a descendant of the dragged page is refused with a message.
  3. Depth is capped at 12 and the indicator turns to a refusal state at the cap, per rule 2.
  4. A refused drop leaves the tree unchanged.
  5. Escape cancels a drag.
  6. A drop failing on the server restores the old position with an error toast.
  7. Dropping from the sidebar into a body creates a mention, not a move, per rule 7.
  8. A page you cannot edit cannot be dragged and shows no handle.
- **Data:** none new.
- **API and events:** `POST /api/pages/[id]/move`.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/PageTree.tsx` (new).
- **Dependencies:** PGS-002
- **Acceptance:**
  - [ ] Descendant drop refused.
  - [ ] Server failure restores position.
  - [ ] Cap shows refusal.
- **Test plan:** drag tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-791 [ ] Tree scale and remote moves

- **Parent / sub-features:** deepens PGS-002. Children .1 rules, .2 states, .3 errors.
- **What it does:** A 5,000 page tree renders windowed and children load on expand, per PGS-002 rule 3.
- **Rules and edge cases:**
  1. A 5,000 page tree renders windowed and children load on expand, per PGS-002 rule 3.
  2. A child load failure shows a retry row under the parent.
  3. A remote move re-parents in place without collapsing or losing selection, per rule 5.
  4. If the selected page is trashed remotely selection moves to its parent.
  5. Keyboard follows rule 4: arrows, Enter, F2, Delete, Shift F10.
  6. Delete moves to trash, never purges.
  7. ARIA level and setsize stay correct after a move.
  8. Expanded state is stored per device.
- **Data:** none new.
- **API and events:** `GET /api/pages/[id]/children`.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/use-windowed-list.ts` (exists).
- **Dependencies:** PGS-002
- **Acceptance:**
  - [ ] Retry row on load failure.
  - [ ] Selection survives remote move.
  - [ ] ARIA stays correct.
- **Test plan:** scale tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-792 [ ] Duplicate job states

- **Parent / sub-features:** deepens PGS-005. Children .1 rules, .2 states, .3 errors.
- **What it does:** A duplicate of a page with 500 descendants runs as a background job with progress, per PGS-005 rule 3.
- **Rules and edge cases:**
  1. A duplicate of a page with 500 descendants runs as a background job with progress, per PGS-005 rule 3.
  2. Cancel leaves no partial copy.
  3. A failure midway removes created rows and reports the failing page.
  4. Internal references are rewritten to the copy, outside references stay, per rule 1.
  5. Embedded databases copy with views and linked views re-point, per rule 2.
  6. A locked page copies unlocked, per rule 7.
  7. Every copy has new ids and a copied_from field.
  8. Two duplicates of the same page at once make two independent jobs.
- **Data:** none new.
- **API and events:** `POST /api/pages/[id]/duplicate`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/duplicate.ts` (new).
- **Dependencies:** PGS-005
- **Acceptance:**
  - [ ] Cancel leaves nothing.
  - [ ] Failure cleans up.
  - [ ] Locked copy unlocked.
- **Test plan:** job tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-793 [ ] Move and copy link errors

- **Parent / sub-features:** deepens PGS-005. Children .1 rules, .2 states, .3 errors.
- **What it does:** The move picker searches and refuses the page own descendants, per PGS-005 rule 4.
- **Rules and edge cases:**
  1. The move picker searches and refuses the page own descendants, per PGS-005 rule 4.
  2. A move to another workspace that would widen the audience for a title is blocked and names the audience, per rule 5.
  3. A move to a page you cannot edit is refused with the reason.
  4. A move target deleted meanwhile fails with a refresh hint.
  5. Copy link offers the app scheme and the web URL and the toast names which, per rule 6.
  6. A link to a page without public access says who can open it.
  7. Links use ids so renames never break them.
  8. Move emits page.moved once.
- **Data:** none new.
- **API and events:** `POST /api/pages/[id]/move`.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/MovePicker.tsx` (new).
- **Dependencies:** PGS-005
- **Acceptance:**
  - [ ] Wider audience blocked.
  - [ ] Toast names the form.
  - [ ] Deleted target fails clearly.
- **Test plan:** move tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-794 [ ] Property validation states

- **Parent / sub-features:** deepens PGS-010. Children .1 rules, .2 states, .3 errors.
- **What it does:** Properties use the shared registry and a new type needs no page code, per PGS-010 rule 1.
- **Rules and edge cases:**
  1. Properties use the shared registry and a new type needs no page code, per PGS-010 rule 1.
  2. An invalid value is kept as text with an error marker, never dropped, per rule 3.
  3. The error marker names the expected type.
  4. A person property pointing at a removed member shows the stored name with a removed marker, per rule 6.
  5. Each field edit is one write and one undo entry, per rule 7.
  6. A write rejected by the server restores the old value.
  7. A required property cannot be cleared and shows why.
  8. Number properties accept Arabic-Indic digits and store them normalized.
- **Data:** none new.
- **API and events:** `PATCH /api/pages/[id]` with props.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/properties/validate.ts` (new).
- **Dependencies:** PGS-010
- **Acceptance:**
  - [ ] Invalid kept as text.
  - [ ] Removed member marker.
  - [ ] Rejected write restores.
- **Test plan:** validation tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-795 [ ] Properties panel and conversion

- **Parent / sub-features:** deepens PGS-010. Children .1 rules, .2 states, .3 errors.
- **What it does:** The panel sits above the body and can be hidden per page, stored on the page, per PGS-010 rule 4.
- **Rules and edge cases:**
  1. The panel sits above the body and can be hidden per page, stored on the page, per PGS-010 rule 4.
  2. Hide empty is on by default above six properties, per rule 5.
  3. Converting a page to a row maps matching names and types and lists unmappable ones, per rule 2.
  4. Unmappable values are kept on the page, not discarded.
  5. Conversion is undoable for 30 days through history.
  6. Adding a property with an existing name asks to rename.
  7. The panel is keyboard reachable in the tab order after the title.
  8. Property count is capped at 60 per page.
- **Data:** none new.
- **API and events:** `PATCH /api/pages/[id]`.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/PropertiesPanel.tsx` (new).
- **Dependencies:** PGS-010
- **Acceptance:**
  - [ ] Unmappable listed.
  - [ ] Hide empty default applies.
  - [ ] 61st refused.
- **Test plan:** panel tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-796 [ ] Sync indicator states

- **Parent / sub-features:** deepens PGS-031. Children .1 rules, .2 states, .3 errors.
- **What it does:** The indicator never says up to date while changes are queued, per PGS-031 rule 1.
- **Rules and edge cases:**
  1. The indicator never says up to date while changes are queued, per PGS-031 rule 1.
  2. States are up to date, syncing, offline and error with a reason, per rule 4.
  3. An error names auth, network or storage full and offers the one helpful action.
  4. Sync now drains the queue and reports what it did, per rule 3.
  5. Pause states that changes are local.
  6. The indicator is per workspace, per rule 6.
  7. A resume after pause syncs in order.
  8. The chip has a text label as well as color.
- **Data:** none new.
- **API and events:** `POST /api/sync/now`, `POST /api/sync/pause`.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/SyncChip.tsx` (new).
- **Dependencies:** PGS-031
- **Acceptance:**
  - [ ] Never up to date with queue.
  - [ ] Error names reason.
  - [ ] Per workspace state.
- **Test plan:** indicator tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-797 [ ] Conflict log rules

- **Parent / sub-features:** deepens PGS-031. Children .1 rules, .2 states, .3 errors.
- **What it does:** The log records both sides, the winner, the rule and the time, per PGS-031 rule 2.
- **Rules and edge cases:**
  1. The log records both sides, the winner, the rule and the time, per PGS-031 rule 2.
  2. A conflict never deletes content and the loser stays in history, per rule 5.
  3. Entries link to the history version of PGS-033.
  4. The log keeps 30 days and is per device, per rule 7.
  5. The log opens from the indicator.
  6. A log write failure never blocks the merge.
  7. Entries older than 30 days are removed on startup.
  8. Table is a new migration, number assigned at implementation if not yet created.
- **Data:** none new.
- **API and events:** emits sync.conflict.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/sync.ts` (extend).
- **Dependencies:** PGS-031
- **Acceptance:**
  - [ ] Both sides logged.
  - [ ] 30 day prune.
  - [ ] Loser kept in history.
- **Test plan:** conflict tests.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
