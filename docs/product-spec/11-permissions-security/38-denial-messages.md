# 11.38 Saying no well

A denial is the most-read security copy in the product. These entries set its shape, what it may reveal, and how it stays consistent across surfaces.

### PRM-420 The shape of a denial

- **Parent / sub-features:** children PRM-421 (leaks), PRM-422 (consistency), PRM-429 (limits)
- **What it does:** Every denial has three parts: what happened, why in one clause, and what the person can do next.
- **Rules and edge cases:**
  - 1. What happened names the action and the item in the person's own words, not the internal permission id.
  - 2. Why is one clause drawn from the explanation reasons (PRM-320), such as "your role does not include sharing".
  - 3. The next step is one of: ask an owner, request access, open the item in a workspace where they can act, or nothing when there is no route.
  - 4. The message never contains a stack trace, a code without words, or the word "forbidden" alone.
  - 5. The internal code appears only in a collapsed details line, for support.
  - 6. A test asserts the three parts are present for every denial code in the taxonomy.
- **Data:** denial copy table keyed by code.
- **API and events:** every refusal code from this folder maps to a copy entry.
- **UI:** The denial component with the three parts.
- **Repo placement:** `packages/core/src/permissions/denial-copy.ts` (new), `apps/web/src/components/denial.tsx` (new).
- **Dependencies:** PRM-320, PRM-422, PRM-160.
- **Acceptance:**
  - [ ] Three parts are present.
  - [ ] The permission id is not the main text.
  - [ ] The next step is one of four kinds.
  - [ ] No stack trace or bare code.
  - [ ] The code is in a collapsed line.
  - [ ] The copy table test exists.
- **Test plan:** unit test over the copy table, UI test for the component.
- **Sources:** our design.
- **Baseline:** `[ ]` no denial copy table exists.
- **Arabic and RTL:** Each part is a separate Arabic sentence so the order survives translation.

### PRM-421 What a denial may not reveal

- **Parent / sub-features:** parent PRM-420; children PRM-385 (existence)
- **What it does:** A denial never confirms that a hidden item exists, who else can see it, or what it contains.
- **Rules and edge cases:**
  - 1. The message uses the id the person supplied and never a title fetched from the item.
  - 2. It never names other people with access, because that is a membership leak.
  - 3. It never states a count of people with access, for the same reason.
  - 4. For an item that does not exist and one that is denied, the message is identical (PRM-385).
  - 5. The collapsed details line carries the code and the request id, and no item metadata.
  - 6. A test asserts the identical message for both cases and the absence of names and counts.
- **Data:** none new.
- **API and events:** none.
- **UI:** The denial component.
- **Repo placement:** `apps/web/src/components/denial.tsx` (new).
- **Dependencies:** PRM-421, PRM-385, PRM-150.
- **Acceptance:**
  - [ ] Only the supplied id is echoed.
  - [ ] No names of others.
  - [ ] No counts.
  - [ ] Nonexistent and denied are identical.
  - [ ] Details carry code and request id only.
  - [ ] The identical-message test exists.
- **Test plan:** handler test comparing both cases, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The echoed id sits in a left-to-right run inside the Arabic sentence.

### PRM-422 The same denial everywhere

- **Parent / sub-features:** parent PRM-420; children PRM-423 (Arabic)
- **What it does:** One code produces one message on every surface, and a surface that needs different words adds a second sentence rather than rewording the first.
- **Rules and edge cases:**
  - 1. The copy table is the single source, consumed by web, native, CLI and the API's error body.
  - 2. A surface may add a context sentence, and the base sentence stays unchanged.
  - 3. The API error body carries the code, the base message and the request id, so a client can render its own copy from the same table.
  - 4. A client that does not know a code renders the base message and the code, never a generic "something went wrong".
  - 5. A test asserts the API body fields and that each surface renders the base sentence unchanged.
  - 6. A test asserts the unknown-code fallback.
- **Data:** the copy table as a shared package export.
- **API and events:** error body `{code, message, request_id}`.
- **UI:** All denial surfaces.
- **Repo placement:** `packages/core/src/permissions/denial-copy.ts` (new).
- **Dependencies:** PRM-422, PRM-420, PRM-404.
- **Acceptance:**
  - [ ] One table feeds four surfaces.
  - [ ] Context is a second sentence.
  - [ ] The API body has three fields.
  - [ ] Unknown codes fall back to the code plus base text.
  - [ ] The body test exists.
  - [ ] The fallback test exists.
- **Test plan:** handler tests for the body, UI tests per surface.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The table holds both languages side by side, keyed by the same code.

### PRM-423 Denials in Arabic

