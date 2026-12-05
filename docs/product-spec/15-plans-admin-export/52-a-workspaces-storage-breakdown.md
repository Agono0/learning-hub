# 15.52 A workspace's storage breakdown

**Status:** reachable - `packages/core/src/admin/storage-breakdown.ts` exists and the import graph reaches it; `packages/core/tests/admin-storage-breakdown.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `7566b517` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the admin surface that shows where a workspace's storage is going, by kind and by large item, against its plan's limit. Usage metering is `03-usage-metering.md`; per-member counts of limited things are `38-per-member-usage-breakdown.md` (USG-001's family); approaching-limit warnings are `24-limit-approaching-warnings.md`; downgrade over the limit is `15-downgrade-over-limit.md`.

Read in the tree before writing:

- USG-001's family counts each limited thing per member; storage is one of those things, and this file adds the by-kind and by-item views the per-member counts cannot answer.
- USG-002's management-not-surveillance rule applies with special force: the breakdown names kinds and sizes, never the content of a member's files.
- The breakdown reads from the same metering the limit enforcement uses (03's file), so the number on this screen is the number that triggers 24's warnings.

### SBD-001 The owner sees the workspace's storage by kind, against the plan's limit

- **Parent / sub-features:** root of 15.52. Children SBD-002 (the largest items, bounded), SBD-003 (the honesty rules).
- **What it does:** The admin console shows the workspace's total storage, split by stated kinds (pages and content, images, audio, files, backups, export archives awaiting deletion), against the plan's limit.
- **Rules and edge cases:**
  - 1. The kinds are a closed, stated list, and every byte is assigned to exactly one kind, because a breakdown with an "other" bucket that grows quietly is a breakdown that stopped answering.
  - 2. The total and the limit are the same numbers 03's metering enforces, shown with the same period and unit, because two storage numbers on two screens is one too many.
  - 3. Export archives awaiting their scheduled deletion (RET-004's family) are their own kind, labeled with their deletion dates, because storage that is already leaving should never read as a problem to solve.
  - 4. Backups held under the backup schedule (BKP-001's family) are their own kind, labeled with the retention they follow, so an owner does not purge what a restore drill might need.
  - 5. The view updates on a stated freshness bound and says when it was computed, because storage moves slowly and a live-look claim would be false precision.
  - 6. A test writes known content and asserts the kinds sum to the metered total with no remainder.
  - 7. A test asserts the archive and backup kinds carry their dates.
  - 8. A test asserts the computed-at note.
- **Data:** no new tables; the breakdown is computed from the metering tables (03's file) and the archive and backup registries (RET-004, BKP-001).
- **API and events:** part of the admin read routes. No new events.
- **UI:** a storage section in the admin console with the kinds bar and the limit line.
- **Repo placement:** core `packages/core/src/admin/storage-breakdown.ts` (`new`), tests (`new`).
- **Dependencies:** USG-001, USG-002, RET-004, BKP-001.
- **Acceptance:**
  - [ ] A closed kind list with no remainder.
  - [ ] The same numbers enforcement uses.
  - [ ] Archives and backups are named kinds with dates.
  - [ ] The freshness is stated.
- **Test plan:** a sum test; a kinds test; a freshness test.
- **Sources:** our design.
- **Baseline:** `[ ]` no by-kind view exists; 03's file holds the totals.
- **Arabic and RTL:** The kinds and notes are translated; sizes use the locale's units.

### SBD-002 The largest items are listed by size and kind, never by content, and the list is bounded

- **Parent / sub-features:** SBD-001. Children SBD-002.1 (the list), SBD-002.2 (what the list never shows).
- **What it does:** Below the kinds, the owner can open a bounded list of the workspace's largest stored items, each shown with its kind, its size, its owning area (which deck, site or export), and its age.
- **Rules and edge cases:**
  - 1. The list is bounded at a stated count with the bound visible, following the same discipline as CBR-002's bounded lists, because an unbounded scan of a large workspace is a slow screen and a privacy surface at once.
  - 2. An item is identified by its kind, size, owning area and age, and never by a content preview, per USG-002's rule that admin views are management, not surveillance: the owner learns where the weight is, not what a member stored.
  - 3. Member-owned areas are named at the area level (a deck's name, a site's name), and private vault content (27's lane) appears only as its kind's total, never as items, because the vault's boundary holds against every admin screen.
  - 4. The list offers the owning area's own management action (open the deck's media view, open the export's page), never a delete button, because deletion follows each area's rules (ADM-002's nothing-deleted-by-default discipline) and a console shortcut around them would be a second, weaker path.
  - 5. A test asserts the bound, the identification fields and the absence of previews.
  - 6. A test asserts vault content appears only inside its kind's total.
  - 7. A test asserts no delete action exists on the list.
- **Data:** none beyond SBD-001.
- **API and events:** the admin read route with its bound. No new events.
- **UI:** the largest-items list with its per-item management link.
- **Repo placement:** core `packages/core/src/admin/storage-breakdown.ts` (`new`), tests (`new`).
- **Dependencies:** SBD-001, USG-002, ADM-002.
- **Acceptance:**
  - [ ] Bounded, with the bound visible.
  - [ ] No content previews.
  - [ ] Vault content stays inside its kind's total.
  - [ ] Management links, never deletes.
- **Test plan:** a bound test; a vault test; a no-delete test.
- **Sources:** our design.
- **Baseline:** `[ ]` no item-level view exists.
- **Arabic and RTL:** The fields are translated.

### SBD-003 The screen says what will not shrink the number, and links the real levers

- **Parent / sub-features:** SBD-001. Children SBD-003.1 (the honest notes), SBD-003.2 (the levers).
- **What it does:** The screen states plainly which common ideas do not reduce metered storage, and links the actions that do, so an owner near the limit acts on facts.
- **Rules and edge cases:**
  - 1. The screen states, for its workspace, the stated facts: whether emptying a trash area counts, how export archives leave on their schedule (RET-004), and how backups roll off (BKP-001), because an owner guessing at these rules purges the wrong thing.
  - 2. Each kind links its real lever: media kinds link the owning area's media management, archives link the export screen, and the plan's limit links the plan screen (02's file), because a breakdown without levers is a worry, not a tool.
  - 3. When the workspace is over the limit, the screen says exactly what 15's downgrade file and 24's warnings have already told the owner, in the same words, never a third version, because three phrasings of one rule reads as three rules.
  - 4. The screen never suggests deleting another member's content as a path, and says where member data requests live instead (17's file), because the storage screen is not a back door around consent.
  - 5. A test asserts the notes match the cited rules and the levers link their screens.
  - 6. A test over the limit asserts the wording matches 15's file exactly.
- **Data:** none.
- **API and events:** none.
- **UI:** the notes block and the lever links under the kinds bar.
- **Repo placement:** `apps/flutter` admin console (`existing`), tests (`existing`).
- **Dependencies:** SBD-001, RET-004, BKP-001.
- **Acceptance:**
  - [ ] The notes state what does not count.
  - [ ] Every kind links its lever.
  - [ ] Over-limit wording matches the owning files.
  - [ ] No member-content shortcut is offered.
- **Test plan:** a notes test; an over-limit wording test.
- **Sources:** our design.
- **Baseline:** `[ ]` no such guidance exists.
- **Arabic and RTL:** The notes are translated.
