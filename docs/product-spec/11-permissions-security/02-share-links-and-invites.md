# 11.2 Share links and invitations

**Status:** reachable - `apps/web/src/server/handlers/workspaces/invites/route.ts` exists and the import graph reaches it; `apps/web/tests/every-route-honest-refusal.test.ts` imports it; not driven in a browser.

Every entry here assumes the principal model in `01-roles-sharing-privacy.md` (PRM-001 to PRM-009, PRM-100 to PRM-108) and the capability table in PRM-003. Repo paths were checked at branch head `472d86fa`. Nothing in this section exists in the repo today: `packages/core/src/share/index.ts` carries a portable envelope with no audience field, and `packages/core/src/share-channels/engine.ts` has channel visibility `link` or `invite` with invite tokens prefixed `lh2.` and a minimum secret length of 8 (`MIN_INVITE_SECRET_LENGTH`), which is a publishing concept for decks and courses, not a page grant.

### PRM-010 A share link is private until the owner turns it on

- **Parent / sub-features:** children PRM-010.1 (link creation), PRM-010.2 (link state), PRM-010.3 (link absence)
- **What it does:** Creating a page, deck or course never creates a link. A link exists only after a principal with `share.manage` opens the share dialog and turns sharing on for that one page.
- **Rules and edge cases:**
  - 1. No row is written to `share_links` on create, duplicate or import.
  - 2. Turning sharing on writes one row and returns the full URL once; the dialog then shows the link with a copy action.
  - 3. Turning sharing off deletes the row and invalidates the token immediately.
  - 4. Turning sharing on again mints a new token; the old URL stays dead (PRM-017).
  - 5. The share dialog states the current state in words: `Off, only people you invite can open this page` or `On, anyone with the link can view`.
  - 6. A page that inherits access from a shared parent shows `Visible through <parent title>` and no link of its own.
- **Data:** `share_links(id, workspace_id, page_id, token_hash, role, created_by, created_at, expires_at, revoked_at, last_used_at, use_count)`, migration `045`. The token itself is never stored.
- **API and events:** `POST /api/pages/:id/share-link` (create or re-enable), `DELETE /api/pages/:id/share-link` (disable). Events `share_link.enabled`, `share_link.disabled`.
- **UI:** Share dialog section `Link sharing` with a toggle, the URL, a copy button and the state sentence. Empty state when off: the toggle plus the sentence, no URL field.
- **Repo placement:** core `packages/core/src/permissions/share-links.ts` (new), db repo `packages/db/src/repos/share-links.ts` (new), handler `apps/web/src/server/handlers/share/link/route.ts` (new), component `apps/web/src/components/ShareDialog.tsx` (new).
- **Dependencies:** PRM-003, PRM-011, PRM-020, PRM-102.
- **Acceptance:**
  - [ ] No `share_links` row is written by create, duplicate or import.
  - [ ] Disabling deletes the row and the old URL returns the same body as an unknown token.
  - [ ] Re-enabling mints a new token.
  - [ ] The dialog always states the current state in words.
- **Test plan:** unit (state transitions), handler (enable, disable, re-enable), UI (toggle states), manual script (copy link, disable, reload).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 8 (`[V]` Capacities private by default) and section 11 (`[V]` RemNote unshare kills all links) as ideas only.
- **Baseline:** `[ ]` no share link table; `packages/core/src/share-channels/engine.ts` has channel visibility but no per-page link.
- **Arabic and RTL:** The URL stays LTR and is selected whole on click; the state sentence is translated and wraps under the toggle in RTL.

### PRM-011 Link role and expiry

- **Parent / sub-features:** children PRM-011.1 (link role), PRM-011.2 (expiry choices), PRM-011.3 (expired response)
- **What it does:** A link carries one role, `viewer` or `commenter`, and an optional expiry of 1 day, 7 days, 30 days or never.
- **Rules and edge cases:**
  - 1. The link role can never be `editor` or above; a request for it returns 422 with `link_role_not_allowed`.
  - 2. The role select shows `Can view` and `Can comment (requires sign in)` only.
  - 3. Expiry is stored as an absolute timestamp computed on the server from the choice, never from a client clock.
  - 4. An expired link returns the same status and body as a revoked link, so expiry does not leak that the page ever existed.
  - 5. Changing the link role keeps the same token; the change takes effect on the next request.
  - 6. The dialog shows the remaining time in words (`expires in 6 days`) and the exact date on hover.
- **Data:** `share_links.role text not null check (role in ('viewer','commenter'))`, `share_links.expires_at text`, migration `045`.
- **API and events:** `PATCH /api/pages/:id/share-link` with `{ role, expiresIn }`. Events `share_link.role_changed`, `share_link.expiry_changed`.
- **UI:** Share dialog, link section: role select, expiry select, remaining-time line. Error state for an expired link on the reader page: `This link is no longer active`.
- **Repo placement:** core `packages/core/src/permissions/share-links.ts`, handler `apps/web/src/server/handlers/share/link/route.ts`, page `apps/web/app/s/[token]/page.tsx` (new).
- **Dependencies:** PRM-010, PRM-021, PRM-101.
- **Acceptance:**
  - [ ] Editor or higher is refused as a link role.
  - [ ] Expiry is computed on the server.
  - [ ] Expired and revoked links return identical responses.
  - [ ] A role change keeps the token.
