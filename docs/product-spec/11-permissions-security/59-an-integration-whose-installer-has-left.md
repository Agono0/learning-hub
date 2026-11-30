# 11.59 An integration whose installer has left

A connected app is authorized by a person. These entries say what happens to that authorization when the person leaves, and who can take it over.

### PRM-630 A connection belongs to a person and a workspace

- **Parent / sub-features:** children PRM-631 (departure), PRM-634 (takeover), PRM-639 (limits)
- **What it does:** Every connection records the person who authorized it and the workspace it acts in, and both are checked on every call.
- **Rules and edge cases:**
  - 1. The connection record has the app, the installing person, the workspace, the granted scopes, and the install time.
  - 2. A call is authorized only when the installing person is still a member of the workspace and still holds the scopes.
  - 3. A connection cannot span two workspaces, and an app that needs two installs gets two records.
  - 4. The scopes granted are the intersection of what the app asked for and what the person could grant, and the intersection is stored.
  - 5. A person who could not grant a scope cannot authorize it later by reinstalling under a wider role without a new consent.
  - 6. The record is shown in the workspace's app list with the installer's name.
  - 7. A test asserts that a call fails when the installer is removed from the workspace.
- **Data:** the connection record.
- **API and events:** the install event.
- **UI:** The app list with the installer.
- **Repo placement:** `packages/core/src/integrations/connection.ts` (new).
- **Dependencies:** PRM-125, PRM-010, PRM-631.
- **Acceptance:**
  - [ ] Five fields on the record.
  - [ ] Membership and scopes are checked per call.
  - [ ] No connection spans two workspaces.
  - [ ] The scope intersection is stored.
  - [ ] A wider role needs a new consent.
  - [ ] The installer is shown in the app list.
  - [ ] The removal test exists.
