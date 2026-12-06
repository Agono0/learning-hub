# 27.31 What lives in memory while the vault is open

**Baseline recheck, 2026-12-05, main 02520e002e:** 4 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/lib/private-vault-controller.ts` exists and the import graph reaches it; `apps/web/tests/private-vault-controller.test.ts` imports it; not driven in a browser.

Encryption at rest says nothing about an unlocked vault. These entries set what is in memory, how long it stays, and what the app does and does not claim about clearing it.

### ENC-300 What an unlocked vault holds in memory

- **Parent / sub-features:** children ENC-301 (unlock window), ENC-302 (zeroization), ENC-309 (limits)
- **What it does:** While unlocked, the app holds the vault key, the current record's plaintext, and the index terms for the open view, and it holds nothing else longer than a request needs it.
- **Rules and edge cases:**
  - 1. The vault key is held unwrapped only while unlocked, and only in the memory of the process that needs it.
  - 2. Plaintext is held for the open record plus a small cache of recent records, capped at 20 records or 8 MiB, whichever is reached first, stated as a proposal.
  - 3. The search index holds normalized terms, not record text, so a memory dump yields a word list rather than documents.
  - 4. The full record list is not held in memory; the list view reads from storage page by page.
  - 5. Attachments are streamed and decrypted chunk by chunk, so a large attachment is never fully in memory.
  - 6. A test asserts the cache cap and that a 200 MiB attachment does not allocate more than one chunk at a time.
- **Data:** in-memory only; `MAX_PLAINTEXT_CACHE_BYTES` 8388608 as a proposal.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/memory.ts` (new), `apps/native/src-tauri/` (verified area).
- **Dependencies:** ENC-030, ENC-241, ENC-271.
- **Acceptance:**
  - [ ] The key is unwrapped only while unlocked.
  - [ ] The plaintext cache is capped.
  - [ ] The index holds terms, not text.
  - [ ] The list is paged from storage.
  - [ ] Attachments stream by chunk.
  - [ ] The cache cap test exists.
- **Test plan:** unit tests on the cache, a memory measurement on a large attachment.
- **Sources:** our design.
- **Baseline:** `[~]` the controller holds the unlocked key in a field and nulls it on lock (`apps/web/src/lib/private-vault-controller.ts:229,249,453`); no policy states what an unlocked vault holds.
- **Arabic and RTL:** no direction-specific behavior.

### ENC-301 The unlock window

- **Parent / sub-features:** parent ENC-300; children ENC-302 (zeroization)
- **What it does:** An unlocked vault relocks on idle, on background, and on a schedule, and the relock clears the key before anything else.
- **Rules and edge cases:**
  - 1. Idle relock is 5 minutes for the native app and 15 for the browser tab, both proposals, and any interaction resets it.
  - 2. Backgrounding the native app relocks after 60 seconds, so a phone left on a table is not left open.
  - 3. A maximum unlocked window of 12 hours applies regardless of activity, stated as a proposal.
  - 4. Relock clears the key and the plaintext cache first, then the derived index terms for open views.
  - 5. A relock during a save finishes the save or aborts it with a stated result; it never leaves a half written record.
  - 6. A test asserts that relock clears the key before the cache and that an interrupted save is either complete or absent.
- **Data:** `settings.idle_relock_seconds`, `settings.max_unlocked_hours`.
- **API and events:** audit `vault.relocked` with the trigger.
- **UI:** The lock screen with the reason it locked.
- **Repo placement:** `packages/core/src/vault/memory.ts` (new), `packages/core/src/focus-lock/pin.ts` (verified).
- **Dependencies:** ENC-300, ENC-040, ENC-050.
- **Acceptance:**
  - [ ] Two idle values exist by client.
  - [ ] Backgrounding relocks in 60 seconds.
  - [ ] The 12 hour window exists by proposal.
  - [ ] The key clears first.
  - [ ] Saves are complete or absent.
  - [ ] The order test exists.
- **Test plan:** unit tests with a fake clock, manual script backgrounding the app.
- **Sources:** our design; `packages/core/src/focus-lock/pin.ts` holds the PIN schema and iteration count for the lock itself (verified).
- **Baseline:** `[~]` the unlock window is the relock setting (`relock.ts:7,10`) and nothing describes clearing memory when it ends.
- **Arabic and RTL:** The lock reason is one Arabic phrase, not a code.

### ENC-302 Clearing memory and what it is worth