- **Parent / sub-features:** parent PRM-422; children PRM-424 (accessibility)
- **What it does:** Arabic denial copy is written, not translated, and it keeps the three parts in the same order with the item id in a left-to-right run.
- **Rules and edge cases:**
  - 1. Each Arabic message is written by an Arabic speaker against the code's meaning, not converted word by word from English.
  - 2. The three parts are separate sentences, so a translator cannot merge them into one long clause.
  - 3. Numerals in a denial follow the interface numeral setting, and an id stays Western.
  - 4. A quoted title inside a denial follows its own direction, and the sentence around it is not reordered by the renderer.
  - 5. A message length cap of 160 Arabic characters per part keeps the message readable on a phone.
  - 6. A test asserts the three sentences per code in Arabic and the id run direction.
- **Data:** Arabic copy in the same table.
- **API and events:** the API returns the base message in the request's language.
- **UI:** The denial component.
- **Repo placement:** `packages/core/src/permissions/denial-copy.ts` (new).
- **Dependencies:** PRM-423, PRM-422.
- **Acceptance:**
  - [ ] Arabic copy is written, not translated.
  - [ ] Three separate sentences.
  - [ ] Numerals follow the setting.
  - [ ] Ids and titles keep their direction.
  - [ ] The cap is 160 characters per part.
  - [ ] The direction test exists.
- **Test plan:** unit test over the table, a manual read with an Arabic reviewer.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** This entry is the direction-specific rule set for every denial in the product.

### PRM-424 A denial a screen reader can use

- **Parent / sub-features:** parent PRM-423; children PRM-425 (next step)
- **What it does:** A denial is announced when it appears, its three parts are readable in order, and the next-step action is reachable by keyboard.
- **Rules and edge cases:**
  - 1. The message is in a live region so a screen reader announces it without a focus jump.
  - 2. The three parts are separate paragraphs in the accessibility tree, so the reading order is the visual order.
  - 3. The next-step control is a real button or link, focusable, and it is the first focusable element after the message.
  - 4. The collapsed details line is a disclosure with an accessible name, and its content is not announced until opened.
  - 5. Colour is never the only signal, and the message carries an icon with a text alternative.
  - 6. A test asserts the live region, the paragraph structure and the focus order.
- **Data:** none.
- **API and events:** none.
- **UI:** The denial component with its accessibility contract.
- **Repo placement:** `apps/web/src/components/denial.tsx` (new).
- **Dependencies:** PRM-424, PRM-420.
- **Acceptance:**
  - [ ] A live region announces it.
  - [ ] Three paragraphs in the tree.
  - [ ] The action is focusable and first.
  - [ ] The disclosure has a name.
  - [ ] Colour is not the only signal.
  - [ ] The focus-order test exists.
- **Test plan:** accessibility tests in CI, a manual screen reader pass.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The live region announces Arabic with the interface language, and the icon alternative is Arabic.

### PRM-425 Asking for access from the denial

- **Parent / sub-features:** parent PRM-424; children PRM-426 (errors)
- **What it does:** When a request path exists, the denial offers it, and the request goes to the right person with the item and the reason attached.
- **Rules and edge cases:**
  - 1. The request names the item, the permission needed and the person asking, and the requester can add one sentence.
  - 2. The request goes to owners of the workspace, or to the item owner when the item is shared individually.
  - 3. A duplicate request within 7 days is folded into the first one, and the person is told it is pending, stated as a proposal.
  - 4. The recipient sees the request in the workspace inbox with approve and deny, and approve performs the share through the normal path.
  - 5. A denied request does not send a second notice to the requester beyond the decision, and the denial reason is the owner's choice of a short list.
  - 6. A test asserts the routing, the folding, and that approve creates a real share.
- **Data:** `access_requests` (new): `id`, `actor_id`, `item_id`, `permission_id`, `note`, `state`, `decided_by`, `decided_at`.
- **API and events:** `POST /api/access-requests`; audit `access.requested`, `access.request_decided`.
- **UI:** The denial action and the inbox row.
- **Repo placement:** `packages/core/src/permissions/requests.ts` (new), `apps/web/src/server/handlers/access-requests/route.ts` (new).
- **Dependencies:** PRM-425, PRM-420, PRM-030.
- **Acceptance:**
  - [ ] The request carries three facts plus a note.
  - [ ] Routing is owner or item owner.
  - [ ] Duplicates fold for 7 days by proposal.
  - [ ] Approve creates a real share.
  - [ ] One decision notice only.
  - [ ] The routing test exists.
- **Test plan:** handler tests for each route, UI test for the inbox row.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The inbox row is Arabic and the item title keeps its direction.

### PRM-426 When it is an error, not a denial

- **Parent / sub-features:** parent PRM-425; children PRM-427 (logging)
- **What it does:** A failure of the system is never shown as a denial, because a denial tells the person to stop asking and an error tells them to retry.
- **Rules and edge cases:**
  - 1. A permission layer failure returns `permission_unavailable` with a retry action (PRM-398), not a denial.
  - 2. A timeout, a 5xx or a network failure shows the error state with a retry, never the denial component.
  - 3. A denial is only shown when the layer returned a decision, so the two paths are distinct in code and in copy.
  - 4. The error state says what failed in one clause and never suggests asking an owner, because asking will not help.
  - 5. A test asserts that an injected layer failure renders the error state and not the denial.
  - 6. A test asserts the two components share no copy strings.
