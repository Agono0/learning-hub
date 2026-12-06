# 27.105 A deep link to a vault item

**Baseline recheck, 2026-12-05, main 02520e002e:** 4 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/forms/ratelimit.ts` exists and the import graph reaches it; `packages/core/tests/groups-invites.test.ts` imports it; not driven in a browser.

A link that opens a vault item raises the questions of what it contains and who can follow it.

### ENC-1036 A link names an item and holds no secret

- **Parent / sub-features:** children ENC-1037, ENC-1038, ENC-1039, ENC-1043
- **What it does:** A deep link to a vault item holds an opaque id and nothing of the item's text or key.
- **Rules and edge cases:**
  - 1. The link holds a random id and the workspace id.
  - 2. The link never holds a key, a hint, or a title.
  - 3. A test asserts that a link has no field derived from content.
  - 4. Following the link on a device without the key shows the locked state.
  - 5. Following it on a device with the key asks for the unlock first.
  - 6. The link is the same for every person, so it grants nothing.
  - 7. The limits say that a link can reveal that an item exists.
- **Data:** none stored beyond the item id.
- **API and events:** vault link opened event.
- **UI:** The link action.
- **Repo placement:** `packages/core/src/vault/links.ts` (new).
- **Dependencies:** ENC-560, ENC-1037, ENC-1038, ENC-1039, ENC-1043
- **Acceptance:**
  - [ ] The link holds an id.
  - [ ] No key or title is in it.
  - [ ] The test exists.
  - [ ] A device without a key sees a lock.
  - [ ] A device with a key asks first.
  - [ ] The link grants nothing.
  - [ ] The existence limit is stated.
- **Test plan:** a content test, a lock test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: a link names an item and holds no secret - `DEEP_LINK_SCHEME = 'learninghub'` and `MAX_DEEP_LINK_BYTES = 8 * 1024` (`packages/core/src/platform-intake/deep-link.ts:11`, 14), `DeepLinkRejection` (21), and `DEEP_LINK_ACTIONS.notes` carrying an `id` param capped at 64 (64-68). NOT BUILT: a vault action.
- **Arabic and RTL:** The link text is Arabic.

### ENC-1037 Who can follow a link

- **Parent / sub-features:** parent ENC-1036
- **What it does:** A person can open the target only if they hold the key and the read right, and the link adds neither.
- **Rules and edge cases:**
  - 1. A link by a colleague does not share the item.
  - 2. The read right check runs after the key check.
  - 3. A test asserts that a link never grants the right.
  - 4. A refusal does not say which check failed.
  - 5. A person with only the right sees the item as encrypted.
  - 6. The limits say that a person who lacks the key cannot be helped by the link.
- **Data:** none.
- **API and events:** link refused event.
- **UI:** The refusal text.
- **Repo placement:** `packages/core/src/vault/links.ts` (new).
- **Dependencies:** ENC-1036, PRM-410
- **Acceptance:**
  - [ ] Links grant no right.
  - [ ] The key check is first.
  - [ ] The test exists.
  - [ ] Refusals are alike.
  - [ ] A right alone shows ciphertext.
  - [ ] The key limit is stated.
- **Test plan:** a right test, a refusal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: a link can require an account and a confirmation - the `devices` and `import` actions in `DEEP_LINK_ACTIONS` (`packages/core/src/platform-intake/deep-link.ts:58`) set `confirmRequired: true` and `needsAccount: true`. NOT BUILT: a rule for a vault item.
- **Arabic and RTL:** The refusal is Arabic.

### ENC-1038 Links inside other items

- **Parent / sub-features:** parent ENC-1036
- **What it does:** A vault item can be linked from a normal item, and the normal item shows a locked chip to everyone without the key.
- **Rules and edge cases:**
  - 1. The chip shows a fixed locked label and never the title.
  - 2. A reader with the key still sees the chip until they unlock.
  - 3. A test asserts that the chip has no title for any reader before unlock.
  - 4. The link in the normal item is stored as an id.
  - 5. The author is warned that the normal item is visible to its own audience.
  - 6. The limits say that the chip tells readers that the author linked a vault item.
- **Data:** the id in the body.
- **API and events:** chip shown event.
- **UI:** The chip.
- **Repo placement:** `packages/core/src/vault/links.ts` (new).
- **Dependencies:** ENC-1036
- **Acceptance:**
  - [ ] The chip is fixed.
  - [ ] Keyed readers see it before unlock.
  - [ ] The test exists.
  - [ ] The id is stored.
  - [ ] The author is warned.
  - [ ] The tell limit is stated.
- **Test plan:** a chip test, a warning test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/links.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: no links between vault items. Nearest is the `notes` action (`packages/core/src/platform-intake/deep-link.ts:64`) and `packages/core/src/vault/paths.ts:90`.
- **Arabic and RTL:** The chip is Arabic.

### ENC-1039 Links that outlive the item

- **Parent / sub-features:** parent ENC-1036
- **What it does:** A link to a destroyed item shows a stated gone answer after unlock and a lock answer before.
- **Rules and edge cases:**
  - 1. Before unlock the answer is the same as for a live item.
  - 2. After unlock a destroyed item says gone.
  - 3. A test asserts that locked answers are identical for live and destroyed items.
  - 4. A destroyed id is never reused.
  - 5. Cached links are not rewritten.
  - 6. The limits say that a person who holds the key learns the item is gone.
- **Data:** none.
- **API and events:** none.
- **UI:** The gone text.
- **Repo placement:** `packages/core/src/vault/links.ts` (new).
- **Dependencies:** ENC-1036
- **Acceptance:**
  - [ ] Locked answers match.
  - [ ] Unlocked answers state gone.
  - [ ] The test exists.
  - [ ] Ids are not reused.
  - [ ] Caches stay.
  - [ ] The learn limit is stated.
- **Test plan:** an answer test, an id test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: a restore plan reports the links it cannot resolve - `deadLinks` (`packages/core/src/pages/backup-plan.ts:334`, 350). NOT BUILT: a link whose vault item is gone; nearest `DeepLinkRejection` (`packages/core/src/platform-intake/deep-link.ts:21`) and the tombstones at `packages/core/src/groups/invites.ts:13`.
- **Arabic and RTL:** The gone text is Arabic.

### ENC-1040 Sharing a link by message

- **Parent / sub-features:** parent ENC-1036
- **What it does:** Sending a link in a message sends only the id, and the app warns that the recipient needs the key.
- **Rules and edge cases:**
  - 1. The message holds the link text only.
  - 2. The app says the recipient needs the key and the right.
  - 3. A test asserts that the message holds no other item field.
  - 4. The app does not preview a vault link in a message.
  - 5. A link sent to a person without an account is refused.
  - 6. The limits say that a message carries the link in the clear.
- **Data:** none.
- **API and events:** link sent event.
- **UI:** The send warning.
- **Repo placement:** `packages/core/src/vault/links.ts` (new).
- **Dependencies:** ENC-1036, ENC-1037
- **Acceptance:**
  - [ ] Only the id is sent.
  - [ ] The warning is shown.
  - [ ] The test exists.
  - [ ] No preview is built.
  - [ ] Accountless sends are refused.
  - [ ] The clear limit is stated.
- **Test plan:** a message test, a preview test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/links.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: no share-by-message path. Nearest are `isInviteTokenFormat` and `hashInviteToken` (`packages/core/src/share-channels/invites.ts:21`, 26).
- **Arabic and RTL:** The warning is Arabic.

### ENC-1041 Link rate and guessing

- **Parent / sub-features:** parent ENC-1036
- **What it does:** Ids are long enough that guessing is not practical, and failed opens are rate limited.
- **Rules and edge cases:**
  - 1. An id has at least 128 bits.
  - 2. A device is limited to 20 failed opens an hour, our number.
  - 3. A test asserts that the 21st failed open is delayed.
  - 4. Failed opens are logged without ids.
  - 5. A list of ids is never returned by any call.
  - 6. The limits say that the number is ours.
- **Data:** a counter per device.
- **API and events:** link throttled event.
- **UI:** The delay text.
- **Repo placement:** `packages/core/src/vault/links.ts` (new).
- **Dependencies:** ENC-1036
- **Acceptance:**
  - [ ] Ids have 128 bits.
  - [ ] Failed opens are limited.
  - [ ] The test exists.
  - [ ] Logs hold no ids.
  - [ ] No call lists ids.
  - [ ] The number is marked ours.
- **Test plan:** a guess test, a log test, a copy review.
- **Sources:** our design, marked proposal.
- **Baseline:** `[~]` BUILT: rate limiting exists - `RATE_LIMITS` and `createRateTracker` (`packages/core/src/forms/ratelimit.ts:13`, 40). NOT BUILT: a limit on opening a link.
- **Arabic and RTL:** The delay text is Arabic.

### ENC-1042 Links and the web client

- **Parent / sub-features:** parent ENC-1036
- **What it does:** A web client opens a link only inside its own tab, and the id is not sent to third parties.
- **Rules and edge cases:**
  - 1. The id is in the address fragment so that servers do not see it in requests.
  - 2. The page sends no referrer.
  - 3. A test asserts that no request to a third party holds the id.
  - 4. Analytics never receive the address.
  - 5. The fragment is cleared from history after open where the browser allows.
  - 6. The limits say that a browser extension can read the address.
- **Data:** none.
- **API and events:** none.
- **UI:** The web page.
- **Repo placement:** `packages/core/src/vault/links.ts` (new).
- **Dependencies:** ENC-1036
- **Acceptance:**
  - [ ] The id is in the fragment.
  - [ ] No referrer is sent.
  - [ ] The test exists.
  - [ ] Analytics skip it.
  - [ ] History is cleared.
  - [ ] The extension limit is stated.
- **Test plan:** a request test, a referrer test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/links.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: no web route for a vault item. Nearest are the 172 pages under `apps/web/app` and the `notes` action (`packages/core/src/platform-intake/deep-link.ts:64`).
- **Arabic and RTL:** The page is Arabic.

### ENC-1043 What this cannot promise

- **Parent / sub-features:** parent ENC-1036
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A link cannot hide that a vault item exists.
  - 2. A link cannot grant a key or a right.
  - 3. A link cannot stop a person from forwarding it.
  - 4. A link cannot be recalled from a message.
  - 5. A link cannot hide an id from an extension.
  - 6. A link cannot help a person who lost the key.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/links.ts` (new).
- **Dependencies:** ENC-1036
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/links.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: no statement of what a link cannot promise. Nearest is `DeepLinkRejection` (`packages/core/src/platform-intake/deep-link.ts:21`).
- **Arabic and RTL:** The limits text is Arabic.