- **Test plan:** a call authorization test, a scope intersection test, a two workspace test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` defines `PERMISSION_IDS` and `PROMPT_THROTTLE_MS`, with no integration connection record.
- **Arabic and RTL:** The app list is Arabic and the app name stays in Latin characters.

### PRM-631 When the installer leaves

- **Parent / sub-features:** parent PRM-630
- **What it does:** A connection stops working when its installer leaves, and the workspace is told before it stops rather than after.
- **Rules and edge cases:**
  - 1. The connection is suspended, not deleted, on the installer's departure, so its history and configuration survive.
  - 2. The workspace admins are notified at the start of the departure flow, with the count of affected connections and one action to review.
  - 3. The suspension takes effect when the person's membership ends, not when the notice is sent.
  - 4. A suspended connection makes no calls and shows as suspended in the app list with the reason.
  - 5. A workspace with no admin gets the notice at the workspace owner, and a workspace with neither keeps the connection suspended until an owner exists.
  - 6. A test asserts that a call from a suspended connection fails with a stated reason and no data.
  - 7. The suspension is recorded with the installer and the time.
- **Data:** the suspension state.
- **API and events:** the suspension event.
- **UI:** The suspended state and the notice.
- **Repo placement:** `packages/core/src/integrations/connection.ts` (new).
- **Dependencies:** PRM-630, PRM-013, PRM-014.
- **Acceptance:**
  - [ ] Suspension, not deletion.
  - [ ] Admins are notified before the effect.
  - [ ] The effect follows membership end.
  - [ ] A suspended connection makes no calls.
  - [ ] The no admin route is stated.
  - [ ] The call failure test exists.
  - [ ] The suspension is recorded.
- **Test plan:** a departure test, a notice timing test, a no admin test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice is Arabic with the count in Arabic digits.

### PRM-632 Taking over a suspended connection

- **Parent / sub-features:** parent PRM-630
- **What it does:** An admin can take over a connection, and the takeover is a new consent rather than a silent handover.
- **Rules and edge cases:**
  - 1. The takeover is available to a workspace admin with the scopes the connection needs, and it creates a new consent record.
  - 2. The new consent shows the scopes the app holds, and the admin must confirm each scope group.
  - 3. The takeover does not widen the scopes, and a scope the app never held is not added.
  - 4. The app is told of the new installer through its own event, so it can update its records.
  - 5. The old record is kept with its installer and suspension time, so the history is not rewritten.
  - 6. A test asserts that a takeover with fewer scopes than the app holds is refused rather than silently narrowing the app.
  - 7. The takeover is recorded with the old and new installer.
- **Data:** the new consent record.
- **API and events:** the installer change event.
- **UI:** The takeover screen with scope groups.
- **Repo placement:** `packages/core/src/integrations/connection.ts` (new).
- **Dependencies:** PRM-630, PRM-631, PRM-503.
- **Acceptance:**
  - [ ] Takeover creates a new consent.
  - [ ] Scope groups are confirmed.
  - [ ] No scope widening.
  - [ ] The app receives an installer change event.
  - [ ] The old record is kept.
  - [ ] The narrowing refusal test exists.
  - [ ] The takeover is recorded with both installers.
- **Test plan:** a takeover test, a scope test, an event test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The scope group labels are short Arabic phrases.

### PRM-633 A connection installed by a service account

- **Parent / sub-features:** parent PRM-630; children PRM-440
- **What it does:** A service account connection has a named responsible person, and it suspends when that person leaves just as a personal one does.
- **Rules and edge cases:**
  - 1. The connection names a responsible person at install, chosen from the workspace admins.
  - 2. The responsible person is shown in the app list next to the service account.
  - 3. When the responsible person leaves, the connection suspends and the admins are notified, exactly as PRM-631 states.
  - 4. A service account cannot be its own responsible person, so a connection always has a human owner.
  - 5. A test asserts that a service account install without a responsible person is refused.
  - 6. The responsible person does not need the scopes personally, because the service account holds them, and the record says so.
  - 7. Changing the responsible person is a takeover with the same consent rules (PRM-632).
- **Data:** the responsible person on the record.
- **API and events:** none.
- **UI:** The responsible person in the app list.
- **Repo placement:** `packages/core/src/integrations/connection.ts` (new).
- **Dependencies:** PRM-440, PRM-630, PRM-632.
- **Acceptance:**
  - [ ] A responsible person is required.
  - [ ] It is shown in the app list.
  - [ ] Departure suspends the connection.
  - [ ] The service account cannot be its own owner.
  - [ ] The refusal test exists.
  - [ ] The record states who holds the scopes.
  - [ ] Changing the person uses the takeover rules.
- **Test plan:** an install test, a departure test, a change test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The app list line is Arabic.

### PRM-634 What the app is told and when

- **Parent / sub-features:** parent PRM-630
- **What it does:** The app learns about a suspension, a takeover, and a revocation through its own events, and it never learns who left or why.
- **Rules and edge cases:**
  - 1. The events are: connection suspended, connection resumed with a new installer, and connection revoked.
  - 2. No event names the departed person, and the suspension event carries only the workspace and the connection id.
  - 3. The app is expected to stop calling on suspension, and a call after the event fails at the product's side regardless.
  - 4. Events are delivered at least once, and the app must tolerate a duplicate by event id.
  - 5. An app that is unreachable gets retries for 24 hours and then the event is dropped, and the app learns the state on its next call.
  - 6. A test asserts that the suspension event payload contains no person field.
  - 7. The event list is one enum with a documented payload per kind.
- **Data:** the event payloads.
- **API and events:** the three event kinds.
- **UI:** None; this is an app facing rule.
- **Repo placement:** `packages/core/src/integrations/events.ts` (new).
- **Dependencies:** PRM-125, PRM-630, PRM-632.
- **Acceptance:**
  - [ ] Three event kinds exist.
  - [ ] No event names a person.
  - [ ] Calls after suspension fail anyway.
  - [ ] Delivery is at least once with ids.
  - [ ] Retries run 24 hours.
  - [ ] The payload test exists.
  - [ ] The enum is documented.
- **Test plan:** a payload test per kind, a duplicate delivery test, a retry test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has no integration event kinds.
- **Arabic and RTL:** Not applicable to payloads; app facing text is English.

### PRM-635 A connection that reads a lot

- **Parent / sub-features:** parent PRM-630; children PRM-012
- **What it does:** A connection has a read budget, and hitting it suspends the connection rather than throttling one call at a time.
- **Rules and edge cases:**
  - 1. The budget is a stated number of reads per hour per connection, with a default of 10,000 and a workspace maximum.
  - 2. Exceeding the budget once returns a rate limit response with a retry time, and exceeding it three times in an hour suspends the connection.
  - 3. The suspension notice goes to the admins with the read count and one action to resume.
  - 4. A resumed connection starts with a fresh budget and the same scopes.
  - 5. The budget is per connection, so two connections from the same app have separate budgets.
  - 6. A test asserts that the third overrun suspends and the first two do not.
  - 7. The limits state that a connection with a large budget can read a lot of content, and that a narrow scope is the real control.
- **Data:** the read counts and the overrun count.
- **API and events:** the rate limit response.
- **UI:** The resume action and the notice.
- **Repo placement:** `packages/core/src/integrations/connection.ts` (new).
- **Dependencies:** PRM-012, PRM-630, PRM-639.
- **Acceptance:**
  - [ ] The default budget and maximum are stated.
  - [ ] One overrun returns a retry time.
  - [ ] Three overruns suspend.
  - [ ] The notice has counts and a resume action.
  - [ ] Resuming resets the budget.
  - [ ] Budgets are per connection.
  - [ ] The three overrun test exists.
- **Test plan:** a budget boundary test, a suspension test, a resume test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice is Arabic with counts in Arabic digits.

### PRM-636 Revoking a connection

- **Parent / sub-features:** parent PRM-630
- **What it does:** Revocation is immediate, deletes the token, and keeps the record of what the connection did.
- **Rules and edge cases:**
  - 1. An admin or the installing person can revoke, and the revoke takes effect on the next call.
  - 2. The token is deleted and the app receives the revoked event.
  - 3. The connection record stays with its scopes, installer, and revoke time, and its history stays in the audit log.
  - 4. A revoke does not delete content the connection created, because that content belongs to the workspace.
  - 5. A revoked connection cannot be resumed, and a new install is a new record.
  - 6. A test asserts that a call after revoke fails and that the record still exists.
  - 7. The revoke is recorded with the actor and the reason class if one was given.
- **Data:** the revoke time and actor.
- **API and events:** the revoked event.
- **UI:** The revoke action and its confirmation.
- **Repo placement:** `packages/core/src/integrations/connection.ts` (new).
- **Dependencies:** PRM-630, PRM-634, PRM-125.
- **Acceptance:**
  - [ ] Two actors can revoke.
  - [ ] The token is deleted and the event sent.
  - [ ] The record and history are kept.
  - [ ] Created content is untouched.
  - [ ] No resume after revoke.
  - [ ] The post revoke call test exists.
  - [ ] The actor and reason are recorded.
- **Test plan:** a revoke test, a content retention test, an event test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The confirmation is one Arabic sentence.

### PRM-637 A connection whose scopes were narrowed by a policy

- **Parent / sub-features:** parent PRM-630; children PRM-100
- **What it does:** A policy can remove a scope from every connection, and the connections keep working with what remains.
- **Rules and edge cases:**
  - 1. The policy removes a scope class, such as download or external share, from every connection in the workspace.
  - 2. Affected connections keep their other scopes and receive a scope changed event.
  - 3. A call that needs the removed scope fails with a policy reason, and the app is told the class and not the policy author.
  - 4. The change is recorded with the count of affected connections.
  - 5. A policy that removes a scope an app needs to function leaves the connection suspended rather than failing every call, and the admins are told.
  - 6. A test asserts that a removed scope cannot be restored by a reinstall while the policy is active.
  - 7. The narrowing never adds a scope and never changes the installer.
- **Data:** the effective scopes per connection.
- **API and events:** the scope changed event.
- **UI:** The app list showing the effective scopes.
- **Repo placement:** `packages/core/src/integrations/connection.ts` (new).
- **Dependencies:** PRM-100, PRM-630, PRM-634.
- **Acceptance:**
  - [ ] A policy can remove a scope class.
  - [ ] Other scopes survive and the event is sent.
  - [ ] The failure names the class, not the author.
  - [ ] The affected count is recorded.
  - [ ] A needed scope loss suspends and notifies.
  - [ ] The reinstall test exists.
  - [ ] Narrowing never adds a scope.
- **Test plan:** a policy test, a suspension test, a reinstall test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The app list labels are Arabic.

### PRM-638 An app that asks for everything

- **Parent / sub-features:** parent PRM-630
- **What it does:** A broad scope request is shown as broad, and the person cannot approve it in one tap without seeing the classes.
- **Rules and edge cases:**
  - 1. The consent screen lists scope classes in plain words, one line each, with no marketing text from the app.
  - 2. A request covering every class shows a summary line that says the app can read and change everything the person can.
  - 3. Approval requires expanding the class list once, and the expand state is not remembered across installs.
  - 4. The app cannot pre select classes, and the person can approve a subset where the app allows it.
  - 5. A workspace policy can cap the classes any app may request, and a request above the cap is refused at install.
  - 6. A test asserts that the summary line appears for a full scope request and not for a narrow one.
  - 7. The consent record stores the classes approved, so a later review can see the person approved a broad set.
- **Data:** the approved classes.
- **API and events:** none.
- **UI:** The consent screen with expandable classes.
- **Repo placement:** `apps/web/src/components/integrations/consent.tsx` (new).
- **Dependencies:** PRM-630, PRM-100, PRM-503.
- **Acceptance:**
  - [ ] Classes are listed in plain words.
  - [ ] The full scope summary line exists.
  - [ ] Expanding is required once.
  - [ ] No pre selection and subsets where allowed.
  - [ ] A policy cap is enforced.
  - [ ] The summary line test exists.
  - [ ] Approved classes are stored.
- **Test plan:** a consent test, a cap test, a summary line test.
- **Sources:** our design.
- **Baseline:** `[ ]` no integration consent screen exists.
- **Arabic and RTL:** The class lines are Arabic and the app name stays in Latin characters.

### PRM-639 What an integration cannot promise

- **Parent / sub-features:** parent PRM-630
- **What it does:** The limits are stated, because an install feels like a bounded grant and a token is not.
- **Rules and edge cases:**
  - 1. It cannot limit what an app does with content once it has read it, and the scope is the only control.
  - 2. It cannot stop an app from storing a copy outside the product.
  - 3. It cannot promise that a departing installer's app holds no copy, and suspension only stops future calls.
  - 4. It cannot prevent a broad scope from being broad, which is why the consent screen names the classes.
  - 5. It cannot detect an app that behaves differently from its description.
  - 6. It cannot revoke a token the app obtained outside the product, and the limits say the app list covers only installs made here.
  - 7. Nothing here weakens a permission check, and a conflict between a convenient integration and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the integrations help.
- **Repo placement:** `packages/core/src/integrations/connection.ts` (new).
- **Dependencies:** PRM-630, PRM-631, PRM-636.
- **Acceptance:**
  - [ ] The read content limit is stated.
  - [ ] The copy limit is stated.
  - [ ] The departing installer limit is stated.
  - [ ] The broad scope limit is stated.
  - [ ] The behaviour limit is stated.
  - [ ] The outside token limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
