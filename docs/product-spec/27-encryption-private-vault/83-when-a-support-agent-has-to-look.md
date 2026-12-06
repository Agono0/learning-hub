# 27.83 When a support agent has to look

**Baseline recheck, 2026-12-05, main 02520e002e:** 7 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/admin/member-usage.ts` exists and the import graph reaches it; `packages/core/tests/member-usage.test.ts` imports it; not driven in a browser.

Support sometimes needs to see what a person sees. These entries say how that access is granted, bounded, and recorded.

### ENC-820 Support access needs the person's agreement

- **Parent / sub-features:** children ENC-821 (scope), ENC-825 (record), ENC-829 (limits)
- **What it does:** A support agent gets access to a vault item only after the owner agrees in the product, and the agreement names the agent and the items.
- **Rules and edge cases:**
  - 1. The agent starts a request, and the owner sees it with the agent's name, the reason, and the item list.
  - 2. The owner agrees with one action, and the agreement covers only those items for a stated window.
  - 3. The agreement wraps the item keys to the agent's identity, which is a separate key pair from any person's (ENC-770).
  - 4. A test asserts that no item opens for an agent without an agreement.
  - 5. The owner can refuse, and the refusal is recorded and shown to the agent as a refusal without a reason.
  - 6. An agreement for a workspace owned item also needs a workspace admin, and the screen names both approvals.
  - 7. The limits say that a person can be persuaded to agree, and the product records the agreement and not the conversation around it.
- **Data:** the agreement row.
- **API and events:** the access agreed event.
- **UI:** The request with agent name and item list.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-010, ENC-770, ENC-821.
- **Acceptance:**
  - [ ] The request names agent, reason and items.
  - [ ] The window is stated.
  - [ ] The wrap goes to the agent identity.
  - [ ] The no agreement test exists.
  - [ ] A refusal is recorded.
  - [ ] Workspace items need an admin too.
  - [ ] The persuasion limit is stated.
- **Test plan:** an agreement test, a refusal test, an admin test.
- **Sources:** our design.
- **Baseline:** `[~]` support access is described and not built. What exists is the vault's own access log and the permission guard: the vault's own access log and the permission guard: `ACCESS_LOG_ACTIONS` (`packages/core/src/private-vault/access-log.ts:11`), `AccessAction` (25), `ACCESS_LOG_MAX_ROWS = 500` (28), `ACCESS_LOG_RETENTION_DAYS = 90` (29), and `decideAccess` (`packages/core/src/permissions/guard.ts:27`). `supportAccess|supportWindow|impersonat` returns zero files across `packages/core/src/private-vault/` and `apps/web/src/server/handlers/vault`, with `ACCESS_LOG_ACTIONS`, `decideAccess` and the retention constants above named as what exists.
- **Arabic and RTL:** The request is Arabic.

### ENC-821 What a support agent may see

- **Parent / sub-features:** parent ENC-820
- **What it does:** An agent sees the agreed items and the technical facts about them, and never other items in the vault.
- **Rules and edge cases:**
  - 1. The scope is the agreed items, and the agent's list shows exactly those.
  - 2. The agent sees the item's name, size, and sync state, and the body only when the agreement included it.
  - 3. The agreement has two levels: technical facts only, and full content.
  - 4. A test asserts that a technical only agreement does not open the body.
  - 5. The agent cannot list the vault's other items, and a search by the agent covers the agreed items only.
  - 6. The agent cannot change, share, or delete anything, at either level.
  - 7. The limits say that a name can reveal a lot on its own, and the technical level is not a safe level for a sensitive name.
- **Data:** the level on the agreement.
- **API and events:** none.
- **UI:** The two levels.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-820, ENC-710, PRM-040.
- **Acceptance:**
  - [ ] The scope is the agreed items.
  - [ ] Name, size and state are visible.
  - [ ] Two levels exist.
  - [ ] The technical only test exists.
  - [ ] No listing or search outside scope.
  - [ ] No writes at either level.
  - [ ] The name limit is stated.
- **Test plan:** a scope test, a level test, a write refusal test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/support-access.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no support identity, so nothing scopes what it may see. The nearest piece is `decideAccess` (`packages/core/src/permissions/guard.ts:27`), which decides for a workspace member.
- **Arabic and RTL:** The level labels are Arabic.

### ENC-822 A support window that ends

- **Parent / sub-features:** parent ENC-820
- **What it does:** An agreement lasts a stated window of at most 24 hours, and the wrap is removed when it ends.
- **Rules and edge cases:**
  - 1. The window is chosen at request time from three fixed lengths: one hour, eight hours, and 24 hours.
  - 2. At the end the wrap rows are removed and the agent's next request is denied.
  - 3. A wrap already fetched stays usable, per the withdrawal rule, and the screen says so (ENC-772).
  - 4. A test asserts that the agent is denied after the window.
  - 5. The owner can end the window early, and that is one action.
  - 6. An agent can end it early too, which is recorded as the agent's own act.
  - 7. The limits say that ending a window is a permission change and not a cryptographic one, and rotation is the only complete end.
- **Data:** the window and its end.
- **API and events:** the access ended event.
- **UI:** The three window lengths.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-820, ENC-772, ENC-821.
- **Acceptance:**
  - [ ] Three lengths exist and 24 hours is the cap.
  - [ ] Wraps are removed at the end.
  - [ ] A fetched wrap stays usable and is stated.
  - [ ] The denial test exists.
  - [ ] The owner can end it early.
  - [ ] The agent can end it early.
  - [ ] The rotation limit is stated.
- **Test plan:** a window test, an early end test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/support-access.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no support window to end. `ACCESS_LOG_RETENTION_DAYS = 90` (`packages/core/src/private-vault/access-log.ts:29`) bounds the record rather than the access.
- **Arabic and RTL:** The lengths use Arabic digits.

### ENC-823 A support agent who asks for more

- **Parent / sub-features:** parent ENC-820
- **What it does:** A second request inside an open window is refused, and a request for more items needs a new agreement.
- **Rules and edge cases:**
  - 1. One open agreement per agent and vault at a time, so a person is not asked twice in a row.
  - 2. A wider scope needs a new request after the first ends, and the owner sees the previous agreement in the request.
  - 3. A request for the same items at a higher level is a new request, since the level is part of the scope.
  - 4. A test asserts that a second request is refused while one is open.
  - 5. The refusal tells the agent to wait for the window to end, and no notice reaches the owner.
  - 6. A request that repeats three times in a day shows a count to the owner, which helps notice pressure.
  - 7. The limits say that the product cannot judge whether a request is reasonable, and the count is the only signal.
- **Data:** the request count per day.
- **API and events:** the request refused event.
- **UI:** The count on the owner's request screen.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-820, ENC-822, PRM-614.
- **Acceptance:**
  - [ ] One open agreement per agent and vault.
  - [ ] A wider scope needs a new request.
  - [ ] A higher level is a new request.
  - [ ] The second request test exists.
  - [ ] No notice to the owner for a refusal.
  - [ ] Three repeats show a count.
  - [ ] The reasonableness limit is stated.
- **Test plan:** a repeat test, a scope test, a count test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/support-access.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no escalation request. The nearest piece is `decideAccess` (`packages/core/src/permissions/guard.ts:27`), which answers a single question once.
- **Arabic and RTL:** The count uses Arabic digits.

### ENC-824 A support agent on a shared device

- **Parent / sub-features:** parent ENC-820
- **What it does:** The agent's client keeps the agreed item keys in memory only and clears them when the agreement ends or the session closes.
- **Rules and edge cases:**
  - 1. The agent's client does not cache decrypted content to disk, and it says so in its own help.
  - 2. The keys are cleared at the end of the window, at sign out, and at session end.
  - 3. A crash clears them with the process, and nothing is written to a recovery file.
  - 4. A test asserts that no decrypted content is written to the agent's storage.
  - 5. The agent's client shows the remaining window in one line, so an agent knows when access will end.
  - 6. The agent cannot copy content into a note inside the product, since the agent has no workspace of their own.
  - 7. The limits say that a screenshot on the agent's machine is outside the product, and the agent's own policy covers it.
- **Data:** none new.
- **API and events:** none.
- **UI:** The remaining window line.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-820, ENC-822, ENC-556.
- **Acceptance:**
  - [ ] No disk cache of content.
  - [ ] Keys clear at three points.
  - [ ] A crash clears them.
  - [ ] The no disk test exists.
  - [ ] The remaining window is shown.
  - [ ] No internal notes are possible.
  - [ ] The screenshot limit is stated.
- **Test plan:** a disk scan test, a clear test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/support-access.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no shared-device rule for support. `FAILED_ROW_MIN_GAP_MS = 60_000` (`packages/core/src/private-vault/access-log.ts:32`) spaces failed rows and says nothing about a device.
- **Arabic and RTL:** The line is Arabic.

### ENC-825 The record of support access

- **Parent / sub-features:** parent ENC-820
- **What it does:** Every support agreement and every open is recorded with the agent, the items, and the time, and the person can read their own record.
- **Rules and edge cases:**
  - 1. The record has the agent, the items by id, the level, the window, and each open time.
  - 2. The owner sees the record for their own items in one place, without asking support.
  - 3. The record holds no content and no names, so it is not a second copy.
  - 4. A test asserts that the owner's view lists the items by id and not by name.
  - 5. The record is kept for a year, per the audit rule (PRM-420).
  - 6. A workspace admin sees the record for workspace items and not for personal ones.
  - 7. The limits say that the record shows access happened and not what the agent did with it.
- **Data:** the access record.
- **API and events:** the record write.
- **UI:** The owner's access history.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-820, PRM-420, ENC-821.
- **Acceptance:**
  - [ ] Five fields are recorded.
  - [ ] The owner sees their own record.
  - [ ] No content or names are stored.
  - [ ] The id only test exists.
  - [ ] Retention is a year.
  - [ ] Admins see workspace items only.
  - [ ] The what happened limit is stated.
- **Test plan:** a record test, an owner view test, a retention test.
- **Sources:** our design.
- **Baseline:** `[~]` the record exists for vault access and not for support: `ACCESS_LOG_ACTIONS` (`packages/core/src/private-vault/access-log.ts:11`) with `AccessAction` (25), `ACCESS_LOG_MAX_ROWS = 500` (28) and `FAILED_ROW_MIN_GAP_MS = 60_000` (32). Nothing writes a row for a support read.
- **Arabic and RTL:** The history view is Arabic.

### ENC-826 A support agreement for an item under a hold

- **Parent / sub-features:** parent ENC-820; children PRM-790
- **What it does:** A held item can be agreed for support access, and the hold adds one line to the record rather than blocking the access.
- **Rules and edge cases:**
  - 1. The agreement works on a held item, since support access is a read.
  - 2. The record notes the hold, so a later reader knows the item was under one.
  - 3. The agent cannot change or delete the item, per ENC-821, so the hold is not at risk.
  - 4. A test asserts that an agreement on a held item records the hold.
  - 5. A hold placed during an open window is recorded on the window, and the window continues.
  - 6. The owner's agreement screen shows the hold mark before they agree.
  - 7. The limits say that a support agent can see a held item's content, and the hold protects existence and not secrecy.
- **Data:** the hold mark on the record.
- **API and events:** none.
- **UI:** The hold mark on the request.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-820, PRM-790, ENC-825.
- **Acceptance:**
  - [ ] A held item can be agreed.
  - [ ] The record notes the hold.
  - [ ] No change or delete is possible.
  - [ ] The mark test exists.
  - [ ] A later hold is recorded on the window.
  - [ ] The mark shows before agreeing.
  - [ ] The secrecy limit is stated.
- **Test plan:** a hold test, a mark test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/support-access.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no support agreement to hold. The nearest piece is the access log, which records reads after they happen.
- **Arabic and RTL:** The mark is Arabic.

### ENC-827 A support agent whose own account is compromised

- **Parent / sub-features:** parent ENC-820
- **What it does:** An agent's identity can be disabled at once, and every open agreement ends with it.
- **Rules and edge cases:**
  - 1. Disabling the agent identity removes its wraps and ends its agreements.
  - 2. The owners of the ended agreements are told once, in one line, since their agreement is no longer in force.
  - 3. The disabling is recorded with the actor and the time, and it appears in the owners' access history.
  - 4. A test asserts that a disabled agent is denied at its next request.
  - 5. A wrap already fetched stays usable, per ENC-772, and the help says rotation is the remedy.
  - 6. A new agreement needs a new agent identity, which is created by the support team's own admin.
  - 7. The limits say that the product cannot tell a compromised agent from a careless one, and disabling is a manual decision.
- **Data:** the disabled state.
- **API and events:** the identity disabled event.
- **UI:** The owner notice.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-820, ENC-772, ENC-825.
- **Acceptance:**
  - [ ] Disabling removes wraps and agreements.
  - [ ] Owners are told once.
  - [ ] The act is recorded in both places.
  - [ ] The denial test exists.
  - [ ] Fetched wraps stay usable and the remedy is stated.
  - [ ] A new identity is needed.
  - [ ] The manual decision limit is stated.
- **Test plan:** a disable test, a notice test, a record test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/support-access.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: a compromised support account is not a case, because no support identity exists. The nearest piece is `MEMBER_USAGE_VIEW_ALL_CAPABILITY = 'billing.manage'` (`packages/core/src/admin/member-usage.ts:35`), a capability bound to a role.
- **Arabic and RTL:** The notice is Arabic.

### ENC-828 A support agreement the person cannot read

- **Parent / sub-features:** parent ENC-820
- **What it does:** The request screen shows what the agreement will allow in plain words, so a person is not agreeing to a technical term.
- **Rules and edge cases:**
  - 1. The screen lists three consequences: the agent can open these items, for this long, at this level.
  - 2. Each consequence is one short sentence with no jargon, and the level is described by what the agent can see.
  - 3. The screen names the agent's organization, which is set by the support team's admin.
  - 4. A test asserts that the screen has the three consequences.
  - 5. The wording is the same wherever a support agreement appears, so a person learns it once.
  - 6. The screen offers a refuse action as prominent as the agree action.
  - 7. The limits say that the words cannot cover every consequence, and the access history is the record a person can check later.
- **Data:** none.
- **API and events:** none.
- **UI:** The three consequences.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-820, ENC-821, ENC-825.
- **Acceptance:**
  - [ ] Three consequences are listed.
  - [ ] Each is one plain sentence.
  - [ ] The organization is named.
  - [ ] The three line test exists.
  - [ ] The wording is identical everywhere.
  - [ ] Refuse is as prominent as agree.
  - [ ] The history limit is stated.
- **Test plan:** a copy test, a prominence test, a wording review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/support-access.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no agreement text for a person to read. The nearest pieces are the access-log constants above, which describe what is recorded.
- **Arabic and RTL:** The sentences are Arabic.

### ENC-829 What support access cannot promise

- **Parent / sub-features:** parent ENC-820
- **What it does:** The limits are stated, because support access sounds like a controlled window.
- **Rules and edge cases:**
  - 1. It cannot stop an agent from copying what they saw while the window is open.
  - 2. It cannot end a wrap the agent already fetched without rotating the item key.
  - 3. It cannot judge whether a request is reasonable, and it shows a count instead.
  - 4. It cannot protect a person who agrees under pressure, since the agreement is theirs.
  - 5. It cannot keep a name from revealing something at the technical level.
  - 6. It cannot show what the agent did with the content, and the record stops at the open.
  - 7. Nothing here weakens a permission check, and a conflict between easier support and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the support help.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-820, ENC-822, ENC-825.
- **Acceptance:**
  - [ ] The copying limit is stated.
  - [ ] The fetched wrap limit is stated.
  - [ ] The reasonableness limit is stated.
  - [ ] The pressure limit is stated.
  - [ ] The name limit is stated.
  - [ ] The record limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits statement for support access. The nearest bounds are `ACCESS_LOG_RETENTION_DAYS` (`packages/core/src/private-vault/access-log.ts:29`) and `ACCESS_LOG_MAX_ROWS` (28).
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
