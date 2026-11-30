# 09.12 Onboarding into a shared workspace

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (`online_prefs` holds `share_presence` and `active_room_code`, `online_identity` holds the local online identity), `apps/web/src/server/handlers/collaborative/` (no member onboarding route exists) and COL-030 to COL-035 (members, roles, guests, invites). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Everything about joining a workspace is decided in the first two minutes: what the learner sees, what they are told is shared, and what they can do before anyone explains it. These entries fix that path, and they assume the member, role and invite rules already stated.

### COL-150 Accepting an invite

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-150.1 to COL-150.3
- **What it does:** States what an invite acceptance shows before the learner is in, so nobody joins a workspace without knowing what becomes visible.
- **Rules and edge cases:**
  1. The acceptance screen states the workspace name, who invited them, the role they will get and its capability list in plain words.
  2. It states what the workspace will see about them: display name, presence if enabled, and comments they write. Nothing else.
  3. It states whether AI is enabled in the workspace (COL-134) and whether attachments are shared (COL-112), because both change what they should put in it.
  4. Accepting is one action; declining leaves no membership row and tells the inviter only that it was declined, with no reason field.
  5. An expired invite shows the expiry date and an action to ask the inviter for a new one, which sends one notification.
  6. An invite for an address the learner does not own cannot be accepted; the screen says which address the invite was for.
  7. Accepting twice (two open tabs) is idempotent and produces one membership.
  8. A learner already in the workspace sees "you are already a member" with an open action instead of an accept button.
  9. Acceptance never grants more than the invite stated, even if the workspace default changed in between.
  10. The acceptance screen has no pre-checked boxes and no marketing consent of any kind.
- **Data:** `invites` (id, workspace_id, address_or_handle, role, expires_at, state), `workspace_members`.
- **API and events:** `POST /api/invites/:id/accept`, `POST /api/invites/:id/decline`; events `invite.accepted`, `invite.declined`.
- **UI:** acceptance screen with the four stated facts and two actions.
- **Repo placement:** invite routes in `apps/web/src/server/handlers/`, screen in `apps/web/src/`.
- **Dependencies:** COL-030, COL-031, COL-034, COL-134.
- **Acceptance:**
  - [ ] Accepting twice produces one membership.
  - [ ] An expired invite cannot be accepted and offers a re-request.
  - [ ] The screen states role capabilities in plain words, asserted by a text test.
  - [ ] No pre-checked consent exists on the screen.
- **Test plan:** route tests for accept, decline, expiry and double accept; a screen text test.
- **Sources:** none external.
- **Baseline:** [ ] No invite acceptance path exists.
- **Arabic and RTL:** The screen is a single reading column; the workspace name and inviter name follow `dir="auto"` and the capability list is a plain list, not a table.

### COL-151 The first minute inside a shared workspace

- **Parent / sub-features:** parent COL-150, children COL-151.1 to COL-151.3
- **What it does:** States what a new member sees on first entry and what the app deliberately does not do, so onboarding is not a tour of features they did not ask for.
- **Rules and edge cases:**
  1. First entry shows the workspace's pages the member can read, the member list with roles, and one line explaining that edits are visible to others.
  2. There is no modal tour. A short checklist sits in the corner with three items: open a page, leave a comment, invite nobody. It can be dismissed permanently in one click.
  3. The checklist never blocks the interface and never reappears after dismissal.
  4. A member with a read-only role sees a line stating they can comment but not edit, instead of discovering it by a refused action.
  5. A guest sees only the shared scope and a line stating the scope, with no workspace navigation.
  6. The first entry does not open a page automatically; choosing is the member's.
  7. Presence is shown only if the member enabled it (COL-133), and the member list does not show "online" for anyone whose presence is off.
  8. Nothing is created on the member's behalf: no sample page, no starter note, no default deck.
  9. The first-entry state is stored per member per workspace, so a second device does not replay onboarding.
  10. A member who joins 20 workspaces sees no onboarding after the first; the checklist is per account, not per workspace.
- **Data:** `workspace_members.onboarded_at`; account-level `onboarding_checklist_dismissed`.
- **API and events:** none beyond membership read.
- **UI:** checklist corner card, role line, guest scope line.
- **Repo placement:** `apps/web/src/` workspace entry view.
- **Dependencies:** COL-030, COL-031, COL-032, COL-133.
- **Acceptance:**
  - [ ] No page opens automatically on first entry.
  - [ ] The checklist appears once per account and never after dismissal.
  - [ ] A read-only member sees the role line.
  - [ ] A guest sees no workspace navigation.
