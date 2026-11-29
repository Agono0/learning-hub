# 11.37 The assistant is a principal too

An assistant that reads and writes content needs a permission story of its own. These entries set what it may read, what it may do unasked, and what it must never see.

### PRM-410 The assistant acts as the person, never above them

- **Parent / sub-features:** children PRM-411 (read scope), PRM-414 (confirmations), PRM-419 (limits)
- **What it does:** Every assistant request runs with the asking person's permissions, and the assistant has no standing access of its own.
- **Rules and edge cases:**
  - 1. The assistant resolves permissions for the asking person at request time, the same way an automation does (PRM-300).
  - 2. It has no service account, no stored token, and no permission that survives the request.
  - 3. A person's role change narrows the assistant on the next request, with no cache of its own.
  - 4. The assistant cannot read a workspace the person is not a member of, even when the request names one.
  - 5. The assistant cannot act for a person who is not present in the conversation; there is no acting on behalf of an absent member.
  - 6. A test asserts that a request from a removed member fails at the permission layer and that no assistant-specific bypass exists.
- **Data:** none new; `assistant_requests` (new): `id`, `actor_id`, `workspace_id`, `created_at`, `outcome`.
- **API and events:** `POST /api/assistant/query`; audit `assistant.request` with the outcome.
- **UI:** The assistant panel with the person's own name on it.
- **Repo placement:** `packages/core/src/assistant/principal.ts` (new), `packages/core/src/permissions/index.ts` (verified).
- **Dependencies:** PRM-004, PRM-300, PRM-313.
- **Acceptance:**
  - [ ] Permissions resolve per request.
  - [ ] No standing access exists.
  - [ ] Role changes apply immediately.
  - [ ] Foreign workspaces are refused.
  - [ ] No acting for absent members.
  - [ ] The removed-member test exists.
- **Test plan:** handler tests for each case, a code check for a bypass path.
- **Sources:** our design.
- **Baseline:** `[ ]` no assistant principal exists.
- **Arabic and RTL:** The panel is Arabic and names the person, not a generic assistant identity.

### PRM-411 What one request may read

- **Parent / sub-features:** parent PRM-410; children PRM-412 (consent)
- **What it does:** A request reads only the items it names plus what the person can see in the current view, and it says which items it used.
- **Rules and edge cases:**
  - 1. Named items are read after a permission check per item (PRM-380).
  - 2. Context from the current view is limited to what the person has open, and the request states the count.
  - 3. The assistant never scans the whole workspace to answer a question, even when asked to.
  - 4. The response lists the items it used, so the person can see the basis.
  - 5. An item the person cannot read is not used silently; the response says it was not available.
  - 6. A test asserts the used-items list and the refusal to scan a whole workspace.
- **Data:** `assistant_requests.read_item_ids`.
- **API and events:** the response carries `used_items`.
- **UI:** The used-items list under the answer.
- **Repo placement:** `packages/core/src/assistant/principal.ts` (new).
- **Dependencies:** PRM-411, PRM-380, PRM-320.
- **Acceptance:**
  - [ ] Named items are checked per item.
  - [ ] View context is bounded and counted.
  - [ ] No workspace-wide scan.
  - [ ] Used items are listed.
  - [ ] Unavailable items are stated.
  - [ ] The no-scan test exists.
- **Test plan:** handler tests with a mixed fixture, UI test for the list.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The used-items list is Arabic labels with item titles as written.

### PRM-412 Consent for the assistant in a workspace

- **Parent / sub-features:** parent PRM-411; children PRM-413 (no widening)
- **What it does:** An assistant is off until a person turns it on for themselves, and a workspace owner can turn it off for the whole workspace.
- **Rules and edge cases:**
  - 1. Personal default is off, and turning it on states what content is sent and to whom (ENC-340 covers the provider side).
  - 2. A workspace setting `assistant_allowed` can forbid it, and then the personal toggle is absent rather than disabled.
  - 3. A guest never gets the assistant, because a guest grant is narrower than the assistant's read pattern.
  - 4. Turning it off deletes the person's assistant history on the next request, not later.
  - 5. The consent is per person and per workspace, and it is recorded with a version so a material change to the assistant asks again.
  - 6. A test asserts the off default, the workspace override, the guest refusal, and the re-consent on a version change.
- **Data:** `assistant_consents` (new): `id`, `actor_id`, `workspace_id`, `version`, `created_at`, `revoked_at`.
- **API and events:** audit `assistant.consent_granted`, `assistant.consent_revoked`.
- **UI:** The assistant settings with the consent text.
- **Repo placement:** `packages/core/src/assistant/principal.ts` (new).
- **Dependencies:** PRM-412, PRM-007, PRM-280.
- **Acceptance:**
  - [ ] Off is the default.
  - [ ] A workspace can forbid it.
  - [ ] Guests never get it.
  - [ ] Revocation deletes history.
  - [ ] Consent is versioned.
  - [ ] The re-consent test exists.
- **Test plan:** handler tests per case, UI test for the consent text.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The consent text is Arabic and names what is sent in its first sentence.

### PRM-413 The assistant never widens access