- **Test plan:** unit (expiry computation, role validation), handler (422 case, expired case), UI (remaining-time wording), manual script (set 1 day, move the clock forward in a test fixture).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 4 (`[V]` Coda share levels) as an idea for the role split.
- **Baseline:** `[ ]` no share link table.
- **Arabic and RTL:** Remaining-time wording follows the Arabic plural rules (`يوم`, `يومان`, `أيام`) through the i18n catalog, and dates use the Hijri or Gregorian calendar per the user's setting in 13.

### PRM-012 Invitations by email or handle

- **Parent / sub-features:** children PRM-012.1 (invite by email), PRM-012.2 (invite by handle), PRM-012.3 (invite payload)
- **What it does:** An admin or a principal with `member.manage` invites a person by email address or by the handle of an existing principal. The invite names the inviter, the target page or workspace, and the role before it is accepted.
- **Rules and edge cases:**
  - 1. An email invite to an address with no account creates a `pending` principal bound to that address (PRM-023).
  - 2. A handle invite to an unknown handle returns 404 with `handle_not_found` and does not create a principal.
  - 3. The invite record stores the inviter, the target, the role, the token hash and an expiry.
  - 4. A second invite to the same address and target updates the pending row instead of creating a duplicate, and keeps the original expiry.
  - 5. An invite to a person who is already an active member returns 409 with `already_member` and the current role.
  - 6. An invite never carries content; it carries ids and the role, so a later role change is not frozen into the email.
- **Data:** `workspace_invites(id, workspace_id, target_page_id, email, principal_id, role, invited_by, token_hash, created_at, expires_at, accepted_at, revoked_at)`, migration `049`.
- **API and events:** `POST /api/workspace/invites` with `{ email | handle, role, pageId }`, `GET /api/workspace/invites` (pending list). Events `invite.sent`, `invite.resent`, `invite.accepted`.
- **UI:** Share dialog, `Invite` tab: a single field that accepts an email or a handle, a role select limited by PRM-107, and a list of pending invites below.
- **Repo placement:** core `packages/core/src/permissions/invites.ts` (new), db repo `packages/db/src/repos/invites.ts` (new), handler `apps/web/src/server/handlers/workspace/invites/route.ts` (new), component `apps/web/src/components/InviteForm.tsx` (new).
- **Dependencies:** PRM-011, PRM-017, PRM-022, PRM-106, PRM-107.
- **Acceptance:**
  - [ ] Unknown handle returns 404 and creates nothing.
  - [ ] Duplicate invite updates the pending row.
  - [ ] Inviting an active member returns 409 with the current role.
  - [ ] The invite stores ids and the role, never page content.
- **Test plan:** unit (invite normalization), handler (404, 409, duplicate), UI (single field with two modes), manual script (invite by email then by handle).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 6 (`[V]` guest first invitation by email) as an idea.
- **Baseline:** `[ ]` no invite table.
- **Arabic and RTL:** The field accepts Arabic display names only in the handle mode when the handle is Arabic; the placeholder text is translated and the field direction follows the typed content with `unicode-bidi: plaintext`.

### PRM-013 Link sharing and publishing are different features

- **Parent / sub-features:** children PRM-013.1 (publish), PRM-013.2 (audience wording), PRM-013.3 (unpublish)
- **What it does:** Publishing puts a page on the open web under a workspace slug. Link sharing exposes one page to holders of a secret URL. The two are separate switches with separate confirmations, and the UI never calls a link `public`.
- **Rules and edge cases:**
  - 1. Publishing requires an explicit second confirmation whose text names the audience as `anyone on the internet, including search engines`.
  - 2. A published page gets a readable URL under the workspace slug; a link share keeps an opaque token.
  - 3. Publishing is available only when the workspace has a slug and the principal holds `publish.manage`.
  - 4. Unpublishing removes the public route within one request and leaves any link share untouched.
  - 5. Search engine indexing is opt-in per page through a `noindex` flag that defaults to on for a page published from a learning context.
  - 6. The word `public` appears only in the publishing flow; a link share is described as `anyone with the link`.
- **Data:** `published_pages(page_id, slug, published_by, published_at, noindex boolean)`, migration `050`.
- **API and events:** `POST /api/pages/:id/publish`, `DELETE /api/pages/:id/publish`. Events `page.published`, `page.unpublished`.
- **UI:** Share dialog bottom section `Publish to the web` with the second confirmation checkbox, the readable URL and the `noindex` switch. Published pages show a banner with `Unpublish`.
- **Repo placement:** core `packages/core/src/permissions/publish.ts` (new), handler `apps/web/src/server/handlers/pages/publish/route.ts` (new), page `apps/web/app/p/[slug]/page.tsx` (new).
- **Dependencies:** PRM-010, PRM-020, PRM-021, 14.2.
- **Acceptance:**
  - [ ] Publishing requires the second confirmation.
  - [ ] Unpublishing takes effect on the next request.
  - [ ] The word `public` never appears on a link share.
  - [ ] `noindex` defaults to on.
- **Test plan:** unit (audience wording constant), handler (publish, unpublish, missing slug), UI (confirmation flow), manual script (publish, search for the URL, unpublish).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 4 (`[V]` Coda public links with a page target) as an idea.
- **Baseline:** `[ ]` no published page table.
- **Arabic and RTL:** The published URL slug may be Arabic; the reader page sets `dir` from the content language and the slug stays percent-encoded and LTR.

### PRM-014 Sub-pages inherit the parent share

