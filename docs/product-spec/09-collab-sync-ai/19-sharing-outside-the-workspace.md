# 09.19 Sharing outside the workspace

Repo facts checked at commit 37105ab against `packages/core/src/share-channels/engine.ts` (`canSubscribe`, invite tokens with `issueInviteToken` and `verifyInviteToken`, `visibility: 'link' | 'invite'`), `packages/db/src/schema.ts` (`share_channel_subscriptions.visibility`) and COL-032 (guest access) and COL-034 (invite link security). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A channel already has two visibility modes, link and invite. A page has no external sharing at all yet. These entries state what leaves the workspace, in what form, and how it stops.

### COL-220 A link that opens one page

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-220.1 to COL-220.3
- **What it does:** States what a share link exposes, so a learner knows exactly what a recipient sees before the link exists.
- **Rules and edge cases:**
  1. A link exposes the page's content, its attachments on visible blocks (COL-117), and nothing else: no comments, no history, no member list, no workspace name beyond a title.
  2. The creator chooses at creation whether the link allows viewing only or viewing and commenting, and the choice is stated on the link, not only in settings.
  3. A link is either permanent until revoked or expires after 7, 30 or 90 days (proposal); the default is 30 days.
  4. A link never exposes blocks hidden from the share scope, and the share dialog lists how many blocks are excluded.
  5. Creating a link is recorded in the activity log with the scope and the expiry, and the token is never logged.
  6. A link is revocable in one action, and revocation invalidates issued attachment URLs at their next request (COL-117).
  7. A link can be limited to a passcode, which is shown once at creation and never again, and is never stored in a recoverable form.
  8. A page with a link share shows a persistent banner to its owner with the scope and the expiry, so an open link is never forgotten.
  9. A link to a page that is later deleted shows a "no longer available" page and not a permission error.
  10. A test asserts that no comment, no member name and no history entry appears in a link response body.
- **Data:** `page_shares` (id, page_id, token_hash, scope, allow_comments, expires_at, passcode_hash, created_by, revoked_at).
- **API and events:** `POST /api/pages/:id/shares`, `DELETE /api/shares/:id`; events `share.created`, `share.revoked`.
- **UI:** share dialog with scope, expiry and the excluded block count; owner banner.
- **Repo placement:** share module in `packages/core/src/` marked `new`, routes in `apps/web/src/server/handlers/`.
- **Dependencies:** COL-032, COL-034, COL-117, COL-025.
- **Acceptance:**
  - [ ] A link body contains no comment, member name or history entry, proven by a marker test.
  - [ ] Expiry is enforced server-side.
  - [ ] Revocation invalidates attachment URLs at next request.
  - [ ] A passcode is stored hashed and never shown twice.
- **Test plan:** route tests per scope with marker fixtures; an expiry test with a fake clock.
- **Sources:** none external. The expiry options and the 30 day default are proposals.
- **Baseline:** [~] Channels support link and invite visibility with signed invite tokens. [ ] No page share link exists.
- **Arabic and RTL:** The link page renders the page content in its own direction; the banner is one localized sentence with the scope named in words.

### COL-221 Inviting someone who is not a member

- **Parent / sub-features:** parent COL-220, children COL-221.1 to COL-221.3
- **What it does:** States how a person outside the workspace gets access to one page or one channel, without becoming a member of everything.
- **Rules and edge cases:**
  1. An external share gives access to the named page or channel only, and the recipient is not added to the workspace member list.
  2. The invite states the page title, the scope, the expiry and the inviter's display name, and nothing about the workspace's other content.
  3. An external recipient appears in the page's access list, not in the workspace member list, and the two lists never merge.
  4. An external recipient cannot comment unless the share allows it, and cannot edit under any setting in this entry.
  5. An external recipient's display name is what they provide; it is never taken from another account.
  6. Removing an external recipient is one action by the page owner and takes effect at the next request.
  7. An external recipient's access is listed in the page details with the expiry, so an owner can audit it without leaving the page.
  8. An external recipient cannot duplicate the page into a workspace of their own, because duplication requires an account in a workspace; the action is absent, not refused after a click.
  9. An invite to an address that already belongs to a member grants nothing new and the screen says they are already a member.
  10. A test asserts the external recipient's access list entry does not create a workspace member row.