- **Data:** none.
- **API and events:** `permission_unavailable` (PRM-398).
- **UI:** The error state beside the denial component.
- **Repo placement:** `apps/web/src/components/denial.tsx` (new), `apps/web/src/components/error-state.tsx` (verified area).
- **Dependencies:** PRM-426, PRM-398, PRM-420.
- **Acceptance:**
  - [ ] Layer failure is an error with retry.
  - [ ] Network and 5xx are errors.
  - [ ] Only a decision produces a denial.
  - [ ] The error never suggests asking an owner.
  - [ ] The injected failure test exists.
  - [ ] The no-shared-copy test exists.
- **Test plan:** handler tests with injected failures, a copy string check.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The error clause is Arabic and names the failure in plain words.

### PRM-427 Logging a denial without noise

- **Parent / sub-features:** parent PRM-426; children PRM-428 (review)
- **What it does:** Denials are counted per code and route, and repeated denials by the same actor are sampled so a scripted client cannot flood the log.
- **Rules and edge cases:**
  - 1. The first denial per actor, code and route per minute is logged with the request id.
  - 2. Further denials in that minute increment a counter instead of writing a row.
  - 3. A denial that comes from a policy rule with a review date records the rule id, so the rule can be evaluated later.
  - 4. The log never contains the item title, only the id.
  - 5. A denial rate above 20 per minute for one actor raises a single notice to the actor's own account activity, not to admins.
  - 6. A test asserts the sampling, the counter, and the no-title rule.
- **Data:** counters plus `audit_events` rows for the first denial.
- **API and events:** audit `permission.denied` with the sampling rule.
- **UI:** The account activity list.
- **Repo placement:** `packages/core/src/permissions/denials.ts` (new).
- **Dependencies:** PRM-427, PRM-160, PRM-358.
- **Acceptance:**
  - [ ] First per minute is logged.
  - [ ] The rest are counted.
  - [ ] Rule ids are recorded.
  - [ ] No titles in the log.
  - [ ] The 20 per minute notice is actor-facing.
  - [ ] The sampling test exists.
- **Test plan:** unit tests with a fake clock, handler test for the notice.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The activity row is Arabic and names the code in words.

### PRM-428 Reviewing denial copy

- **Parent / sub-features:** parent PRM-427; children PRM-429 (limits)
- **What it does:** Denial copy is reviewed with the security copy rule before release, and a message that claims more than the system does fails the review.
- **Rules and edge cases:**
  - 1. Each message is checked for the three parts, the leak rules and the length cap.
  - 2. A message may not promise that content is safe, that access is impossible, or that a person cannot be identified.
  - 3. The review covers both languages, and a message that exists in one language only fails.
  - 4. The reviewer list is recorded per release, so a question about who approved the words has an answer.
  - 5. A changed code needs a new review, and the copy table records the review date per code.
  - 6. A test asserts every code has a review date and both languages.
- **Data:** copy table with `reviewed_at` per code.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/permissions/denial-copy.ts` (new).
- **Dependencies:** PRM-428, PRM-420, PRM-423.
- **Acceptance:**
  - [ ] Three parts are checked.
  - [ ] Three claim kinds are forbidden.
  - [ ] Both languages are required.
  - [ ] Reviewers are recorded per release.
  - [ ] Changes need a new review.
  - [ ] The review-date test exists.
- **Test plan:** unit test over the table, a release checklist item.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The Arabic review is a separate pass with its own reviewer.

### PRM-429 What good copy cannot fix

- **Parent / sub-features:** parent PRM-420
- **What it does:** The spec states what a well-written denial cannot change, so the copy is not treated as a fix for a bad rule.
- **Rules and edge cases:**
  - 1. Clear copy does not make a wrong denial right; the rule still has to be correct.
  - 2. It does not stop a person from being frustrated by a rule they disagree with.
  - 3. It does not replace the request path when no owner is reachable.
  - 4. It does not make a hidden item's existence unknowable if other surfaces leak it, so the leak rules are tested across the product.
  - 5. It does not survive a missing translation, which is why the table test covers both languages.
  - 6. A test asserts the limits text lists these five points and that the contributor guide links to it.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/permissions/denial-copy.ts` (new).
- **Dependencies:** PRM-420, PRM-421, PRM-425.
- **Acceptance:**
  - [ ] Wrong rules are stated.
  - [ ] Frustration is stated.
  - [ ] Unreachable owners are stated.
  - [ ] Other leaks are stated.
  - [ ] Missing translations are stated.
  - [ ] The limits test exists.
- **Test plan:** unit test on the constant, a read-through with a reviewer.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The five limits are Arabic sentences for the contributor guide.