- **Parent / sub-features:** children PRM-014.1 (inheritance on), PRM-014.2 (inherited count), PRM-014.3 (indicator)
- **What it does:** A page under a shared parent is reachable by the parent's audience by default, and the page shows that inheritance in the share dialog with the number of children it covers.
- **Rules and edge cases:**
  - 1. Inheritance is on unless the page sets its own grant (PRM-004) or a deny (PRM-006).
  - 2. The share dialog shows `Inherited from <parent title>, 12 sub-pages`.
  - 3. A page whose parent is not shared and which has no grant of its own is private, even if a grandparent is shared through a different branch.
  - 4. The inherited count is computed at open time, not cached across sessions.
  - 5. Moving a page under a shared parent warns before the move (PRM-015).
  - 6. Inheritance never applies to a page in another workspace, even with the same id.
- **Data:** no new table; resolution reads the ancestor chain in `pages.parent_id`.
- **API and events:** `GET /api/pages/:id/access` returns `inheritedFrom` and `inheritedCount`.
- **UI:** Share dialog header line with the parent title as a link, and a `View inherited pages` expander listing titles the actor can read.
- **Repo placement:** core `packages/core/src/permissions/effective-role.ts`, handler `apps/web/src/server/handlers/pages/access/route.ts` (new), component `apps/web/src/components/ShareDialog.tsx`.
- **Dependencies:** PRM-004, PRM-006, PRM-015, PRM-029.
- **Acceptance:**
  - [ ] Inheritance covers descendants by default.
  - [ ] The count is computed at open time.
  - [ ] A different branch with a shared grandparent does not leak access.
  - [ ] Inheritance never crosses workspaces.
- **Test plan:** unit (ancestor chain), handler (inherited count), UI (expander), manual script (share a parent, open a child as a guest).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 4 (`[V]` Coda docs inherit folder sharing) and section 8 (`[V]` Capacities propagation rules) as ideas.
- **Baseline:** `[ ]` no share model; `pages.parent_id` exists in `packages/db/src/schema.ts`.
- **Arabic and RTL:** The inherited line is translated with a plural-aware count; the parent title keeps its own direction inside the sentence.

### PRM-015 Moving a page changes who can read it

- **Parent / sub-features:** children PRM-015.1 (move in), PRM-015.2 (move out), PRM-015.3 (undo)
- **What it does:** Moving a page under a shared parent warns that the page becomes visible to that audience. Moving it out drops inherited access in the same request.
- **Rules and edge cases:**
  - 1. The move dialog names the parent's audience (`12 people and anyone with the link`) before the move is confirmed.
  - 2. A move that widens access requires a confirmation; a move that narrows access does not.
  - 3. Moving a page out of a shared parent removes inherited access immediately, even if the move is later undone.
  - 4. Undo restores the previous parent and the previous inherited access, because inheritance is computed, not copied.
  - 5. A move that would place a page under a parent in another workspace is refused with `cross_workspace_move`.
  - 6. A move writes one audit event with the old and new parent ids.
- **Data:** no new table; `pages.parent_id`, `pages.moved_at`.
- **API and events:** `PATCH /api/pages/:id/move` with `{ parentId, confirmWiden: boolean }`. Event `page.moved`.
- **UI:** Move dialog with the audience sentence, a `Move` button disabled until the confirmation is ticked when access widens, and an undo toast for 10 seconds.
- **Repo placement:** core `packages/core/src/permissions/move.ts` (new), handler `apps/web/src/server/handlers/pages/move/route.ts` (new), component `apps/web/src/components/MovePageDialog.tsx` (new).
- **Dependencies:** PRM-014, PRM-040, PRM-006.
- **Acceptance:**
  - [ ] A widening move requires confirmation.
  - [ ] A narrowing move does not.
  - [ ] Moving out drops access immediately.
  - [ ] Undo restores computed access.
  - [ ] Cross-workspace moves are refused.
- **Test plan:** unit (audience computation for a target parent), handler (confirm flag required), UI (disabled button), manual script (move in, open as guest, move out, reload).
- **Sources:** our design.
- **Baseline:** `[ ]` no move guard; `pages.parent_id` exists.
- **Arabic and RTL:** The audience sentence is translated with plural rules; the confirmation checkbox label sits at the leading edge in RTL.

### PRM-016 Databases and decks share as a unit

- **Parent / sub-features:** children PRM-016.1 (database unit), PRM-016.2 (deck unit), PRM-016.3 (course unit)
- **What it does:** A database, a deck and a course each share as one object with one grant. Rows, cards and lessons inherit the object's grant and cannot carry their own in release 1.
- **Rules and edge cases:**
  - 1. A grant on a database applies to every row page under it.
  - 2. A row page cannot set a narrower grant; the share dialog on a row page points to the database.
  - 3. A deck shares with its cards; a card cannot be shared alone.
  - 4. A course shares with its lessons and its deck links; a lesson cannot be shared alone.
  - 5. Moving a row page out of a database makes it a page with no inherited grant.
  - 6. Sharing a deck that references cards in another deck shares only the cards the deck owns; referenced cards stay private and render as a locked reference for the viewer.
- **Data:** `page_grants` rows may name a database, deck or course id through `object_type text not null default 'page' check (object_type in ('page','database','deck','course'))`, migration `051`.
- **API and events:** the share routes in PRM-010 accept `objectType`. Event `share.unit_changed` when a unit grant changes.
- **UI:** Share dialog on a row page shows `This row is shared with its database` and a button to open the database's share dialog.
- **Repo placement:** core `packages/core/src/permissions/units.ts` (new), db repo `packages/db/src/repos/page-grants.ts` (new), component `apps/web/src/components/ShareDialog.tsx`.
- **Dependencies:** PRM-004, PRM-014, PRM-033.
- **Acceptance:**
  - [ ] Row pages cannot carry their own grant.
  - [ ] Deck and course children inherit.
  - [ ] Referenced cards outside the deck stay private.
  - [ ] Moving a row page out removes inherited access.
