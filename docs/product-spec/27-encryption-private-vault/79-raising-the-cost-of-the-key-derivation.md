# 27.79 Raising the cost of the key derivation

**Baseline recheck, 2026-12-05, main 02520e002e:** 5 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/private-vault/key-ring.ts` exists and the import graph reaches it; `packages/core/tests/sync-crypto.test.ts` imports it; not driven in a browser.

The cost of deriving a key has to rise over time. These entries say how the vault changes it without breaking what is already stored.

### ENC-780 An item records the cost it was made with

- **Parent / sub-features:** children ENC-781 (raise), ENC-784 (old items), ENC-789 (limits)
- **What it does:** Every wrapped key records the derivation parameters used for it, so a later change never makes an old item unreadable.
- **Rules and edge cases:**
  - 1. The wrapped key record carries the algorithm, the iteration count, and the salt.
  - 2. The reader uses the recorded parameters and never the current default.
  - 3. A record with an algorithm the build no longer supports is reported as unreadable with a named reason, and it is not guessed at.
  - 4. A test asserts that an item written with a lower count still opens after the default rises.
  - 5. The parameters are inside the authenticated data, so a lowered count fails to unwrap rather than opening weakly.
  - 6. The vault keeps a table of supported algorithms and refuses an unknown one at write time.
  - 7. The limits say that an old item stays as weak as its own count, and only a rewrite raises it.
- **Data:** the parameters on the wrapped key.
- **API and events:** none.
- **UI:** The item's security line in its details.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-010, ENC-020, ENC-781.
- **Acceptance:**
  - [ ] Algorithm, count and salt are recorded.
  - [ ] The reader uses the recorded values.
  - [ ] An unknown algorithm is named and not guessed.
  - [ ] The old count test exists.
  - [ ] The parameters are authenticated.
  - [ ] Unknown algorithms are refused at write.
  - [ ] The old weakness limit is stated.
- **Test plan:** a parameter test, an old item test, a tamper test.
- **Sources:** our design.
- **Baseline:** `[~]` built for the vault key ring, not per item: `WrappedSlot.iterations` at `packages/core/src/private-vault/key-ring.ts:28` records the count on every wrap, `isWellFormedSlot` at `:141` validates it, `isOutdated` at `:366` compares it with `DEFAULT_PBKDF2_ITERATIONS` (`packages/core/src/sync-crypto.ts:19`), and `MAX_ITERATIONS` 2,000,000 at `key-ring.ts:22` caps it. There is no per-item key to record a cost for.
- **Arabic and RTL:** The details line is Arabic.

### ENC-781 Raising the default for new writes

- **Parent / sub-features:** parent ENC-780
- **What it does:** A new default applies to new writes only, and the vault states the current default in one place a person can read.
- **Rules and edge cases:**
  - 1. The default is a build constant and not a workspace setting, so every workspace moves together.
  - 2. A new write uses the current default and records it.
  - 3. The vault's help shows the current default and the date it changed.
  - 4. A test asserts that a new write records the current default.
  - 5. Raising the default does not touch existing items and does not queue a rewrite.
  - 6. The change is announced in the release notes, with one line about the slower first unlock on old devices.
  - 7. The limits say that a person who never rewrites keeps the old cost, and the product does not force a rewrite.
- **Data:** none new.
- **API and events:** none.
- **UI:** The help line with the date.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-780, ENC-700, ENC-784.
- **Acceptance:**
  - [ ] The default is a build constant.
  - [ ] New writes record it.
  - [ ] The help shows it with a date.
  - [ ] The record test exists.
  - [ ] Existing items are untouched.
  - [ ] Release notes carry the line.
  - [ ] The no forced rewrite limit is stated.
- **Test plan:** a default test, a help render test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` a new default applies to new writes only: `createKeyRing` at `packages/core/src/private-vault/key-ring.ts:199` wraps with the current default, `isOutdated` at `:366` flags an older slot, and the default lives in one place at `packages/core/src/sync-crypto.ts:19`. No screen shows it.
- **Arabic and RTL:** The help line uses Arabic digits.

### ENC-782 A rewrite that raises the cost of one item

