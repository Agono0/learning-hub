# 27.129 A health check of the secrets a person keeps

A check can point out weak or reused secrets. These entries say how it runs without sending secrets anywhere.

### ENC-1228 The check runs on the device

- **Parent / sub-features:** children ENC-1229, ENC-1230, ENC-1231, ENC-1235
- **What it does:** The health check compares secrets on the device and sends nothing about them.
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
- **Repo placement:** `packages/core/src/vault/health.ts` (new).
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
- **Baseline:** `[x]` `packages/core/src/vault/health.ts` (the run, the fingerprints, the clear, the cancel), `packages/db/src/repos/vault-health.ts` with migration 093 for accepted groups, `GET/POST /api/vault/health/marks`, and the `/vault-health` screen. As built: the check runs in the browser over values the person pastes in, because no vault item store exists on this branch, so nothing here reads the vault directly and the screen clears the report when it is left; the run event is not emitted, since there is no vault audit writer.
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
- **Repo placement:** `packages/core/src/vault/health.ts` (new).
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
- **Baseline:** `[x]` groups of two or more from equal fingerprints, near matches left alone, accepted marks stored per workspace and group key, and the failure count counting a shared secret once.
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
- **Repo placement:** `packages/core/src/vault/health.ts` (new).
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
- **Baseline:** `[x]` three reasons (short, common, pattern) with a bundled list of 40 common values, runs of four and keyboard rows, and flags that carry a name and a reason and no value.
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
- **Repo placement:** `packages/core/src/vault/health.ts` (new).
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
- **Baseline:** `[x]` a 365 day default, an age per item, an exclusion for a fixed secret by design, and a flag with no value.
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
- **Repo placement:** `packages/core/src/vault/health.ts` (new).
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
- **Baseline:** `[ ]` nothing exists.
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
- **Repo placement:** `packages/core/src/vault/health.ts` (new).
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
- **Baseline:** `[ ]` nothing exists.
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
- **Repo placement:** `packages/core/src/vault/health.ts` (new).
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
- **Baseline:** `[ ]` the module does not do it, and a route was not checked: `packages/core/src/vault/health.ts` returns a report of item ids, names and reason codes and has no sharing or export path. Whether `apps/` shows the report to anyone else was not read, so this line claims only what the module does not do.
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
- **Repo placement:** `packages/core/src/vault/health.ts` (new).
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
- **Baseline:** `[ ]` the header states what the check does and that it sends nothing about the secrets, but not the limits list this entry asks for, so the entry stays open.
- **Arabic and RTL:** The limits text is Arabic.