- **Parent / sub-features:** parent ENC-300; children ENC-303 (crash dumps)
- **What it does:** The app overwrites key buffers when it is done with them, and the spec says plainly that this is best effort rather than a guarantee.
- **Rules and edge cases:**
  - 1. Key buffers are overwritten with zeros before release, and the app does not rely on the language runtime to do it.
  - 2. Buffers that were copied by a library, an interpreter or the operating system may survive, and the spec says so.
  - 3. The claim is worded as "cleared on relock in the app's own buffers", never as "removed from memory".
  - 4. A debug build disables the claim and shows a build badge, so a test build is never mistaken for the shipped behavior.
  - 5. A test asserts that the key buffer is zero after relock in the app's own allocation and that the claim text matches the constant.
  - 6. A test asserts that a debug build reports the reduced claim.
- **Data:** the claim text as a versioned constant `MEMORY_CLAIM_TEXT`.
- **API and events:** none.
- **UI:** The security page statement and the debug badge.
- **Repo placement:** `packages/core/src/vault/memory.ts` (new).
- **Dependencies:** ENC-301, ENC-309.
- **Acceptance:**
  - [ ] Buffers are zeroed by the app.
  - [ ] Copies elsewhere are acknowledged.
  - [ ] The wording is scoped.
  - [ ] Debug builds show the reduced claim.
  - [ ] The zeroing test exists.
  - [ ] The claim text test exists.
- **Test plan:** unit test on the buffer, a build check for the badge.
- **Sources:** our design.
- **Baseline:** `[~]` a scrub policy exists for a lock, a free and a field blur (`packages/core/src/platform-security/secrets.ts:69,71`) and nothing in the vault calls it.
- **Arabic and RTL:** The Arabic statement carries the same scoping, reviewed separately rather than translated word for word.

### ENC-303 Crash dumps, swap and hibernation

- **Parent / sub-features:** parent ENC-302; children ENC-304 (browser)
- **What it does:** The app reduces what a crash dump or a swapped page can contain, and it tells the person what the operating system may still capture.
- **Rules and edge cases:**
  - 1. Crash reporting is opt in, and the report is built from a structured record rather than a memory dump.
  - 2. The app asks the platform to exclude its key pages from dumps where the platform allows it, and the spec does not claim this where it does not.
  - 3. The app cannot control swap or hibernation, and the security page says a locked screen does not guarantee an encrypted swap file.
  - 4. A crash during an unlocked session may leave plaintext in a platform dump, and the page states that as a possibility.
  - 5. Disabling crash reporting does not disable platform dumps, and the page says which is which.
  - 6. A test asserts that the crash payload schema has no field for plaintext and that the page lists the three platform risks.
- **Data:** crash payload schema, no plaintext fields.
- **API and events:** crash report submission only when opted in.
- **UI:** The crash reporting setting with the explanation.
- **Repo placement:** `packages/core/src/vault/memory.ts` (new), `apps/native/src-tauri/` (verified area).
- **Dependencies:** ENC-302, ENC-300, ENC-301.
- **Acceptance:**
  - [ ] Reporting is opt in and structured.
  - [ ] Page exclusion is requested where possible.
  - [ ] Swap and hibernation are stated as out of control.
  - [ ] Unlocked-crash possibility is stated.
  - [ ] The two switches are distinguished.
  - [ ] The schema test exists.
- **Test plan:** unit test on the schema, manual read of the setting text.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/memory-hygiene.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; a crash dump, swap or hibernation is outside the product and no copy says so.
- **Arabic and RTL:** The three risks are three Arabic sentences, each one line.

### ENC-304 Memory in a browser tab

- **Parent / sub-features:** parent ENC-303; children ENC-305 (native)
- **What it does:** The browser build states its weaker position: the page cannot control the browser's memory, extensions, or the tab's survival after close.
- **Rules and edge cases:**
  - 1. The browser build holds the key in the tab's memory while unlocked and clears it on relock, on tab close and on navigation away.
  - 2. The browser cannot guarantee a cleared buffer after close, and the security page says so for the browser build specifically.
  - 3. Extensions with page access can read what the page can read, and the app warns once when it detects a content-scripting extension on first run.
  - 4. The tab keeps no plaintext in local storage or the cache, and a test asserts that no record text appears in either.
  - 5. A browser restart ends the session, and there is no "restore tabs and stay unlocked" path.
  - 6. A test asserts the local storage and cache absence for a fixture record.