- **Parent / sub-features:** parent ENC-780
- **What it does:** A person can rewrite an item under the current cost, and the rewrite is a new version that keeps the old one until it is cleaned up.
- **Rules and edge cases:**
  - 1. The rewrite decrypts with the recorded parameters and re-encrypts with the current default.
  - 2. The old version stays readable until the version chain is compacted (ENC-750).
  - 3. The rewrite is recorded with the old and new counts, so the change is visible.
  - 4. A test asserts that the rewrite record names both counts.
  - 5. A rewrite on an item under a hold follows the hold rule, so the old version is kept (ENC-755).
  - 6. A rewrite needs the item key in memory, so it needs an unlocked vault and fails plainly when locked.
  - 7. The limits say that a rewrite of a large item costs the same time as its upload, and the screen says so before it starts.
- **Data:** the rewrite record.
- **API and events:** the item rewritten event.
- **UI:** The rewrite action with the cost note.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-780, ENC-750, ENC-755.
- **Acceptance:**
  - [ ] The rewrite uses recorded then current parameters.
  - [ ] The old version stays until compaction.
  - [ ] Both counts are recorded.
  - [ ] The record test exists.
  - [ ] Holds are respected.
  - [ ] A locked vault fails plainly.
  - [ ] The cost limit is stated.
- **Test plan:** a rewrite test, a record test, a locked test.
- **Sources:** our design.
- **Baseline:** `[~]` a rewrite exists and keeps no old copy: `upgradePassphraseSlot` at `packages/core/src/private-vault/key-ring.ts:395` re-wraps under the current cost and `verifySlot` at `:354` proves the new wrap decrypts before the old one is replaced. The old version is not kept as a version, which is the missing part.
- **Arabic and RTL:** The note is Arabic.

### ENC-783 A workspace that wants a higher cost now

- **Parent / sub-features:** parent ENC-780
- **What it does:** A workspace admin can request a bulk rewrite of the workspace's items, and the request shows the work it implies before it starts.
- **Rules and edge cases:**
  - 1. The request screen shows the item count, the total size, and an estimated time range.
  - 2. The bulk rewrite runs on the devices that hold the keys, in batches, and it can be stopped.
  - 3. A stopped rewrite leaves the finished items rewritten and the rest as they were, and the screen shows the remaining count.
  - 4. A test asserts that a stopped rewrite leaves no item half written.
  - 5. The rewrite is recorded once with the counts and once per item, and the record is kept for a year.
  - 6. A bulk rewrite refuses to start while a hold exists on more than half the items, and it names the holds.
  - 7. The limits say that a bulk rewrite costs battery and time on every device, and the product does not schedule it automatically.
- **Data:** the bulk rewrite record.
- **API and events:** the rewrite started event.
- **UI:** The estimate and the stop action.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-780, ENC-782, PRM-790.
- **Acceptance:**
  - [ ] Count, size and time range are shown.
  - [ ] It runs in batches and can stop.
  - [ ] A stop leaves finished items done.
  - [ ] The no half write test exists.
  - [ ] Records are one plus per item, kept a year.
  - [ ] Holds can block the start.
  - [ ] The cost limit is stated.
- **Test plan:** a bulk test, a stop test, a hold test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/derivation-cost.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no bulk rewrite and no admin request path exists; `upgradeOffer` at `packages/core/src/private-vault/key-ring.ts:377` offers a per-slot upgrade and nothing else.
- **Arabic and RTL:** The estimate uses Arabic digits.

### ENC-784 An old item that a new build cannot read

- **Parent / sub-features:** parent ENC-780
- **What it does:** A build that drops an algorithm refuses to open its items with a named reason and offers the export path from a build that still supports it.
- **Rules and edge cases:**
  - 1. The refusal names the algorithm and the version that can read it, in one line.
  - 2. The item shows a plain state and no partial content, since a partial open would be wrong.
  - 3. The product keeps a support matrix in the help, so a person can see which build opens which item.
  - 4. A test asserts that an unknown algorithm produces the named reason and no content.
  - 5. The export path from an older build is the documented way out, and the help names it (ENC-650).
  - 6. A build never drops an algorithm that items in the field still use, and the check runs against a published list at release time.
  - 7. The limits say that a person who cannot run an older build has no path, and the product says so rather than promising one.