- **Data:** `page_grants` (id, page_id, grantee_handle, scope, expires_at, created_by, revoked_at).
- **API and events:** grant routes; events `grant.created`, `grant.revoked`.
- **UI:** access list on page details; invite dialog stating the scope.
- **Repo placement:** share module, page details view.
- **Dependencies:** COL-220, COL-030, COL-034, COL-032.
- **Acceptance:**
  - [ ] An external grant creates no workspace member row.
  - [ ] The grant appears in page details with its expiry.
  - [ ] Revocation takes effect at the next request.
  - [ ] The duplicate action is absent for an external recipient.
- **Test plan:** two-account tests for each rule; an audit view test.
- **Sources:** none external.
- **Baseline:** [ ] No external grant model exists.
- **Arabic and RTL:** The access list is label and value rows; names follow `dir="auto"` and expiry dates use the viewer's locale format.

### COL-222 What an external reader can never see

- **Parent / sub-features:** parent COL-220, children COL-222.1 to COL-222.3
- **What it does:** Lists what is excluded from every external view, so the exclusion is a rule and not an accident of the current implementation.
- **Rules and edge cases:**
  1. Not visible: comments, threads, resolutions, mentions, assignments and review requests.
  2. Not visible: page history, version snapshots, who edited what, and the activity log.
  3. Not visible: the member list, roles, presence and any member's display name except the inviter's on the invite.
  4. Not visible: private notes, drafts, AI request records and attachment bytes for hidden blocks.
  5. Not visible: the workspace name unless the owner explicitly titles the share with it.
  6. Not visible: other pages, even with similar titles, and no navigation to them exists in the external view.
  7. The external view has no search that could reach workspace content.
  8. Every excluded category is listed in the share dialog, so the owner knows what the recipient does not get.
  9. A test asserts each excluded category is absent from an external response body, by marker string.
  10. Adding a new shared object kind requires adding it to this exclusion list or to COL-220's inclusion list, and the test enumerates the kinds.
- **Data:** no new table. The external view is a projection with an explicit field allow-list.
- **API and events:** external read route with a projection.
- **UI:** the share dialog's exclusion list.
- **Repo placement:** share module (projection), share dialog.
- **Dependencies:** COL-220, COL-221, COL-025, HIS-143.
- **Acceptance:**
  - [ ] Each excluded category is absent by marker test.
  - [ ] The projection uses an allow-list, asserted by a test that a new field does not appear by default.
  - [ ] No search exists in the external view.
  - [ ] The dialog lists every exclusion.
- **Test plan:** projection tests with a fixture page containing each category; an allow-list test.
- **Sources:** none external.
- **Baseline:** [ ] No external view exists.
- **Arabic and RTL:** The external page renders content in its own direction with no workspace chrome; the exclusion list is a plain list.

### COL-223 Stopping a share

- **Parent / sub-features:** parent COL-220, children COL-223.1 to COL-223.3
- **What it does:** States what revocation does immediately, what it cannot take back, and how a recipient is told.
- **Rules and edge cases:**
  1. Revocation takes effect on the next request; there is no cached grant that survives it.
  2. A recipient who already downloaded an attachment keeps that file; the app states this plainly instead of implying revocation removes copies.
  3. A recipient who already copied text keeps it; the app states this too.
  4. Revocation is one action with a confirmation that names the recipient or the link, and it is recorded in the activity log.
  5. Revoking a link revokes every use of it at once, and the count of recent opens is shown before confirming.
  6. A revoked recipient who opens the link sees "this share was closed by its owner" with the page title only if they had access before.
  7. Revocation does not delete the recipient's comments if the share allowed commenting; those stay as content under COL-212.
  8. A page with no remaining shares shows no banner.
  9. Revocation is immediate for an external grant and for a link; there is no grace period.
  10. A test asserts the first request after revocation is refused, not the second.
- **Data:** `revoked_at` on shares and grants; recent open counts.
- **API and events:** revoke routes; events `share.revoked`, `grant.revoked`.
- **UI:** confirmation naming the recipient and the open count; a closed-share page for the recipient.
- **Repo placement:** share module, routes.
- **Dependencies:** COL-220, COL-221, COL-212.
- **Acceptance:**
  - [ ] The first request after revocation is refused.
  - [ ] The confirmation states what revocation cannot take back.
  - [ ] Comments survive revocation when commenting was allowed.
  - [ ] A page with no shares shows no banner.
