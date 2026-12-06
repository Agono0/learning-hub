# 27.103 An assistant asked to read a vault item

**Baseline recheck, 2026-12-05, main 02520e002e:** 4 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/ai/transport.ts` exists and the import graph reaches it; `packages/core/tests/ai-transport.test.ts` imports it; not driven in a browser.

An assistant that reads text would see a secret in plain form. These entries say when that is allowed.

### ENC-1020 The assistant sees nothing from the vault by default

- **Parent / sub-features:** children ENC-1021, ENC-1022, ENC-1023, ENC-1027
- **What it does:** Vault items are excluded from every assistant request unless the person picks one item for one request.
- **Rules and edge cases:**
  - 1. The default context of the assistant never includes a vault item or its title.
  - 2. Picking an item is a single use choice that expires when the request ends.
  - 3. A test asserts that a request without a pick carries no vault bytes.
  - 4. The pick shows what will be sent and to which service.
  - 5. A service that stores prompts is named before the pick.
  - 6. The assistant's reply is not saved into a vault item unless the person saves it there.
  - 7. The limits say that a sent secret has left the device.
- **Data:** a per request pick flag in memory only.
- **API and events:** assistant pick event with the item id and never content.
- **UI:** The pick sheet.
- **Repo placement:** `packages/core/src/vault/assistant.ts` (new).
- **Dependencies:** ENC-560, ENC-1021, ENC-1022, ENC-1023, ENC-1027
- **Acceptance:**
  - [ ] Vault items are excluded by default.
  - [ ] The pick is single use.
  - [ ] The no bytes test exists.
  - [ ] The sheet shows destination.
  - [ ] Storage is named.
  - [ ] Replies are not auto saved.
  - [ ] The leave limit is stated.
- **Test plan:** a default test, a pick test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` no vault value reaches a model: `buildAIEnvelope` (`packages/core/src/ai/transport.ts:45`) carries a feature and a prompt, and the vault never calls it. There is no gate that states the default.
- **Arabic and RTL:** The pick sheet is Arabic.

### ENC-1021 Titles are secrets too

- **Parent / sub-features:** parent ENC-1020
- **What it does:** A vault item's title is as hidden as its body for assistant features such as search and summaries.
- **Rules and edge cases:**
  - 1. A summary of a folder skips vault items and says how many it skipped.
  - 2. A search by the assistant does not match vault titles.
  - 3. A test asserts that a folder summary has no vault title.
  - 4. The skip count is a count only.
  - 5. A rename suggestion never reads a vault title.
  - 6. The limits say that the count reveals that vault items exist.
- **Data:** none new.
- **API and events:** none.
- **UI:** The skip note.
- **Repo placement:** `packages/core/src/vault/assistant.ts` (new).
- **Dependencies:** ENC-1020
- **Acceptance:**
  - [ ] Summaries skip vault items.
  - [ ] Search skips titles.
  - [ ] The test exists.
  - [ ] The count is a count.
  - [ ] Suggestions skip titles.
  - [ ] The existence limit is stated.
- **Test plan:** a summary test, a search test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/vault/assistant.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; `packages/core/src/vault/metadata.ts` carries a title and no policy treats it as a secret.
- **Arabic and RTL:** The note is Arabic.

### ENC-1022 A local model

- **Parent / sub-features:** parent ENC-1020
- **What it does:** A model that runs on the device can read a picked item without sending it away, and the sheet says so.
- **Rules and edge cases:**
  - 1. The sheet shows local or remote for each service.
  - 2. A local run sends no network request carrying item bytes.
  - 3. A test asserts no outbound request holds picked text during a local run.
  - 4. A local model's cache is cleared after the request.
  - 5. The person can restrict the vault to local models only.
  - 6. The limits say that a local model's quality and safety are not checked by the vault.
- **Data:** a setting for local only.
- **API and events:** local run event.
- **UI:** The local only switch.
- **Repo placement:** `packages/core/src/vault/assistant.ts` (new).
- **Dependencies:** ENC-1020, ENC-1021
- **Acceptance:**
  - [ ] Local and remote are labelled.
  - [ ] Local sends nothing.
  - [ ] The test exists.
  - [ ] The cache is cleared.
  - [ ] Local only can be set.
  - [ ] The quality limit is stated.
- **Test plan:** a network test, a cache test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/vault/assistant.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing local; every model call is built by `ai/transport.ts:45`.
- **Arabic and RTL:** The switch is Arabic.

### ENC-1023 Redacting before sending

- **Parent / sub-features:** parent ENC-1020
- **What it does:** The person can mark parts of a picked item to leave out, and the service gets only the rest.
- **Rules and edge cases:**
  - 1. Marked parts are removed on the device before any send.
  - 2. A marked part is replaced by a placeholder that holds no length.
  - 3. A test asserts that the placeholder length does not match the removed text.
  - 4. The sheet previews the exact text sent.
  - 5. A pick of an item with no marks warns once.
  - 6. The limits say that redaction by hand can miss a secret.
