# 11.11 Guest lifecycle

A guest is a person who is in a workspace without being a member of it (PRM-007). These entries cover the states that person can be in and every transition between them.

### PRM-150 Guest states

- **Parent / sub-features:** children PRM-151 (scope), PRM-154 (downgrade), PRM-158 (offboarding)
- **What it does:** A guest is in exactly one of five states, and each state has a defined set of things the person can do.
- **Rules and edge cases:**
  - 1. States: `invited`, `active`, `restricted`, `suspended`, `removed`. The state is stored, not derived from grants.
  - 2. `invited` means the invite exists and the person has not accepted; the person can see the workspace name and nothing else.
  - 3. `active` means accepted and within the granted page scope.
  - 4. `restricted` means active but every grant has been narrowed to read only, which happens when the host workspace applies a policy that removes commenting or editing.
  - 5. `suspended` means the account is blocked by a workspace admin; the person sees a sentence and cannot open any item.
  - 6. `removed` is terminal for that workspace and a new invite creates a new row rather than reviving the old one, so the history stays readable.
- **Data:** `workspace_guests` (new): `id`, `workspace_id`, `person_id`, `state`, `invited_by`, `state_changed_at`, `state_reason`.
- **API and events:** `GET /api/workspaces/:id/guests`; state changes go through one handler `POST /api/workspaces/:id/guests/:guestId/state`; audit `guest.state_changed`.
- **UI:** The guest list shows the state as a chip and the reason on hover.
- **Repo placement:** `apps/web/src/app/(admin)/guests/` (new), `packages/core/src/guests/state.ts` (new).
- **Dependencies:** PRM-007, PRM-021, PRM-108.
- **Acceptance:**
  - [ ] The five states exist and are stored.
  - [ ] Each state has a defined visible surface.
  - [ ] Removed is terminal and a new invite creates a new row.
  - [ ] State changes go through one handler.
- **Test plan:** unit tests on the transition table, integration test for removed then re-invited, manual script (suspend a guest and try to open a page).
- **Sources:** our design; the principal model in `packages/core/src/permissions/index.ts` supplies the actor kinds reused here.
- **Baseline:** `[ ]` no guest table; guests are modeled only as a role value.
- **Arabic and RTL:** State chips are single Arabic words, and the reason is a separate sentence below the name.

### PRM-151 What a guest can reach

- **Parent / sub-features:** children PRM-151.1 (grant scope), PRM-151.2 (no browsing), PRM-151.3 (search)
- **What it does:** A guest reaches exactly the items granted to them, and nothing else in the workspace is discoverable, searchable or linkable.
- **Rules and edge cases:**
  - 1. A guest sees the granted items and their sub-pages; a sub-page inherits the grant (PRM-014).
  - 2. A guest never sees the workspace sidebar tree, only a flat list of granted items.
  - 3. Workspace search returns only granted items; a query that matches nothing granted returns an empty result, not a hint.
  - 4. A guest who opens a link to an ungranted item gets the same not-found response as a nonexistent item (PRM-085).
  - 5. A guest cannot see the member list, the guest list or the workspace settings.
  - 6. A guest cannot see the names of other guests on the same item.
- **Data:** reads `grants` and `workspace_guests`; no new table.
- **API and events:** the shared resolver refuses with `not_found` for ungranted items.
- **UI:** The guest home is a list of granted items with a single heading.
- **Repo placement:** `apps/web/src/app/(guest)/` (new), `packages/core/src/guests/scope.ts` (new).
- **Dependencies:** PRM-150, PRM-014, PRM-034, PRM-085.
- **Acceptance:**
  - [ ] Only granted items and sub-pages are reachable.
  - [ ] No sidebar tree.
  - [ ] Search is scoped.
  - [ ] Ungranted ids return not-found.
  - [ ] No member or guest names.
- **Test plan:** integration test per surface, manual script (open an ungranted link as a guest and compare with a random id).
- **Sources:** our design.
- **Baseline:** `[ ]` no guest surface.
- **Arabic and RTL:** The guest home heading is one Arabic sentence and the list is LTR-neutral, so item titles keep their own direction.

### PRM-152 A guest cannot pass access on

- **Parent / sub-features:** children PRM-152.1 (share), PRM-152.2 (invite), PRM-152.3 (export)
- **What it does:** A guest cannot share, invite, publish or export, regardless of the role value on the grant, because the guest principal has no grant-giving capability.
- **Rules and edge cases:**
  - 1. The share dialog is not shown to a guest at all, rather than shown and disabled.
  - 2. A crafted share request from a guest is refused with `forbidden`, and the refusal is audited as a denied attempt (PRM-047).
  - 3. A guest can copy text from a page they can read, which the product does not try to prevent and does not claim to.
  - 4. Export is refused for a guest even when the workspace export policy allows export for members.
  - 5. A guest mention of a person outside the workspace resolves to plain text with no notification sent.
  - 6. Moving a granted page into a shared parent does not grant the guest the parent, and the move is refused if it would widen the guest's reach.
