# 19.14 Sharing a plan and who may see it

**Status:** reachable - `apps/web/app/settings/account/page.tsx` exists and the import graph reaches it; `apps/web/tests/telemetry.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on PLN-101..227 and LMS-001..008. Grounded in the share channel tables (`shareChannelSubscriptions` with `visibility` `'link'` or `'invite'` and `contentType` `'deck'` or `'course'`, `packages/db/src/schema.ts` lines 2441 and 2451), the host policy in `packages/core/src/share-channels/host-policy.ts` (`checkHostUrl`, `MAX_REDIRECT_HOPS` 3) and the local plan builder in `packages/core/src/study-plan.ts` (`buildStudyPlan`). A plan is built from the user's own blocks and targets and is stored locally; there is no plan share type in the repo today, and the `permissions` module (`packages/core/src/permissions/index.ts`) covers device capabilities only, not who may see a plan. Every entry below states which parts are new.

### PLN-230 Sharing a plan by link, with the scope stated before the link exists

- **Parent / sub-features:** area 19 planning. Children PLN-231 (invite only), PLN-234 (withdraw).
- **What it does:** An owner can share a read-only view of a plan by link, and the share screen states what the link exposes before the link is created.
- **Rules and edge cases:**
  - 1. The share screen names the fields a viewer will see (title, exam date if the plan has one, blocks, targets) and the fields that stay out (notes text, card contents, review history, device identifiers) before any link exists.
  - 2. A link share is created with `visibility` `'link'`, matching the existing share channel value, and the link is only valid while the share is active.
  - 3. The link carries an unguessable token and no user id, and the token is not derived from the plan id.
  - 4. A viewer with the link sees the plan as of the last publish, not live edits in progress, and the page shows the publish time.
  - 5. Anyone with the link can view; the page says so in one line, and the owner is reminded of that when copying the link.
  - 6. A plan shared by link cannot be edited by the viewer, and any attempt returns a read-only state rather than a permission error.
  - 7. Revoking the share makes the link return a neutral not-found page, with no hint that the plan exists.
  - 8. Sharing is never on by default, and a new plan is private until the owner creates a share.
- **Data:** `plan_shares` (`new`): id, plan_id, owner_id, token_hash, visibility (`'link'` or `'invite'`), scope_json, snapshot_json (the `PlanSnapshot` the share was published with, migration 730), created_at, revoked_at.
- **API and events:** `POST /api/plans/:id/shares`, `DELETE /api/plans/:id/shares/:shareId`, `GET /api/shared/plan/:token`. Events: `plan.share.created`, `plan.share.revoked` (`new`).
- **UI:** share sheet on the plan screen, plus a read-only shared plan page.
- **Repo placement:** `packages/core/src/share/plan-share.ts` (`new`), page `apps/web/app/shared/plan/[token]/page.tsx` (`new`).
- **Dependencies:** PLN-141, PLN-180, LMS-041.
- **Acceptance:**
  - [ ] The share screen lists included and excluded fields before the link is created.
  - [ ] A link share is stored with visibility `'link'`.
  - [ ] A revoked link returns a neutral not-found page.
  - [ ] A new plan has no share row and no public route.
- **Test plan:** a test that the token is not derivable from the plan id; a test that a revoked share 404s; a test that the shared page renders the published snapshot, not live rows.
- **Sources:** our design; the visibility values and the content types are read from `packages/db/src/schema.ts` lines 2441 and 2451; the host check is `packages/core/src/share-channels/host-policy.ts`.
- **Baseline:** `[x]` `plan_shares` (`packages/db/src/schema/58-exam-disputes-question-flags-and-certificate.ts:477`, migration 669, `snapshot` from migration 730), the rules in `packages/core/src/share/plan-share.ts`, the payload in `packages/core/src/share/plan-view.ts`, routes `apps/web/app/api/share/plan/{route,withdraw,invite,invite/accept,copy,view}.ts`, owner panel `apps/web/src/components/share/PlanSharePanel.tsx` mounted at `/share/plan`, tests `apps/web/tests/plan-share-api.test.ts`, `share-plan-view-owner-handle.test.ts`, `plan-share-view-permission-edges.test.ts`, `plan-share-snapshot-freeze.test.ts`. `[x]` rule 4 is now literal: the snapshot is taken when the share is created and stored on the share row, so an edit after publishing does not reach a link already out. `[x]` the viewer's side is a page: `apps/web/app/share/plan/[token]/page.tsx` mounts `SharedPlanPage` (`apps/web/src/components/share/SharedPlanPage.tsx`) which renders `SharedPlanView` (`apps/web/src/components/share/SharedPlanView.tsx`) — the payload, the publish date, the coverage line, the "left out" list and the read-only line, with its own lane keys in `s6j-product-areas` and `t2-plan-sharing`. Corrected: an earlier pass of this baseline said no page existed and that was wrong, because the route is `app/share/plan/[token]` and not the `app/shared/plan/[token]` path that was checked. `[~]` the panel is its own screen at `/share/plan`, not a sheet on the planner.
- **Arabic and RTL:** The shared page is read-only and mirrors fully; the token appears in a copyable field that is left-to-right even inside an RTL page.

### PLN-231 Invite-only sharing and who the invite names

- **Parent / sub-features:** PLN-230. Children PLN-233 (what a viewer sees).
- **What it does:** An owner can share a plan with named people instead of a link, and each invite names one recipient and one scope.
- **Rules and edge cases:**
  - 1. An invite-only share is created with `visibility` `'invite'`, and the link alone does not grant access without an accepted invite.
  - 2. An invite names exactly one recipient and records the recipient handle as typed; a typo creates an invite to the wrong person only if that person accepts, so the invite screen shows the resolved name before sending.
  - 3. An invite expires after a stated period (`proposal`: 7 days) and the expiry is shown to the owner.
  - 4. An owner can revoke a single invite without revoking the others, and the revoked recipient loses access on their next request.
  - 5. A recipient who is not signed in sees a sign-in prompt, and after signing in the invite applies only if the account matches the invited handle.
  - 6. The owner can see who has accepted, by handle, and when, and cannot see whether or when a viewer opened the page.
  - 7. An accepted invite can be re-scoped (for example from full plan to exam countdown only), and the change takes effect on the next request.
  - 8. Deleting the plan revokes every invite for it in the same action.
- **Data:** `plan_share_invites` (`new`): id, share_id, recipient_handle, state (`'pending'`, `'accepted'`, `'revoked'`, `'expired'`), expires_at, accepted_at, accepted_by.
- **API and events:** `POST /api/plans/:id/shares/:shareId/invites`, `POST /api/plan-invites/:id/accept`, `POST /api/plan-invites/:id/revoke`. Events: `plan.invite.sent`, `plan.invite.accepted`, `plan.invite.revoked` (`new`).
- **UI:** invite row inside the share sheet, plus an accept screen.
- **Repo placement:** `packages/core/src/share/plan-invite.ts` (`new`).
- **Dependencies:** PLN-230, SOC-605.
- **Acceptance:**
  - [ ] An invite without acceptance grants nothing.
  - [ ] An invite expires and the owner sees the expiry.
  - [ ] Revoking one invite leaves the others working.
  - [ ] Deleting a plan revokes its invites in the same transaction.
- **Test plan:** a fake clock test for expiry; a test that a mismatched account cannot accept; a test that revoke is scoped to one invite.
- **Sources:** our design; the two-value visibility column is read from `packages/db/src/schema.ts` line 2451.
- **Baseline:** `[x]` `plan_share_invites` plus `packages/core/src/share/plan-invite.ts` (`createInvite`, `acceptInvite`, `revokeInvite`, `effectiveState`) and the routes `POST`/`DELETE /api/share/plan/invite` and `POST /api/share/plan/invite/accept`; a 7-day expiry decided in core and shown in the panel; states pending/accepted/revoked/expired. `[~]` expiry is decided in `effectiveState` and covered by the core tests; no route-level test walks a token past its expiry. `[~]` the invite accept screen is the route; no page component resolves a handle to a name before sending.
- **Arabic and RTL:** Handles and email addresses render left-to-right inside RTL text; the expiry line uses the user's date format.

### PLN-232 What a viewer sees, and what the page refuses to show

- **Parent / sub-features:** PLN-230, PLN-231.
- **What it does:** The shared plan page shows the plan shape and hides everything personal, with one list of what is excluded that both the owner and the viewer can read.
- **Rules and edge cases:**
  - 1. Shown: plan title, course name if the plan has one, exam date if the owner included it, block titles, per-day targets, and completion counts as totals.
  - 2. Hidden: note text, card fronts and backs, answer history, lapse counts, device ids, and the owner's other plans.
  - 3. Hidden by default and included only if the owner turns it on: the exam date, and the per-day target numbers.
  - 4. A viewer cannot copy the plan into their own account from a link share unless the owner enabled copy, and copy is off by default.
  - 5. When copy is enabled, the copy is a new plan owned by the viewer with no link back, and the viewer's edits never reach the owner.
  - 6. The page shows no learner names, no avatars, and no counts of other viewers.
  - 7. A plan with a single block and no target renders without an empty shell, and the page states that the plan is minimal rather than showing zeroes as data.
  - 8. The viewer page loads with no account and stores nothing in the browser beyond the session needed for the request.
- **Data:** the `scope_json` on `plan_shares` (`new`) holds the include flags; no viewer rows are stored.
- **API and events:** `GET /api/shared/plan/:token` returns only the included fields. No event is emitted on view (`proposal`), so a view cannot be inferred from events.
- **UI:** read-only page with a footer list of what is excluded.
- **Repo placement:** `packages/core/src/share/plan-view.ts` (`new`).
- **Dependencies:** PLN-230, PLN-211.
- **Acceptance:**
  - [ ] The payload for a shared plan contains no note text, card content or answer history.
  - [ ] Exam date and targets are absent unless included.
  - [ ] Copy is off by default and creates an unlinked plan when enabled.
  - [ ] No view event is written.
- **Test plan:** a payload snapshot test asserting the excluded keys are absent; a test that copy creates a plan with a different id and no share row.
- **Sources:** our design; the exclusion list follows the learner-state rule in `packages/db/src/schema.ts` lines 2458 to 2478, where learner state is never written by an incoming update.
- **Baseline:** `[x]` the payload is built field by field against an allowlist (`PAYLOAD_KEYS` and `buildSharedPayload` in `packages/core/src/share/plan-view.ts`), and `excluded` comes from `describeScope`; `plan-share-view-permission-edges.test.ts` holds a live payload to the allowlist. `[x]` `SharedPlanView` renders it, including the excluded list (`planShare.view.leftOut`), the coverage note and the minimal-plan line, with a render test that puts both locales through `react-dom/server`. Corrected: an earlier pass of this baseline said nothing rendered the payload; the component was there under a route path that was not checked.
- **Arabic and RTL:** The excluded-fields list mirrors with the page; plan titles in Arabic render with the app's Arabic font stack and keep their direction when mixed with Latin course names.

### PLN-233 Sharing a plan to a group, and the one scope that applies

- **Parent / sub-features:** PLN-231, area 21 groups.
- **What it does:** An owner can share a plan into a group they belong to, and the share uses the group's own visibility rather than a new list of recipients.
- **Rules and edge cases:**
  - 1. A plan can be shared to a group only if the owner is a member at the time of sharing, and membership is checked again on each request.
  - 2. Every member of the group can view; the share screen says the group name and the member count before the share is created.
  - 3. Leaving the group ends the owner's ability to re-share but does not silently delete the existing share; the owner is told the share is still live and offered to withdraw it.
  - 4. A member who joins after the share can view it, and the owner is told that joining is enough to see it.
  - 5. Removing a member ends their view on their next request.
  - 6. A group share never includes the exam date unless the owner included it for that group, and the include flags are per group.
  - 7. A plan shared to a group is not listed in the group's shared material library unless the owner also publishes it there; the two are separate actions.
  - 8. Deleting the group withdraws its plan shares and the owner sees that in the group deletion summary.
- **Data:** `plan_shares.group_id` (`new`, nullable) with the group's id; the include flags stay in `scope_json`.
- **API and events:** `POST /api/plans/:id/shares` with `groupId`, `GET /api/groups/:id/plans`. Events: `plan.share.created` with the group id (`new`).
- **UI:** group picker inside the share sheet, plus a plan list on the group page.
- **Repo placement:** `packages/core/src/share/plan-share.ts` (`new`), page `apps/web/app/groups/[id]/plans/page.tsx` (`new`).
- **Dependencies:** PLN-230, SOC-103, SOC-105.
- **Acceptance:**
  - [ ] Sharing requires current membership.
  - [ ] Removing a member ends their access on the next request.
  - [ ] Include flags are stored per group.
  - [ ] Deleting a group withdraws its plan shares.
- **Test plan:** a test that a non-member cannot create a group share; a test that a removed member gets a not-found on the next request; a test that group deletion clears the shares.
- **Sources:** our design; group membership and roles are read from the guild and group tables (`packages/db/src/schema.ts` line 1753 has the role values).
- **Baseline:** `[ ]` a group share does not resolve. `plan_shares.group_id` and `revokeGroupShares` (reason `group_deleted`) exist in the schema and in `packages/core/src/share/plan-share.ts`, but `readSharedPlan` passes `isGroupMember: () => false`, so a group share answers the neutral not-found instead of guessing membership. `[~]` group membership and roles exist.
- **Arabic and RTL:** Group names in Arabic render in the share sheet with the member count after the name; the group page plan list mirrors.

### PLN-234 Withdrawing a share and the tombstone that keeps the link dead

- **Parent / sub-features:** PLN-230. Related PLN-127.
- **What it does:** Withdrawing a share stops access immediately and leaves a tombstone so the same link never comes back to life.
- **Rules and edge cases:**
  - 1. Withdraw sets `revoked_at` and the row is kept, so the token hash stays reserved and cannot be reissued.
  - 2. Requests to a withdrawn link return a neutral not-found page with no explanation of the reason.
  - 3. Withdrawal takes effect on the next request; a page already open in a browser is not re-rendered, and the next navigation fails.
  - 4. A withdrawn share cannot be reactivated; the owner creates a new share with a new token, and the UI says that rather than offering an undo.
  - 5. The owner sees a list of active shares per plan with their created dates and, for invite shares, the accepted count.
  - 6. Withdrawing a share does not touch the plan itself, its blocks, or its targets.
  - 7. Tombstones are kept while the plan exists and are removed with the plan.
  - 8. An owner who deletes their account withdraws every share first, in one action, before the account row is removed.
- **Data:** `plan_shares.revoked_at` (`new`); no new table.
- **API and events:** `DELETE /api/plans/:id/shares/:shareId`. Events: `plan.share.revoked` (`new`).
- **UI:** active shares list with a withdraw action and a plain confirmation line.
- **Repo placement:** `packages/core/src/share/plan-share.ts` (`new`).
- **Dependencies:** PLN-230, PLN-231, REL-604.
- **Acceptance:**
  - [ ] A withdrawn token cannot be reactivated.
  - [ ] A withdrawn link returns not-found, not an error.
  - [ ] The plan and its blocks are unchanged by a withdrawal.
  - [ ] Account deletion withdraws all shares before the account is removed.
- **Test plan:** a test that the same token hash cannot be inserted twice; a test that withdrawal leaves plan rows untouched; a test for the deletion order.
- **Sources:** our design; the tombstone idea follows the existing `'revoked'`-style retention used for invites in `packages/core/src/leagues/invites.ts` (7 day tombstone, digest only), which is read but not reused.
- **Baseline:** `[x]` `POST /api/share/plan/withdraw` and `withdrawShare` in core; the withdrawn row keeps its `token_hash` under the unique index `plan_shares_token_uq`, so the link cannot be reissued, and the view answers the neutral 404 with `cache-control: no-store` from `apps/web/src/server/share-headers.ts` (`plan-share-view-permission-edges.test.ts`). `[~]` the tombstone is the kept hash plus `revoked_at` and `revoked_reason`; there is no separate tombstone table. `[~]` league invites remain the precedent for a digest.
- **Arabic and RTL:** The confirmation line and the active shares list mirror; dates use the user's format and numerals.

### PLN-235 Sharing an exam countdown without sharing the plan

- **Parent / sub-features:** PLN-120, PLN-230.
- **What it does:** An owner can share just the countdown and coverage headline for an exam, which is the smallest useful share for a parent, a teacher or a study partner.
- **Rules and edge cases:**
  - 1. The countdown share shows the exam date, the days remaining, and coverage as a single percentage of published units with a stated denominator.
  - 2. It does not show block titles, targets, notes, or per-unit detail.
  - 3. The percentage is computed from published units only, and a plan with no published units shows "no coverage data" rather than 0 per cent.
  - 4. The page states the last publish time, so a stale number is visibly stale.
  - 5. The countdown share is a scope on the same share row, not a separate table, and the same withdraw rules apply.
  - 6. A countdown share never exposes an exam date the owner did not include; when the date is excluded the page shows the days remaining only if the owner also excluded nothing else.
  - 7. The shared page states that the percentage is coverage of published material and not a predicted result.
  - 8. The owner can switch a share from countdown to full plan and back, and each switch is recorded with its time.
- **Data:** `plan_shares.scope_json` (`new`) with `mode` `'countdown'` or `'plan'`.
- **API and events:** `GET /api/shared/plan/:token` returns the countdown payload for countdown shares. Events: `plan.share.rescoped` (`new`).
- **UI:** countdown share card, plus the shared countdown page.
- **Repo placement:** `packages/core/src/share/plan-view.ts` (`new`).
- **Dependencies:** PLN-120, PLN-121, PLN-230.
- **Acceptance:**
  - [ ] A countdown share exposes no block titles or targets.
  - [ ] Coverage is computed from published units with a stated denominator.
  - [ ] A plan with no published units says so instead of showing zero.
  - [ ] Scope switches are recorded with their times.
- **Test plan:** a payload test for the countdown mode; a test for the empty-denominator case; a test that rescoping writes a record.
- **Sources:** our design; the coverage rule follows PLN-121 in this folder and the exam row is `examDates` (`packages/db/src/schema.ts` line 490).
- **Baseline:** `[x]` `mode: 'countdown'` in `packages/core/src/share/plan-view.ts`, where `coverage(snapshot)` returns a percentage with a stated denominator or `{ percent: null, reason: 'no-coverage-data' }` for a plan with no published units, plus the `coverageNotPrediction` note and the `anyoneWithLink` line. `[x]` `SharedPlanView` renders the countdown branch (`data-testid="shared-plan-coverage"`), including the unknown-coverage line. `[x]` exam dates and coverage pace exist.
- **Arabic and RTL:** The days-remaining figure uses Arabic-Indic numerals when the user's locale asks for them; the percentage keeps its sign on the correct side in RTL.

### PLN-236 Who owns a shared plan when the owner leaves

- **Parent / sub-features:** PLN-234, PLN-231.
- **What it does:** Ownership of a plan stays with one account, and the cases where that account goes away are decided in advance rather than left to a broken page.
- **Rules and edge cases:**
  - 1. A plan has exactly one owner, and a share never transfers ownership.
  - 2. When an owner deletes their account, every share is withdrawn and every shared link returns not-found from the moment the deletion completes.
  - 3. A viewer who enabled copy keeps their copy, because it is their own plan and carries no link to the owner.
  - 4. An invite that has not been accepted when the owner leaves is void, and the invite screen's acceptance link returns not-found.
  - 5. There is no ownership transfer in this release, and the UI does not offer one.
  - 6. A plan with an active group share is withdrawn from the group when the owner leaves, and the group page shows nothing for it.
  - 7. The deletion confirmation lists the number of active shares and invites that will be withdrawn, before the deletion runs.
  - 8. A plan cannot be shared by a co-owner, because co-ownership does not exist.
- **Data:** no new table; `plan_shares` and `plan_share_invites` are read at deletion time.
- **API and events:** `DELETE /api/account` reads share counts and withdraws them. Events: `plan.share.revoked` with reason `owner_deleted` (`new`).
- **UI:** account deletion summary.
- **Repo placement:** `packages/core/src/share/plan-share.ts` (`new`), deletion path in `apps/web/app/settings/account/page.tsx` (`new` work in the existing settings area).
- **Dependencies:** PLN-234, SOC-606, REL-604.
- **Acceptance:**
  - [ ] Deletion withdraws every share and invite for the account's plans.
  - [ ] A viewer's copy survives the owner's deletion.
  - [ ] The deletion summary states how many shares and invites will be withdrawn.
  - [ ] No ownership transfer path exists.
- **Test plan:** a deletion test asserting share rows are revoked and links 404 afterwards; a test that a copy row is untouched.
- **Sources:** our design; deletion and retention are bounded by REL-604 and REL-605 in folder 22.
- **Baseline:** `[~]` the rule is written and tested as a function, not wired: `revokeSharesOfOwner` (reason `owner_deleted`), `revokePlanShares`, `revokeGroupShares` and `revokeInvitesForShares` live in `packages/core/src/share/plan-share.ts` and `plan-invite.ts` with tests in `packages/core/tests/plan-share.test.ts`, and nothing calls the owner path from the account-deletion route. No deletion summary counts the shares and invites that would be withdrawn. `[x]` account settings area exists.
- **Arabic and RTL:** The deletion summary mirrors and uses the user's numerals; the counts are rendered as words plus digits where the language needs it.

### PLN-237 What the owner can learn about viewers, and what stays unknown

- **Parent / sub-features:** PLN-230, PLN-231, PLN-235.
- **What it does:** The owner gets a small, honest set of facts about a share and nothing that would let them track a person.
- **Rules and edge cases:**
  - 1. The owner sees, per share: created time, mode, active or withdrawn, and for invite shares the accepted handles and acceptance times.
  - 2. The owner does not see view counts, last-viewed times, IP addresses, device types or locations, and no such fields are stored.
  - 3. The owner cannot see which group member opened the plan.
  - 4. An accepted invite shows the handle that accepted, which is the handle the owner typed, not a display name taken from the profile.
  - 5. Copy events are counted per share as a total (`proposal`), with no identity attached, and the count is shown as "copies" rather than "people".
  - 6. A share with no activity shows an empty state rather than a zeroed chart.
  - 7. The activity block states in one line what is not recorded, so an owner does not read silence as disinterest.
  - 8. Nothing in this block is exportable as a per-person table, and the export action is absent rather than disabled.
- **Data:** `plan_share_copy_counts` (`new`): share_id, count, updated_at. No viewer identity anywhere.
- **API and events:** `GET /api/plans/:id/shares` returns the owner facts. No view event exists (`proposal`).
- **UI:** share activity block on the plan screen.
- **Repo placement:** `packages/core/src/share/plan-share.ts` (`new`).
- **Dependencies:** PLN-230, SOC-605, REL-104.
- **Acceptance:**
  - [ ] No viewer identity, IP or device field is stored for a plan share.
  - [ ] Copy counts carry no identity and are labelled as copies.
  - [ ] The activity block states what is not recorded.
  - [ ] No per-person export action exists.
- **Test plan:** a schema test asserting the absence of viewer columns; a test that the empty state renders for a fresh share.
- **Sources:** our design; the privacy stance follows SOC-605 and the telemetry consent rule in REL-102.
- **Baseline:** `[~]` `plan_shares.copy_count` is one integer per share and the panel shows it as a total; there is no column on `plan_shares` for an address, a time or a person, and no view row anywhere, so rule 5 holds by the absence of storage rather than by a filter. `[x]` telemetry is opt-in and deduplicated per minute (`apps/web/src/lib/telemetry.ts`).
- **Arabic and RTL:** The activity block mirrors, and the "not recorded" line wraps before the numerals so the sentence keeps its order.
