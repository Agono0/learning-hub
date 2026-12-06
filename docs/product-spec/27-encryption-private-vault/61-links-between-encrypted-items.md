# 27.61 Links between encrypted items

**Baseline recheck, 2026-12-05, main 02520e002e:** 7 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/knowledge-graph/link-stats.ts` exists and the import graph reaches it; `packages/core/tests/link-stats.test.ts` imports it; not driven in a browser.

Content often points at other content. These entries say how a link works when the target is encrypted, and what it reveals.

### ENC-600 A link stores an id, not a path

- **Parent / sub-features:** children ENC-601 (permission), ENC-604 (leakage), ENC-609 (limits)
- **What it does:** A link between two items stores the target id inside the encrypted content, so the service never learns the link.
- **Rules and edge cases:**
  - 1. The link text is written as an item id inside the encrypted body, and the display title is resolved on the reader's device.
  - 2. The service stores no edge between the two items, and no index of inbound links exists on the service.
  - 3. The client keeps a local link index per device for backlink display, and it is rebuilt from content when the store is new.
  - 4. An id that the reader cannot resolve is shown as a plain id with no title, and no request is made to check whether it exists.
  - 5. A test asserts that the service response for an item contains no field listing its links.
  - 6. The local index is encrypted at rest with the rest of the store and is deleted with it.
  - 7. A link survives an item rename and a move, because the id does not change.
- **Data:** the local link index.
- **API and events:** none.
- **UI:** The link with a resolved title or a plain id.
- **Repo placement:** `packages/core/src/vault/links.ts` (new).
- **Dependencies:** ENC-110, ENC-250, ENC-601.
- **Acceptance:**
  - [ ] Links store an id inside the encrypted body.
  - [ ] No service side edge or index.
  - [ ] The local index is rebuilt from content.
  - [ ] An unresolved id shows as a plain id.
  - [ ] The no links field test exists.
  - [ ] The index is encrypted and deleted with the store.
  - [ ] Links survive rename and move.
- **Test plan:** a response field test, an index rebuild test, a rename test.
- **Sources:** our design.
- **Baseline:** `[~]` link parsing exists, but a link carries a target inside the note text, not an id inside encrypted content: `packages/core/src/vault/wikilinks.ts` (`WikiLink` line 18, `splitWikiBody` 71, `findLinks` 86, `rewriteLinks` 123), with `embeds.ts`, `note-embeds.ts`, `export-links.ts` and `jsoncanvas.ts` beside it. `packages/core/src/vault/links.ts` is absent.
- **Arabic and RTL:** A link label is Arabic when the target title is Arabic, and the id stays in Latin characters.

### ENC-601 Opening a link the reader cannot open

- **Parent / sub-features:** parent ENC-600
- **What it does:** A reader without access to the target sees a clear refusal and learns nothing about the target beyond the id they already had.
- **Rules and edge cases:**
  - 1. The refusal is the standard not found response (PRM-616), so the link does not confirm the target exists.
  - 2. The client shows a message that the target is unavailable to this person, without a request for access.
  - 3. The message offers one action: ask the item's owner, and the request is a plain message the person writes.
  - 4. The product sends no access request on the person's behalf, so a link cannot become a share request channel.
  - 5. A test asserts that opening a link to a target the person cannot read returns not found.
  - 6. The target's title is not cached on the reader's device when they cannot read it, so a later share resolves it fresh.
  - 7. The refusal is not recorded as a denial against the reader in the target's counts, because it came from a link and not a request (PRM-611).
- **Data:** none new.
- **API and events:** none.
- **UI:** The unavailable message and the ask action.
- **Repo placement:** `packages/core/src/vault/links.ts` (new).
- **Dependencies:** ENC-600, PRM-616, PRM-611.
- **Acceptance:**
  - [ ] The refusal is not found.
  - [ ] The message names unavailability only.
  - [ ] One ask action exists.
  - [ ] No request is sent by the product.
  - [ ] The not found test exists.
  - [ ] No title is cached without access.
  - [ ] It does not count as a denial.
- **Test plan:** a not found test, a cache test, a count test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/item-links.ts`, `packages/core/src/private-vault/links.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no access check on a link target, because the target is a title-shaped reference rather than an id.
- **Arabic and RTL:** The message is one Arabic sentence.

### ENC-602 A link to an item that was deleted

- **Parent / sub-features:** parent ENC-600; children ENC-470
- **What it does:** A deleted target leaves a dead link with a stated state, and the vault does not guess whether it was deleted or never existed.
- **Rules and edge cases:**
  - 1. The client resolves the id, gets not found, and marks the link as unavailable on this device.
  - 2. The mark is local and is cleared when the id resolves again, so a restore of the target revives the link.
  - 3. The link text stays in the content, because rewriting content on a delete would change a document the person did not edit.
  - 4. A test asserts that a link to a deleted item renders as unavailable and not as an error.
  - 5. The mark is per device, so another device may still show the title from its own cache until it refreshes.
  - 6. A destroyed key (ENC-580) produces the same unavailable mark as a deletion, and the reader cannot tell the difference.
  - 7. The limits say a dead link does not reveal whether the target ever existed.
- **Data:** the local unavailable mark.
- **API and events:** none.
- **UI:** The unavailable link state.
- **Repo placement:** `packages/core/src/vault/links.ts` (new).
- **Dependencies:** ENC-470, ENC-600, ENC-580.
- **Acceptance:**
  - [ ] Not found leads to an unavailable mark.
  - [ ] The mark clears on resolution.
  - [ ] Content is not rewritten.
  - [ ] The render test exists.
  - [ ] The mark is per device.
  - [ ] A destroyed key gives the same mark.
  - [ ] The limit is stated.
- **Test plan:** a deleted target test, a revive test, a mark scope test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/item-links.ts`, `packages/core/src/private-vault/links.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no dead-link state. The nearest thing is the page link index, which counts an unresolved link rather than showing one to a reader (`packages/core/src/knowledge-graph/link-stats.ts`, header lines 1-13).
- **Arabic and RTL:** The unavailable label is a short Arabic phrase.

### ENC-603 A link inside a shared item

- **Parent / sub-features:** parent ENC-600; children PRM-020
- **What it does:** Sharing an item does not share its links' targets, and the reader sees the target only if they have their own access.
- **Rules and edge cases:**
  - 1. A share on an item never grants access to a target the item links to.
  - 2. A reader with access to the target sees the title; one without sees the plain id.
  - 3. The item's share screen lists the count of links whose targets the recipient cannot read, so the sender knows before sending.
  - 4. That count is computed on the sender's device, since the service has no edge to count.
  - 5. A test asserts that a recipient without target access gets no title.
  - 6. The count is not shown to the recipient, because it would reveal how much they cannot see.
  - 7. The limits say that a shared document can therefore look different to two readers, and that this is expected.
- **Data:** the link count on the sender's device.
- **API and events:** none.
- **UI:** The count on the share screen.
- **Repo placement:** `packages/core/src/vault/links.ts` (new).
- **Dependencies:** PRM-020, ENC-600, ENC-601.
- **Acceptance:**
  - [ ] Sharing grants no target access.
  - [ ] Titles appear only with access.
  - [ ] The sender sees an unreadable link count.
  - [ ] The count is computed on device.
  - [ ] The recipient title test exists.
  - [ ] The count is hidden from the recipient.
  - [ ] The differing view limit is stated.
- **Test plan:** a share test, a count test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/item-links.ts`, `packages/core/src/private-vault/links.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no rule for what sharing an item does to its links' targets.
- **Arabic and RTL:** The count line is Arabic with the number in Arabic digits.

### ENC-604 What a link reveals to the service

- **Parent / sub-features:** parent ENC-600
- **What it does:** The service learns nothing from a link, and the product states the two things it could infer if it wanted to and does not.
- **Rules and edge cases:**
  - 1. A link resolution is a normal item fetch, so the service sees that a device fetched an item and not why.
  - 2. The service does not receive the source item's id with the fetch, so it cannot build the edge.
  - 3. A batch of fetches after opening one item could suggest a relationship by timing, and the limits say so.
  - 4. The client does not prefetch link targets, so it does not hand the service a list of what a document points at.
  - 5. A test asserts that a fetch request for a link target carries no source id.
  - 6. The client resolves at most one link target per user action, and a document with many links does not cause a burst of fetches.
  - 7. The limits name the timing inference as the one thing the design cannot remove.
- **Data:** none new.
- **API and events:** none.
- **UI:** None.
- **Repo placement:** `packages/core/src/vault/links.ts` (new).
- **Dependencies:** ENC-600, ENC-170, ENC-609.
- **Acceptance:**
  - [ ] A resolution is a normal fetch.
  - [ ] No source id is sent.
  - [ ] The timing inference is stated.
  - [ ] No prefetch of targets.
  - [ ] The no source id test exists.
  - [ ] One target per action.
  - [ ] The timing limit is named.
- **Test plan:** a request field test, a prefetch absence test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/item-links.ts`, `packages/core/src/private-vault/links.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: nothing states what a link reveals to the service.
- **Arabic and RTL:** Not applicable.

### ENC-605 A link created by an import

- **Parent / sub-features:** parent ENC-600; children ENC-260
- **What it does:** An imported document's links are matched by title on the importing device and never guessed on the service.
- **Rules and edge cases:**
  - 1. The import parses links in the source and matches them to existing items by exact title, on the device.
  - 2. A match becomes a link with the matched id, and the person is shown the count of matched and unmatched links before the import completes.
  - 3. An unmatched link stays as plain text, because guessing an id would create a wrong link.
  - 4. The matching runs after decryption on the device, and the service sees only the imported content.
  - 5. A test asserts that an ambiguous title match creates no link.
  - 6. The person can review the matched list and drop a match, and the drop is recorded in the import summary.
  - 7. The import summary counts matched, unmatched and dropped.
- **Data:** the import match summary.
- **API and events:** none.
- **UI:** The match review before completion.
- **Repo placement:** `packages/core/src/vault/links.ts` (new).
- **Dependencies:** ENC-260, ENC-600, ENC-601.
- **Acceptance:**
  - [ ] Matching is by exact title on device.
  - [ ] Counts are shown before completion.
  - [ ] Unmatched links stay plain text.
  - [ ] Matching runs after decryption.
  - [ ] The ambiguous test exists.
  - [ ] A match can be dropped and is recorded.
  - [ ] Three counts appear in the summary.
- **Test plan:** a matching test, an ambiguous test, a drop test.
- **Sources:** our design.
- **Baseline:** `[~]` import exists (`packages/core/src/vault/import.ts`) and link parsing is local (`packages/core/src/vault/wikilinks.ts:86`), but nothing states that link matching happens on the device and never on the service.
- **Arabic and RTL:** The review list is Arabic.

### ENC-606 A link that points at a version

- **Parent / sub-features:** parent ENC-600; children ENC-380
- **What it does:** A link can point at an item or at one version of it, and a version link is explicit rather than implied.
- **Rules and edge cases:**
  - 1. The default link points at the item and always shows the current version.
  - 2. A version link carries the item id and the version number, and it opens that version with a marker.
  - 3. A version link to a destroyed version renders as unavailable (ENC-583).
  - 4. The person creating the link chooses between the two with one control, and the default is the item.
  - 5. A test asserts that a version link opens the named version and not the current one.
  - 6. The marker on the opened version says it is not the current version, in one line.
  - 7. A version link does not grant access to the item, per ENC-601.
- **Data:** the version number in the link.
- **API and events:** none.
- **UI:** The choice control and the marker.
- **Repo placement:** `packages/core/src/vault/links.ts` (new).
- **Dependencies:** ENC-380, ENC-600, ENC-583.
- **Acceptance:**
  - [ ] The default is the item.
  - [ ] A version link carries the number.
  - [ ] A destroyed version is unavailable.
  - [ ] One control chooses between them.
  - [ ] The version opens test exists.
  - [ ] The marker line is shown.
  - [ ] Access is not granted.
- **Test plan:** a version link test, a destroyed version test, a marker test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/item-links.ts`, `packages/core/src/private-vault/links.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no version-targeted link, and `packages/core/src/vault/` has no versions module.
- **Arabic and RTL:** The marker line is one Arabic sentence.

### ENC-607 Backlinks without a service index

- **Parent / sub-features:** parent ENC-600
- **What it does:** Backlinks are shown from a device-local index only, never a shared one, and the product says in one line that they cover this device's content and not the whole vault.
- **Rules and edge cases:**
  - 1. The backlink panel lists items on this device whose content links to the open item.
  - 2. The panel states the scope in one line, so a person does not read an empty list as no backlinks anywhere.
  - 3. The index is updated when an item is saved on this device, and not when another device saves.
  - 4. A full rebuild runs on first open after a restore and takes a stated time per thousand items.
  - 5. A test asserts that a backlink from another device does not appear until that device syncs and the index rebuilds.
  - 6. The rebuild is resumable and does not block reading.
  - 7. The limits repeat that backlinks are a local convenience and not an inventory.
  - 8. Private-vault pages never participate in the shared link index, because a link graph reveals the shape of the vault without decrypting anything. Vault pages get a device-local index and no other; there is no shared variant of this feature.
  - 9. If a fact is not on the learnable list, no feature may make it derivable, and a backlink graph is derivable shape.
- **Data:** the local backlink index.
- **API and events:** none.
- **UI:** The backlink panel and the scope line.
- **Repo placement:** `packages/core/src/vault/links.ts` (new).
- **Dependencies:** ENC-600, ENC-595, ENC-609.
- **Acceptance:**
  - [ ] The panel uses the device-local index.
  - [ ] The scope line is shown.
  - [ ] Updates happen on local save.
  - [ ] The rebuild time is stated.
  - [ ] The other device test exists.
  - [ ] The rebuild is resumable.
  - [ ] The limits repeat the scope.
- **Test plan:** a backlink test, a rebuild test, a scope line review.
- **Sources:** our design.
- **Baseline:** `[~]` backlinks exist for pages, over a link index that serves the API: `packages/core/src/knowledge-graph/link-stats.ts` computes in-degree, orphans and unresolved links from index rows the caller passes, so the same numbers come out of the API, the panel and a test (`BacklinkItem` line 290, `BacklinkPage` 299). Vault pages do not join that index and must not: this entry gives them a device-local index instead. What does not exist is that device-local index for vault content, or the scope line that says so.
- **Arabic and RTL:** The scope line is one Arabic sentence.

### ENC-608 A link in a notification

- **Parent / sub-features:** parent ENC-600; children ENC-401
- **What it does:** A notification carries an item id and never a title taken from the target, so the notification does not leak content: any payload that leaves the device is id-only, and the device resolves the title locally at display time.
- **Rules and edge cases:**
  - 1. The notification payload carries the item id and the event kind, and the title is resolved on the device after unlock.
  - 2. Before unlock, the notification shows a generic line such as a new change in a shared item, with no title.
  - 3. A test asserts that the payload contains no title field.
  - 4. A notification that cannot resolve a title shows a neutral line that names nothing, worded as a new item, and never the id as a stand-in for a name.
  - 5. The generic line is the same for every item, so a person watching the lock screen learns nothing about which item changed.
  - 6. A person can turn off the generic line and keep only a badge count.
  - 7. The limits state that a notification's timing still reveals that something changed.
  - 8. If a fact is not on the learnable list, no feature may make it derivable, so the title is never sent even when the service already holds it for another purpose.
- **Data:** none new.
- **API and events:** the notification payload.
- **UI:** The generic line and the badge.
- **Repo placement:** `packages/core/src/vault/links.ts` (new).
- **Dependencies:** ENC-401, ENC-600, ENC-609.
- **Acceptance:**
  - [ ] The payload has id and kind only.
  - [ ] The pre unlock line is generic.
  - [ ] The no title test exists.
  - [ ] An unresolved title shows a neutral line, not the id as a name.
  - [ ] The line is identical for all items.
  - [ ] The badge option exists.
  - [ ] The timing limit is stated.
- **Test plan:** a payload test, a lock screen copy review, a badge test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/item-links.ts`, `packages/core/src/private-vault/links.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no id-only vault notification exists. The existing builder is right for what it serves today and is answering a different question: `packages/core/src/notifications.ts` carries `title` (line 15) and sets `title: exam.title` (line 114) for notifications whose content the device already holds in the clear, so nothing leaves that should not. A vault notification takes a different path, id-only in the payload and resolved on the device, and that path does not exist yet.
- **Arabic and RTL:** The generic line is one Arabic sentence.

### ENC-609 What links between encrypted items cannot promise

- **Parent / sub-features:** parent ENC-600
- **What it does:** The limits are stated, because a link looks like a stable reference and encrypted links are weaker in three ways.
- **Rules and edge cases:**
  - 1. It cannot give a backlink list that covers the whole vault, since the index is per device.
  - 2. It cannot confirm that a target exists without a fetch, which reveals a fetch by timing.
  - 3. It cannot keep a link working when the target's key is destroyed, and the link becomes permanently unavailable.
  - 4. It cannot stop a reader with access to both items from drawing the connection themselves, which is not a leak of the design.
  - 5. It cannot repair a link broken by a deletion, since content is not rewritten on a delete.
  - 6. It cannot show the same view to two readers, and the limits say a shared document may look different to each.
  - 7. Nothing here weakens encryption, and a conflict between a richer link feature and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the vault help.
- **Repo placement:** `packages/core/src/vault/links.ts` (new).
- **Dependencies:** ENC-600, ENC-604, ENC-607.
- **Acceptance:**
  - [ ] The per device backlink limit is stated.
  - [ ] The fetch timing limit is stated.
  - [ ] The destroyed key limit is stated.
  - [ ] The reader inference point is stated.
  - [ ] The no repair limit is stated.
  - [ ] The differing view limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/links.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