- **Test plan:** UI tests for first entry per role; a dismissal persistence test.
- **Sources:** none external.
- **Baseline:** [ ] No workspace entry view exists.
- **Arabic and RTL:** The checklist is a short list with a dismiss control at the inline-end; the role line is one localized sentence.

### COL-152 What a member is told about visibility

- **Parent / sub-features:** parent COL-150, children COL-152.1 to COL-152.3
- **What it does:** States the one place the app explains who can see what, because "who sees my comment" is the question that decides whether people write at all.
- **Rules and edge cases:**
  1. A visibility help sheet is reachable from the comment composer, the page header and settings, and it is the same sheet in all three places.
  2. It states, in order: page access, block-level visibility, comment visibility, guest scope, and what an owner can and cannot see (no private notes, no presence history, no AI history).
  3. It states plainly that the owner can read comments on their pages and cannot read a member's private notes.
  4. It states that removing a member keeps their past comments and edits visible.
  5. It does not promise anything the permission model does not implement; every line corresponds to a rule in COL-025, COL-031 or COL-032, and a test maps each line to a rule id.
  6. It is written in the second person and names no internal terms such as role enum values.
  7. It fits one screen at default text size in both locales and does not need scrolling to reach the owner-visibility line.
  8. It is dated at the bottom with the spec version it matches, so a stale copy is recognizable.
  9. There is no dismiss state: it is a reference, not an announcement.
  10. When a permission rule changes, the sheet changes in the same commit, and the mapping test fails otherwise.
- **Data:** no new table. The sheet is a content file with rule ids per line.
- **API and events:** none.
- **UI:** help sheet opened from three entry points.
- **Repo placement:** content in `apps/web/src/` with the rule-id mapping, entry points in the composer and page header.
- **Dependencies:** COL-025, COL-031, COL-032, COL-107.
- **Acceptance:**
  - [ ] Every line maps to a rule id in the mapping test.
  - [ ] The owner-visibility line is reachable without scrolling at default size in both locales.
  - [ ] No internal enum value appears in the text.
- **Test plan:** the mapping test; a layout check at default text size in Arabic and English.
- **Sources:** none external.
- **Baseline:** [ ] No visibility explanation exists anywhere in the app.
- **Arabic and RTL:** The sheet is written in Arabic for `ar` rather than translated word for word; the layout is a single column with no side-by-side blocks that would mirror badly.

### COL-153 A member's first comment

- **Parent / sub-features:** parent COL-150, children COL-153.1 to COL-153.3
- **What it does:** States what happens the first time a member writes a comment in a shared page, since that is the moment the visibility rules stop being abstract.
- **Rules and edge cases:**
  1. The composer shows the audience of the comment before posting, as a short line such as "visible to 4 members", computed from the thread visibility.
  2. The audience line updates when the member narrows visibility, and narrowing is one control with two states, all members or participants.
  3. Posting a first comment does not trigger a tutorial, a tooltip chain or a badge.
  4. The first comment posts with the same rules as any other: mentions notify, the page owner is notified per COL-132 defaults.
  5. A member whose comment is masked by the content filter sees the mask notice once (COL-085), and the notice wording is the same in rooms and pages.
  6. A read-only member can post a comment; the composer is available and the send action is not disabled.
  7. A guest can comment only when the guest link allows commenting, and the composer states that limit when it does not.
  8. The member's own comment appears immediately with a pending state if offline, per HIS-170.
  9. A comment that fails to post keeps the text in the composer with a retry, never in a draft that silently disappears.
  10. Nothing about the first comment is recorded differently from later ones in the activity log.
- **Data:** no new table.
- **API and events:** comment create path; pending state from HIS-170.
- **UI:** audience line in the composer; mask notice; retry on failure.
- **Repo placement:** composer in `apps/web/src/`.
- **Dependencies:** COL-020, COL-025, COL-132, COL-085.
- **Acceptance:**
  - [ ] The audience line matches the thread visibility in a test.
  - [ ] A read-only member can post.
  - [ ] A guest without comment permission sees the limit stated, not a hidden composer.
  - [ ] A failed post keeps the text and offers retry.
- **Test plan:** UI tests per role and guest setting; an offline post test.
- **Sources:** none external.
- **Baseline:** [ ] No composer exists.
- **Arabic and RTL:** The audience line uses locale digits and a localized plural form; the composer's text area follows the paragraph direction of the text being typed.