- **Test plan:** unit (unit resolution), handler (grant on a row page returns 422), UI (redirect line), manual script (share a deck with a referenced card).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 6 (`[V]` AppFlowy row pages inherit parent-database permissions) as an idea.
- **Baseline:** `[ ]` no grant model.
- **Arabic and RTL:** The unit line is translated; card and lesson titles keep their own direction inside it.

### PRM-017 Revocation and re-mint

- **Parent / sub-features:** children PRM-017.1 (revoke), PRM-017.2 (re-mint), PRM-017.3 (stale token response)
- **What it does:** Turning a link off, or minting a new link for the same page, kills the previous token permanently. There is no way to reactivate an old URL.
- **Rules and edge cases:**
  - 1. Revocation sets `revoked_at` and keeps the row for audit; the token hash is never reused.
  - 2. A revoked token returns 404 with the same body as an unknown token.
  - 3. Re-minting writes a new row with a new token and leaves the revoked row in place.
  - 4. A page can have at most one active link row; a partial unique index enforces it.
  - 5. Revoking a link does not remove grants given to people who accepted an invite through it.
  - 6. The dialog warns that people who already opened the page may have copied it, and that revocation does not unshare a copy.
- **Data:** partial unique index `share_links(page_id) where revoked_at is null`, migration `045`.
- **API and events:** `POST /api/pages/:id/share-link/rotate`. Events `share_link.revoked`, `share_link.minted`.
- **UI:** Share dialog: `Reset link` action with a warning dialog that lists what revocation does not do.
- **Repo placement:** core `packages/core/src/permissions/share-links.ts`, handler `apps/web/src/server/handlers/share/link/route.ts`, test `packages/core/tests/permissions-share-links.test.ts` (new).
- **Dependencies:** PRM-010, PRM-011, PRM-040.
- **Acceptance:**
  - [ ] A revoked token is dead permanently.
  - [ ] Re-minting leaves the revoked row for audit.
  - [ ] At most one active link per page.
  - [ ] Revocation does not remove accepted grants.
- **Test plan:** unit (token lifecycle), handler (rotate then old token 404), UI (warning copy), manual script (rotate, open the old URL).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 11 (`[V]` RemNote unshare kills links, re-sharing mints a new one) as an idea.
- **Baseline:** `[ ]` no share link table.
- **Arabic and RTL:** The warning dialog is translated and the old URL in it stays LTR and truncated with an ellipsis at the trailing edge.

### PRM-018 Link passphrase

- **Parent / sub-features:** children PRM-018.1 (set passphrase), PRM-018.2 (verify), PRM-018.3 (forgot)
- **What it does:** A link can carry an optional passphrase that a visitor must enter once per browser before the page renders. This is a convenience gate, not encryption, and the dialog says so.
- **Rules and edge cases:**
  - 1. The passphrase is hashed with the same KDF profile as the app lock (ENC-040) and never stored in clear.
  - 2. A wrong passphrase returns the same body as a missing one and does not reveal the page title.
  - 3. Five wrong attempts per token per hour move the token to a 15 minute cool-down.
  - 4. A correct passphrase sets an httpOnly cookie scoped to the token path with a 24 hour lifetime.
  - 5. The passphrase can be changed without rotating the token; existing cookies stay valid until they expire.
  - 6. The dialog states `This slows casual visitors. It does not encrypt the page.`
- **Data:** `share_links.pass_hash text`, `share_links.pass_salt text`, `share_links.pass_iterations int`, migration `052`.
- **API and events:** `POST /api/share/:token/unlock` with `{ passphrase }`. Event `share_link.unlock_failed` sampled once per hour per token.
- **UI:** Reader page gate with one password field, a submit button and an error line that reads `That did not match`.
- **Repo placement:** core `packages/core/src/permissions/share-links.ts`, handler `apps/web/src/server/handlers/share/unlock/route.ts` (new), page `apps/web/app/s/[token]/page.tsx`.
- **Dependencies:** PRM-011, PRM-021, ENC-040.
- **Acceptance:**
  - [ ] The passphrase is stored hashed with per-record salt and iteration count.
  - [ ] Wrong and missing bodies are identical.
  - [ ] Cool-down after five failures.
  - [ ] The dialog states the gate is not encryption.
- **Test plan:** unit (hash verify, cool-down), handler (unlock, wrong, locked), UI (gate), manual script (unlock in two browsers).
- **Sources:** our design; the KDF profile comes from `packages/core/src/focus-lock/pin.ts` (600,000 PBKDF2 iterations) reused, not re-invented.
- **Baseline:** `[ ]` no share link table.
- **Arabic and RTL:** The gate is centered in both directions, the error line is translated, and the field uses `dir="ltr"` only when the passphrase contains no Arabic letters.

### PRM-019 Link access log

