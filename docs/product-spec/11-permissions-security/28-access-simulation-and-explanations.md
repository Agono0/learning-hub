# 11.28 Explaining access and simulating it

A person who cannot see why something is shared will guess, and a guess is usually wrong. These entries cover the explanation surface, the simulate-as view, and the limits of both.

### PRM-320 Explaining one access decision

- **Parent / sub-features:** children PRM-321 (simulate), PRM-323 (preview), PRM-328 (limits)
- **What it does:** For any item, an authorized person can ask why a given member can or cannot see it, and the answer names the rule that decided.
- **Rules and edge cases:**
  - 1. The answer names one of: ownership, role, direct share, group share, link, workspace default, or explicit deny.
  - 2. When an explicit deny is present, it is named first, because it is the reason no other rule matters (PRM-006).
  - 3. The answer shows the narrowest allowing rule when several allow, matching what the audit log records (PRM-317).
  - 4. A person may ask about themselves without any extra permission; asking about another member requires the `audit.read` permission.
  - 5. The explanation never reveals a group's membership to someone who cannot see the group; it names the group and says the person is in it.
  - 6. A test asserts that a denied member gets `explicit_deny` as the first reason when both a share and a deny exist.
- **Data:** no new table; computed from `memberships`, `shares`, `groups`, `policies`.
- **API and events:** `GET /api/items/:id/access/explain?principal=:id`; audit `access.explained` with the two ids.
- **UI:** The share dialog's "why" row per person, and a details panel in the access list.
- **Repo placement:** `packages/core/src/permissions/explain.ts` (new), `apps/web/src/server/handlers/items/access/explain/route.ts` (new).
- **Dependencies:** PRM-004, PRM-006, PRM-317, PRM-104.
- **Acceptance:**
  - [ ] Seven rule kinds are named.
  - [ ] Deny is named first.
  - [ ] The narrowest allow is shown.
  - [ ] Self-questions need no extra permission.
  - [ ] Group membership is not leaked.
  - [ ] The deny-first test exists.
- **Test plan:** unit tests per rule kind, handler test for the permission gate, UI test for the row.
- **Sources:** our design.
- **Baseline:** `[ ]` no explanation endpoint exists.
- **Arabic and RTL:** Each reason is a short Arabic sentence that starts with the rule, and ids appear in Western digits.

### PRM-321 Viewing as another person

- **Parent / sub-features:** parent PRM-320; children PRM-322 (dry run), PRM-326 (audit)
- **What it does:** An owner or admin can view the workspace as a chosen member and see exactly the items and actions that person would see.
- **Rules and edge cases:**
  - 1. The view is read-only: every mutating control is disabled and the request path refuses writes with `simulation_read_only`.
  - 2. The chosen person must be a current member or guest of that workspace; an arbitrary user id is refused.
  - 3. The simulation banner is present on every screen, and leaving it is one click from anywhere.
  - 4. The session expires after 30 minutes, stated as a proposal, and on expiry returns to the real view.
  - 5. Simulating a person does not change their notifications, their read state or their last-seen time.
  - 6. A test asserts that a write attempted inside a simulation is refused and leaves no row.
- **Data:** `simulation_sessions` (new, server side): `id`, `actor_id`, `subject_id`, `workspace_id`, `started_at`, `expires_at`.
- **API and events:** header `X-Simulate-Principal` accepted only with the `admin.simulate` permission; audit `access.simulated` on start and end.
- **UI:** The banner, the person picker, and disabled controls.
- **Repo placement:** `packages/core/src/permissions/simulate.ts` (new), `apps/web/src/components/simulation-banner.tsx` (new).
- **Dependencies:** PRM-320, PRM-326, PRM-104.
- **Acceptance:**
  - [ ] Writes are refused.
  - [ ] Only current members can be chosen.
  - [ ] The banner is always visible.
  - [ ] Sessions expire in 30 minutes by proposal.
  - [ ] No notification or read-state change.
  - [ ] The refused-write test exists.
- **Test plan:** handler tests for the header gate and the write refusal, UI test for the banner.
- **Sources:** our design.
- **Baseline:** `[ ]` no simulation exists.
- **Arabic and RTL:** The banner is a full-width Arabic strip, and the person's name follows the interface direction.

### PRM-322 Dry run before a share change