- **Parent / sub-features:** parent PRM-410; children PRM-416 (citations)
- **What it does:** The assistant cannot be asked to reveal, summarise or infer content the person could not open themselves.
- **Rules and edge cases:**
  - 1. A request to summarise a denied item is refused with the item id and the ordinary denial reason.
  - 2. An inference from readable items is allowed, and the answer must cite the items it came from.
  - 3. The assistant never names a member of a group the person cannot see, even when the answer would be clearer.
  - 4. It never reveals the existence of a workspace the person is not in, and a question about one gets the same answer as about a nonexistent workspace.
  - 5. A test asserts the denial path and the group-membership case.
  - 6. A test asserts identical answers for a hidden workspace and a nonexistent one.
- **Data:** none new.
- **API and events:** refusal code `not_available` with the item id.
- **UI:** The refusal line under the answer.
- **Repo placement:** `packages/core/src/assistant/principal.ts` (new).
- **Dependencies:** PRM-413, PRM-380, PRM-385.
- **Acceptance:**
  - [ ] Denied items are refused by name.
  - [ ] Inferences cite their items.
  - [ ] Group membership is not revealed.
  - [ ] Hidden workspaces are not revealed.
  - [ ] The denial test exists.
  - [ ] The identical-answer test exists.
- **Test plan:** handler tests with fixtures, a unit test for citation enforcement.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal line is Arabic and shows the item id in Western characters.

### PRM-414 Actions the assistant must confirm

- **Parent / sub-features:** parent PRM-410; children PRM-415 (memory)
- **What it does:** The assistant can draft freely and can only write after the person confirms, and the confirmation names the exact change.
- **Rules and edge cases:**
  - 1. Reads and drafts need no confirmation.
  - 2. Any write needs a confirmation that shows the target item and the diff, and the write is attributed to the person, not to the assistant.
  - 3. A bulk write (more than one item, or more than 20 changed lines) needs a second confirmation that states the count, stated as a proposal.
  - 4. The assistant can never delete, share, change permissions or invite, regardless of confirmation.
  - 5. A confirmed write is recorded with `via_assistant` so the audit shows how it happened.
  - 6. A test asserts the diff in the confirmation, the bulk threshold, and that delete and share are refused.
- **Data:** `audit_events.via_assistant` boolean.
- **API and events:** `POST /api/assistant/apply`; refusal code `assistant_forbidden_action`.
- **UI:** The confirmation card with the diff.
- **Repo placement:** `packages/core/src/assistant/principal.ts` (new).
- **Dependencies:** PRM-414, PRM-313, PRM-322.
- **Acceptance:**
  - [ ] Drafts need no confirmation.
  - [ ] Writes show target and diff.
  - [ ] The bulk threshold is 20 lines by proposal.
  - [ ] Four actions are always refused.
  - [ ] Writes are marked `via_assistant`.
  - [ ] The refusal test exists.
- **Test plan:** handler tests per action, UI test for the diff card.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The diff card keeps code left to right and prose right to left in the same card.

### PRM-415 Assistant memory

- **Parent / sub-features:** parent PRM-414; children PRM-417 (logs)
- **What it does:** The assistant keeps no memory of its own, and anything it remembers is a record the person can see and delete.
- **Rules and edge cases:**
  - 1. No memory exists outside records; a "remember this" produces a record in a stated collection.
  - 2. The person can list, edit and delete those records like any other.
  - 3. Memory records are encrypted like content (ENC-030) and are not sent to a provider unless the request needs them, which the used-items list shows.
  - 4. Turning the assistant off does not delete memory records, and the settings say so, because deleting a person's notes on their behalf is not the assistant's decision.
  - 5. A memory record never stores a credential, a token or a password, and a request that tries is refused.
  - 6. A test asserts the record path, the no-credential rule, and that memory survives turning the assistant off.
- **Data:** memory records in a reserved collection with `assistant_memory` marker.
- **API and events:** audit `assistant.memory_written`.
- **UI:** The memory collection view with edit and delete.
- **Repo placement:** `packages/core/src/assistant/memory.ts` (new).
- **Dependencies:** PRM-415, ENC-030, PRM-412.
- **Acceptance:**
  - [ ] No memory outside records.
  - [ ] Records are listable and deletable.
  - [ ] Memory is encrypted and only sent when used.
  - [ ] Turning off keeps memory and says so.
  - [ ] Credentials are refused.
  - [ ] The credential test exists.
- **Test plan:** handler tests for the record path, unit test for the refusal.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The memory view is Arabic and the records follow their own direction.

### PRM-416 Citations and restricted items

- **Parent / sub-features:** parent PRM-413; children PRM-418 (guest contexts)
- **What it does:** An answer cites the items it used with links the person can open, and a citation to an item that later becomes restricted stops resolving.
- **Rules and edge cases:**
  - 1. Each citation carries the item id and a link that is checked at render time.
  - 2. A citation to an item the person can no longer read renders as "no longer available" and does not show the title.
  - 3. The answer text itself may quote a snippet, and the snippet is generated per PRM-382, so a restricted block is not quoted.
  - 4. A citation list is not stored on the service beyond the request record; it is regenerated with the answer.
  - 5. A test asserts the unavailable rendering and that no title leaks in that state.
  - 6. A test asserts that a restricted block never appears in a quoted snippet.