- **Data:** none in web storage; session memory only.
- **API and events:** none.
- **UI:** The browser build notice on first run and in security settings.
- **Repo placement:** `apps/web/src/app/(vault)/` (verified area), `packages/core/src/vault/memory.ts` (new).
- **Dependencies:** ENC-300, ENC-210.
- **Acceptance:**
  - [ ] The key clears on three events.
  - [ ] The browser limit is stated per build.
  - [ ] Extension access is warned once.
  - [ ] No plaintext in storage or cache.
  - [ ] A restart ends the session.
  - [ ] The storage test exists.
- **Test plan:** unit test scanning storage, manual script with an extension installed.
- **Sources:** our design.
- **Baseline:** `[~]` a browser tab holds the key in the controller field (`apps/web/src/lib/private-vault-controller.ts:229`) and there is no tab-level policy.
- **Arabic and RTL:** The browser notice is Arabic and names the browser build in the first line.

### ENC-305 Memory in the native app

- **Parent / sub-features:** parent ENC-304; children ENC-306 (index and chain)
- **What it does:** The native build can do more than a tab and still not everything: it can lock on background and hold keys outside the page, and it cannot stop a debugger on a rooted device.
- **Rules and edge cases:**
  - 1. The native build keeps the key in the app process and not in a web view, so a page reload does not expose it.
  - 2. It can block screenshots and screen recording on platforms that allow it (ENC-090), and it states where the platform does not.
  - 3. It cannot detect a debugger attached to a debuggable build, and the release build is not debuggable; the security page states both.
  - 4. On a rooted or jailbroken device the app warns once and continues, because refusing would lock out legitimate owners.
  - 5. The native build uses the platform key store for the unlock record only, never for the vault key itself.
  - 6. A test asserts that the vault key is absent from the platform key store and that the release build is not debuggable.
- **Data:** platform key store holds the unlock record only.
- **API and events:** none.
- **UI:** The rooted-device warning and the security page section.
- **Repo placement:** `apps/native/src-tauri/` (verified area), `packages/core/src/vault/memory.ts` (new).
- **Dependencies:** ENC-090, ENC-040.
- **Acceptance:**
  - [ ] The key is outside the web view.
  - [ ] Screen capture blocking is per platform.
  - [ ] Debugger limits are stated.
  - [ ] Rooted devices warn and continue.
  - [ ] The key store holds the unlock record only.
  - [ ] The key-store test exists.
- **Test plan:** unit test over the key store calls, a release build check.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/memory-hygiene.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; there is no native app path in this repository.
- **Arabic and RTL:** The rooted warning is two Arabic sentences and keeps the action buttons in reading order.

### ENC-306 Keys and terms beside the index and the chain

- **Parent / sub-features:** parent ENC-305; children ENC-309 (limits)
- **What it does:** The search index and the change chain hold derived values, and neither holds a key, so a memory dump of either yields terms and hashes rather than content.
- **Rules and edge cases:**
  - 1. The index holds normalized terms and record ids, with no key and no ciphertext.
  - 2. The chain holds hashes and sequence numbers, with no key and no plaintext (ENC-266).
  - 3. The token index on the service holds keyed hashes, and the search key itself stays on the device and only while unlocked.
  - 4. A memory dump during a search reveals the query and the matched ids, and the security page states that a search is a moment of exposure.
  - 5. Neither structure is written to disk unencrypted, so a dump of the disk does not yield the terms.
  - 6. A test asserts that the index file and the chain file contain no key material and are encrypted at rest.
- **Data:** none new.
- **API and events:** none.
- **UI:** The security page paragraph about search exposure.
- **Repo placement:** `packages/core/src/vault/memory.ts` (new), `packages/core/src/vault/search-index.ts` (new).
- **Dependencies:** ENC-241, ENC-266.
- **Acceptance:**
  - [ ] The index holds no key or ciphertext.
  - [ ] The chain holds no key or plaintext.
  - [ ] The search key stays on the device.
  - [ ] Search exposure is stated.
  - [ ] Both files are encrypted at rest.
  - [ ] The file-content test exists.
- **Test plan:** unit tests scanning both files, manual read of the paragraph.
- **Sources:** our design.
- **Baseline:** `[~]` no index or chain exists (ENC-260) and no policy covers key terms beside one.
- **Arabic and RTL:** The paragraph is Arabic and says a search reveals the query for as long as it runs.

### ENC-307 Debug builds and developer tools

