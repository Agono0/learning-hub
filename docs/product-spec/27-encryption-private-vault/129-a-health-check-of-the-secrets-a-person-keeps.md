# 27.129 A health check of the secrets a person keeps

**Baseline recheck, 2026-12-05, main 02520e002e:** 2 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/components/VaultHealthStudio.tsx` exists and the import graph reaches it; `apps/web/tests/vault-health-controller.test.ts` imports it; not driven in a browser.

A check can point out weak or reused secrets. These entries say how it runs without sending secrets anywhere.

### ENC-1228 The check runs on the device

- **Parent / sub-features:** children ENC-1229, ENC-1230, ENC-1231, ENC-1235
- **What it does:** The health check compares secrets on the device and sends nothing about them. It is already built and unreachable: on main the acceptance boxes for ENC-1228 to ENC-1231 are checked while the baseline said nothing exists, and the only way into the built code is a component nothing mounts. The gap is the mount and the screen that acts on a finding.
- **Rules and edge cases:**
  - 1. The check runs only while the vault is open.
  - 2. It compares hashes made in memory and drops them after.
  - 3. A test asserts that no network call is made by the check.
  - 4. The result lists items and a reason code and no values.
  - 5. The result is cleared at lock.
  - 6. A check can be cancelled.
  - 7. The limits say that the result tells which items share a secret.
- **Data:** none stored.
- **API and events:** health check run event.
- **UI:** The report.
- **Repo placement:** `packages/core/src/vault/health.ts` (exists; extended here, with no second module beside it).
- **Dependencies:** ENC-560, ENC-1229, ENC-1230, ENC-1231, ENC-1235
- **Acceptance:**
  - [x] The check runs while open.
  - [x] Hashes live in memory.
  - [x] The network test exists.
  - [x] Results hold no values.
  - [x] Results clear at lock.
  - [x] Cancel works.
  - [x] The share limit is stated.
- **Test plan:** a network test, a clear test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` built and unreachable: `packages/core/src/vault/health.ts` (238 lines) runs the check in memory, with `fingerprint` (112), `HealthReport` (46), `clearedReport` (229) and `failureCount` (234), exported at `packages/core/src/vault/index.ts:18`. A test references it (`packages/core/tests/vault-health.test.ts`), and a controller and a route reach it (`apps/web/src/lib/vault-health-controller.ts`, `apps/web/src/server/handlers/vault/health/marks/route.ts:2`) - but the only component that would mount them is `apps/web/src/components/VaultHealthStudio.tsx:49`, and nothing references that component: its name appears only at its own definition. The gap is the mount and the screen, not the check.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1229 Reused secrets

- **Parent / sub-features:** parent ENC-1228
- **What it does:** The check lists groups of items that share the same password.
- **Rules and edge cases:**
  - 1. Groups show item names and not values.
  - 2. A group of two or more is listed.
  - 3. A test asserts that two equal values form a group.
  - 4. A near match is not a group.
  - 5. A person can mark a group as accepted.
  - 6. The limits say that a shared password is one failure.
- **Data:** an accepted mark.
- **API and events:** none.
- **UI:** The group list.
- **Repo placement:** `packages/core/src/vault/health.ts` (exists; extended here, with no second module beside it).
- **Dependencies:** ENC-1228
- **Acceptance:**
  - [x] Groups show names.
  - [x] Two or more form a group.
  - [x] The test exists.
  - [x] Near matches are not groups.
  - [x] Accepted marks exist.
  - [x] The one failure limit is stated.
- **Test plan:** a group test, a near test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` built and unreachable, in the same module: `HealthGroup` (`packages/core/src/vault/health.ts:31`) with `fingerprint` (112) groups equal values in memory, and the module comment states that a near match is not a group. Only the test references the grouping; nothing in the product shows it.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1230 Weak secrets

- **Parent / sub-features:** parent ENC-1228
- **What it does:** The check flags short values and values on the common list, and says why.
- **Rules and edge cases:**
  - 1. The reason is short, common, or pattern.
  - 2. A pattern includes runs and keyboard rows.
  - 3. A test asserts that a common value is flagged.
  - 4. The list is bundled.
  - 5. A flag has no hint of the value.
  - 6. The limits say that a pattern check is partial.
- **Data:** a bundled list.
- **API and events:** none.
- **UI:** The flag.
- **Repo placement:** `packages/core/src/vault/health.ts` (exists; extended here, with no second module beside it).
- **Dependencies:** ENC-1228
- **Acceptance:**
  - [x] Reasons are three.
  - [x] Patterns include runs.
  - [x] The test exists.
  - [x] The list is bundled.
  - [x] Flags hide the value.
  - [x] The partial limit is stated.
- **Test plan:** a flag test, a list test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` built and unreachable, in the same module: `COMMON_SECRETS` (`packages/core/src/vault/health.ts:56`), `MIN_SECRET_LENGTH = 12` (100), `isPattern` (127) over `PATTERN_RUN` (104) and `KEYBOARD_ROWS` (105), and `weakness` (136). Only the test references them; nothing in the product shows a weakness.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1231 Old secrets

- **Parent / sub-features:** parent ENC-1228
- **What it does:** The check flags secrets not changed in a long time, using the item's change date.
- **Rules and edge cases:**
  - 1. The default age is 365 days, our number.
  - 2. A person can set an age per item.
  - 3. A test asserts that an item older than the age is flagged.
  - 4. An item with a fixed secret by design can be excluded.
  - 5. The flag has no value.
  - 6. The limits say that age alone is not weakness.
