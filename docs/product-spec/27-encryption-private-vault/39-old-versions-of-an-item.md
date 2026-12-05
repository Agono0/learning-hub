# 27.39 Old versions of an item

**Status:** reachable - `packages/core/src/private-vault/access-log.ts` exists and the import graph reaches it; `packages/core/tests/sync-crypto.test.ts` imports it; not driven in a browser.

A vault that keeps history keeps old ciphertext too. These entries decide how much, for how long, and what a person can learn about a version they cannot open.

### ENC-380 Every version is its own ciphertext

- **Parent / sub-features:** children ENC-381 (count), ENC-382 (retention), ENC-383 (restore), ENC-389 (limits)
- **What it does:** Each saved version of an item is encrypted on its own, so an old version is never a diff that needs a key the person has since lost.
- **Rules and edge cases:**
  - 1. A version is a full encrypted body, not a delta against another version.
  - 2. Each version carries its own content key, wrapped by the item key, so rotating the item key does not orphan old versions.
  - 3. The version's envelope carries the version number, the author, the save time, and the item id, and nothing about the content.
  - 4. Two versions with identical content are stored once, by comparing a keyed hash of the plaintext computed before encryption.
  - 5. A version is written before the item's current pointer moves, so a crash leaves either the old current or the new one, never a pointer to nothing.
  - 6. Deleting the item deletes every version in the same operation, and there is no hidden history afterwards.
  - 7. The full body rule costs storage, and the cost is measured against the size limits in ENC-280 rather than assumed.
- **Data:** a `vault_versions` table with the envelope fields and a blob reference.
- **API and events:** version list and version read endpoints; `vault.item_saved` with a version number.
- **UI:** The version list in the item's history panel.
- **Repo placement:** `packages/core/src/vault/versions.ts` (new).
- **Dependencies:** ENC-020, ENC-381, ENC-280.
- **Acceptance:**
  - [ ] Each version is a full body.
  - [ ] Each version has its own wrapped key.
  - [ ] The envelope carries no content.
  - [ ] Identical content is stored once.
  - [ ] The pointer moves after the write.
  - [ ] Deleting the item deletes all versions.
  - [ ] The storage cost is measured.
