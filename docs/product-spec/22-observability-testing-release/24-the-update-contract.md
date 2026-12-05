# 22.24 The update contract

**Status:** reachable - `apps/web/src/lib/updates.ts` exists and the import graph reaches it; `apps/web/tests/updates-settings.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/update/index.ts` (header comment lines 1 to 49 read, plus lines 51 to 460 by grep): channels `nightly`, `beta`, `stable` (`updateChannelSchema` line 51), `assertHttps` at line 85, `updateManifestSchema` line 164, `updatePointerSchema` line 218, `compareVersions` line 300, patch lookup at line 417, `updateSettingsSchema` line 451 with `autoApply` as `z.literal(false)`. The header says signatures are checked in the native layer and never disabled, updates go to an inactive A/B slot, and Play builds disable self-update in `apps/web/src/lib/updates.ts`. The spec file only states test and release rules for these shapes. Release hosting uses GitHub Releases, which are not paid services here.

### REL-2601 Every update URL is https

- **Parent / sub-features:** REL-2501 area 22.
- **What it does:** A manifest, patch or pointer with a plain http URL fails validation before download.
- **Rules and edge cases:**
  - 1. `assertHttps` runs inside the zod schemas, as the header states.
  - 2. A manifest with one http URL among https ones is refused whole.
  - 3. A refusal names the field path.
  - 4. A refused document is never partly used.
  - 5. A relative URL is refused.
  - 6. A URL with credentials in it is refused, `proposal`.
  - 7. The rule applies to manifest, patch and pointer alike.
  - 8. A test feeds each of the three with one http URL and asserts a named refusal.
- **Data:** none.
- **API and events:** none. Events: `update.refused` (`new`).
- **UI:** an update failed notice with a plain reason.
- **Repo placement:** `packages/core/src/update/index.ts`.
- **Dependencies:** REL-2501.
- **Acceptance:**
  - [ ] All three document kinds refuse http.
  - [ ] A refusal names the field.
- **Test plan:** a three-kind test; a mixed-URL test; a relative-URL test.
- **Sources:** `packages/core/src/update/index.ts:85`.
- **Baseline:** `[x]` the guard exists, the credentials rule is a proposal.
- **Arabic and RTL:** The notice is in both languages.

### REL-2602 Ask first, never silent

- **Parent / sub-features:** REL-2601.
- **What it does:** An update is never applied without the learner asking.
- **Rules and edge cases:**
  - 1. `autoApply` is a literal false in `updateSettingsSchema`.
  - 2. A stored settings blob with autoApply true fails to parse and the defaults are used.
  - 3. The only widening of the literal is a reviewed spec change.
  - 4. A download may run without asking, only the apply step asks, `[unverified]` since the header says ask-first apply and does not state download.
  - 5. The ask names the version and the channel.
  - 6. A declined update asks again no sooner than the next check, and not more than once per day, `proposal`.
  - 7. An update never applies during a focus session.
  - 8. A test parses autoApply true and asserts failure.
- **Data:** the settings blob.
- **API and events:** none. Events: `update.declined` (`new`).
- **UI:** an update prompt.
- **Repo placement:** `packages/core/src/update/index.ts:451`.
- **Dependencies:** REL-2601.
- **Acceptance:**
  - [ ] autoApply true is rejected.
  - [ ] The prompt names version and channel.
- **Test plan:** a literal test; a decline-frequency test; a focus-session test.
- **Sources:** `packages/core/src/update/index.ts:451`.
- **Baseline:** `[x]` the literal exists, the other rules are `[unverified]`.
- **Arabic and RTL:** The prompt mirrors.

### REL-2603 Comparing versions