- **Data:** an age setting.
- **API and events:** none.
- **UI:** The age badge.
- **Repo placement:** `packages/core/src/vault/health.ts` (exists; extended here, with no second module beside it).
- **Dependencies:** ENC-1228
- **Acceptance:**
  - [x] The default is 365 days.
  - [x] Ages are per item.
  - [x] The test exists.
  - [x] Exclusions exist.
  - [x] Flags hide values.
  - [x] The age limit is stated.
- **Test plan:** an age test, an exclude test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` built and unreachable, in the same module: `DEFAULT_AGE_DAYS = 365` (`packages/core/src/vault/health.ts:102`), `isOld` (146), with `changedAt`, `ageDays` and `fixedByDesign` on `HealthItem` (15). Only the test references them; nothing in the product shows an old secret.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1232 Breach lookups

- **Parent / sub-features:** parent ENC-1228
- **What it does:** A lookup against a list of breached values uses a method that never sends the full value or its full hash.
- **Rules and edge cases:**
  - 1. The lookup is off by default.
  - 2. It sends only a short prefix of a hash.
  - 3. A test asserts that the sent prefix is at most 5 characters.
  - 4. The service sees the prefix and the time.
  - 5. A person is told what is sent before turning it on.
  - 6. The limits say that a prefix still tells something.
- **Data:** a setting.
- **API and events:** lookup run event.
- **UI:** The switch.
- **Repo placement:** `packages/core/src/vault/health.ts` (exists; extended here, with no second module beside it).
- **Dependencies:** ENC-1228
- **Acceptance:**
  - [ ] The default is off.
  - [ ] Only a prefix is sent.
  - [ ] The prefix test exists.
  - [ ] The service sees two facts.
  - [ ] The person is told.
  - [ ] The prefix limit is stated.
- **Test plan:** a prefix test, a text test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/health-check.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no breach lookup of any kind. A grep for breach, hibp, pwned and k-anonymity returns only unrelated prose.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1233 Acting on a finding

- **Parent / sub-features:** parent ENC-1228
- **What it does:** A finding leads to a link to the item and a note about what to do, and the vault never changes a secret by itself.
- **Rules and edge cases:**
  - 1. A finding opens the item.
  - 2. No secret is changed without the person.
  - 3. A test asserts that the check changes no item.
  - 4. A done mark clears a finding.
  - 5. A finding returns if the cause returns.
  - 6. The limits say that a finding can be a false alarm.
- **Data:** a done mark.
- **API and events:** finding opened event.
- **UI:** The finding row.
- **Repo placement:** `packages/core/src/vault/health.ts` (exists; extended here, with no second module beside it).
- **Dependencies:** ENC-1228, ENC-1229
- **Acceptance:**
  - [ ] A finding opens the item.
  - [ ] No secret changes by itself.
  - [ ] The test exists.
  - [ ] Done marks clear findings.
  - [ ] Findings can return.
  - [ ] The false alarm limit is stated.
- **Test plan:** a change test, a mark test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` partly built: the marks route accepts a group and takes the acceptance back (`apps/web/src/server/handlers/vault/health/marks/route.ts:2`, 5) and the controller maps a reason to a key and a tone (`reasonKey` at `apps/web/src/lib/vault-health-controller.ts:35`, `reasonTone` 39). The link to the item and the advice note live only in the unmounted `apps/web/src/components/VaultHealthStudio.tsx:49`.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1234 What the report shows to others

- **Parent / sub-features:** parent ENC-1228
- **What it does:** The health report is private to the person, and a workspace owner sees only counts if the workspace asks.
- **Rules and edge cases:**
  - 1. A member sees their own report.
  - 2. A workspace owner sees counts of items by finding type and not names.
  - 3. A test asserts that no item name goes to the owner.
  - 4. The workspace rule is shown to members.
  - 5. A count under five shows a range.
  - 6. The limits say that a small team can still be guessed.
- **Data:** a counts summary.
- **API and events:** summary shared event.
- **UI:** The summary.
- **Repo placement:** `packages/core/src/vault/health.ts` (exists; extended here, with no second module beside it).
- **Dependencies:** ENC-1228, PRM-1030
- **Acceptance:**
  - [ ] Members see their report.
  - [ ] Owners see counts.
  - [ ] The test exists.
  - [ ] The rule is shown.
  - [ ] Small counts show a range.
  - [ ] The guess limit is stated.
- **Test plan:** a summary test, a range test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/health-check.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no workspace view of counts. The marks route is per person (`apps/web/src/server/handlers/vault/health/marks/route.ts:2`).
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1235 What this cannot promise

- **Parent / sub-features:** parent ENC-1228
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A health check cannot see secrets kept elsewhere.
  - 2. A health check cannot judge every weak value.
  - 3. A health check cannot hide which items share a secret from the person.
  - 4. A health check cannot change a secret on a site.
  - 5. A health check cannot hide a prefix from a lookup service.
  - 6. A health check cannot make a team report fully anonymous.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/health.ts` (exists; extended here, with no second module beside it).
- **Dependencies:** ENC-1228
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
- **Baseline:** `[ ]` nothing exists: no limits text for this area.
- **Arabic and RTL:** The limits text is Arabic.