- **Data:** no new table.
- **API and events:** capability table refuses `share.create`, `invite.create`, `export.item` for the guest principal.
- **UI:** No share button, no export menu entry.
- **Repo placement:** `packages/core/src/permissions/index.ts` (capability table), `apps/web/src/app/(guest)/`.
- **Dependencies:** PRM-150, PRM-003, PRM-115.
- **Acceptance:**
  - [ ] No share UI for a guest.
  - [ ] Crafted requests are refused and audited.
  - [ ] Export refused.
  - [ ] Mentions do not notify outsiders.
  - [ ] A widening move is refused.
- **Test plan:** unit test on the capability table, integration test with a crafted request, manual script (move a granted page under a shared parent).
- **Sources:** our design; `PERMISSION_IDS` in `packages/core/src/permissions/index.ts` is the list the capability table extends.
- **Baseline:** `[ ]` the capability table has no guest row today.
- **Arabic and RTL:** No copy is shown for the absent buttons; the denial sentence exists only in error paths.

### PRM-153 Guest to member keeps content

- **Parent / sub-features:** children PRM-153.1 (grants), PRM-153.2 (history), PRM-153.3 (announcement)
- **What it does:** Promoting a guest to member converts their guest grants into role-based access and keeps every comment, edit and mention they already made.
- **Rules and edge cases:**
  - 1. Promotion sets the state to `removed` on the guest row and creates a membership row in the same transaction, so no window exists where the person has neither.
  - 2. Their existing grants stay as explicit grants on top of the role, so their reach never shrinks during promotion.
  - 3. Authorship of past comments and edits is unchanged, and their name is shown as it was at the time.
  - 4. The person gets one notification saying they are now a member and what changed for them.
  - 5. A promotion is refused when the workspace is at its seat limit (PRM-106), with a sentence naming the limit.
  - 6. Promotion is audited with the previous state, the new role and the actor.
- **Data:** `memberships` (existing), `workspace_guests` (PRM-150), `grants`.
- **API and events:** `POST /api/workspaces/:id/guests/:guestId/promote`; audit `guest.promoted`.
- **UI:** A promote action on the guest row that opens a role picker.
- **Repo placement:** `apps/web/src/app/(admin)/guests/`, `packages/core/src/guests/promote.ts` (new).
- **Dependencies:** PRM-150, PRM-106, PRM-102.
- **Acceptance:**
  - [ ] Promotion is one transaction.
  - [ ] Grants survive as explicit grants.
  - [ ] Authorship is unchanged.
  - [ ] Seat limit is enforced.
  - [ ] The promotion is audited.
- **Test plan:** integration test on the transaction boundary, manual script (promote a guest with a comment history).
- **Sources:** our design.
- **Baseline:** `[ ]` no promotion path.
- **Arabic and RTL:** The notification names the new role with the same Arabic role word used everywhere else.

### PRM-154 Member to guest is refused

- **Parent / sub-features:** children PRM-154.1 (reason), PRM-154.2 (alternative), PRM-154.3 (audit)
- **What it does:** An admin cannot demote a member to guest; the supported path is to remove the member and then invite them as a guest, so the audit trail shows two deliberate acts.
- **Rules and edge cases:**
  - 1. The role picker on a member offers `admin`, `member`, `viewer` and `remove`, and does not offer `guest`.
  - 2. A crafted request that sets the role to guest is refused with `invalid_role` and a sentence naming the supported path.
  - 3. Removal reassigns content per PRM-103 before the invite is possible, so content ownership is never ambiguous.
  - 4. The two acts appear as separate audit events, `member.removed` and `guest.invited`, with the actor on both.
  - 5. A member who is also a guest in the same workspace keeps both rows, and the effective access is the union.
  - 6. The refused request is not audited as a security event, since it is a user interface mismatch rather than an attack.
- **Data:** no new table.
- **API and events:** `PATCH /api/workspaces/:id/members/:id` validates the role against the allowed set.
- **UI:** The picker omits guest and the remove flow links to the invite flow.
- **Repo placement:** `apps/web/src/app/(admin)/members/`, `packages/core/src/guests/promote.ts`.
- **Dependencies:** PRM-150, PRM-103, PRM-153.
- **Acceptance:**
  - [ ] Guest is not offered on a member.
  - [ ] Crafted demotion is refused with `invalid_role`.
  - [ ] Removal reassigns content first.
  - [ ] Two audit events, one per act.