- **Test plan:** a crash test between write and pointer move, a deduplication test, a delete test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/sync-crypto.ts` encrypts one payload per envelope with AES-256-GCM (`cipher` at `:40`) and there is no per-record version: `packages/core/src/vault/versions.ts` is absent and no `record_versions` table exists.
- **Arabic and RTL:** The version list shows the save time in the reader's timezone with the date written out.

### ENC-381 How many versions are kept

- **Parent / sub-features:** parent ENC-380
- **What it does:** The vault keeps a bounded number of versions per item, and the bound is stated in the item's history rather than discovered.
- **Rules and edge cases:**
  - 1. The default keeps 50 versions per item, and the limit is configurable per workspace between 10 and 200.
  - 2. Beyond the limit, the oldest version is dropped when a new one is written, and the drop is recorded in the item's local history (ENC-260).
  - 3. Versions newer than seven days are never dropped, even beyond the count, and the item shows a notice that it is over the limit.
  - 4. A version marked as pinned by a person is never dropped, and the count excludes pinned versions.
  - 5. An item can have at most 10 pinned versions.
  - 6. The history panel shows the kept count and the limit, so a person knows what they have.
  - 7. A workspace that lowers the limit does not drop versions immediately; the new limit applies as new versions arrive.
- **Data:** a limit setting per workspace and a pinned flag per version.
- **API and events:** `vault.version_dropped` with the version number, no content.
- **UI:** The history panel header with the count and the pin action.
- **Repo placement:** `packages/core/src/vault/versions.ts` (new).
- **Dependencies:** ENC-380, ENC-260.
- **Acceptance:**
  - [ ] The default of 50 is enforced.
  - [ ] The setting range is 10 to 200.
  - [ ] The seven day protection is enforced.
  - [ ] Pinned versions are never dropped.
  - [ ] The pin limit is 10.
  - [ ] The panel shows count and limit.
  - [ ] A lower limit applies only to new versions.
- **Test plan:** tests with a fake clock for the seven day rule, a pin limit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no version count rule exists.
- **Arabic and RTL:** The count line reads as a number out of a number in Arabic order.

### ENC-382 How long old versions live

- **Parent / sub-features:** parent ENC-380
- **What it does:** Versions have a retention period, and the period is enforced by deleting the ciphertext rather than hiding it.
- **Rules and edge cases:**
  - 1. The default retention is 365 days from the save time, and a workspace can shorten it to 30 days or extend it to 2,555 days.
  - 2. A version past retention is deleted from the store and its row removed, and the deletion is recorded in the local history.
  - 3. A legal hold suspends retention for the items it covers, and the history panel says the hold is why versions are kept (PRM-370).
  - 4. A pinned version follows the retention period like any other; pinning protects against the count limit, not against retention.
  - 5. The deletion job runs daily and reports the count of deleted versions per workspace, with no content.
  - 6. A shorter retention applies to existing versions at the next job run, which the settings change warns about with a count.
  - 7. Retention never applies to the current version, which exists as long as the item does.
- **Data:** a retention setting per workspace and a save time on every version.
- **API and events:** `vault.version_dropped` with a reason of retention.
- **UI:** The retention setting with the warning count, and the hold note in the panel.
- **Repo placement:** `packages/core/src/vault/retention.ts` (new).
- **Dependencies:** ENC-381, PRM-370.
- **Acceptance:**
  - [ ] The default is 365 days.
  - [ ] The range is 30 to 2,555 days.
  - [ ] Deletion removes the ciphertext.
  - [ ] A legal hold suspends retention.
  - [ ] Pinned versions still expire.
  - [ ] The job reports counts only.
  - [ ] The current version is never expired.
- **Test plan:** a retention job test with a fake clock, a hold test.
- **Sources:** our design.
- **Baseline:** `[ ]` no retention job for versions: `packages/core/src/vault/retention.ts` is absent, and the access log's window (`packages/core/src/private-vault/access-log.ts:29`) is the only retention constant in the tree.
- **Arabic and RTL:** The warning count uses Arabic digits and names the number of days spelled out.

### ENC-383 Restoring an old version

- **Parent / sub-features:** parent ENC-380
- **What it does:** Restoring an old version creates a new version with its content, so the history stays a straight line and nothing is rewritten.
- **Rules and edge cases:**
  - 1. Restore reads the old version, decrypts it, and saves it as a new version at the top.
  - 2. The old version stays in the list, so a person can restore forward again.
  - 3. The new version records the restored version number in its envelope metadata, so the history shows where it came from.
  - 4. A restore by someone without write access is refused, and the refusal says which permission is missing.
  - 5. A restore into an item that changed since is allowed and does not merge; the person sees the difference count before confirming.
  - 6. A restore of a version whose key can no longer be unwrapped shows a plain message that the version cannot be opened, and the rest of the list still works.
  - 7. A restore of an item under legal hold is allowed, because a hold prevents deletion rather than editing, and the new version is inside the hold.
- **Data:** a restored from field on the version row.
- **API and events:** `vault.item_saved` with a restored from value.
- **UI:** The restore action with the difference count.
- **Repo placement:** `packages/core/src/vault/versions.ts` (new).
- **Dependencies:** ENC-380, PRM-370.
- **Acceptance:**
  - [ ] Restore writes a new version.
  - [ ] The old version stays.
  - [ ] The restored from value is recorded.
  - [ ] Write access is required.
  - [ ] The difference count shows first.
  - [ ] An unopenable version shows a plain message.
  - [ ] A hold does not block restore.
- **Test plan:** restore tests for each case, an unopenable key fixture.
- **Sources:** our design.
- **Baseline:** `[ ]` no restore path exists.
- **Arabic and RTL:** The difference count uses Arabic digits with the unit spelled out.

### ENC-384 What a version list reveals

- **Parent / sub-features:** parent ENC-380; children ENC-170 (metadata)
- **What it does:** The version list is metadata, and it says only what a person needs to choose a version.
- **Rules and edge cases:**
  - 1. The list shows the version number, the author's name, the save time, and the size band, not the exact byte size.
  - 2. The list never shows a content preview or a first line, because that would decrypt content to draw a menu.
  - 3. The author name comes from the envelope metadata, which is authenticated, and an unknown author shows as unknown rather than guessed.
  - 4. A person who cannot read the item cannot list its versions, and the refusal is identical to the item denial (PRM-420).
  - 5. The list is paginated at 50 versions per page.
  - 6. The metadata is covered by the item's authenticated header, so a server cannot reorder or backdate a version without detection (ENC-270).
  - 7. The version count appears in the item header, so a person knows history exists before opening the panel.
- **Data:** the envelope metadata fields only.
- **API and events:** the version list endpoint returns metadata and never a body.
- **UI:** The history panel list.
- **Repo placement:** `packages/core/src/vault/versions.ts` (new).
- **Dependencies:** ENC-380, ENC-170, ENC-270.
- **Acceptance:**
  - [ ] Only the four fields show.
  - [ ] No preview or first line.
  - [ ] Unknown authors show as unknown.
  - [ ] The refusal matches the item denial.
  - [ ] Pages are 50 versions.
  - [ ] Metadata is authenticated.
  - [ ] The count shows in the item header.
- **Test plan:** an endpoint test asserting no body field, a tamper test for the metadata.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no version list is produced, so nothing is revealed by one.
- **Arabic and RTL:** The size band uses Arabic words rather than numbers, so the band reads naturally.

### ENC-385 Comparing two versions

- **Parent / sub-features:** parent ENC-380
- **What it does:** A comparison decrypts both versions on the device and shows the difference without ever sending either to the server.
- **Rules and edge cases:**
  - 1. Both versions are decrypted on the device, and the difference is computed locally.
  - 2. The server never receives the plaintext, the difference, or the lengths of either side.
  - 3. The comparison shows added and removed lines for text, and a field by field list for structured content.
  - 4. A comparison of two versions over 1 MB shows a summary count first and asks before rendering the full difference.
  - 5. The comparison is not saved anywhere, and closing the panel drops it.
  - 6. A comparison where one side cannot be unwrapped shows that side as unavailable and compares nothing, rather than showing a full replacement.
  - 7. The panel warns that the difference is decrypted content and is subject to the same screen protections as the item (ENC-100).
- **Data:** none stored.
- **API and events:** none.
- **UI:** The comparison panel with the size guard and the warning.
- **Repo placement:** `apps/web/src/components/vault/version-diff.tsx` (new).
- **Dependencies:** ENC-383, ENC-100, ENC-170.
- **Acceptance:**
  - [ ] The difference is computed on device.
  - [ ] The server receives nothing.
  - [ ] Text and structured content each render correctly.
  - [ ] The 1 MB guard asks first.
  - [ ] Nothing is saved.
  - [ ] An unopenable side shows unavailable.
  - [ ] The warning appears.
- **Test plan:** a network assertion test that no comparison request leaves the device, a render test per content kind.
- **Sources:** our design.
- **Baseline:** `[ ]` no comparison exists: `apps/web/src/components/vault/version-diff.tsx` is absent.
- **Arabic and RTL:** The difference renders in a bidirectional container so mixed lines keep their own direction.

### ENC-386 Versions in a shared vault

- **Parent / sub-features:** parent ENC-380; children ENC-120 (shared)
- **What it does:** Everyone who can read an item can read its versions, and losing access to the item removes the versions too.
- **Rules and edge cases:**
  - 1. Version access follows item access exactly, with no separate grant.
  - 2. A person removed from an item loses the versions at the next check, and the local copies are deleted at the next catch up (ENC-377).
  - 3. A version written by a person who later left the workspace stays readable, with the author shown as a former member.
  - 4. The item key rotation after a removal re-wraps the keys of every version, so a removed person's old key cannot open new ciphertext.
  - 5. A person who can read but not write can still compare versions and cannot restore.
  - 6. A version's author cannot be changed, and the metadata is authenticated.
  - 7. An item shared with a workspace group gives the group's current members version access, and a member added later sees the history too.
- **Data:** none new; version keys are wrapped per the item's key state.
- **API and events:** the version endpoints reuse the item permission check.
- **UI:** The history panel with the former member label.
- **Repo placement:** `packages/core/src/vault/versions.ts` (new).
- **Dependencies:** ENC-120, ENC-377, ENC-330.
- **Acceptance:**
  - [ ] Version access equals item access.
  - [ ] Removal deletes local copies at catch up.
  - [ ] A former member's versions stay readable.
  - [ ] Rotation re-wraps every version key.
  - [ ] Read only people cannot restore.
  - [ ] The author is immutable.
  - [ ] Group membership grants history.
- **Test plan:** permission tests per role, a rotation test over versions.
- **Sources:** our design.
- **Baseline:** `[ ]` no shared vault exists in the tree.
- **Arabic and RTL:** The former member label is one Arabic phrase after the name.

### ENC-387 Storage cost of history

- **Parent / sub-features:** parent ENC-380; children ENC-280
- **What it does:** History has a measurable storage cost, and the vault shows it rather than letting a person discover it at a quota wall.
- **Rules and edge cases:**
  - 1. The vault storage view shows current size and history size separately, in the same units.
  - 2. History size is computed from the stored ciphertext, not an estimate from the plaintext length.
  - 3. A workspace can set a history quota, and reaching it drops old versions per the count and retention rules before refusing a save.
  - 4. The person sees a warning at 80 percent of the quota that names the two ways to reduce it: lower the count, or shorten retention.
  - 5. A save is never refused because of history alone while the current item still fits; the history is trimmed first.
  - 6. The view shows the largest five items by history size, so a person can act on the real cost.
  - 7. The numbers exclude pinned versions from the trim suggestion, because those are deliberate.
- **Data:** a history quota setting and a computed size per item.
- **API and events:** a storage view endpoint returning the two sizes.
- **UI:** The storage view with the warning and the largest five list.
- **Repo placement:** `packages/core/src/vault/storage-view.ts` (new).
- **Dependencies:** ENC-280, ENC-381, ENC-382.
- **Acceptance:**
  - [ ] The two sizes are shown separately.
  - [ ] Size comes from the ciphertext.
  - [ ] The quota trims before refusing.
  - [ ] The 80 percent warning names both remedies.
  - [ ] A save is never refused while the current item fits.
  - [ ] The largest five are shown.
  - [ ] Pinned versions are excluded from the suggestion.
- **Test plan:** a quota test that asserts trimming happens before a refusal, a size computation test.
- **Sources:** our design.
- **Baseline:** `[ ]` no storage view exists.
- **Arabic and RTL:** Sizes use Arabic digits with the unit spelled out and the direction of the number kept left to right.

### ENC-388 History after a device restore

- **Parent / sub-features:** parent ENC-380; children ENC-370 (offline)
- **What it does:** A restored device gets the version list and fetches bodies on demand, so history does not make a restore enormous.
- **Rules and edge cases:**
  - 1. The restore fetches version metadata for every item and no version bodies.
  - 2. A version body is fetched the first time it is opened or compared, and the fetch is a normal envelope fetch.
  - 3. The metadata fetch is bounded per item at the kept count, so an item with 200 versions does not stall the restore.
  - 4. A version body that fails to fetch shows as unavailable with a retry, and the current version still opens.
  - 5. The restore reports history metadata size separately from current content size.
  - 6. A device restored to a workspace where the person lost access to an item gets no versions for that item.
  - 7. The on demand fetch respects the offline rules, so a device offline queues the request rather than failing.
- **Data:** per version presence flags on the device.
- **API and events:** the version body endpoint is separate from the list endpoint.
- **UI:** The unavailable version state with retry.
- **Repo placement:** `packages/core/src/vault/versions.ts` (new).
- **Dependencies:** ENC-370, ENC-384, ENC-375.
- **Acceptance:**
  - [ ] Restore fetches metadata only.
  - [ ] Bodies fetch on demand.
  - [ ] The per item bound applies.
  - [ ] A failed fetch shows unavailable with retry.
  - [ ] Metadata size is reported separately.
  - [ ] Lost access means no versions.
  - [ ] Offline requests queue.
- **Test plan:** a restore test asserting no body fetch, an offline queue test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no history is kept, so a device restore has none to carry.
- **Arabic and RTL:** The unavailable label is one Arabic word followed by the retry action.

### ENC-389 What keeping history cannot promise

- **Parent / sub-features:** parent ENC-380
- **What it does:** The limits of history are stated, because a person who believes history is forever will be let down at the worst moment.
- **Rules and edge cases:**
  - 1. History is bounded by count and by retention, and a version dropped by either is gone with no recovery route.
  - 2. A version whose key cannot be unwrapped is listed but unopenable, and no support path can open it (ENC-150).
  - 3. Deleting an item deletes its history, and an undelete within the trash window restores it only if the deletion has not been purged.
  - 4. A device that was offline past the horizon does a full resync and may lose versions that were dropped meanwhile, and the summary says so (ENC-378).
  - 5. History is not a backup against a lost device key; a person who loses every device and every recovery route loses the history with the vault.
  - 6. History is not tamper proof against the person who holds the key, because they can write a new version with any content.
  - 7. A conflict during a long absence can produce two versions of the same edit, and a person resolves it; the vault never picks.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the history panel's help.
- **Repo placement:** `packages/core/src/vault/versions.ts` (new).
- **Dependencies:** ENC-381, ENC-382, ENC-150, ENC-378.
- **Acceptance:**
  - [ ] Count and retention drops are stated as permanent.
  - [ ] Unopenable versions are stated as unsupported.
  - [ ] Delete removes history, with the trash window stated.
  - [ ] The resync case is stated.
  - [ ] History is not a backup for a lost key.
  - [ ] History is not tamper proof against the key holder.
  - [ ] Conflicts are always resolved by a person.
- **Test plan:** a copy review of the limits text, a delete and restore test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no history is kept, so none is qualified.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