- **Data:** the marks in memory.
- **API and events:** redaction applied event.
- **UI:** The mark tool.
- **Repo placement:** `packages/core/src/vault/assistant.ts` (new).
- **Dependencies:** ENC-1020
- **Acceptance:**
  - [ ] Marks remove text on device.
  - [ ] Placeholders hide length.
  - [ ] The test exists.
  - [ ] The preview is exact.
  - [ ] A warning appears once.
  - [ ] The miss limit is stated.
- **Test plan:** a length test, a preview test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` `looksSecretShaped` and `redactSecrets` exist (`packages/core/src/platform-security/secrets.ts:48,52`) and nothing applies them to a vault value before a model call.
- **Arabic and RTL:** Marking works on right to left text by character.

### ENC-1024 The assistant's own memory

- **Parent / sub-features:** parent ENC-1020
- **What it does:** The assistant does not keep what it read from a vault item in any memory that outlives the request.
- **Rules and edge cases:**
  - 1. Request context is dropped when the request ends.
  - 2. A conversation history stores the person's text and not the picked item's body.
  - 3. A test asserts that history holds no body of a picked item.
  - 4. A picked item appears in history as a labelled pick with no text.
  - 5. Turning the vault off for the workspace removes picks from history.
  - 6. The limits say that the remote service may keep what it received.
- **Data:** history without picked bodies.
- **API and events:** none.
- **UI:** The history view.
- **Repo placement:** `packages/core/src/vault/assistant.ts` (new).
- **Dependencies:** ENC-1020, ENC-1021
- **Acceptance:**
  - [ ] Context is dropped.
  - [ ] History has no body.
  - [ ] The test exists.
  - [ ] Picks are labelled.
  - [ ] Turning off clears picks.
  - [ ] The service limit is stated.
- **Test plan:** a history test, a clear test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/vault/assistant.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; no assistant memory store exists.
- **Arabic and RTL:** The labels are Arabic.

### ENC-1025 Agents acting for a person

- **Parent / sub-features:** parent ENC-1020
- **What it does:** An automated agent that acts for a person cannot unlock the vault, and a person unlocks it by their own act.
- **Rules and edge cases:**
  - 1. An agent has no key and no way to ask the person for one in text.
  - 2. An unlock needs the person's own act on the device.
  - 3. A test asserts that an agent request to unlock is refused.
  - 4. An agent can ask to read a named item, and the person answers on the device.
  - 5. The answer covers one item and one use.
  - 6. The limits say that a person can still paste a secret into an agent.
- **Data:** none new.
- **API and events:** agent unlock refused event.
- **UI:** The ask sheet.
- **Repo placement:** `packages/core/src/vault/assistant.ts` (new).
- **Dependencies:** ENC-1020, ENC-560
- **Acceptance:**
  - [ ] Agents hold no key.
  - [ ] Unlock is a personal act.
  - [ ] The test exists.
  - [ ] The ask is per item.
  - [ ] The answer is single use.
  - [ ] The paste limit is stated.
- **Test plan:** an agent test, an ask test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/vault/assistant.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; no agent grant reaches the vault.
- **Arabic and RTL:** The sheet is Arabic.

### ENC-1026 Logs of assistant requests

- **Parent / sub-features:** parent ENC-1020
- **What it does:** The product logs that a pick happened and never what was sent.
- **Rules and edge cases:**
  - 1. The log holds the time, the item id, and the service name.
  - 2. The log never holds text, titles, or lengths.
  - 3. A test asserts that the log has no length field.
  - 4. The log is readable by the person who made the pick.
  - 5. A workspace owner sees counts and no ids.
  - 6. The limits say that the service's own log may hold the text.
- **Data:** a pick log.
- **API and events:** pick logged event.
- **UI:** The pick log.
- **Repo placement:** `packages/core/src/vault/assistant.ts` (new).
- **Dependencies:** ENC-1020
- **Acceptance:**
  - [ ] The log has three fields.
  - [ ] No text or length is kept.
  - [ ] The test exists.
  - [ ] The picker reads it.
  - [ ] Owners see counts.
  - [ ] The service log limit is stated.
- **Test plan:** a log test, a count test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` the log policy exists (`logs.ts:94`) and no assistant request is written through it.
- **Arabic and RTL:** The log is Arabic.

### ENC-1027 What this cannot promise

- **Parent / sub-features:** parent ENC-1020
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. The vault cannot recall a secret sent to a service.
  - 2. The vault cannot judge a service's storage.
  - 3. The vault cannot find a secret the person typed by hand into a prompt.
  - 4. The vault cannot stop a screenshot of a reply.
  - 5. The vault cannot tell a safe prompt from a risky one.
  - 6. The vault cannot hide that a pick happened from the service.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/assistant.ts` (new).
- **Dependencies:** ENC-1020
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
- **Baseline:** `[ ]` no limits copy for the assistant.
- **Arabic and RTL:** The limits text is Arabic.
