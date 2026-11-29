# 06.20 Page designer: block level permissions

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the pages area (page permissions as described in DSG-403) and `packages/core/src/online/index.ts` (shared item schema). Everything below is our design unless a Sources line says otherwise.

### DSG-2000 Why a block can be restricted

- **Parent / sub-features:** child of DSG-403, children DSG-2000.1 (case), DSG-2000.2 (model), DSG-2000.3 (limits)
- **What it does:** A single block can be restricted to a narrower audience than its page, for a draft paragraph, a private note or a table only the owner should see.
- **Rules and edge cases:**
  - 1. A block can be set to: inherit page access, owner only, or a named list of members.
  - 2. A block can only narrow access, never widen it; a block audience is intersected with the page audience.
  - 3. A restricted block is hidden entirely from readers outside its audience, with no placeholder and no count.
  - 4. At most 10 percent of a page's blocks may be restricted, capped at 20 blocks, so a page does not become a permissions puzzle.
  - 5. A page whose whole content would be hidden for a reader shows the page as empty with a note that the content is restricted, not a 404.
  - 6. Restriction is available only on private and space pages, never on public shared pages (DSG-806), where it is refused with the reason.
  - 7. The editor marks restricted blocks with a lock chip so the owner can see the shape of the page at a glance.
- **Data:** block `access: 'inherit'|'owner'|{members: string[]}`.
- **API and events:** events `block.access.changed`.
- **UI:** an access control in the block menu with a member picker.
- **Repo placement:** permissions module, block menu.
- **Dependencies:** DSG-403, PRM-003.
- **Acceptance:**
  - [ ] Narrowing only, never widening.
  - [ ] Hidden with no placeholder.
  - [ ] Caps enforced.
  - [ ] Refused on public pages.
- **Test plan:** handler (intersection matrix), UI (lock chip, member picker).
- **Sources:** our design.
- **Baseline:** `[~]` page permissions exist in the pages area; block level access does not.
- **Arabic and RTL:** The lock chip sits at the end edge; member names keep their own direction.

### DSG-2001 What a restricted block still reveals

- **Parent / sub-features:** child of DSG-2000, children DSG-2001.1 (metadata), DSG-2001.2 (counts), DSG-2001.3 (search)
- **What it does:** A restricted block leaks nothing: not its text, not its type, not its existence in counts, and not its content through search.
- **Rules and edge cases:**
  - 1. No text, title, type name or property value of a restricted block is sent to a reader outside its audience.
  - 2. Page level counts (block count, word count, reading time) exclude restricted blocks for those readers.
  - 3. Search never returns a restricted block and never counts it in result counts.
  - 4. A link to a restricted block opens the page at the nearest visible position and says the target is restricted.
  - 5. The page export for a reader outside the audience excludes the block entirely, including from the exported file.
  - 6. A comment on a restricted block is visible only to that block's audience, even if the page is wider.
  - 7. The server filters restricted blocks, so a reader cannot get them by calling the API directly.
- **Data:** none new.
- **API and events:** none.
- **UI:** a notice when a deep link target is restricted.
- **Repo placement:** page read path, search index, export path.
- **Dependencies:** DSG-2000, DSG-1900.
- **Acceptance:**
  - [ ] No metadata leak in counts.
  - [ ] Search excludes them and does not count them.
  - [ ] Export excludes them.
  - [ ] Server side filtering.
- **Test plan:** handler (API response inspection for a reader outside the audience), unit (counts and search).
- **Sources:** our design.
- **Baseline:** `[ ]` no block level filtering.
- **Arabic and RTL:** Notices are translated; nothing else on this path.

### DSG-2002 Granting and revoking block access