- **Data:** `assistant_requests.cited_item_ids`.
- **API and events:** none.
- **UI:** The citation list with the unavailable state.
- **Repo placement:** `packages/core/src/assistant/principal.ts` (new).
- **Dependencies:** PRM-416, PRM-382, PRM-413.
- **Acceptance:**
  - [ ] Citations are checked at render.
  - [ ] Unavailable citations show no title.
  - [ ] Snippets follow the snippet rules.
  - [ ] Citation lists are not persisted beyond the request.
  - [ ] The unavailable test exists.
  - [ ] The restricted-block test exists.
- **Test plan:** UI tests for both states, handler test for the citation check.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The unavailable label is Arabic and replaces the title in the same slot.

### PRM-417 What is kept about a request

- **Parent / sub-features:** parent PRM-415; children PRM-419 (limits)
- **What it does:** A request record keeps counts, ids and the outcome, and the prompt text is kept only when the person turns on history.
- **Rules and edge cases:**
  - 1. Always kept: actor id, workspace id, item ids used, outcome, duration bucket, and the assistant version.
  - 2. Kept only with history on: the prompt and the answer, stored encrypted like content.
  - 3. History is off by default and the toggle states what it keeps.
  - 4. The record is kept 30 days for metrics and the history, when on, follows the person's own deletion like any record.
  - 5. The provider request log is separate and is covered by ENC-340, and this record never contains the provider's raw response.
  - 6. A test asserts the field set with history off and on, and that turning history off deletes existing history on the next request.
- **Data:** `assistant_requests` fields; history records in the vault.
- **API and events:** audit `assistant.request` without prompt text.
- **UI:** The history toggle and the request list.
- **Repo placement:** `packages/core/src/assistant/principal.ts` (new).
- **Dependencies:** PRM-417, ENC-340, PRM-412.
- **Acceptance:**
  - [ ] Five fields are always kept.
  - [ ] Prompt and answer need history on.
  - [ ] History is off by default.
  - [ ] The 30 day metric window applies.
  - [ ] No provider raw response is stored here.
  - [ ] The field-set test exists.
- **Test plan:** unit test over the record, handler test for the toggle.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The history toggle text is Arabic and names what is stored.

### PRM-418 The assistant around guests and shared screens

- **Parent / sub-features:** parent PRM-416; children PRM-419 (limits)
- **What it does:** The assistant does not run in a guest session or an anonymous view, and it warns once when the person is presenting their screen.
- **Rules and edge cases:**
  - 1. A guest session has no assistant, and the endpoint refuses a guest principal.
  - 2. An anonymous visitor has no assistant and no entry point for one.
  - 3. A simulated session (PRM-321) cannot use the assistant, because the assistant would act as the simulated person.
  - 4. When the app detects screen sharing or presenting, it shows a one-time reminder that the assistant panel is visible.
  - 5. A support session (PRM-360) cannot use the assistant on the person's behalf.
  - 6. A test asserts the guest, anonymous, simulated and support refusals.
- **Data:** none new.
- **API and events:** refusal code `assistant_unavailable_principal`.
- **UI:** The presenting reminder.
- **Repo placement:** `packages/core/src/assistant/principal.ts` (new).
- **Dependencies:** PRM-418, PRM-007, PRM-321, PRM-360.
- **Acceptance:**
  - [ ] Guests are refused.
  - [ ] Anonymous visitors have no entry point.
  - [ ] Simulated sessions are refused.
  - [ ] The presenting reminder appears once.
  - [ ] Support sessions are refused.
  - [ ] The four refusals are tested.
- **Test plan:** handler tests per principal, UI test for the reminder.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The reminder is one Arabic sentence and sits at the top of the panel.

### PRM-419 What assistant permissions cannot guarantee

- **Parent / sub-features:** parent PRM-410
- **What it does:** The spec states what the assistant's permission model does not cover, so an answer is not read as an authority.
- **Rules and edge cases:**
  - 1. An answer can be wrong about content the person can read, and correctness is not a permission property.
  - 2. A cited item can change after the answer, so a citation is a pointer and not a snapshot.
  - 3. The permission model cannot stop a person from pasting restricted content into a request themselves.
  - 4. It cannot stop a provider from retaining what it was sent; that is ENC-340 and it is a separate promise.
  - 5. It cannot detect a person sharing their screen while the assistant panel is open beyond the one-time reminder.
  - 6. A test asserts the limits text lists these five points and that the assistant panel links to it.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the assistant help.
- **Repo placement:** `packages/core/src/assistant/principal.ts` (new).
- **Dependencies:** PRM-410, PRM-416, ENC-340.
- **Acceptance:**
  - [ ] Wrongness is stated.
  - [ ] Citations are pointers.
  - [ ] Pasting is out of scope.
  - [ ] Provider retention is separate.
  - [ ] Screen sharing is only reminded.
  - [ ] The limits test exists.
- **Test plan:** unit test on the constant, manual read with a reviewer.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The five limits are Arabic sentences, each naming one case.