- **Test plan:** route tests for immediate revocation; a comments-survival test.
- **Sources:** none external.
- **Baseline:** [ ] No share to revoke exists.
- **Arabic and RTL:** The confirmation is a full localized sentence naming the recipient with `dir="auto"`; the closed-share page is one sentence and one action.

### COL-224 An external recipient's activity

- **Parent / sub-features:** parent COL-220, children COL-224.1 to COL-224.3
- **What it does:** States what the owner can see about an external recipient's use of a share, and what is not tracked.
- **Rules and edge cases:**
  1. The owner sees: last opened time, open count in the last 30 days, and whether comments were left, if commenting is allowed.
  2. The owner does not see: IP address, device, location, reading time per block or scroll position.
  3. A recipient is not told their opens are counted in a way that suggests surveillance; the share dialog states what is counted, once, to the owner.
  4. Open counts are aggregated per share and not per recipient beyond the last opened time.
  5. An external recipient's comments are attributed to their display name and visible to the page's members.
  6. Counts are stored locally to the server and are pruned after 90 days (proposal).
  7. An owner cannot disable counting in this entry; it is part of the share record, and the dialog says so before the share is created.
  8. A test asserts no IP or device field exists in the share record.
  9. A share with zero opens after 30 days shows "not opened" so the owner can decide to revoke it.
  10. Nothing in the record is included in an export of the page.
- **Data:** `share_opens` (share_id, at) pruned at 90 days; `last_opened_at` on the share.
- **API and events:** read in page details; no route for the recipient.
- **UI:** share row with last opened, open count and comment count.
- **Repo placement:** share module, page details view.
- **Dependencies:** COL-220, COL-221, HIS-200.
- **Acceptance:**
  - [ ] The share record has no IP or device field, asserted on the schema.
  - [ ] Open counts prune at the window.
  - [ ] A zero-open share shows "not opened".
  - [ ] No share record appears in a page export.
- **Test plan:** schema assertion test; a pruning test with a fake clock.
- **Sources:** none external. The 90 day window is a proposal.
- **Baseline:** [ ] No share records exist.
- **Arabic and RTL:** Times and counts use locale digits; the dialog's counting statement is one localized sentence.

### COL-225 Sharing a channel versus sharing a page

- **Parent / sub-features:** parent COL-220, children COL-225.1 to COL-225.3
- **What it does:** States the difference between the two sharing mechanisms the product already has, so a learner picks the right one and a developer does not build a third.
- **Rules and edge cases:**
  1. A channel share publishes versioned content that subscribers keep and merge (HIS-120); a page share exposes a live page that changes as its owner edits it.
  2. A channel share can be link or invite visibility (`canSubscribe`), and an invite requires a token issued by the creator.
  3. A page share is always live and never versioned; there is no "subscribe" and no local copy beyond a browser cache.
  4. A channel subscription is revocable by the subscriber too (HIS-127); a page share is revocable only by its owner.
  5. A channel never exposes comments or membership; a page share exposes comments only when the share allows commenting.
  6. A recipient who needs the content to keep working offline needs a channel; a recipient who needs the current state needs a page share. The share dialog states this in one line.
  7. Both mechanisms are recorded in the activity log with distinct kinds, so an audit can tell them apart.
  8. Both use signed, expiring tokens for attachments; neither exposes a token in a log.
  9. A page can be published as a channel item and also shared by link, and the two are independent; revoking one does not affect the other.
  10. A test asserts that revoking a page share does not affect an existing channel subscription for the same content.
- **Data:** no new table.
- **API and events:** both paths already defined; distinct event kinds.
- **UI:** the share dialog's one-line choice between live and copy.
- **Repo placement:** share module, share dialog.
- **Dependencies:** COL-220, HIS-120, HIS-127, COL-141.
- **Acceptance:**
  - [ ] The two mechanisms produce distinct activity kinds.
  - [ ] Revoking a page share leaves a channel subscription intact.
  - [ ] The dialog states the live-versus-copy distinction in one line.
  - [ ] Neither path logs a token.
- **Test plan:** integration tests crossing the two mechanisms; a log assertion.
- **Sources:** none external.
- **Baseline:** [~] Channel link and invite visibility exist with signed tokens. [ ] No page share, no stated distinction.
- **Arabic and RTL:** The one-line distinction is written in Arabic for `ar` as a natural sentence, not a literal translation of the English.
