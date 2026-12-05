# 12.86 History of identity and restore

**Status:** reachable - `packages/core/src/identity-crypto.ts` exists and the import graph reaches it; `packages/core/tests/identity-crypto.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading packages/core/src/identity-crypto.ts and SKIP_TABLES in packages/db/src/sync.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### HIS-920 The private key stays on the device

- **Parent / sub-features:** parent HIS-123, children HIS-920.1 to HIS-920.2
- **What it does:** States what a backup or sync does not carry.
- **Rules and edge cases:**
  1. The private key lives in the local database.
  2. Identity tables are stripped from every sync and backup, as the file header says.
  3. Only the public key is ever registered with a worker.
  4. A restored device therefore has no key and must register again.
  5. The old alias may stay with the old key until it is released (proposal).
  6. A test asserts that a backup holds no private key.
- **Data:** none.
- **API and events:** none.
- **UI:** a message after restore that says to register again.
- **Repo placement:** `packages/core/src/identity-crypto.ts`
- **Dependencies:** HIS-123
- **Acceptance:**
  - [ ] No key in backup.
  - [ ] Register again.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] header documents it; sync.ts skips online_identity (read earlier).
- **Arabic and RTL:** Message is translated.

### HIS-921 Skipped table list

- **Parent / sub-features:** parent HIS-920, children HIS-921.1 to HIS-921.2
- **What it does:** Names the tables a merge skips.
- **Rules and edge cases:**
  1. SKIP_TABLES holds schema_migrations, sync_configs, focus_bridge, online_identity, push_subscriptions and online_prefs.
  2. Rows in these tables are never added from a backup.
  3. The member's local rows in them stay as they are.
  4. A restore never changes the online name or preferences.
  5. The merge report does not list skipped tables today.
  6. A test asserts that online_identity rows are not merged.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-920
- **Acceptance:**
  - [ ] Six tables.
  - [ ] Local kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts SKIP_TABLES lists these six.
- **Arabic and RTL:** None.

### HIS-922 Online name after restore

- **Parent / sub-features:** parent HIS-920, children HIS-922.1 to HIS-922.2
- **What it does:** States what the member sees about their name.
- **Rules and edge cases:**
  1. The alias is bound to a key, not to a backup.
  2. After a restore on a new device the old alias is tied to the old key.
  3. The new key cannot take the alias without the old signature.
  4. A member with no old device cannot move the alias (proposal: an owner recovery flow).
  5. The member may pick a new alias.
  6. A test asserts that a new key cannot register an alias held by an old key.
- **Data:** none.
- **API and events:** registration request.
- **UI:** a name taken message.
- **Repo placement:** `packages/core/src/identity-crypto.ts`
- **Dependencies:** HIS-920
- **Acceptance:**
  - [ ] Alias bound.
  - [ ] New alias allowed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] binding is in the signing text; the server's duplicate check is not read; recovery is not built.
- **Arabic and RTL:** The alias may be Arabic.

### HIS-923 Clock errors are not shown as history

- **Parent / sub-features:** parent HIS-920, children HIS-923.1 to HIS-923.2
- **What it does:** States how a time failure looks.
- **Rules and edge cases:**
  1. A request outside the 5 minute window fails.
  2. No history row is written for a failed request.
  3. The member sees only a failure.
  4. A clock hint is proposed.
  5. A device that was off for days may fail until its clock syncs.
  6. A test asserts that no row is written on failure.
- **Data:** none.
- **API and events:** none.
- **UI:** a clock hint.
- **Repo placement:** `packages/core/src/identity-crypto.ts`
- **Dependencies:** HIS-920
- **Acceptance:**
  - [ ] No row.
  - [ ] Hint proposed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] the window constant exists; the hint is not built.
- **Arabic and RTL:** Hint is translated.

### HIS-924 Verify never throws

- **Parent / sub-features:** parent HIS-920, children HIS-924.1 to HIS-924.2
- **What it does:** States the safe failure of verification.
- **Rules and edge cases:**
  1. verifyIdentityPayload wraps import and verify in a catch.
  2. Any problem returns false.
  3. A caller sees true or false only.
  4. The reason is lost, so a log line is proposed.
  5. A bad key and a bad signature look the same.
  6. A test asserts false for a non base64 key.
- **Data:** none.
- **API and events:** verifyIdentityPayload.
- **UI:** none.
- **Repo placement:** `packages/core/src/identity-crypto.ts`
- **Dependencies:** HIS-920
- **Acceptance:**
  - [ ] False on error.
  - [ ] Reason lost.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] identity-crypto.ts catches and returns false.
- **Arabic and RTL:** None.

### HIS-925 Signature and text are not stored

- **Parent / sub-features:** parent HIS-920, children HIS-925.1 to HIS-925.2
- **What it does:** States that proofs leave no history.
- **Rules and edge cases:**
  1. Signatures and signed text are built per request.
  2. The functions store nothing.
  3. A member's history has no signed requests in it.
  4. The worker stores only used join ids (up to 1,000).
  5. A member cannot list their past assertions.
  6. A test asserts the functions have no side effect.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/identity-crypto.ts`
- **Dependencies:** HIS-920
- **Acceptance:**
  - [ ] No storage.
  - [ ] Join ids only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the functions are pure; the worker keeps jtis.
- **Arabic and RTL:** None.
