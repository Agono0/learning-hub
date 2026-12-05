# 07.18 Design marketplace: handing a theme to someone else

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/online/index.ts` (`communityItemSchema`), `apps/worker/src/index.ts` (signed publish) and the theme package rules in MKT-700. Everything below is our design unless a Sources line says otherwise.

### MKT-1700 What travels with a theme

- **Parent / sub-features:** child of MKT-002, children MKT-1700.1 (travels), MKT-1700.2 (stays), MKT-1700.3 (explanation)
- **What it does:** A theme package carries tokens, print set, assets and licence, and never carries the author's pages, their installed list or their settings.
- **Rules and edge cases:**
  - 1. Travels: tokens, print set, manifest, assets, licence and credits.
  - 2. Stays behind: install records, page references, aggregate counts, reviews and drafts.
  - 3. The package states in one line what it contains, generated from the manifest rather than written by the author.
  - 4. A package never contains a reference to the author's own pages or databases, so importing cannot point at someone else's data.
  - 5. Credits travel with the package, because a licence may require them.
  - 6. A publisher's display name travels as attribution; their account id does not.
  - 7. The export dialog lists the contents from the manifest, so nothing is a surprise.
- **Data:** manifest contents list.
- **API and events:** none.
- **UI:** a contents summary in the export dialog.
- **Repo placement:** theme package module.
- **Dependencies:** MKT-700, MKT-704.
- **Acceptance:**
  - [ ] No account ids or page references in a package.
  - [ ] Credits included.
  - [ ] Contents generated from the manifest.
  - [ ] Attribution by display name only.
- **Test plan:** unit (package scan), manual script (export and inspect the file).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/online/index.ts` defines a community item schema and `apps/worker/src/index.ts` publishes it; a theme kind and its contents list do not exist.
- **Arabic and RTL:** Display names keep their own direction; the summary is translated.

### MKT-1701 Transferring ownership of a theme

- **Parent / sub-features:** child of MKT-1700, children MKT-1701.1 (transfer), MKT-1701.2 (accept), MKT-1701.3 (effects)
- **What it does:** A publisher can hand a theme to another publisher, who must accept, and the theme's history and credits move with it.
- **Rules and edge cases:**
  - 1. Transfer requires the recipient to accept within 14 days; an unaccepted transfer expires and changes nothing.
  - 2. Until acceptance the current publisher keeps all control and the theme stays live.
  - 3. On acceptance the new publisher gets edit and publish rights, and the previous one becomes a credited contributor.
  - 4. Reviews, installs and aggregate counts stay with the theme, because they describe the theme, not the publisher.
  - 5. Existing installs are unaffected; no update is pushed by the transfer itself.
  - 6. A transfer is refused if the recipient is over their publishing limits, with the limit named.
  - 7. The transfer is recorded in the theme's history with both names and the date.
- **Data:** `publisherId`, `contributors[]`, transfer record.
- **API and events:** events `theme.transfer.requested`, `theme.transfer.accepted`.
- **UI:** a transfer dialog and an accept screen for the recipient.
- **Repo placement:** theme metadata module.
- **Dependencies:** MKT-1700.
- **Acceptance:**
  - [ ] 14 day expiry.
  - [ ] History and credits preserved.
  - [ ] No push on transfer.
  - [ ] Limits checked for the recipient.
- **Test plan:** handler (accept, expire, over limit), UI (transfer and accept flows).
- **Sources:** our design.
- **Baseline:** `[ ]` no transfer.
- **Arabic and RTL:** Names keep their own direction; the dialogs are translated.

### MKT-1702 Co-authorship

- **Parent / sub-features:** child of MKT-1701, children MKT-1702.1 (invite), MKT-1702.2 (rights), MKT-1702.3 (removal)
- **What it does:** A publisher can invite a co-author with equal edit rights, and either of them can publish, with both credited.
- **Rules and edge cases:**
  - 1. Co-authors are invited by display name search and must accept.
  - 2. Co-authors have equal rights: edit, publish and withdraw a submission.
  - 3. Only the owner can remove a co-author or transfer the theme; a co-author cannot remove the owner.
  - 4. Both names appear in the credits, ordered by the owner's choice.
  - 5. A publish by either is attributed to the theme, with the acting person recorded in the history.
  - 6. Removing a co-author does not remove their past contributions from the history.
  - 7. At most 4 co-authors per theme.
- **Data:** `coAuthors[]` with acceptance state.
- **API and events:** events `theme.coauthor.added`, `theme.coauthor.removed`.
- **UI:** a co-author list with invite and remove actions.
- **Repo placement:** theme metadata module.
- **Dependencies:** MKT-1701.
- **Acceptance:**
  - [ ] Equal rights for co-authors.
  - [ ] Owner only actions enforced.
  - [ ] Four co-author cap.
  - [ ] History preserved on removal.
- **Test plan:** handler (rights matrix), UI (invite and accept).
- **Sources:** our design.
- **Baseline:** `[ ]` no co-authorship.
- **Arabic and RTL:** Credit order is the owner's choice and is not reordered by direction.

### MKT-1703 Handing a theme into a team space

- **Parent / sub-features:** child of MKT-1701, children MKT-1703.1 (space themes), MKT-1703.2 (rights), MKT-1703.3 (leaving)
- **What it does:** A theme can belong to a team space instead of a person, so it survives when the person who made it leaves.
- **Rules and edge cases:**
  - 1. A space theme is owned by the space, edited by space editors and published by an admin.
  - 2. Moving a personal theme into a space requires the owner's confirmation and the space admin's acceptance.
  - 3. A space theme cannot be transferred back to a person without an explicit copy, because the space owns it.
  - 4. When a member leaves the space, their authorship credit stays but their edit rights end.
  - 5. A space that is deleted takes its themes out of browse and leaves installed copies working.
  - 6. Space themes follow the same review rules as personal ones, with the space name shown in the credits.
  - 7. The theme's history records the move with both the person and the space.
