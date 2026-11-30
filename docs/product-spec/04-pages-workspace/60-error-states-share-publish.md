# 04.60 Error and state detail for sharing and publishing

Per state and per error detail that deepens PGS-020, PGS-021 and PGS-022. Where this file and the parent differ, this file governs and the parent is the summary.

Research: `../research/notion-inventory-04-sharing.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-020 to 022 state the main rules; failure and state detail is not written out.

### PGS-700 [ ] Invite states

- **Parent / sub-features:** deepens PGS-020. Children .1 rules, .2 states, .3 errors.
- **What it does:** An invite has the states pending, accepted, declined, expired and revoked.
- **Rules and edge cases:**
  1. An invite has the states pending, accepted, declined, expired and revoked.
  2. A pending invite states the page title and level, as PGS-020 rule 1 requires.
  3. Access starts only on accept; before that the person sees nothing of the page.
  4. A declined invite can be sent again after 24 hours.
  5. An expired invite shows Expired to the sender with a Resend action.
  6. A revoked invite cannot be accepted and shows a plain not available message to the invitee.
  7. Sender sees the state and time for every invite.
  8. Each state change is an audit event (PGS-540).
- **Data:** none new.
- **API and events:** `GET /api/pages/[id]/invites`.
- **UI:** invite list with state chips.
- **Repo placement:** `packages/core/src/sharing/invite-state.ts` (new).
- **Dependencies:** PGS-020
- **Acceptance:**
  - [ ] Declined resend is blocked for 24 hours.
  - [ ] Revoked invite cannot be accepted.
  - [ ] State is shown to the sender.
- **Test plan:** state machine tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-701 [ ] Share dialog preview errors

- **Parent / sub-features:** deepens PGS-020. Children .1 rules, .2 states, .3 errors.
- **What it does:** The dialog lists child pages and attachments that become visible, as PGS-020 rule 7 requires.
- **Rules and edge cases:**
  1. The dialog lists child pages and attachments that become visible, as PGS-020 rule 7 requires.
  2. If the list cannot load, Confirm is disabled and a retry is shown.
  3. A list over 1000 items shows the count and the first 100 titles.
  4. Pages the sharer cannot share are listed as skipped with a reason.
  5. Locked pages are listed as skipped.
  6. Confirm records the exact count shown.
  7. A change in the tree while the dialog is open refreshes the list and clears confirmation.
  8. Closing the dialog changes nothing.
- **Data:** none new.
- **API and events:** `POST /api/pages/[id]/share/preview`.
- **UI:** dialog preview list.
- **Repo placement:** `packages/core/src/sharing/preview.ts` (new).
- **Dependencies:** PGS-020
- **Acceptance:**
  - [ ] Failed list disables Confirm.
  - [ ] Tree change clears confirmation.
  - [ ] 1000 plus shows first 100.
- **Test plan:** preview tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-702 [ ] Share link failure states

- **Parent / sub-features:** deepens PGS-020. Children .1 rules, .2 states, .3 errors.
- **What it does:** A share link with an expiry shows Expired after the time, as PGS-020 rule 5 says.
- **Rules and edge cases:**
  1. A share link with an expiry shows Expired after the time, as PGS-020 rule 5 says.
  2. A wrong passcode shows one generic message and counts attempts.
  3. After 5 wrong passcodes in 10 minutes the link locks for 15 minutes.
  4. A revoked link shows the same message as an expired one.
  5. A link to a deleted page shows not found.
  6. Passcode comparison is constant time.
  7. Link failures never reveal the page title.
  8. Lockouts are audit events.
- **Data:** none new.
- **API and events:** `POST /api/share-links/[token]/open`.
- **UI:** link landing page.
- **Repo placement:** `packages/core/src/sharing/link-open.ts` (new).
- **Dependencies:** PGS-020
- **Acceptance:**
  - [ ] Sixth attempt is locked out.
  - [ ] Expired and revoked read the same.
  - [ ] No title shown on failure.
- **Test plan:** link tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-703 [ ] Guest limits in detail

- **Parent / sub-features:** deepens PGS-020. Children .1 rules, .2 states, .3 errors.
- **What it does:** A guest sees one page tree only, as PGS-020 rule 4 says.
- **Rules and edge cases:**
  1. A guest sees one page tree only, as PGS-020 rule 4 says.
  2. A guest cannot create top level pages.
  3. A guest cannot see member lists or other guests.
  4. Guest search covers only their tree.
  5. Guest notifications mention only that tree.
  6. A guest upgraded to member keeps their shares.
  7. Removing a guest ends their sessions within 1 minute.
  8. Guest count shows in the usage panel (PGS-530).
- **Data:** none new.
- **API and events:** guest checks in the permission function.
- **UI:** guest shell.
- **Repo placement:** `packages/core/src/sharing/guest.ts` (new).
- **Dependencies:** PGS-020
- **Acceptance:**
  - [ ] Guest search is limited.
  - [ ] Upgrade keeps shares.
  - [ ] Removal ends sessions.
- **Test plan:** guest tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-704 [ ] Stop sharing effects

- **Parent / sub-features:** deepens PGS-020. Children .1 rules, .2 states, .3 errors.
- **What it does:** Stop sharing removes access and rotates key material on next sync, as PGS-020 rule 3 says.
- **Rules and edge cases:**
  1. Stop sharing removes access and rotates key material on next sync, as PGS-020 rule 3 says.
  2. The person loses access in the app within 1 minute online.
  3. Offline copies are dropped on next sync with a warning to the holder.
  4. Edits made offline after removal are held and not applied.
  5. Held edits are shown to the editor as unsent with a copy action.
  6. Comments by the removed person stay under their name.
  7. Links to the page from their other pages show a locked mention.
  8. The sharer sees a count of affected offline holders when known.
- **Data:** none new.
- **API and events:** `DELETE /api/pages/[id]/shares/[shareId]`.
- **UI:** confirm dialog with effects list.
- **Repo placement:** `packages/core/src/sharing/revoke.ts` (new).
- **Dependencies:** PGS-020
- **Acceptance:**
  - [ ] Offline edits are held.
  - [ ] Comments remain.
  - [ ] Locked mention appears.
- **Test plan:** revoke tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-705 [ ] Level change rules

- **Parent / sub-features:** deepens PGS-021. Children .1 rules, .2 states, .3 errors.
- **What it does:** There are four levels: full access, can edit, can comment, can view.
- **Rules and edge cases:**
  1. There are four levels: full access, can edit, can comment, can view.
  2. Raising a level on a parent does not raise a child with an explicit lower override.
  3. Lowering a level on a parent lowers inheriting children only.
  4. A deny below wins over inherit, as PGS-021 rule 1 says.
  5. The effective level and its source show in the share panel.
  6. A person with full access cannot remove the last full access holder.
  7. Level changes are audit events.
  8. Level change effects are visible on the next sync at most.
- **Data:** none new.
- **API and events:** `PATCH /api/pages/[id]/shares/[shareId]`.
- **UI:** level select with source label.
- **Repo placement:** `packages/core/src/permissions/levels.ts` (new).
- **Dependencies:** PGS-021
- **Acceptance:**
  - [ ] Override survives parent raise.
  - [ ] Last full access cannot be removed.
  - [ ] Source is shown.
- **Test plan:** level tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-706 [ ] No access responses

- **Parent / sub-features:** deepens PGS-021. Children .1 rules, .2 states, .3 errors.
- **What it does:** Denied and missing give the same response everywhere, per PGS-021 rule 7.
- **Rules and edge cases:**
  1. Denied and missing give the same response everywhere, per PGS-021 rule 7.
  2. The response has the same status, body and timing class.
  3. Titles never appear in search, mentions, backlinks or graph for people without access.
  4. Counts shown to people without access exclude the page.
  5. Error pages never echo the page id.
  6. Link previews show the generic card.
  7. Timing differences above 50 ms between denied and missing are a defect.
  8. A test crawls every route with a no access user.
- **Data:** none new.
- **API and events:** all page routes.
- **UI:** not found page.
- **Repo placement:** `packages/core/src/permissions/deny.ts` (new).
- **Dependencies:** PGS-021
- **Acceptance:**
  - [ ] Same body for denied and missing.
  - [ ] No title leaks anywhere.
  - [ ] Crawl test passes.
- **Test plan:** crawl tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-707 [ ] Permission function contract

- **Parent / sub-features:** deepens PGS-021. Children .1 rules, .2 states, .3 errors.
- **What it does:** The function is pure with input page id, principal and graph, as PGS-021 rule 6 says.
- **Rules and edge cases:**
  1. The function is pure with input page id, principal and graph, as PGS-021 rule 6 says.
  2. It returns a level or none and a source id.
  3. It never reads the database.
  4. It handles cycles and missing parents by returning none.
  5. It treats an archived page like its live state.
  6. It treats a trashed page as readable only by those who can restore.
  7. A reference model in tests uses a simple recursive walk.
  8. Every handler and sync path calls it, checked by a lint rule.
- **Data:** none new.
- **API and events:** none; library function.
- **UI:** none.
- **Repo placement:** `packages/core/src/permissions/effective.ts` (new).
- **Dependencies:** PGS-021
- **Acceptance:**
  - [ ] Cycle returns none.
  - [ ] Lint blocks direct reads.
  - [ ] Property test compares to the model.
- **Test plan:** property tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-708 [ ] Revocation on devices

- **Parent / sub-features:** deepens PGS-021. Children .1 rules, .2 states, .3 errors.
- **What it does:** Revocation applies on the next sync, as PGS-021 rule 4 says.
- **Rules and edge cases:**
  1. Revocation applies on the next sync, as PGS-021 rule 4 says.
  2. The client drops local copies it may no longer hold with a warning.
  3. The warning lists the count, not titles.
  4. Unsynced edits to dropped pages are kept in a held list for 30 days.
  5. Held edits can be copied out as text.
  6. A revoked person sees the not available state on open.
  7. Drops are logged on the device.
  8. Revocation of a space applies to all pages in it.
- **Data:** none new.
- **API and events:** sync routes.
- **UI:** warning banner.
- **Repo placement:** `packages/core/src/sync/revoke-apply.ts` (new).
- **Dependencies:** PGS-021
- **Acceptance:**
  - [ ] Held edits kept 30 days.
  - [ ] Warning has no titles.
  - [ ] Space revoke covers children.
- **Test plan:** revoke sync tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-709 [ ] Group principals

- **Parent / sub-features:** deepens PGS-021. Children .1 rules, .2 states, .3 errors.
- **What it does:** A group can hold a level on a page.
- **Rules and edge cases:**
  1. A group can hold a level on a page.
  2. A person gets the most permissive level across their groups and direct grants.
  3. A deny on the person wins over group grants.
  4. Removing a person from a group applies on next sync.
  5. Deleting a group removes its grants and lists the pages affected.
  6. Group size limit is 500 members.
  7. Group changes are audit events.
  8. Groups are not visible to guests.
- **Data:** none new.
- **API and events:** `/api/groups`.
- **UI:** group settings.
- **Repo placement:** `packages/core/src/permissions/groups.ts` (new).
- **Dependencies:** PGS-021
- **Acceptance:**
  - [ ] Person deny wins.
  - [ ] Delete lists pages.
  - [ ] 501st member refused.
- **Test plan:** group tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-710 [ ] Publish confirmation and caps

- **Parent / sub-features:** deepens PGS-022. Children .1 rules, .2 states, .3 errors.
- **What it does:** Publish needs explicit confirmation listing pages and assets, per PGS-022 rule 1.
- **Rules and edge cases:**
  1. Publish needs explicit confirmation listing pages and assets, per PGS-022 rule 1.
  2. A page over the size cap is refused with the measured size, per rule 4.
  3. The cap is 20 MB of assets and 2 MB of text, labeled proposals.
  4. Rate limit is 10 publishes per hour per page.
  5. The list shows private embeds that will be removed.
  6. Confirm is disabled while the list loads.
  7. A failed publish leaves the previous snapshot live.
  8. Publishing is an audit event.
- **Data:** none new.
- **API and events:** `POST /api/pages/[id]/publish`.
- **UI:** publish dialog.
- **Repo placement:** `packages/core/src/publish/confirm.ts` (new).
- **Dependencies:** PGS-022
- **Acceptance:**
  - [ ] Over cap shows measured size.
  - [ ] Failure keeps old snapshot.
  - [ ] Rate limit holds.
- **Test plan:** publish tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-711 [ ] Unpublish and slug hold

- **Parent / sub-features:** deepens PGS-022. Children .1 rules, .2 states, .3 errors.
- **What it does:** Unpublish removes content within a minute and returns 410, per PGS-022 rule 3.
- **Rules and edge cases:**
  1. Unpublish removes content within a minute and returns 410, per PGS-022 rule 3.
  2. The slug is held 30 days before another page can use it.
  3. The same page can reuse its slug during the hold.
  4. The 410 page shows no title.
  5. Caches are purged on unpublish.
  6. Search engines receive a noindex header on the 410.
  7. Unpublish is an audit event.
  8. Republish restores the same URL.
- **Data:** none new.
- **API and events:** `DELETE /api/pages/[id]/publish`.
- **UI:** unpublish button.
- **Repo placement:** `packages/core/src/publish/unpublish.ts` (new).
- **Dependencies:** PGS-022
- **Acceptance:**
  - [ ] Removal within a minute.
  - [ ] Hold is 30 days.
  - [ ] 410 shows no title.
- **Test plan:** unpublish tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-712 [ ] Unpublished changes state

- **Parent / sub-features:** deepens PGS-022. Children .1 rules, .2 states, .3 errors.
- **What it does:** The owner sees Changes not published when the page differs from the snapshot, per PGS-022 rule 5.
- **Rules and edge cases:**
  1. The owner sees Changes not published when the page differs from the snapshot, per PGS-022 rule 5.
  2. The state compares content hashes, not times.
  3. Metadata edits count as changes.
  4. Changes by anyone with edit access count.
  5. The state clears on publish.
  6. Publish now shows the diff summary count.
  7. The snapshot never updates without a click.
  8. The state is not shown to viewers.
- **Data:** none new.
- **API and events:** `GET /api/pages/[id]/publish/state`.
- **UI:** state chip.
- **Repo placement:** `packages/core/src/publish/state.ts` (new).
- **Dependencies:** PGS-022
- **Acceptance:**
  - [ ] Hash decides the state.
  - [ ] Viewers never see it.
  - [ ] Clears on publish.
- **Test plan:** state tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-713 [ ] Passcode protected sites

- **Parent / sub-features:** deepens PGS-022. Children .1 rules, .2 states, .3 errors.
- **What it does:** Passcode checks run server side with a short lived cookie, per PGS-022 rule 6.
- **Rules and edge cases:**
  1. Passcode checks run server side with a short lived cookie, per PGS-022 rule 6.
  2. Cookie lifetime is 12 hours.
  3. Wrong attempts are limited like share links.
  4. Changing the passcode ends all cookies.
  5. Passcodes are 8 to 64 characters.
  6. Passcodes are stored hashed.
  7. Removing the passcode opens the site at once.
  8. Passcode changes are audit events.
- **Data:** none new.
- **API and events:** `PUT /api/pages/[id]/publish/passcode`.
- **UI:** passcode field.
- **Repo placement:** `packages/core/src/publish/passcode.ts` (new).
- **Dependencies:** PGS-022
- **Acceptance:**
  - [ ] Change ends cookies.
  - [ ] Passcode under 8 refused.
  - [ ] Stored hashed.
- **Test plan:** passcode tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-714 [ ] Published content stripping

- **Parent / sub-features:** deepens PGS-022. Children .1 rules, .2 states, .3 errors.
- **What it does:** Comments, history and unreadable links are stripped, per PGS-022 rule 2.
- **Rules and edge cases:**
  1. Comments, history and unreadable links are stripped, per PGS-022 rule 2.
  2. Embeds from private sources are removed.
  3. Mentions show Someone unless allowed.
  4. Properties marked private are removed.
  5. Stripped counts show in the confirmation.
  6. Attachments not used by the page are not published.
  7. Stripped output is tested with a fixture holding every private kind.
  8. Stripping runs before rendering.
- **Data:** none new.
- **API and events:** publish render step.
- **UI:** confirmation counts.
- **Repo placement:** `packages/core/src/publish/strip.ts` (new).
- **Dependencies:** PGS-022
- **Acceptance:**
  - [ ] Fixture shows no private kind.
  - [ ] Counts shown.
  - [ ] Unused attachments excluded.
- **Test plan:** strip tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