- **Test plan:** unit test on role validation, manual script (try the crafted request with a token).
- **Sources:** our design.
- **Baseline:** `[ ]` no role validation against a set.
- **Arabic and RTL:** The refusal sentence names the two steps in order, which reads correctly in RTL as a numbered sequence.

### PRM-155 The same person in two workspaces

- **Parent / sub-features:** children PRM-155.1 (isolation), PRM-155.2 (conflict), PRM-155.3 (notification)
- **What it does:** A person who is a member of one workspace and a guest in another sees each workspace separately, and no policy or grant crosses between them.
- **Rules and edge cases:**
  - 1. Sessions are shared, but the active workspace is explicit and every request names it.
  - 2. A policy in the member workspace does not restrict the guest workspace, and the reverse also holds.
  - 3. A notification from one workspace names that workspace so the two cannot be confused.
  - 4. A guest item and a member item with the same title are shown with their workspace label in search results across workspaces.
  - 5. Leaving one workspace does not affect the other, and the state rows are independent.
  - 6. Deleting the account removes both rows and writes one audit event per workspace.
- **Data:** no new table.
- **API and events:** every route takes a workspace id and the resolver scopes to it.
- **UI:** A workspace switcher with the workspace name always visible in the header.
- **Repo placement:** `apps/web/src/app/(app)/`, `packages/core/src/policies/resolve.ts`.
- **Dependencies:** PRM-150, PRM-142, PRM-141.
- **Acceptance:**
  - [ ] Requests are workspace scoped.
  - [ ] Policies do not cross.
  - [ ] Notifications name the workspace.
  - [ ] Search labels the workspace.
  - [ ] Leaving one leaves the other.
- **Test plan:** integration test with two workspaces and one person, manual script (switch workspaces and check the header).
- **Sources:** our design.
- **Baseline:** `[ ]` no workspace label in search results.
- **Arabic and RTL:** The workspace label sits before the item title in RTL, matching the reading order.

### PRM-156 Guest of a workspace that is deleted

- **Parent / sub-features:** children PRM-156.1 (state), PRM-156.2 (notice), PRM-156.3 (data)
- **What it does:** When a workspace is deleted, its guests lose access immediately and receive one notice naming the workspace and what happened to their content.
- **Rules and edge cases:**
  - 1. Deletion moves every guest row to `removed` with reason `workspace_deleted` in the same transaction as the workspace soft delete.
  - 2. A guest who is a member of another workspace keeps that membership, which is why the state change is per row.
  - 3. The notice says whether the guest's own comments are exported to them, and export runs before the purge window ends.
  - 4. Guest-authored comments are included in the owner's export, because they are part of the workspace record.
  - 5. After the purge window the guest's cached copy of a page stops opening, and the app shows a sentence rather than an error.
  - 6. A guest cannot restore a deleted workspace and is not offered a restore path.
- **Data:** `workspace_guests.state_reason`, workspace soft delete columns (existing).
- **API and events:** the delete handler writes the state change; audit `workspace.deleted` with the guest count.
- **UI:** The guest's workspace list drops the deleted entry after the next sync.
- **Repo placement:** `apps/web/src/app/(app)/workspaces/`, `packages/core/src/guests/state.ts`.
- **Dependencies:** PRM-150, PRM-054, PRM-042.
- **Acceptance:**
  - [ ] Guests are removed in the same transaction.
  - [ ] Other memberships survive.
  - [ ] Export runs before purge.
  - [ ] The cached copy shows a sentence, not an error.
- **Test plan:** integration test with a soft delete and a purge, manual script (open a cached guest page after purge).
- **Sources:** our design.
- **Baseline:** `[ ]` no guest rows to update.
- **Arabic and RTL:** The cached-copy sentence is one short Arabic line with no placeholders.

### PRM-157 Guests in databases and decks

- **Parent / sub-features:** children PRM-157.1 (rows), PRM-157.2 (views), PRM-157.3 (present)
- **What it does:** A guest granted a database sees only the rows the grant allows, cannot switch to a view that would widen them, and cannot present a deck to an outside audience.
- **Rules and edge cases:**
  - 1. Row visibility for a guest is computed by the same server rule as for a member (PRM-031), with the guest's grants as input.
  - 2. The view switcher lists only views whose filter is a subset of the guest's row scope; other views are hidden rather than disabled.
  - 3. A guest opening a link to a hidden view gets not-found.
  - 4. A guest can read a deck but the present mode omits the presenter controls that create a public link.
  - 5. A guest cannot duplicate a database, since duplication would copy rows they cannot see.
  - 6. Aggregates over hidden rows follow PRM-036 for guests with no exception.