- **Parent / sub-features:** children PRM-019.1 (counts), PRM-019.2 (last used), PRM-019.3 (no visitor identity)
- **What it does:** The share dialog shows how many times a link was opened and when it was last used, without storing who opened it.
- **Rules and edge cases:**
  - 1. `use_count` increments on a successful page render, not on a 404 or a gate failure.
  - 2. The log stores no IP, no user agent and no cookie id for anonymous visitors.
  - 3. A signed-in visitor's view is recorded in the audit log as a page read only when the workspace enables read auditing (PRM-085).
  - 4. Counts are aggregated per day for display and kept for 90 days.
  - 5. The dialog shows `opened 42 times, last on 12 Nov`.
- **Data:** `share_link_uses(share_link_id, day, count)`, migration `053`.
- **API and events:** `GET /api/pages/:id/share-link/stats`. No event per view.
- **UI:** Share dialog line under the link with the count and last date; a tooltip explains that visitor identity is not recorded.
- **Repo placement:** core `packages/core/src/permissions/share-links.ts`, db repo `packages/db/src/repos/share-links.ts`, component `apps/web/src/components/ShareDialog.tsx`.
- **Dependencies:** PRM-010, PRM-040.
- **Acceptance:**
  - [ ] Failed renders do not increment the count.
  - [ ] No visitor identity is stored.
  - [ ] Daily aggregates expire after 90 days.
  - [ ] The tooltip states identity is not recorded.
- **Test plan:** unit (increment conditions), handler (stats read), UI (tooltip), manual script (open a link three times).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 2 (`[V]` audit search by share event) as an idea, without adopting the vendor retention number.
- **Baseline:** `[ ]` no share link table.
- **Arabic and RTL:** Dates and counts use locale digits and the Arabic date format from 13; the sentence template is translated, not assembled from English fragments.

### PRM-020 Audience wording

- **Parent / sub-features:** children PRM-020.1 (link wording), PRM-020.2 (workspace wording), PRM-020.3 (invite wording)
- **What it does:** Every share surface states the audience in one sentence built from a fixed catalog, so the same state always reads the same way and no screen claims more privacy than the grant provides.
- **Rules and edge cases:**
  - 1. The catalog has one string per audience: `only you`, `people you invite`, `anyone with the link`, `everyone in <workspace>`, `anyone on the internet`.
  - 2. A page with two audiences shows both, joined by `and`, never a merged phrase.
  - 3. The word `private` is used only for `only you`.
  - 4. A guest reading a page sees `shared with you` and never the workspace audience.
  - 5. The catalog is a typed constant, and a unit test asserts every audience enum value has a string in both `en` and `ar`.
- **Data:** no table; `AUDIENCE_COPY` in core, keys in the i18n catalog.
- **API and events:** none; the client reads the effective grants from PRM-005 and maps them to audience keys.
- **UI:** Share dialog header line; reader page header strip; members page header.
- **Repo placement:** core `packages/core/src/permissions/audience-copy.ts` (new), i18n catalogs in `apps/web/src/i18n/` (new), test `packages/core/tests/permissions-audience-copy.test.ts` (new).
- **Dependencies:** PRM-003, PRM-010, 13.
- **Acceptance:**
  - [ ] One string per audience in English and Arabic.
  - [ ] Two audiences are joined, never merged.
  - [ ] `private` appears only for `only you`.
  - [ ] Guests never see the workspace audience.
- **Test plan:** unit (catalog completeness), UI snapshot per audience combination, manual script (each audience state in both languages).
- **Sources:** our design.
- **Baseline:** `[ ]` no audience copy; the app has no share dialog.
- **Arabic and RTL:** The catalog is authored in Arabic, not translated word for word, so `anyone with the link` reads `أي شخص لديه الرابط` and the joined form uses the Arabic conjunction attached to the second noun.

### PRM-021 Invite acceptance states

- **Parent / sub-features:** children PRM-021.1 (accept), PRM-021.2 (expired), PRM-021.3 (revoked), PRM-021.4 (already accepted)
- **What it does:** Opening an invite link always resolves to one of four states with a distinct screen: acceptable, expired, revoked, already accepted. None of them reveals page content before acceptance.
- **Rules and edge cases:**
  - 1. Accepting binds the invite to the signed-in principal; if the signed-in email differs from the invite email, the screen offers `Switch account`.
  - 2. An expired invite shows the inviter's display name and a `Ask for a new invite` action, with no page preview.
  - 3. A revoked invite shows the same layout as expired with different words.
  - 4. An already accepted invite opens the page directly.
  - 5. Accepting twice from two browsers is idempotent; the second accept returns the same grant.
  - 6. An invite token is single use for acceptance but keeps the grant after acceptance.
- **Data:** `workspace_invites.accepted_at`, `workspace_invites.accepted_by`, `accepted_by_actor_id`, `accepted_member_id`, `accepted_by_source`. `accepted_by` is the address the invite was issued to, written by the server, never a client string; `accepted_by_actor_id`, `accepted_member_id` and `accepted_by_source` (`verified`, `backfilled` or `unresolved`) record who accepted and how that was established.
- **API and events:** `POST /api/invites/:token/accept`, `GET /api/invites/:token` (state only). Events `invite.accepted`, `invite.expired_viewed`.
- **UI:** Invite page `apps/web/app/invite/[token]/page.tsx` (new) with four states; each state is a card with one primary action.
- **Repo placement:** handler `apps/web/src/server/handlers/invites/route.ts` (new), page `apps/web/app/invite/[token]/page.tsx` (new), core `packages/core/src/permissions/invites.ts`.
- **Dependencies:** PRM-012, PRM-023, PRM-102.
- **Acceptance:**
  - [ ] Four states render distinctly.
  - [ ] No content is shown before acceptance.
  - [ ] Accepting is idempotent.
  - [ ] A mismatched email offers account switching.