- **Parent / sub-features:** child of DSG-2000, children DSG-2002.1 (grant), DSG-2002.2 (revoke), DSG-2002.3 (notify)
- **What it does:** The owner can add or remove members from a block's audience, with an immediate effect and no notification noise.
- **Rules and edge cases:**
  - 1. Adding a member takes effect on their next page load, within 5 seconds for a page already open through a permission refresh.
  - 2. Removing a member takes effect immediately on the server, and an open page drops the block on the next refresh.
  - 3. No notification is sent for block level grants; a member simply sees the content.
  - 4. A member who cannot read the page at all cannot be added to a block, and the picker shows only eligible members.
  - 5. The owner cannot remove themselves from their own block's audience.
  - 6. Grant and revoke are recorded in the page history with who and when.
  - 7. A member list over 50 people suggests making the page audience narrower instead, but still allows it.
- **Data:** block member list with history entries.
- **API and events:** events `block.access.granted`, `block.access.revoked`.
- **UI:** a member picker limited to eligible people and a history list.
- **Repo placement:** permissions module.
- **Dependencies:** DSG-2001, PRM-003.
- **Acceptance:**
  - [ ] Revoke is immediate.
  - [ ] No notifications.
  - [ ] Ineligible members excluded.
  - [ ] Owner cannot remove themselves.
- **Test plan:** handler (revoke and check an open session), UI (picker eligibility).
- **Sources:** our design.
- **Baseline:** `[ ]` no grant flow.
- **Arabic and RTL:** The picker is translated and mirrors.

### DSG-2003 Restricted blocks in templates and copies

- **Parent / sub-features:** child of DSG-2002, children DSG-2003.1 (templates), DSG-2003.2 (duplicate), DSG-2003.3 (strip)
- **What it does:** Copying a page or saving it as a template strips block level restrictions, so a copy never carries a stale audience that no longer makes sense.
- **Rules and edge cases:**
  - 1. Duplicating a page resets every restricted block to inherit, and the copy states how many were reset.
  - 2. Saving as a template (DSG-1804) removes restrictions and never stores member ids.
  - 3. Exporting a page (DSG-1100) records that restrictions existed but not who they named, and the imported page has none.
  - 4. A copy of a page keeps the block content even if the copier was not in the block's audience, only when they had page level edit rights; otherwise the block is dropped from the copy.
  - 5. A template never contains a block that the template author could not read.
  - 6. Restoring a page from the trash keeps restrictions as they were at delete time.
  - 7. The reset is shown before the copy is created, not after.
- **Data:** copy operation options.
- **API and events:** events `page.duplicated` with `restrictionsReset` count.
- **UI:** a confirmation line in the duplicate and template flows.
- **Repo placement:** page copy path, template module.
- **Dependencies:** DSG-2002, DSG-1804.
- **Acceptance:**
  - [ ] Copies reset to inherit.
  - [ ] Templates store no member ids.
  - [ ] Unreadable blocks dropped from a copy.
  - [ ] Restore keeps restrictions.
- **Test plan:** handler (duplicate as a non member, export and import), UI (confirmation line).
- **Sources:** our design.
- **Baseline:** `[ ]` no reset logic.
- **Arabic and RTL:** Confirmation text is translated.

### DSG-2004 Reviewing who can see what

- **Parent / sub-features:** child of DSG-2001, children DSG-2004.1 (view), DSG-2004.2 (simulate), DSG-2004.3 (export)
- **What it does:** The owner can see, per page, which blocks are restricted and to whom, and can simulate the page as a specific member to check the result.
- **Rules and edge cases:**
  - 1. The review view lists restricted blocks with their audiences in names, not ids.
  - 2. Simulate as member renders the page exactly as that member sees it, with a clear banner that it is a simulation.
  - 3. Simulation never grants real access and is not logged as the member viewing the page.
  - 4. The view warns when a restricted block is the only content in a section, because the section will look empty to others.
  - 5. A member who appears in many block audiences is listed once with a count.
  - 6. The review can be exported as a text summary for an audit, without block content.
  - 7. Only the page owner and space admins can open the review view.