- **Data:** none.
- **API and events:** none.
- **UI:** The named reason and the help link.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-780, ENC-650, ENC-560.
- **Acceptance:**
  - [ ] The reason names algorithm and version.
  - [ ] No partial content is shown.
  - [ ] The support matrix is published.
  - [ ] The named reason test exists.
  - [ ] The export path is documented.
  - [ ] The release check exists.
  - [ ] The no older build limit is stated.
- **Test plan:** a refusal test, a matrix review, an export test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/derivation-cost.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: there is no algorithm registry. The accepted values are schema literals (`kdf: 'PBKDF2-SHA256'` at `packages/core/src/private-vault/key-ring.ts:27`, `cipher: 'AES-256-GCM'` at `:29`), so a dropped algorithm fails parsing rather than refusing with a named reason.
- **Arabic and RTL:** The reason is Arabic and the algorithm name stays Latin.

### ENC-785 A key derivation on a device with a hardware accelerator

- **Parent / sub-features:** parent ENC-780
- **What it does:** The vault uses a platform accelerator when one is available and records the same parameters either way, so a faster device does not produce a different record.
- **Rules and edge cases:**
  - 1. The accelerator is used for the hash step and produces the same output as the software path.
  - 2. The record stores the parameters and not the implementation, so a record is portable.
  - 3. A device that falls back to software records the same parameters and takes longer.
  - 4. A test asserts that both paths produce the same derived key for the same inputs.
  - 5. A build without an accelerator is supported, since the software path is the reference.
  - 6. The vault does not detect an accelerator to change the count, since the count is a security parameter and not a speed setting.
  - 7. The limits say that the product cannot tell a fast accelerator from a slow one in the record, and it does not need to.
- **Data:** none new.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-780, ENC-700, ENC-708.
- **Acceptance:**
  - [ ] The accelerator produces the same output.
  - [ ] The record stores parameters only.
  - [ ] Software fallback records the same.
  - [ ] The equivalence test exists.
  - [ ] A build without an accelerator works.
  - [ ] The count is never speed tuned.
  - [ ] The record limit is stated.
- **Test plan:** an equivalence test, a fallback test, a build test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/derivation-cost.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: nothing selects an accelerator: `deriveAesKey` in `packages/core/src/sync-crypto.ts` calls `subtle.deriveKey` directly, and no record says which backend ran.
- **Arabic and RTL:** No user facing text beyond the help, which is Arabic.

### ENC-786 A salt that is reused

- **Parent / sub-features:** parent ENC-780
- **What it does:** Each wrapped key has its own salt, and a reused salt is detected at write time rather than trusted.
- **Rules and edge cases:**
  - 1. The salt is generated per wrapped key from the platform's random source and is at least 16 bytes.
  - 2. A write that would reuse a salt in the same vault is refused with a stated error, and the write is retried with a new salt.
  - 3. The check runs on the client, since the salt is chosen there.
  - 4. A test asserts that a forced repeated salt is refused.
  - 5. The refusal does not reveal which key held the salt, since that would point at another item.
  - 6. The salt is stored with the wrapped key and is not secret, and the help says why it is not.
  - 7. The limits say that the check cannot see a salt reused in another vault, and each vault has its own salt space by design.
- **Data:** the salt per wrapped key.
- **API and events:** none.
- **UI:** The refusal line.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-780, ENC-020, ENC-560.
- **Acceptance:**
  - [ ] The salt is per key and at least 16 bytes.
  - [ ] A reuse is refused.
  - [ ] The check is on the client.
  - [ ] The refusal test exists.
  - [ ] No other item is named.
  - [ ] The salt is not secret.
  - [ ] The other vault limit is stated.