- **Test plan:** unit (state resolution), handler (accept twice), UI (four screens), manual script (invite an unregistered address, accept after sign-up).
- **Sources:** our design.
- **Baseline:** `[ ]` no invite table.
- **Arabic and RTL:** Each state card is translated; the inviter's name keeps its script and direction inside the Arabic sentence.

### PRM-022 Pending invite list and revoke

- **Parent / sub-features:** children PRM-022.1 (list), PRM-022.2 (revoke), PRM-022.3 (resend)
- **What it does:** Admins see every pending invite with its target, role, inviter, sent date and expiry, and can revoke or resend any of them.
- **Rules and edge cases:**
  - 1. The list is ordered by expiry, soonest first, and shows expired rows in a separate collapsed group.
  - 2. Revoking deletes the token hash and marks the row revoked; the invite link then shows the revoked state.
  - 3. Resend keeps the same token and resets the sent date, limited to once per hour per invite.
  - 4. The list never shows the invite token, only the target address or handle.
  - 5. An admin cannot revoke their own invite because an admin is already a member.
  - 6. Rows for principals that became members through another path show `Joined`.
- **Data:** `workspace_invites.revoked_at`, `workspace_invites.last_sent_at`.
- **API and events:** `DELETE /api/workspace/invites/:id`, `POST /api/workspace/invites/:id/resend`. Events `invite.revoked`, `invite.resent`.
- **UI:** Members page tab `Pending invites` with a table and a row menu.
- **Repo placement:** handler `apps/web/src/server/handlers/workspace/invites/route.ts`, page `apps/web/app/settings/members/page.tsx`, component `apps/web/src/components/PendingInvites.tsx` (new).
- **Dependencies:** PRM-012, PRM-021, PRM-106.
- **Acceptance:**
  - [ ] Expired rows are grouped separately.
  - [ ] Revoking kills the link.
  - [ ] Resend is limited to once per hour.
  - [ ] Tokens never appear in the list.
- **Test plan:** unit (ordering, resend throttle), handler (revoke then open link), UI (groups, row menu), manual script (resend twice).
- **Sources:** our design.
- **Baseline:** `[ ]` no invite table.
- **Arabic and RTL:** The table mirrors, dates follow the locale calendar, and the address column stays LTR with an ellipsis at the trailing edge.

### PRM-023 Invite to an address with no account

- **Parent / sub-features:** children PRM-023.1 (pending principal), PRM-023.2 (binding at sign-up), PRM-023.3 (address change)
- **What it does:** An invite to an email with no account creates a `pending` principal. When a person signs up with that address, the pending principal binds to the new account and the invite becomes acceptable.
- **Rules and edge cases:**
  - 1. The pending principal has no session, no handle and no access.
  - 2. Binding happens on the first verified sign-in with the same normalized address, in one transaction.
  - 3. If the person signs up with a different address, the invite stays pending and the accept screen offers `Switch account`.
  - 4. A pending principal that is never bound expires with its invite and is cleaned up after 90 days.
  - 5. Binding never merges two principals; it attaches the invite to the new principal and deletes the placeholder.
  - 6. An invite to an address that belongs to a deleted account creates a fresh pending principal.
- **Data:** `principals.state = 'pending'`, `workspace_invites.principal_id`, migration `049`.
- **API and events:** handled inside sign-up and sign-in. Event `principal.bound`.
- **UI:** After sign-up, a `You have 2 invitations` card on the workspace chooser.
- **Repo placement:** core `packages/core/src/permissions/principals.ts`, handler `apps/web/src/server/handlers/auth/signup/route.ts` (new or extended), page `apps/web/app/workspaces/page.tsx` (new).
- **Dependencies:** PRM-012, PRM-021, PRM-101.
- **Acceptance:**
  - [ ] A pending principal has no access.
  - [ ] Binding is transactional and happens once.
  - [ ] A different sign-up address leaves the invite pending.
  - [ ] Unbound placeholders expire after 90 days.
- **Test plan:** unit (binding rules), handler (sign-up with an invited address), UI (invitations card), manual script (invite, sign up, accept).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 6 (`[V]` guest first invitation by email) as an idea.
- **Baseline:** `[ ]` no invite or principal table.
- **Arabic and RTL:** The invitations card is translated and lists workspace names in their own language, each name wrapped in a bidi isolate.

### PRM-024 Invite expiry and resend limits

- **Parent / sub-features:** children PRM-024.1 (expiry), PRM-024.2 (resend throttle), PRM-024.3 (expiry warning)
- **What it does:** An invite expires after 7 days by default and can be extended once by resending. A second resend needs a fresh invite.
- **Rules and edge cases:**
  - 1. Expiry is 7 days from the first send, not from the last resend.
  - 2. Resend is allowed once per hour and at most twice per invite.
  - 3. The list warns 24 hours before expiry with a `Extend` action that pushes expiry by 7 days once.
  - 4. An expired invite cannot be extended; it must be revoked and reissued.
  - 5. Expiry never deletes the audit trail of the send.
- **Data:** `workspace_invites.expires_at`, `workspace_invites.resend_count int not null default 0`.
- **API and events:** `POST /api/workspace/invites/:id/extend`. Events `invite.extended`, `invite.expired`.
- **UI:** Pending list row shows `expires in 2 days` with the extend action when it applies.
- **Repo placement:** core `packages/core/src/permissions/invites.ts`, handler `apps/web/src/server/handlers/workspace/invites/route.ts`.
- **Dependencies:** PRM-012, PRM-022.
- **Acceptance:**
  - [ ] Expiry counts from the first send.
  - [ ] Resend is throttled and capped.
  - [ ] Extend works once.
  - [ ] Expired invites cannot be extended.
