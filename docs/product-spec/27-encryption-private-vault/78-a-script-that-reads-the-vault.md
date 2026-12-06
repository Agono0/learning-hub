# 27.78 A script that reads the vault

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/identity-crypto.ts` exists and the import graph reaches it; `packages/core/tests/identity-crypto.test.ts` imports it; not driven in a browser.

Automation needs data without a person at the keyboard. These entries say how a script gets access to encrypted items and what it can never do.

### ENC-770 A script gets its own key, not a person's

- **Parent / sub-features:** children ENC-771 (scope), ENC-775 (audit), ENC-779 (limits)
- **What it does:** A script authenticates as a service identity with its own key pair, and the vault wraps item keys to that identity when a person grants it.
- **Rules and edge cases:**
  - 1. The service identity has its own key pair, and its private key is held where the script runs and never in the vault.
  - 2. A person grants the identity access to a set of items, and each grant wraps those item keys to the identity's public key.
  - 3. The identity cannot unwrap an item it was not granted, since no wrapped copy exists for it.
  - 4. A test asserts that a service identity cannot open an item outside its grants.
  - 5. The grant is a separate row from a share, since a share is for a person and an identity is not.
  - 6. The grant names the items and a purpose line the person writes, which is shown to admins.
  - 7. The limits say that the private key on the script host is the whole security of the identity, and the vault cannot protect it there.
- **Data:** the identity row and its grants.
- **API and events:** the identity granted event.
- **UI:** The grant screen with a purpose field.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-010, ENC-020, ENC-771.
- **Acceptance:**
  - [ ] The identity has its own key pair.
  - [ ] Grants wrap item keys to it.
  - [ ] Ungranted items stay closed.
  - [ ] The outside grant test exists.
  - [ ] Grants are separate from shares.
  - [ ] A purpose line is required.
  - [ ] The host key limit is stated.
- **Test plan:** a grant test, an outside item test, a purpose test.
- **Sources:** our design.
- **Baseline:** `[~]` there is no service identity: `packages/core/src/sync-crypto.ts` derives one key from a passphrase and a salt, and `packages/core/src/identity-crypto.ts` issues P-256 key pairs only for people (`generateIdentityKeyPair`). No module gives a script a key pair and nothing wraps an item key to one.
- **Arabic and RTL:** The purpose field is Arabic.

### ENC-771 What a grant lets a script do

- **Parent / sub-features:** parent ENC-770
- **What it does:** A grant names read, and optionally write, and it never includes sharing, deleting, or creating items.
- **Rules and edge cases:**
  - 1. The grant has one of two levels: read, and read and write.
  - 2. Write means a new version of a granted item, and it does not include creating an item or changing a name.
  - 3. Sharing, deleting, and moving are not in any grant level, since each changes who can see something.
  - 4. A test asserts that a write grant cannot delete an item.
  - 5. A write by an identity is recorded with the identity name and the script's purpose line.
  - 6. A write by an identity does not send notifications to the item's readers, per the automatic change rule (PRM-775).
  - 7. The limits say that a write grant can overwrite a person's work, and the version chain is the only recovery.
- **Data:** the level on the grant.
- **API and events:** none.
- **UI:** The two levels.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-770, ENC-640, PRM-775.
- **Acceptance:**
  - [ ] Two levels exist.
  - [ ] Write means a new version.
  - [ ] Sharing, deleting and moving are excluded.
  - [ ] The delete refusal test exists.
  - [ ] Writes are recorded.
  - [ ] No notifications are sent.
  - [ ] The overwrite limit is stated.
- **Test plan:** a level test, a delete test, a notification test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/script-grant.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: there is no grant model for a script. `packages/core/src/permissions/` covers roles and capability names for people, and nothing there names a service identity.
- **Arabic and RTL:** The level labels are Arabic.

### ENC-772 A grant that is withdrawn

- **Parent / sub-features:** parent ENC-770
- **What it does:** Withdrawing a grant stops the script at its next request, and the wrapped key it held is useless afterwards only when the item key is rotated.
- **Rules and edge cases:**
  - 1. Withdrawal removes the grant row, so the next request is denied.
  - 2. A script that already fetched a wrapped key can still unwrap it with its private key, since the wrapping does not expire.
  - 3. To make the withdrawal real, the person rotates the item key, which re-wraps for every other reader (ENC-530).
  - 4. A test asserts that a withdrawn grant denies the next request and that the wrapped key still opens a cached copy.
  - 5. The withdrawal screen states both facts plainly, since a person expects a withdrawal to be complete.
  - 6. The rotation is offered in the same screen, with one line about what it costs in time.
  - 7. The limits say that a withdrawal without rotation is a permission change and not a cryptographic one, and the help says so.
- **Data:** the withdrawn state.
- **API and events:** the grant withdrawn event.
- **UI:** The withdrawal screen with the rotation offer.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-770, ENC-530, ENC-580.
- **Acceptance:**
  - [ ] Withdrawal removes the grant.
  - [ ] A cached wrapped key still opens.
  - [ ] Rotation makes it real.
  - [ ] The cached copy test exists.
  - [ ] The screen states both facts.
  - [ ] The rotation is offered.
  - [ ] The permission versus crypto limit is stated.
- **Test plan:** a withdrawal test, a cached key test, a rotation test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/script-grant.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no grant exists to withdraw, and no item key rotation exists to make a held wrap useless.
- **Arabic and RTL:** The screen is Arabic.

### ENC-773 A script that reads a whole folder

- **Parent / sub-features:** parent ENC-770
- **What it does:** A folder grant wraps every item key in the folder and covers items added later only when the person chose that.
- **Rules and edge cases:**
  - 1. The grant offers current items only, or current and future items.
  - 2. A future item's key is wrapped to the identity at creation, by the person who creates it, and the wrap is recorded.
  - 3. A future item created by a person who is not the granter is wrapped only when that person's client sees the grant, which may lag.
  - 4. A test asserts that an item added after a current only grant stays closed to the identity.
  - 5. The grant screen shows the two choices with one line each, so a person knows which they chose.
  - 6. Changing from current only to future adds wraps for the items added in between, and the change is recorded.
  - 7. The limits say that a lagging client can leave a new item closed for a while, and the script sees a missing item rather than an error.
- **Data:** the future flag on the grant and the wrap rows.
- **API and events:** the wrap added event.
- **UI:** The two choices.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-770, ENC-771, ENC-360.
- **Acceptance:**
  - [ ] Two coverage choices exist.
  - [ ] Future items are wrapped at creation.
  - [ ] A lagging client is possible.
  - [ ] The current only test exists.
  - [ ] Both choices are described.
  - [ ] A change adds the missing wraps.
  - [ ] The lag limit is stated.
- **Test plan:** a coverage test, a future item test, a change test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/script-grant.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no folder grant and no per-folder wrapping exists.
- **Arabic and RTL:** The choices are Arabic.

### ENC-774 A script on a machine someone else controls

- **Parent / sub-features:** parent ENC-770
- **What it does:** The vault cannot tell where a script runs, and the grant screen says that the machine's security is the grant's security.
- **Rules and edge cases:**
  - 1. The grant screen carries one line saying the private key lives on the script's machine.
  - 2. The identity row shows the last use time and the origin address, per the bot token rule (PRM-754).
  - 3. A new origin is held after its first request, per PRM-755, and the granter confirms it.
  - 4. A test asserts that a second request from a new origin is held.
  - 5. The identity cannot be granted access to a vault that the granter cannot read, so a grant never widens a person's own reach.
  - 6. The identity's requests are rate limited per identity, and the limit is stated on its page.
  - 7. The limits say that a machine with the private key can read every granted item, and the vault has no way to detect a copied key.
- **Data:** the origin rows.
- **API and events:** the origin held event.
- **UI:** The one line and the origin list.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-770, PRM-755, PRM-754.
- **Acceptance:**
  - [ ] The machine line is shown.
  - [ ] Last use and origin are shown.
  - [ ] A new origin is held.
  - [ ] The hold test exists.
  - [ ] A grant cannot widen the granter's reach.
  - [ ] The rate limit is stated.
  - [ ] The copied key limit is stated.
- **Test plan:** an origin test, a grant test, a rate limit test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/script-grant.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no grant screen exists, so the sentence about the machine's security has nowhere to be written.
- **Arabic and RTL:** The line is Arabic and the origin stays Latin.

### ENC-775 What the record says about a script

- **Parent / sub-features:** parent ENC-770
- **What it does:** Every read and write by an identity is recorded with the identity, the item id, and the result, and never the content.
- **Rules and edge cases:**
  - 1. The record has the identity id, the item id, the action, the result, and the time.
  - 2. The record holds no name, no body, and no size, since those are content facts.
  - 3. Reads are recorded as counts per item per hour rather than one row per read, so a busy script does not flood the log.
  - 4. A test asserts that a read record has no item name.
  - 5. The record is readable by admins and by the person who made the grant.
  - 6. The record is kept for 90 days and then removed, per the audit retention rule (PRM-420).
  - 7. The limits say that hourly counts hide how a script read within the hour, and the product accepts that to keep the log usable.
- **Data:** the identity record.
- **API and events:** the record write.
- **UI:** The identity activity view.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-770, PRM-420, PRM-775.
- **Acceptance:**
  - [ ] Five fields are recorded.
  - [ ] No content facts are stored.
  - [ ] Reads are hourly counts.
  - [ ] The no name test exists.
  - [ ] Admins and the granter can read it.
  - [ ] Retention is 90 days.
  - [ ] The granularity limit is stated.
- **Test plan:** a record test, a count test, a retention test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/script-grant.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no identity-signed read or write record exists; `packages/core/src/private-vault/access-log.ts` records vault actions, not script calls.
- **Arabic and RTL:** The activity view is Arabic.

### ENC-776 A script that fails to unwrap

- **Parent / sub-features:** parent ENC-770
- **What it does:** A failed unwrap is reported with a code that separates a missing grant from a wrong key, so a script's operator can act.
- **Rules and edge cases:**
  - 1. The two codes are no grant and bad key, and each carries no detail about the item.
  - 2. A missing grant is returned before any unwrap attempt, so the code is cheap and accurate.
  - 3. A bad key means the wrapped copy did not open, which points at a wrong private key or a rotated item key.
  - 4. A test asserts that a script without a grant gets the no grant code.
  - 5. Three bad key results in an hour pause the identity and tell the granter, since a wrong key in a loop is a sign of a misconfigured or copied key.
  - 6. The pause is cleared by the granter and not by the script.
  - 7. The limits say that a paused identity is a hard stop for the script, and the product prefers a stop to a loop of failures.
- **Data:** the failure counts.
- **API and events:** the identity paused event.
- **UI:** The pause notice to the granter.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-770, ENC-771, PRM-756.
- **Acceptance:**
  - [ ] Two codes exist with no detail.
  - [ ] No grant is checked first.
  - [ ] Bad key points at key or rotation.
  - [ ] The code test exists.
  - [ ] Three bad keys pause it.
  - [ ] The granter clears the pause.
  - [ ] The hard stop limit is stated.
- **Test plan:** a code test, a pause test, a clear test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/script-grant.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no unwrap path exists for a script, so there is no code to separate a missing grant from a wrong key.
- **Arabic and RTL:** The notice is Arabic.

### ENC-777 A person who leaves and leaves a script behind

- **Parent / sub-features:** parent ENC-770
- **What it does:** A departing person's grants are listed for adoption or withdrawal, so a script does not keep reading through a departed person's reach.
- **Rules and edge cases:**
  - 1. The departure screen lists identities the person granted, with a count and the purpose lines.
  - 2. An admin can take over a grant, which keeps the wraps and changes the responsible person.
  - 3. An unadopted grant is withdrawn at the departure, and the script stops at its next request.
  - 4. A test asserts that an unadopted grant is withdrawn at departure.
  - 5. The withdrawal does not rotate item keys, and the screen offers rotation for the items that matter (ENC-772).
  - 6. The takeover is recorded with the admin and the time, and the identity's activity continues under the new responsible person.
  - 7. The limits say that a withdrawn grant leaves a script with any wrapped keys it already fetched, and rotation is the only remedy.
- **Data:** the responsible person on the grant.
- **API and events:** the grant taken over event.
- **UI:** The departure screen list.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-770, ENC-772, PRM-781.
- **Acceptance:**
  - [ ] Departure lists grants with purpose lines.
  - [ ] A takeover keeps the wraps.
  - [ ] An unadopted grant is withdrawn.
  - [ ] The withdrawal test exists.
  - [ ] No automatic rotation.
  - [ ] The takeover is recorded.
  - [ ] The fetched key limit is stated.
- **Test plan:** a departure test, a takeover test, a withdrawal test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/script-grant.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no grants exist to adopt or withdraw on a departure.
- **Arabic and RTL:** The screen is Arabic.

### ENC-778 A script and a person editing the same item

- **Parent / sub-features:** parent ENC-770; children ENC-750
- **What it does:** A script's write and a person's write follow the same version rule, so a conflict is possible and is resolved by a person.
- **Rules and edge cases:**
  - 1. The script's write carries a base version like any other change (ENC-750).
  - 2. A divergent write produces a conflict, and the script cannot resolve it.
  - 3. The conflict notice names the identity, so the person knows what wrote the other version.
  - 4. A test asserts that a divergent script write produces a conflict and no merge.
  - 5. The script's next write is refused while the conflict stands, per the bot rule (ENC-756).
  - 6. The granter is told once when the script is blocked by a conflict.
  - 7. The limits say that a script cannot reason about a conflict, and a person must choose.
- **Data:** the identity author on the version.
- **API and events:** the script write refused event.
- **UI:** The conflict view naming the identity.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-770, ENC-750, ENC-756.
- **Acceptance:**
  - [ ] The base version is carried.
  - [ ] A divergence conflicts.
  - [ ] The identity is named.
  - [ ] The conflict test exists.
  - [ ] Later writes are refused.
  - [ ] The granter is told once.
  - [ ] The no reasoning limit is stated.
- **Test plan:** a conflict test, a refusal test, a notice test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/script-grant.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: not built: no version rule exists for anyone yet (see 76), so a script write cannot follow one.
- **Arabic and RTL:** The view is Arabic.

### ENC-779 What a script grant cannot promise

- **Parent / sub-features:** parent ENC-770
- **What it does:** The limits are stated, because a script with a key looks like a controlled integration.
- **Rules and edge cases:**
  - 1. It cannot protect the private key on the script's machine, and that key is the whole security of the identity.
  - 2. It cannot make a withdrawal complete without rotating the item keys.
  - 3. It cannot stop a script from reading everything it was granted, however narrow the intent.
  - 4. It cannot verify what the script does with the plaintext once it has it.
  - 5. It cannot resolve a conflict or choose a version on the script's behalf.
  - 6. It cannot detect a copied private key, and the origin hold is a partial guard.
  - 7. Nothing here weakens a permission check, and a conflict between a more capable integration and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the identities help.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (extend).
- **Dependencies:** ENC-770, ENC-772, ENC-774.
- **Acceptance:**
  - [ ] The host key limit is stated.
  - [ ] The withdrawal limit is stated.
  - [ ] The read reach limit is stated.
  - [ ] The plaintext limit is stated.
  - [ ] The conflict limit is stated.
  - [ ] The copied key limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` not built: the lane catalog has no limits sentence about a script grant.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