- **Parent / sub-features:** parent PRM-321; children PRM-323 (preview counts)
- **What it does:** Before a share or policy change is applied, the person sees who gains and who loses access, and can cancel with nothing written.
- **Rules and edge cases:**
  - 1. The dry run computes the before and after sets of principals for the item and the diff, without writing.
  - 2. The diff lists added principals, removed principals, and principals whose reason changed but whose access did not.
  - 3. A dry run over a page tree reports per page, and rolls the counts up, with the ability to open any page's diff.
  - 4. The dry run runs inside a transaction that is rolled back, so the computation sees the same data the apply would see.
  - 5. A change that would remove the last owner is reported as blocked in the dry run, before the person tries to apply it.
  - 6. A test asserts that a dry run leaves the share table byte-identical.
- **Data:** none written; a computed diff object.
- **API and events:** `POST /api/items/:id/access/dry-run` returns the diff; no audit event.
- **UI:** The confirm step of the share dialog, with the two lists.
- **Repo placement:** `packages/core/src/permissions/dry-run.ts` (new).
- **Dependencies:** PRM-321, PRM-320.
- **Acceptance:**
  - [ ] Before and after sets are computed.
  - [ ] Three diff categories exist.
  - [ ] Trees report per page and roll up.
  - [ ] The computation uses a rolled-back transaction.
  - [ ] Last-owner removal is blocked early.
  - [ ] The no-write test exists.
- **Test plan:** unit test for the diff, handler test for the rollback, UI test for the confirm step.
- **Sources:** our design.
- **Baseline:** `[ ]` no dry run exists.
- **Arabic and RTL:** The two lists are Arabic with a heading each, and counts use Western digits.

### PRM-323 What the exposure preview counts

- **Parent / sub-features:** parent PRM-322; children PRM-320 (reasons)
- **What it does:** The preview states how many people and how many links would reach the item, split by kind, so a number can be checked against an expectation.
- **Rules and edge cases:**
  - 1. Counts are members, guests, groups, link holders where a link is on, and the public where a public surface is on.
  - 2. A person reached by two routes counts once in the total and twice in the per-route breakdown, and the wording says so.
  - 3. The preview counts an active link as one route, not as the unknown number of people holding it, and says that the number is unknown.
  - 4. Counts come from the same computation the enforcement uses, so a preview cannot disagree with access.
  - 5. A group count is the group, with the member count beside it, because a group's membership can change after the preview.
  - 6. A test asserts that a person with a direct share and a group share counts once in the total.
- **Data:** computed counts, no storage.
- **API and events:** returned by the dry-run route as `exposure`.
- **UI:** A single line above the confirm button, expandable to the breakdown.
- **Repo placement:** `packages/core/src/permissions/exposure.ts` (new).
- **Dependencies:** PRM-322, PRM-003, PRM-200.
- **Acceptance:**
  - [ ] Five kinds are counted.
  - [ ] Deduplication in the total is documented.
  - [ ] A link counts as one route with an unknown audience.
  - [ ] Counts share the enforcement computation.
  - [ ] Groups show their member count.
  - [ ] The dedup test exists.
- **Test plan:** unit tests for each kind and for dedup, UI test for the expanded line.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line reads as an Arabic sentence with the total first; unknown audience is a word, not a zero.

### PRM-324 Simulating a guest or a visitor

- **Parent / sub-features:** parent PRM-321; children PRM-323 (counts)
- **What it does:** The simulator can show the workspace as a named guest, as an anonymous visitor with the link, and as a visitor with no link, which are three different views.
- **Rules and edge cases:**
  - 1. A guest view uses that guest's actual grants, including any item-level share that is narrower than the workspace.
  - 2. The anonymous-with-link view uses the link's settings and shows what a holder sees before signing in, including any sign-in gate (PRM-030).
  - 3. The no-link view shows what a stranger sees, which is the 404 or the sign-in prompt, and the difference is stated rather than shown as an empty page.
  - 4. A link that requires an email match cannot be simulated as anonymous, because the answer depends on the address; the simulator says so.
  - 5. The simulator never creates a real link or a real guest session, so no token is minted.
  - 6. A test asserts that simulating a link with an email gate returns a stated limitation rather than a page.