- **Test plan:** unit (expiry math, counters), handler (extend twice), UI (warning row), manual script (let a fixture expire).
- **Sources:** our design.
- **Baseline:** `[ ]` no invite table.
- **Arabic and RTL:** `expires in 2 days` uses the Arabic dual and plural forms from the i18n catalog.

### PRM-025 Rate limits on invites and link creation

- **Parent / sub-features:** children PRM-025.1 (invite limit), PRM-025.2 (link limit), PRM-025.3 (failure body)
- **What it does:** Invites and link mints are rate limited per principal and per workspace so a compromised editor cannot mail-bomb addresses or mint thousands of tokens.
- **Rules and edge cases:**
  - 1. Proposed limits (`proposal`): 20 invites per principal per hour, 200 per workspace per day, 10 link mints per page per hour.
  - 2. The limit counts attempts, not successes, so retries cannot be used to probe addresses.
  - 3. Over-limit returns 429 with `retryAfterSeconds` and no detail about which address tripped the limit.
  - 4. The counters live in the database, not in memory, so a restart does not reset them.
  - 5. An owner can raise the workspace daily limit up to 10 times the default from settings.
  - 6. Every 429 writes one audit event per hour per principal, not one per request.
- **Data:** `rate_counters(key, window_start, count)` in migration `054`.
- **API and events:** enforced in the invite and link handlers. Event `rate_limit.hit`.
- **UI:** The invite form shows `Too many invites, try again in 12 minutes` with the retry time.
- **Repo placement:** core `packages/core/src/permissions/rate-limit.ts` (new), db repo `packages/db/src/repos/rate-counters.ts` (new), handlers in `apps/web/src/server/handlers/workspace/invites/route.ts`.
- **Dependencies:** PRM-012, PRM-017, PRM-073.
- **Acceptance:**
  - [ ] Attempts are counted, not successes.
  - [ ] Over-limit returns 429 with a retry time.
  - [ ] Counters survive a restart.
  - [ ] Audit noise is capped.
- **Test plan:** unit (window math), handler (429 after N attempts), UI (retry copy), manual script (script 25 invites).
- **Sources:** our design; `packages/core/src/leagues/authority.ts` already uses a fixed window counter (`RATE_LIMIT = 60` per `RATE_WINDOW_MS`), which is the pattern reused here.
- **Baseline:** `[~]` a rate limiter exists in `packages/core/src/leagues/authority.ts` for league mutations only.
- **Arabic and RTL:** The retry sentence uses locale digits and the Arabic time unit that matches the number.

### PRM-026 Sharing a page that is in the trash

- **Parent / sub-features:** children PRM-026.1 (trash state), PRM-026.2 (restore), PRM-026.3 (audience notice)
- **What it does:** A page in the trash keeps its grants but serves nothing. Restoring it brings back exactly the audience it had, and the restore dialog says who that is.
- **Rules and edge cases:**
  - 1. A trashed page returns 404 for every principal except the one who can restore it.
  - 2. Grants and link rows are kept, marked inactive by the page's trash state, not deleted.
  - 3. Restore reactivates them in the same request and shows the audience sentence before the restore is confirmed.
  - 4. Permanently deleting a trashed page deletes its grants and revokes its links.
  - 5. A trashed page never appears in search, in an inherited count, or in a member's `Shared with you` list.
- **Data:** `pages.deleted_at`, `share_links.revoked_at` untouched by trashing.
- **API and events:** `POST /api/pages/:id/restore`. Events `page.trashed`, `page.restored`, `page.purged`.
- **UI:** Trash view with a restore action and a preview line `was shared with 12 people and anyone with the link`.
- **Repo placement:** core `packages/core/src/permissions/trash-access.ts` (new), handler `apps/web/src/server/handlers/pages/trash/route.ts` (new), page `apps/web/app/trash/page.tsx` (new).
- **Dependencies:** PRM-014, PRM-017, 12 (history and trash).
- **Acceptance:**
  - [ ] A trashed page serves 404 to everyone but the restorer.
  - [ ] Restore brings back the same audience.
  - [ ] Purge deletes grants and revokes links.
  - [ ] Trashed pages never appear in search or inherited counts.
- **Test plan:** unit (visibility by trash state), handler (trash, read, restore, purge), UI (preview line), manual script (trash a shared page, open the link).
- **Sources:** our design.
- **Baseline:** `[ ]` no trash state on pages in `packages/db/src/schema.ts` (see 12 for the trash plan).
- **Arabic and RTL:** The preview line is translated with plural-aware counts and the link phrase stays a noun phrase, not a verb phrase.

### PRM-027 Bulk share for a page tree

- **Parent / sub-features:** children PRM-027.1 (select tree), PRM-027.2 (bulk grant), PRM-027.3 (summary)
- **What it does:** An admin can grant one role on a whole page tree in one action, and the dialog summarizes how many pages and rows change before it is applied.
- **Rules and edge cases:**
  - 1. The selection is a page and its descendants, capped at 500 pages per action (`proposal`).
  - 2. The summary counts pages, row pages and decks separately.
  - 3. A page with an explicit deny is listed and skipped, never silently overridden.
  - 4. The action writes one grant row on the tree root and one audit event with the counts.
  - 5. Over the cap the dialog asks to narrow the selection instead of splitting silently.
  - 6. Bulk share never changes the workspace role of any principal.