- **Data:** reads `grants`, `items`; no new table.
- **API and events:** the view list route filters by row scope for the guest principal.
- **UI:** The view switcher shows the allowed views only.
- **Repo placement:** `apps/web/src/app/(guest)/`, `packages/core/src/guests/scope.ts`.
- **Dependencies:** PRM-151, PRM-031, PRM-036, PRM-033.
- **Acceptance:**
  - [ ] Row visibility uses the server rule.
  - [ ] Only subset views are listed.
  - [ ] Hidden view links are not-found.
  - [ ] No public present link.
  - [ ] Duplication is refused.
- **Test plan:** integration test with two views of different scope, manual script (open a hidden view link as a guest).
- **Sources:** our design.
- **Baseline:** `[ ]` no guest row scope.
- **Arabic and RTL:** View names come from the owner and keep their own direction inside the switcher.

### PRM-158 Guest offboarding checklist

- **Parent / sub-features:** children PRM-158.1 (steps), PRM-158.2 (order), PRM-158.3 (record)
- **What it does:** Removing a guest runs a fixed set of steps in a fixed order, and the result is one record an admin can point at later.
- **Rules and edge cases:**
  - 1. Steps: revoke grants, revoke sessions for this workspace, mark the row `removed`, notify the person, write the audit event.
  - 2. Grants are revoked before sessions so a live session cannot act between the two steps.
  - 3. The notification is sent after the state change, so a failure to notify never leaves access live.
  - 4. The record holds the guest id, the actor, the time, the number of grants revoked and the number of sessions ended.
  - 5. A partial failure is retried from the failing step, not from the start, and the retry is idempotent because each step checks current state.
  - 6. Guest-authored comments stay, with authorship intact, because removal is about access and not about attribution.
- **Data:** `workspace_guests`, `grants`, sessions; the record is the audit event body.
- **API and events:** `DELETE /api/workspaces/:id/guests/:guestId`; audit `guest.removed` with counts.
- **UI:** A confirm dialog listing the five steps in order.
- **Repo placement:** `apps/web/src/app/(admin)/guests/`, `packages/core/src/guests/offboard.ts` (new).
- **Dependencies:** PRM-150, PRM-104, PRM-017.
- **Acceptance:**
  - [ ] Five steps in the stated order.
  - [ ] Grants before sessions.
  - [ ] Notification after the state change.
  - [ ] The record carries both counts.
  - [ ] Retry resumes from the failing step.
- **Test plan:** integration test with a forced failure at each step, manual script (remove a guest and read the audit event).
- **Sources:** our design.
- **Baseline:** `[ ]` no offboarding path.
- **Arabic and RTL:** The confirm dialog lists the steps as a numbered list, which reads right to left without mirroring the numerals.

### PRM-159 Guest seats and limits

- **Parent / sub-features:** children PRM-159.1 (counting), PRM-159.2 (limits), PRM-159.3 (over limit)
- **What it does:** Guests are counted separately from members, and a workspace limit on guests blocks new invites with a clear message rather than silently failing.
- **Rules and edge cases:**
  - 1. The guest count is the number of rows in `invited`, `active` and `restricted` states; `suspended` and `removed` are not counted.
  - 2. The limit is a workspace setting with a documented default of unlimited for self-hosted and a plan value for hosted (`proposal`).
  - 3. Reaching the limit blocks a new invite and allows resending an existing one, because a resend does not add a row.
  - 4. Suspending a guest frees a seat, which the dialog states before the admin confirms.
  - 5. Lowering the limit below the current count is allowed and blocks new invites until the count falls, with the gap shown on the page.
  - 6. The count is computed on read from the state rows, never from a cached counter, so a failed invite cannot inflate it.
- **Data:** `workspace_guests` state rows; `workspaces.guest_limit` (new column).
- **API and events:** `GET /api/workspaces/:id/guests?count=true`; the invite handler checks the limit.
- **UI:** The guest page shows `used / limit` with the states that count named in a tooltip.
- **Repo placement:** `apps/web/src/app/(admin)/guests/`, `packages/core/src/guests/limits.ts` (new).
- **Dependencies:** PRM-150, PRM-024, PRM-106.
- **Acceptance:**
  - [ ] Counting covers three states.
  - [ ] Resending is allowed at the limit.
  - [ ] Suspending frees a seat and says so.
  - [ ] Lowering below the count is allowed with the gap shown.
  - [ ] The count is computed on read.
- **Test plan:** unit tests on the counter, manual script (fill the limit and try invite and resend).
- **Sources:** our design.
- **Baseline:** `[ ]` no guest limit column.
- **Arabic and RTL:** The `used / limit` pair uses a slash that renders in the same order in RTL, and the tooltip names the states in Arabic.