- **Data:** none.
- **API and events:** the same simulate header with a principal kind of `guest`, `link_anonymous` or `stranger`.
- **UI:** Three entries in the person picker, with the limitation text.
- **Repo placement:** `packages/core/src/permissions/simulate.ts` (new).
- **Dependencies:** PRM-321, PRM-007, PRM-030, PRM-200.
- **Acceptance:**
  - [ ] Three non-member views exist.
  - [ ] Guest view uses actual grants.
  - [ ] The no-link view states the refusal kind.
  - [ ] Email-gated links report a limitation.
  - [ ] No token is minted.
  - [ ] The email-gate test exists.
- **Test plan:** unit tests per principal kind, handler test that no link row is created.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The three picker entries are Arabic labels, and the refusal is described as one of two named outcomes.

### PRM-325 Simulation changes nothing for the other person

- **Parent / sub-features:** parent PRM-321; children PRM-326 (audit)
- **What it does:** A simulation is invisible to the person being simulated: no notification, no read receipt, no change to their counters or their presence.
- **Rules and edge cases:**
  - 1. Opening a simulated item does not mark it read for that person and does not touch their `last_seen_at`.
  - 2. The simulation does not appear in their activity feed, because that feed is theirs and the actor is someone else.
  - 3. Presence in a simulated view is not shown to other people in the workspace.
  - 4. If the simulated view triggers a background job (for example an index refresh), the job runs under the actor's identity, not the subject's.
  - 5. The person is not told they were simulated, but the audit log records it and an owner can see it (PRM-326).
  - 6. A test asserts that a simulated open leaves the subject's read state unchanged.
- **Data:** none written for the subject.
- **API and events:** audit `access.simulated` records the actor and subject.
- **UI:** No change on the subject's side.
- **Repo placement:** `packages/core/src/permissions/simulate.ts` (new).
- **Dependencies:** PRM-321, PRM-326.
- **Acceptance:**
  - [ ] Read state is untouched.
  - [ ] The activity feed is untouched.
  - [ ] Presence is not shown.
  - [ ] Jobs run as the actor.
  - [ ] Audit records it.
  - [ ] The read-state test exists.
- **Test plan:** unit tests with a fake clock and read-state store, handler test on presence.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** no direction-specific behavior.

### PRM-326 Simulation is audited and bounded

- **Parent / sub-features:** parent PRM-325; children PRM-321 (session)
- **What it does:** Every simulation start and end is recorded with actor, subject and time, and the feature can be turned off per workspace.
- **Rules and edge cases:**
  - 1. The audit event carries actor id, subject id, workspace id and the reason field if the actor typed one.
  - 2. The event is readable by owners and admins, and by the actor themselves, not by the subject.
  - 3. A workspace setting `simulation_enabled` turns the feature off, and off means the endpoint refuses even for owners.
  - 4. The number of simulations per actor per day is capped at 50, stated as a proposal, and the cap is reported rather than silently applied.
  - 5. Ending a simulation writes an end event with the duration, so a long session is visible.
  - 6. A test asserts that the subject cannot read the simulation event about themselves.
- **Data:** `audit_events` rows of kind `access.simulated`; `settings.simulation_enabled`.
- **API and events:** `POST /api/simulate/start`, `POST /api/simulate/end`.
- **UI:** The settings toggle and the audit view.
- **Repo placement:** `packages/core/src/permissions/simulate.ts` (new), `packages/db/src/repos/audit.ts` (verified area).
- **Dependencies:** PRM-325, PRM-150, PRM-280.
- **Acceptance:**
  - [ ] Four fields are recorded.
  - [ ] Subject cannot read the event.
  - [ ] The toggle disables the endpoint.
  - [ ] The daily cap is 50 by proposal.
  - [ ] An end event carries the duration.
  - [ ] The subject-read test exists.
- **Test plan:** handler tests for read permissions, a settings test for the toggle.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The audit row is Arabic; the reason field accepts Arabic text and is right-aligned.

### PRM-327 Simulating a machine principal