- **Data:** `page_grants` row with `scope = 'tree'`, migration `041`.
- **API and events:** `POST /api/pages/:id/access/bulk` with `{ principalId, role, effect }`. Event `page.tree_shared`.
- **UI:** Share dialog action `Share this page and its sub-pages` opening a summary sheet.
- **Repo placement:** core `packages/core/src/permissions/bulk.ts` (new), handler `apps/web/src/server/handlers/pages/access/route.ts`, component `apps/web/src/components/ShareDialog.tsx`.
- **Dependencies:** PRM-004, PRM-006, PRM-014.
- **Acceptance:**
  - [ ] The 500 page cap is enforced.
  - [ ] Denied pages are listed and skipped.
  - [ ] One grant row and one audit event are written.
  - [ ] Workspace roles never change.
- **Test plan:** unit (tree walk, cap), handler (bulk apply), UI (summary sheet), manual script (share a 200 page tree).
- **Sources:** our design.
- **Baseline:** `[ ]` no grant model.
- **Arabic and RTL:** The summary numbers use locale digits and the sheet lists page titles in their own direction.

### PRM-028 Share dialog permission source labels

- **Parent / sub-features:** children PRM-028.1 (source labels), PRM-028.2 (struck previous role), PRM-028.3 (deny visibility)
- **What it does:** Every row in the share dialog names where the effective permission comes from, so a user can tell an inherited grant from a direct one without opening the parent.
- **Rules and edge cases:**
  - 1. Sources are exactly three: `from workspace`, `from parent page`, `set on this page`.
  - 2. A row with a direct grant that lowers an inherited one shows the inherited role struck through next to the direct role.
  - 3. Deny rows are visible to admins only and carry a lock icon and the word `blocked`.
  - 4. The source label links to the scope that owns it.
  - 5. A principal with access from two sources shows the deciding one first, with the other in a tooltip.
  - 6. The labels are computed on the server and shipped with the access payload, never re-derived in the client.
- **Data:** none; `EffectiveRoleResult.source` from PRM-005.
- **API and events:** `GET /api/pages/:id/access` returns the rows with `source`, `role`, `inheritedRole`.
- **UI:** Share dialog list rows: principal, role select, source label, optional lock.
- **Repo placement:** core `packages/core/src/permissions/effective-role.ts`, component `apps/web/src/components/ShareDialog.tsx`, handler `apps/web/src/server/handlers/pages/access/route.ts`.
- **Dependencies:** PRM-004, PRM-005, PRM-006, PRM-107.
- **Acceptance:**
  - [ ] Three source labels only.
  - [ ] Lowered rows show the struck previous role.
  - [ ] Deny rows are admin-only.
  - [ ] Labels come from the server payload.
- **Test plan:** unit (source selection), handler (payload shape), UI (row rendering per source), manual script (grant at three scopes).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 1 (`[V]` Airtable `WORKSPACE` tag) as an idea for the label.
- **Baseline:** `[ ]` no share dialog.
- **Arabic and RTL:** The struck previous role keeps a bidi isolate so the Arabic sentence does not reorder around the role key.

### PRM-029 Seats and plan limits on sharing

- **Parent / sub-features:** parent PRM-004; children PRM-022 (pending invites), PRM-024 (expiry)
- **What it does:** A workspace has a number of seats, and an invite that would exceed them is refused at creation with a message that says which limit was hit.
- **Rules and edge cases:**
  - 1. Seats count accepted members plus pending invites, so a burst of invites cannot overfill a workspace.
  - 2. Guests do not consume a member seat, but a plan may cap guest count separately and the cap is checked the same way.
  - 3. A seat is freed when a member is removed, and when a pending invite is revoked or expires (PRM-024).
  - 4. A plan downgrade below the current member count keeps every existing member and blocks new invites until the count fits, rather than removing anyone.
  - 5. The limit is checked again at acceptance, because a seat may have been taken between invite and acceptance; the acceptance fails with `no_seat` and the person is told to ask an owner.
  - 6. A test asserts that a pending invite counts against the limit and that revoking it frees the seat.
- **Data:** `workspaces.seat_limit`, `workspaces.guest_limit`; no new table, counts derived from `memberships` and `invites`.
- **API and events:** `POST /api/workspaces/:id/invites` returns `seat_limit_reached`; audit `workspace.seat_limit_reached`.
- **UI:** The invite dialog shows seats used against the limit and the upgrade path when full.
- **Repo placement:** `packages/core/src/permissions/seats.ts` (new), `apps/web/src/server/handlers/workspaces/invites/route.ts` (verified area).
- **Dependencies:** PRM-004, PRM-022, PRM-024.
- **Acceptance:**
  - [ ] Pending invites count as seats.
  - [ ] Guests are counted separately.
  - [ ] Revoke and expiry free a seat.
  - [ ] A downgrade removes nobody.
  - [ ] Acceptance re-checks the limit.
  - [ ] The revoke test exists.
- **Test plan:** unit tests for the count function, handler test for the refusal code, UI test for the full state.
- **Sources:** our design; plan tiers are outside this repo, so the numbers are proposals.
- **Baseline:** `[ ]` no seat accounting exists in `packages/core/src/permissions/index.ts` (verified).
- **Arabic and RTL:** The seat count reads right to left as "3 من 5", with Western digits.