- **Parent / sub-features:** REL-2601.
- **What it does:** Newer means newer by one defined rule, including nightly tags.
- **Rules and edge cases:**
  - 1. `compareVersions` returns -1, 0 or 1.
  - 2. It reads semver-like versions and nightly tags of the form nightly-YYYYMMDD-sha, per the header.
  - 3. Two nightlies are ordered by date and the sha does not decide order.
  - 4. A malformed version is handled by a stated rule that the spec records after reading lines 300 to 360, `[unverified]` here.
  - 5. Equal versions are 0 and offer no update.
  - 6. A downgrade is never offered.
  - 7. The function is pure.
  - 8. A test orders ten mixed versions and asserts a total order, with symmetric results.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/update/index.ts:300`.
- **Dependencies:** REL-2601.
- **Acceptance:**
  - [ ] Ordering is total and symmetric.
  - [ ] No downgrade is offered.
- **Test plan:** a total-order test; a symmetric test; a nightly-date test.
- **Sources:** `packages/core/src/update/index.ts:300`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Versions are Latin text in both languages.

### REL-2604 The pointer then the manifest

- **Parent / sub-features:** REL-2601.
- **What it does:** A client reads a small pointer first and the manifest only when the version is newer.
- **Rules and edge cases:**
  - 1. A pointer names the current version and the manifest URL.
  - 2. If the pointer version is not newer, the client stops and fetches nothing else.
  - 3. If newer, the manifest is fetched and verified before use.
  - 4. A manifest that fails verification is treated as hostile and discarded, per the header.
  - 5. A pointer fetch failure is transient and retried on the next check.
  - 6. A check is no more often than once an hour by default, `proposal`.
  - 7. The client reports the check result in words and the time.
  - 8. A test serves a pointer with the same version and asserts no manifest fetch.
- **Data:** the installed manifest record.
- **API and events:** the pointer URL on GitHub Releases.
- **UI:** a check result line.
- **Repo placement:** `packages/core/src/update/index.ts:218`.
- **Dependencies:** REL-2601.
- **Acceptance:**
  - [ ] An equal version fetches nothing more.
  - [ ] A bad manifest is discarded.
- **Test plan:** a same-version test; a failed-verify test; a rate test.
- **Sources:** `packages/core/src/update/index.ts:218`.
- **Baseline:** `[~]` shapes exist, client flow is in `apps/web/src/lib/updates.ts` `[unverified]` not opened.
- **Arabic and RTL:** The result line mirrors.

### REL-2605 Patches from an exact version

- **Parent / sub-features:** REL-2601.
- **What it does:** A patch applies only from the exact version it was built for.
- **Rules and edge cases:**
  - 1. A patch lists a `fromVersion` and the lookup at line 417 matches with `compareVersions` equality.
  - 2. No match means the full manifest route is used.
  - 3. A patch hash mismatch discards the patch and falls back to full files.
  - 4. A fallback is recorded.
  - 5. A patch is never chained across versions, `proposal`.
  - 6. Files whose hash is unchanged are not downloaded.
  - 7. The downloaded size is shown before the ask.
  - 8. A test asks for a patch from a version with none and asserts the full route.
- **Data:** none.
- **API and events:** none. Events: `update.patch.fallback` (`new`).
- **UI:** a size line in the prompt.
- **Repo placement:** `packages/core/src/update/index.ts:417`.
- **Dependencies:** REL-2601.
- **Acceptance:**
  - [ ] No patch falls back.
  - [ ] Size is shown.
- **Test plan:** a no-patch test; a mismatch test; a size test.
- **Sources:** `packages/core/src/update/index.ts:417`.
- **Baseline:** `[x]` lookup exists.
- **Arabic and RTL:** Sizes use the user's numerals.

### REL-2606 Store builds never self-update

- **Parent / sub-features:** REL-2601.
- **What it does:** A store-distributed build never updates itself.
- **Rules and edge cases:**
  - 1. The header says Play builds bake in the channel value play and must never self-update.
  - 2. The gate is in the client service layer, not in core.
  - 3. A build with the play channel does not check for updates.
  - 4. The settings page says updates come from the store on that build.
  - 5. No update UI offers an install on that build.
  - 6. A test builds the client with the play channel and asserts no check is made.
  - 7. The play value is not one of the three channel names, so it cannot be set from settings.
  - 8. A build with an unknown channel value is refused at start.
- **Data:** none.
- **API and events:** none.
- **UI:** a settings line.
- **Repo placement:** `apps/web/src/lib/updates.ts` (not opened).
- **Dependencies:** REL-2601.
- **Acceptance:**
  - [ ] No check on the play channel.
  - [ ] The settings line is shown.
- **Test plan:** a no-check test; an unknown-channel test; a settings test.
- **Sources:** `packages/core/src/update/index.ts` header, item 6.
- **Baseline:** `[~]` stated in the header, the client file was not opened `[unverified]`.
- **Arabic and RTL:** The settings line is in both languages.