- **Parent / sub-features:** parent PRM-321; children PRM-320 (reasons)
- **What it does:** The simulator can also show what a token, a webhook or an automation would reach, because those principals fail in ways people do not expect.
- **Rules and edge cases:**
  - 1. A token simulation uses the token's scopes and its owner's current permissions, whichever is narrower (PRM-009).
  - 2. A token whose owner has left resolves to no access, and the simulation says `owner_removed` rather than showing an empty workspace.
  - 3. An automation simulation runs the permission resolution of the run, not of the definition, and does not execute the steps.
  - 4. A webhook simulation shows the payload shape the endpoint would receive, with sample values, and never a real payload.
  - 5. The simulation of a machine principal is available to the token's owner and to workspace admins.
  - 6. A test asserts that a revoked token simulates as no access even when its owner is still an admin.
- **Data:** none.
- **API and events:** simulate header with principal kind `token`, `automation` or `webhook`.
- **UI:** A machine principals tab in the simulator.
- **Repo placement:** `packages/core/src/permissions/simulate.ts` (new), `apps/mcp/src/tools/` (verified area) for the token side.
- **Dependencies:** PRM-321, PRM-009, PRM-300, PRM-136.
- **Acceptance:**
  - [ ] Token simulation intersects scopes and owner rights.
  - [ ] Removed owner resolves to no access by name.
  - [ ] Automation simulation does not execute.
  - [ ] Webhook simulation uses sample values only.
  - [ ] Access is limited to owner and admins.
  - [ ] The revoked-token test exists.
- **Test plan:** unit tests per principal kind, handler test that no automation step ran.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The sample payload stays Latin; the surrounding labels are Arabic.

### PRM-328 What the simulator cannot tell you

- **Parent / sub-features:** parent PRM-320; children PRM-324 (guest views)
- **What it does:** The simulator states its own blind spots, so a person does not treat a simulation as a guarantee.
- **Rules and edge cases:**
  - 1. It cannot predict a group whose membership changes after the simulation, and it says so when a group grants access.
  - 2. It cannot predict a link holder's identity, and it does not claim to.
  - 3. It cannot show a cached answer another session is still serving, which may differ for up to the cache ceiling (PRM-312).
  - 4. It does not model a client that has not yet received an invalidation signal.
  - 5. It cannot simulate a person in another workspace, because access does not cross workspaces (PRM-318).
  - 6. A test asserts that a group-granted result carries the caveat text.
- **Data:** none.
- **API and events:** the response carries a `caveats` array of codes.
- **UI:** The caveat line under the result.
- **Repo placement:** `packages/core/src/permissions/simulate.ts` (new).
- **Dependencies:** PRM-320, PRM-312, PRM-318.
- **Acceptance:**
  - [ ] Five blind spots are stated.
  - [ ] Group results carry a caveat.
  - [ ] Cache staleness is mentioned.
  - [ ] Cross-workspace simulation is refused.
  - [ ] Caveats are codes, not free text.
  - [ ] The caveat test exists.
- **Test plan:** unit test for the caveat codes, UI test for the line.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Caveat codes map to fixed Arabic sentences in the interface, not to machine text.

### PRM-329 Who may simulate, and how often it is used

- **Parent / sub-features:** parent PRM-326; children PRM-321 (session)
- **What it does:** The simulator is limited to roles that need it, and its use is counted so a workspace can tell whether it is helping.
- **Rules and edge cases:**
  - 1. Allowed roles are owner and admin by default, and a workspace may grant it to a member role through the capability table (PRM-003).
  - 2. Guests never simulate, and the endpoint refuses a guest session before role resolution.
  - 3. Metrics count simulations per workspace and per principal kind, never per subject, so the metric cannot become a way to watch a person.
  - 4. The dashboard shows the count and the median session length, nothing about which items were viewed.
  - 5. A workspace with simulation disabled reports zero rather than omitting the panel.
  - 6. A test asserts that a guest session is refused and that the metric has no subject label.
- **Data:** counters only.
- **API and events:** internal metrics; no per-subject series.
- **UI:** The admin dashboard panel.
- **Repo placement:** `packages/core/src/permissions/simulate.ts` (new), `apps/worker/src/` (verified area).
- **Dependencies:** PRM-326, PRM-003, PRM-007.
- **Acceptance:**
  - [ ] Owner and admin by default.
  - [ ] The capability table can widen it.
  - [ ] Guests are refused early.
  - [ ] No subject label in metrics.
  - [ ] Disabled workspaces report zero.
  - [ ] The guest refusal test exists.
- **Test plan:** handler tests for role gates, a metrics unit test for labels.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The dashboard labels are Arabic, and the median length is shown in minutes with Western digits.