- **Test plan:** a salt test, a reuse test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` each wrap has its own salt (`salt` at `packages/core/src/private-vault/key-ring.ts:30`, `SALT_BYTES` 16 at `packages/core/src/private-vault/vault-key.ts:22`) and `createKeyRing` at `:199` generates a fresh one per slot. Nothing detects a reused salt at write time, which is the rule this entry adds.
- **Arabic and RTL:** The line is Arabic.

### ENC-787 A cost that makes an old device unusable

- **Parent / sub-features:** parent ENC-780
- **What it does:** The product states the device class it supports, and it does not lower the cost for a device below that class.
- **Rules and edge cases:**
  - 1. The help states a minimum device class in terms of the wait it can expect, as a range.
  - 2. A device below the class still works, and it waits longer, which the unlock screen shows.
  - 3. The product does not offer a lower cost setting, and the settings screen has no such control.
  - 4. A test asserts that no setting changes the iteration count.
  - 5. A device that cannot finish the derivation within ten minutes shows the recovery path instead (ENC-670).
  - 6. The support matrix names the classes that were tested, and it is updated with each release.
  - 7. The limits say that a very old device may be effectively unusable, and the product says so rather than shipping a weaker cost.
- **Data:** none.
- **API and events:** none.
- **UI:** The class range in the help.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-780, ENC-700, ENC-670.
- **Acceptance:**
  - [ ] The class is stated as a range.
  - [ ] A slower device waits longer.
  - [ ] No cost setting exists.
  - [ ] The setting test exists.
  - [ ] Ten minutes offers the recovery path.
  - [ ] The matrix is updated per release.
  - [ ] The unusable device limit is stated.
- **Test plan:** a setting scan test, a slow device test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/derivation-cost.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no supported device class is stated anywhere, in code or in the lane catalog.
- **Arabic and RTL:** The range uses Arabic digits.

### ENC-788 A change of parameters that a person must approve

- **Parent / sub-features:** parent ENC-780
- **What it does:** A workspace can require the current cost for all its items, and a member sees one prompt when their items are below it.
- **Rules and edge cases:**
  - 1. The policy sets a minimum iteration count for items in the workspace.
  - 2. A member with items below it sees one prompt naming the count of affected items and the estimated time.
  - 3. The prompt can be dismissed, and the workspace's report shows the remaining count, so a dismissal is visible.
  - 4. A test asserts that the policy does not rewrite anything without the member's action.
  - 5. The policy cannot set a count above the current default, since the product has no way to run a higher one.
  - 6. The report counts items and not people, so it does not rank members.
  - 7. The limits say that a member who never acts keeps the old cost, and the policy is a request and not an enforcement.
- **Data:** the policy count and the affected count.
- **API and events:** none.
- **UI:** The prompt and the report.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-780, ENC-783, PRM-100.
- **Acceptance:**
  - [ ] The minimum is a policy.
  - [ ] One prompt per member with a count and estimate.
  - [ ] A dismissal shows in the report.
  - [ ] The no automatic rewrite test exists.
  - [ ] The minimum cannot exceed the default.
  - [ ] The report counts items.
  - [ ] The request only limit is stated.
- **Test plan:** a policy test, a prompt test, a report test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/derivation-cost.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no workspace-wide cost requirement exists.
- **Arabic and RTL:** The prompt is Arabic with Arabic digits.

### ENC-789 What a raised cost cannot promise

- **Parent / sub-features:** parent ENC-780
- **What it does:** The limits are stated, because a higher count sounds like the old data is now stronger.
- **Rules and edge cases:**
  - 1. It cannot raise the cost of an item that is never rewritten, and an old item stays as weak as its own record.
  - 2. It cannot make an unlock faster, and every raise makes the first unlock slower on every device.
  - 3. It cannot be chosen per person, since a per person cost would let a weaker choice exist.
  - 4. It cannot be lowered for an old device without weakening every item that device writes.
  - 5. It cannot prove that a stored count was used, and the record states what the writer claimed.
  - 6. It cannot bring back an item whose algorithm a build dropped, and the export path from an older build is the way out.
  - 7. Nothing here weakens a permission check, and a conflict between a faster unlock and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the security help.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-780, ENC-782, ENC-784.
- **Acceptance:**
  - [ ] The unrewritten item limit is stated.
  - [ ] The slower unlock limit is stated.
  - [ ] The per person limit is stated.
  - [ ] The old device limit is stated.
  - [ ] The claimed count limit is stated.
  - [ ] The dropped algorithm limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: the lane catalog has no limits sentence about a raised cost.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