- **Data:** none new.
- **API and events:** none.
- **UI:** a review panel with a member selector for simulation.
- **Repo placement:** permissions module, page settings.
- **Dependencies:** DSG-2001, PRM-003.
- **Acceptance:**
  - [ ] Audiences shown by name.
  - [ ] Simulation clearly marked and not logged.
  - [ ] Empty section warning.
  - [ ] Audit export has no content.
- **Test plan:** handler (simulation permissions), UI (simulate as member), manual script (audit export).
- **Sources:** our design.
- **Baseline:** `[ ]` no review view.
- **Arabic and RTL:** The panel is translated and mirrors; names keep their own direction.

### DSG-2005 Restricted blocks and printing

- **Parent / sub-features:** child of DSG-2001, children DSG-2005.1 (print), DSG-2005.2 (pdf), DSG-2005.3 (warning)
- **What it does:** Printing or exporting a PDF only includes blocks the person printing can read, and the print dialog says when content was left out.
- **Rules and edge cases:**
  - 1. Print and PDF export apply the same filtering as the read path, so a restricted block never reaches paper.
  - 2. The print dialog states the number of blocks excluded for the current user, without naming them.
  - 3. Page numbers and section numbering are recalculated after filtering, so a printed page has no gap.
  - 4. A table of contents excludes restricted sections.
  - 5. The owner printing their own page sees everything and no exclusion note.
  - 6. A PDF exported by a member is watermarked with their display name in the footer, so a leaked file can be traced to the export, not to a person's blame.
  - 7. Filtering happens on the server for exports, not in the browser.
- **Data:** export options and the watermark name.
- **API and events:** events `document.export.pdf` with `excludedBlocks` count.
- **UI:** an exclusion line in the print dialog.
- **Repo placement:** print module, export path.
- **Dependencies:** DSG-2001, MKT-602.
- **Acceptance:**
  - [ ] Same filtering as read.
  - [ ] Numbering recalculated.
  - [ ] Owner sees no exclusion note.
  - [ ] Server side filtering.
- **Test plan:** handler (export as member), visual (printed page without gaps).
- **Sources:** our design.
- **Baseline:** `[ ]` no print filtering.
- **Arabic and RTL:** The footer watermark and the note are translated; numbering follows the locale.

### DSG-2006 When a restricted block is edited by someone else

- **Parent / sub-features:** child of DSG-2002, children DSG-2006.1 (edit rights), DSG-2006.2 (conflict), DSG-2006.3 (audit)
- **What it does:** A member in a block's audience can edit it if they have page edit rights, and their changes are attributed and visible to the owner.
- **Rules and edge cases:**
  - 1. Editing a restricted block requires page edit rights and membership in the block audience; otherwise the block is read only for that member.
  - 2. An edit by a member does not change the block's audience.
  - 3. Concurrent edits follow the page's normal conflict rules, with the block marked in the conflict view.
  - 4. The owner sees a small marker on blocks edited by others since their last visit.
  - 5. Removing a member from the audience while they have the page open does not discard their in flight edit; it saves and then the block disappears for them.
  - 6. Every edit to a restricted block is in the page history with the editor's name, visible only to people who can see the block.
  - 7. A member cannot delete a restricted block they are not the owner of; they can suggest deletion in a comment.
- **Data:** block edit history entries.
- **API and events:** events `block.edited` with block id.
- **UI:** an edited since marker and a comment path for deletion suggestions.
- **Repo placement:** permissions module, page editor.
- **Dependencies:** DSG-2002, DSG-1104.
- **Acceptance:**
  - [ ] Edit requires both rights.
  - [ ] Audience unchanged by edits.
  - [ ] In flight edit saved after removal.
  - [ ] History visible only to the block audience.
- **Test plan:** handler (edit rights matrix, removal mid edit), UI (marker and comment).
- **Sources:** our design.
- **Baseline:** `[ ]` no block edit rules.
- **Arabic and RTL:** Markers and comments are translated; names keep their own direction.