### COL-154 Leaving or being removed

- **Parent / sub-features:** parent COL-150, children COL-154.1 to COL-154.3
- **What it does:** States what a member keeps and loses when they leave or are removed, because this is the moment data ownership questions become real.
- **Rules and edge cases:**
  1. Leaving is one action with a confirmation that names what stays: their comments, their edits, their notes made from shared templates.
  2. Leaving removes their access immediately and clears their presence in that workspace (COL-133).
  3. Their private notes and their own pages remain theirs and remain in their account.
  4. Pages they own in that workspace do not transfer automatically; ownership stays with them and the workspace shows the page as owned by a former member until an owner transfers it, which is a separate action with its own confirmation.
  5. A removed member sees a removal notice once on next open, with the workspace name and no reason field.
  6. A removed member keeps their personal activity list (HIS-153) and their local copies of pages they duplicated.
  7. Comment tombstones for their deleted comments stay as tombstones; their live comments stay readable to remaining members.
  8. A member cannot leave a workspace where they are the only owner and the workspace has other members; they must transfer ownership first, and the refusal says so.
  9. Leaving a workspace deletes that workspace's settings overrides and cached channel data on their device (HIS-163).
  10. Rejoining later is a new membership: their old role is not restored automatically.
- **Data:** `workspace_members` removal; `membership_events` per HIS-171.
- **API and events:** `POST /api/workspaces/:id/leave`; events `member.left`, `member.removed`.
- **UI:** leave confirmation with the what-stays list; removal notice.
- **Repo placement:** membership routes, notice in `apps/web/src/`.
- **Dependencies:** COL-035, HIS-153, HIS-171, COL-133.
- **Acceptance:**
  - [ ] Leaving keeps comments and edits visible to remaining members.
  - [ ] A sole owner with other members cannot leave, with the reason shown.
  - [ ] A removed member keeps their personal activity list.
  - [ ] Rejoining does not restore the previous role.
- **Test plan:** two-account tests for leave and removal; a sole-owner refusal test.
- **Sources:** none external.
- **Baseline:** [ ] No membership model exists.
- **Arabic and RTL:** The what-stays list is a plain list; the removal notice names the workspace with `dir="auto"`.

### COL-155 Onboarding a group

- **Parent / sub-features:** parent COL-150, children COL-155.1 to COL-155.3
- **What it does:** States what happens when one person invites ten, because group onboarding is where a per-member flow breaks down.
- **Rules and edge cases:**
  1. A bulk invite accepts up to 50 addresses (proposal) in one action, reports per-address results, and never partially applies silently.
  2. Each invitee receives their own invite with their own token; there is no shared token for the batch.
  3. The inviter sees a list of pending invites with the date each was sent, and can revoke one without affecting others.
  4. A duplicate address in the batch produces one invite and a note that it was skipped, not an error.
  5. An address already a member produces "already a member" and no invite.
  6. Invites expire after 14 days (proposal) and the inviter sees which expired, with a re-send action per address.
  7. A batch invite is one activity log entry with the count, plus one entry per acceptance (HIS-152), so the log does not become 50 rows at send time.
  8. The member list shows pending invitees separately from members, so a workspace does not appear to have members who never joined.
  9. A workspace on a plan with a member limit refuses the batch that would exceed it, stating the current count and the limit, before sending any invite.
  10. Nothing in a batch invite sends more than one message per address.
- **Data:** `invites` rows per address with `batch_id`.
- **API and events:** `POST /api/workspaces/:id/invites/batch`; events `invite.batch-sent`.
- **UI:** batch invite dialog with per-address results and a pending list.
- **Repo placement:** invite routes, member list view.
- **Dependencies:** COL-150, COL-030, HIS-152.
- **Acceptance:**
  - [ ] A duplicate address yields one invite and one skip note.
  - [ ] An existing member gets no invite.
  - [ ] A batch over the member limit sends nothing and states the numbers.
  - [ ] Each invitee's token is unique, asserted across a batch.
- **Test plan:** route tests for batch results; a uniqueness assertion; a limit refusal test.
- **Sources:** none external. The 50 address and 14 day figures are proposals.
- **Arabic and RTL:** Per-address results are rows with the address in an LTR span and the result label localized; counts use locale digits.
- **Baseline:** [ ] No invite system exists, so no batch invite path exists.