- **Parent / sub-features:** parent ENC-305; children ENC-308 (third parties)
- **What it does:** A development build says it is a development build everywhere it matters, so nobody relies on shipped protections while running one.
- **Rules and edge cases:**
  - 1. A dev build shows a persistent badge on every screen and disables the memory claim (ENC-302).
  - 2. Dev builds may log more, and the log states that it may contain record ids and never content.
  - 3. A dev build cannot be pointed at production data without an explicit flag and a confirmation that names the environment.
  - 4. The build id appears in the security page, so a support conversation can tell which build a person runs.
  - 5. A dev build's crash reports are never submitted, because a development crash payload is not a person's data.
  - 6. A test asserts the badge, the flag requirement and the absence of crash submission.
- **Data:** build id in settings.
- **API and events:** none.
- **UI:** The badge, the environment confirmation, and the build id.
- **Repo placement:** `apps/web/src/components/dev-badge.tsx` (new).
- **Dependencies:** ENC-302.
- **Acceptance:**
  - [ ] A persistent badge exists.
  - [ ] The memory claim is disabled.
  - [ ] Logs never contain content.
  - [ ] Production data needs a flag and confirmation.
  - [ ] No crash submission from dev.
  - [ ] The badge test exists.
- **Test plan:** UI test for the badge, build test for the flag.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/memory-hygiene.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; `debugLine` (`vault/logs.ts:64`) bounds a debug log and says nothing about a build.
- **Arabic and RTL:** The badge text is a short Latin token, and the surrounding screen stays Arabic.

### ENC-308 Other software on the device

- **Parent / sub-features:** parent ENC-304; children ENC-309 (limits)
- **What it does:** The spec names the other software that can read what the app holds in memory, so a person knows what the vault does not cover.
- **Rules and edge cases:**
  - 1. Input methods can read what is typed, including a search query, and the app cannot tell a compromised keyboard from a normal one.
  - 2. Clipboard managers read what the app copies, and copying a record is stated as leaving the vault's protection.
  - 3. Accessibility services can read the screen, which is the same access a screen reader needs; the app cannot distinguish the two.
  - 4. Password managers and autofill extensions in a browser build can see form fields, and the vault's own fields opt out of autofill where the platform allows.
  - 5. A remote support tool with screen access sees what the person sees, which is why a support session does not use one (PRM-368).
  - 6. A test asserts that the copy action shows the leaving-the-vault notice and that vault fields carry the autofill opt-out attributes.
- **Data:** none.
- **API and events:** none.
- **UI:** The copy notice and the security page list.
- **Repo placement:** `packages/core/src/vault/memory.ts` (new).
- **Dependencies:** ENC-090, PRM-368.
- **Acceptance:**
  - [ ] Five kinds of software are named.
  - [ ] Copying is stated as leaving the vault.
  - [ ] Accessibility access is acknowledged.
  - [ ] Autofill opt-out is applied.
  - [ ] Remote support is excluded.
  - [ ] The copy notice test exists.
- **Test plan:** UI test for the copy notice, a DOM check for the attributes.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/memory-hygiene.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; other software on the device is outside the product and no copy says so.
- **Arabic and RTL:** The copy notice is one Arabic sentence, and the list items are short phrases.

### ENC-309 What memory hygiene cannot guarantee

- **Parent / sub-features:** parent ENC-300
- **What it does:** The spec states the residual risk of an unlocked vault in memory, so nobody treats the encryption as covering the moment of use.
- **Rules and edge cases:**
  - 1. While unlocked, the plaintext is available to anything that can read the process, and no design change removes that.
  - 2. Clearing buffers cannot reach copies made by the runtime, a library, the operating system, swap or a dump.
  - 3. A compromised device while unlocked is a compromise of the content, and the audit log may show nothing unusual.
  - 4. The relock timers reduce the window and do not eliminate it, and a person who walks away from an unlocked device is exposed.
  - 5. These limits are stated on the security page next to the protections, not in a separate document, so the two are read together.
  - 6. A test asserts the limits text lists these five points and that the security page renders it above the fold.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits block on the security page.
- **Repo placement:** `packages/core/src/vault/memory.ts` (new).
- **Dependencies:** ENC-300, ENC-301, ENC-303.
- **Acceptance:**
  - [ ] Unlocked exposure is stated.
  - [ ] Copy survival is stated.
  - [ ] Device compromise is stated.
  - [ ] Timer limits are stated.
  - [ ] The limits sit with the protections.
  - [ ] The placement test exists.
- **Test plan:** unit test on the constant, a UI test for its position.
- **Sources:** our design.
- **Baseline:** `[ ]` no limits copy for memory hygiene.
- **Arabic and RTL:** The five limits are Arabic sentences, and the block sits at the top of the page in the reading direction.