- **Data:** `ownerType: user|space`.
- **API and events:** events `theme.moved.to.space`.
- **UI:** an owner row in the theme settings.
- **Repo placement:** theme metadata module, space permissions.
- **Dependencies:** MKT-1701, MKT-500.
- **Acceptance:**
  - [ ] Space themes survive a member leaving.
  - [ ] Move needs both confirmations.
  - [ ] Space deletion leaves installs working.
  - [ ] Credit preserved after leaving.
- **Test plan:** handler (member leaves, space deleted), UI (move flow).
- **Sources:** our design.
- **Baseline:** `[ ]` no space ownership.
- **Arabic and RTL:** Space names keep their own direction; labels are translated.

### MKT-1704 Handoff checklist before transfer

- **Parent / sub-features:** child of MKT-1701, children MKT-1704.1 (checks), MKT-1704.2 (blockers), MKT-1704.3 (record)
- **What it does:** Before a transfer completes, the system checks the things that would make the theme unusable for the new owner and reports them.
- **Rules and edge cases:**
  - 1. Checks: licence present and compatible with the new owner's stated use, assets present and under budget, no pending appeal, no open moderation report, print set present, and the recipient's publishing limits.
  - 2. A missing licence or an open moderation report blocks the transfer.
  - 3. Pending appeals and open reports are listed with their age so both sides know what they are taking on.
  - 4. The checklist result is shown to both parties before acceptance.
  - 5. The result is stored with the transfer record.
  - 6. A theme that fails a check can still be transferred after the owner fixes the issue and re-runs the check.
  - 7. The checklist never changes the theme.
- **Data:** handoff checklist result.
- **API and events:** events `theme.transfer.blocked` with the failing item.
- **UI:** a checklist shown in the transfer dialog and the accept screen.
- **Repo placement:** theme metadata module.
- **Dependencies:** MKT-1701, MKT-1203.
- **Acceptance:**
  - [ ] Six checks run.
  - [ ] Licence and moderation block.
  - [ ] Result shown to both sides.
  - [ ] Stored with the record.
- **Test plan:** handler (each blocker), UI (checklist display).
- **Sources:** our design.
- **Baseline:** `[ ]` no handoff checks.
- **Arabic and RTL:** The checklist is translated; names keep their own direction.

### MKT-1705 What happens to installs and pages after a handoff

- **Parent / sub-features:** child of MKT-1701, children MKT-1705.1 (installs), MKT-1705.2 (pages), MKT-1705.3 (updates)
- **What it does:** After a handoff, existing installs and pages keep working, and updates from the new owner arrive under the same update rules as before.
- **Rules and edge cases:**
  - 1. Installs keep their record and their theme version; nothing re-installs.
  - 2. Pages keep their theme reference, which points at the theme id, not the publisher.
  - 3. Updates from the new owner follow MKT-702 exactly, including the major version rule and the rollback window.
  - 4. A user who had automatic updates on keeps them on, and the update notice names the new publisher once.
  - 5. A transfer never forces an update or a reinstall.
  - 6. If the new owner removes the theme, installed copies keep working per MKT-703.
  - 7. The user can see the publisher history on the detail page, so a change of hands is visible.
- **Data:** none new.
- **API and events:** none.
- **UI:** a publisher history line on the detail page.
- **Repo placement:** theme detail page, theme store.
- **Dependencies:** MKT-1701, MKT-702.
- **Acceptance:**
  - [ ] No forced update.
  - [ ] References by theme id only.
  - [ ] One notice naming the new publisher.
  - [ ] Publisher history visible.
- **Test plan:** handler (update after transfer), UI (detail page history).
- **Sources:** our design.
- **Baseline:** `[ ]` no post handoff behavior defined.
- **Arabic and RTL:** The history line is translated; names keep their own direction.

### MKT-1706 Reverting a handoff

- **Parent / sub-features:** child of MKT-1701, children MKT-1706.1 (revert), MKT-1706.2 (window), MKT-1706.3 (after)
- **What it does:** A transfer can be reversed within 30 days by agreement of both parties, and after that only by a new transfer.
- **Rules and edge cases:**
  - 1. Revert requires both the current and the previous publisher to agree.
  - 2. The 30 day window starts at acceptance, not at request.
  - 3. A revert restores the previous publisher and keeps the contributor credit for the interim owner.
  - 4. Reviews and counts earned during the interim stay with the theme.
  - 5. A theme published by the interim owner keeps its published versions; a revert does not unpublish anything.
  - 6. After 30 days the revert action is gone and a new transfer is the only path, stated in the dialog.
  - 7. The revert is recorded in the history like any other transfer.
- **Data:** transfer record with revert window.
- **API and events:** events `theme.transfer.reverted`.
- **UI:** a revert action in the theme settings for both parties.
- **Repo placement:** theme metadata module.
- **Dependencies:** MKT-1701.
- **Acceptance:**
  - [ ] Both parties must agree.
  - [ ] Window measured from acceptance.
  - [ ] Published versions kept.
  - [ ] Action removed after the window.
- **Test plan:** handler (revert paths, expiry), UI (both side agreement).
- **Sources:** our design.
- **Baseline:** `[ ]` no revert path.
- **Arabic and RTL:** Dialogs are translated; names keep their own direction.
