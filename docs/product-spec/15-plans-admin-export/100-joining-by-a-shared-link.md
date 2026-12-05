# 15.100 Joining by a shared link

Header: repo read at branch head `5b8b28fa` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the join link: one URL an owner can paste anywhere that lets its holder join the workspace in a stated role. Email-bound invites are `14-invitations-and-joining.md`; domain auto-join is in the same file; this link is the third door and the least trusted.

Read in the tree before writing:

- `14-invitations-and-joining.md` for the invite token discipline this borrows

### JLN-001 A join link joins its holder in a fixed role, with a use limit, an expiry and a kill switch

- **Parent / sub-features:** ADX-002. Children JLN-001.1 (creation), JLN-001.2 (use).
- **What it does:** An owner creates a link that carries the workspace, a role and its limits; opening it while signed in joins the workspace in that role, and the owner can kill the link at any moment.
- **Rules and edge cases:**
  - 1. The link's role is chosen at creation from the roles an owner may grant, never owner, because a link that makes owners is a breach waiting for a forwarding.
  - 2. The link has an expiry and a maximum use count, both chosen at creation with stated defaults, and no link is open-ended, because a link with no limits lives in forwarded mail forever.
  - 3. Each use is recorded with the joining member, and the member list shows who joined by which link, so a leak is traceable to a door.
  - 4. Killing the link stops future joins and never removes members who already joined; removing people stays the member-management act (55's family).
  - 5. A join by link runs the same seat checks as an invite accept (ENT-004), and a full workspace refuses the join with the reason, never a silent failure.
  - 6. The link's token is hashed at rest and appears in no log, referrer or analytics event, per the invite token's discipline.
  - 7. A workspace with SSO required (29's family) still lets the link work, but the join completes only after the SSO sign-in, because the link is a door to the login, not past it.
  - 8. The link grants membership only: no content is visible on the landing page before joining beyond the workspace's name and icon, per the invite email's reveal rule.
  - 9. An owner sees all live links with their roles, uses and expiries in one list, because a door you cannot see is a door you cannot close.
  - 10. A member who joined by link is indistinguishable from an invited member afterwards, except the member list's join-source note.
- **Data:** `workspace_join_links(id, workspace_id, role, token_hash, created_by, expires_at, max_uses, use_count, revoked_at)` (`new`, migration placeholder 085).
- **API and events:** create, list, revoke and join routes (`new`); `member.joined` carries the join source for the audit trail (PRM-040).
- **UI:** a Join links section in the workspace's members settings; the landing page for the link.
- **Repo placement:** the link routes next to the invite routes (`new` module); the landing page in `apps/web` (`new`).
- **Dependencies:** ADX-002 for roles; ENT-004 for seats; 14's invite token discipline; 29 for SSO; 55 for removal; PRM-040.
- **Acceptance:**
  - [ ] A link has a fixed non-owner role, an expiry and a use cap, all visible in the list.
  - [ ] Killing a link blocks joins only; seat and SSO rules still bind.
  - [ ] Uses are recorded and attributable.
- **Test plan:** a join-flow test; a revoked-link test; a seat-full refusal test; an SSO-passthrough test.
- **Sources:** our design; the shared invite link is a standard workspace door (Slack and Notion patterns as general practice).
- **Baseline:** [ ] verify the invite accept flow's reusability for the link join before writing the routes.
- **Arabic and RTL:** the landing page is localized; the link itself is opaque and Latin.

### JLN-002 A join link that leaks is closed and its uses reviewed, without punishing the joiners

- **Parent / sub-features:** JLN-001.
- **What it does:** When an owner suspects a link spread beyond its intent, the review path lists everyone who joined through it so the owner can close the link and act per person.
- **Rules and edge cases:**
  - 1. The review screen lists the link's joiners with their join dates, because the decision is per person and the list is the evidence.
  - 2. Closing the link is one action from the same screen; removing joiners stays a separate per-member act with its own rules (55's family), because joining through an open door is not the joiner's fault.
  - 3. The audit entry for a closed link names the closer, the reason category and the join count, so a later review sees the whole event.
  - 4. A link whose uses cluster in a short window is not auto-killed; unusual use is surfaced in the links list, and the decision stays with the owner, because a classroom of thirty joining in a minute is legitimate.
- **Data:** none new; the review reads the join records.
- **API and events:** none new.
- **UI:** the review screen and the close action in the links list.
- **Repo placement:** the members settings screens (`new` partial).
- **Dependencies:** JLN-001; 55's family; PRM-040.
- **Acceptance:**
  - [ ] Closing a link is one action and never removes joiners by itself.
  - [ ] The review lists joiners per link with dates.
- **Test plan:** a close-without-removal test; a joiner-list test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the review screen localizes fully; join-source names are fixed English tokens with Arabic glosses.
