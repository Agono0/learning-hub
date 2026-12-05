# 11.24 The settings catalog

Every setting has an owner, a scope and a default. These entries make the catalog the single place those three facts live, so a setting cannot exist without them.

### PRM-280 One catalog for every setting

- **Parent / sub-features:** children PRM-281 (fields), PRM-282 (scopes), PRM-288 (test)
- **What it does:** Every setting in the product is declared in one catalog with its key, type, default, scope and the role that may change it.
- **Rules and edge cases:**
  - 1. Each entry declares: key, type, default, allowed scopes, the minimum role that may change it, and a one-line description used in the interface.
  - 2. A setting not in the catalog cannot be read or written by the app, and the settings service refuses an unknown key.
  - 3. Keys are dot separated and stable, such as `security.share.external`, and a rename requires a migration of stored values.
  - 4. The catalog is code, not a database row, so a setting cannot be added at runtime.
  - 5. The description is the only source of the setting's label in the interface (PRM-060 style).
  - 6. A test asserts that every key read by the app appears in the catalog.
- **Data:** `settings_catalog` in code; stored values in `settings` (new): `scope_kind`, `scope_id`, `key`, `value`.
- **API and events:** `GET /api/settings`, `PATCH /api/settings`; audit `setting.changed` with before and after.
- **UI:** The settings pages read labels from the catalog.
- **Repo placement:** `packages/core/src/settings/catalog.ts` (new), `packages/core/src/settings/index.ts` (new).
- **Dependencies:** PRM-060, PRM-088, PRM-140.
- **Acceptance:**
  - [ ] Six fields per entry.
  - [ ] Unknown keys are refused.
  - [ ] Keys are dot separated and stable.
  - [ ] The catalog is code.
  - [ ] Labels come from the catalog.
  - [ ] The unknown-key test exists.
- **Test plan:** the catalog test in CI, manual script (try to write an unknown key).
- **Sources:** our design.
- **Baseline:** `[ ]` settings are scattered across feature flags.
- **Arabic and RTL:** Descriptions are authored in Arabic per entry, not translated from the key.

### PRM-281 Scopes of a setting

- **Parent / sub-features:** children PRM-281.1 (levels), PRM-281.2 (narrowest), PRM-281.3 (display)
- **What it does:** A setting can apply at account, device, workspace or item level, and the effective value is the narrowest one set.
- **Rules and edge cases:**
  - 1. Levels: account, device, workspace, item. A setting declares which levels it supports, and a level it does not support cannot hold a value.
  - 2. The effective value is the narrowest level that has a value, then the next, then the catalog default.
  - 3. A narrower value may only be stricter where the setting is security relevant, per PRM-141.
  - 4. A device level value is stored on the device and not synced, and the interface marks it as such.
  - 5. The settings page shows the effective value and its source level for each setting.
  - 6. Changing a wider level does not rewrite narrower values, and the page lists how many narrower values override it.
- **Data:** `settings` with `scope_kind`.
- **API and events:** `GET /api/settings?effective=true` returns values with sources.
- **UI:** The effective value with a source label.
- **Repo placement:** `packages/core/src/settings/index.ts`, `apps/web/src/app/(settings)/`.
- **Dependencies:** PRM-280, PRM-141, PRM-142.
- **Acceptance:**
  - [ ] Four levels with declared support.
  - [ ] The narrowest value wins.
  - [ ] Narrower may only be stricter for security settings.
  - [ ] Device values are local and marked.
  - [ ] The source level is shown.
  - [ ] Override counts are listed.
- **Test plan:** unit tests per level combination, manual script (set a value at two levels).
- **Sources:** our design.
- **Baseline:** `[ ]` one scope today.
- **Arabic and RTL:** Source labels are four fixed Arabic words.

### PRM-282 Settings that only an owner may change

- **Parent / sub-features:** children PRM-282.1 (list), PRM-282.2 (refusal), PRM-282.3 (notice)
- **What it does:** Security-relevant settings declare the minimum role, and a change by a lower role is refused with the standard denial.
- **Rules and edge cases:**
  - 1. Owner only: external sharing, publishing, export, retention, legal hold, region display, guest limits, break-glass.
  - 2. Admin or above: member invitations, team management, notification forcing, token creation for the workspace.
  - 3. Member: their own account and device settings only.
  - 4. A refused change returns the no-permission sentence (PRM-167) and writes a denied-attempt audit event.
  - 5. A role downgrade does not revert values the person set while they held the role, and the page shows who set each value.
  - 6. A test asserts the minimum role for every catalog entry against a table in the spec.
- **Data:** `settings` rows with `updated_by`.
- **API and events:** the settings route checks the role.
- **UI:** Settings the person cannot change are shown read-only with the reason.
- **Repo placement:** `packages/core/src/settings/index.ts`, `apps/web/src/app/(settings)/`.
- **Dependencies:** PRM-280, PRM-002, PRM-167.
- **Acceptance:**
  - [ ] Eight owner-only settings.
  - [ ] Three admin-level settings.
  - [ ] Members change only their own.
  - [ ] Refusals use the standard sentence and are audited.
  - [ ] Downgrades do not revert values.
  - [ ] The role test exists.
- **Test plan:** the role test in CI, manual script (try an owner-only setting as an admin).
- **Sources:** our design.
- **Baseline:** `[ ]` no role mapping.
- **Arabic and RTL:** The read-only reason is one Arabic sentence.

### PRM-283 Changing a setting shows the impact

- **Parent / sub-features:** children PRM-283.1 (preview), PRM-283.2 (confirm), PRM-283.3 (record)
- **What it does:** A security setting that affects existing content shows what will change before it is saved, and the save records both values.
- **Rules and edge cases:**
  - 1. Settings with impact: external sharing, publishing, export, retention, guest limits, and two-factor requirement.
  - 2. The preview counts affected items or people, in the same way as PRM-149.
  - 3. A change that would make existing grants ineffective requires the confirm step.
  - 4. Saving writes an audit event with the before and after value and the impact count.
  - 5. A setting with no impact saves without a preview, so the common case is not slowed.
  - 6. The preview is computed at the moment of save, not at page load, so a stale count cannot be confirmed.
- **Data:** `settings`, `audit_events`.
- **API and events:** `POST /api/settings/preview`, `PATCH /api/settings`.
- **UI:** The confirm dialog with the count.
- **Repo placement:** `packages/core/src/settings/impact.ts` (new), `apps/web/src/app/(settings)/`.
- **Dependencies:** PRM-282, PRM-149, PRM-121.
- **Acceptance:**
  - [ ] Six impact settings.
  - [ ] The preview counts affected things.
  - [ ] Ineffective grants need a confirm.
  - [ ] The event carries before, after and the count.
  - [ ] No-impact settings skip the preview.
  - [ ] The preview is computed at save.
- **Test plan:** integration test with a seeded grant set, manual script (change external sharing).
- **Sources:** our design.
- **Baseline:** `[ ]` no preview.
- **Arabic and RTL:** The confirm sentence uses a numeral and the Arabic plural form.

### PRM-284 Resetting a setting to its default

- **Parent / sub-features:** children PRM-284.1 (action), PRM-284.2 (effect), PRM-284.3 (record)
- **What it does:** Any setting value can be cleared to fall back to the wider level or the catalog default, and the reset is recorded like any other change.
- **Rules and edge cases:**
  - 1. Reset deletes the stored value at that scope rather than writing the default, so a later change to the default applies.
  - 2. The reset shows what the effective value will become before it is applied.
  - 3. Reset is available only to a role that could have set the value.
  - 4. A reset of a device-level value clears the local value on that device only.
  - 5. The audit event records the cleared value and the new effective value.
  - 6. A reset is idempotent, and resetting an unset value is a no-op that writes no event.
- **Data:** `settings`.
- **API and events:** `DELETE /api/settings/:key`; audit `setting.reset`.
- **UI:** A reset action beside each overridden setting.
- **Repo placement:** `packages/core/src/settings/index.ts`.
- **Dependencies:** PRM-281, PRM-283, PRM-043.
- **Acceptance:**
  - [ ] Reset deletes rather than writes a default.
  - [ ] The resulting effective value is shown.
  - [ ] Role rules match setting.
  - [ ] Device resets are local.
  - [ ] The event records both values.
  - [ ] Reset is idempotent.
- **Test plan:** unit test on the no-op case, manual script (reset an overridden value).
- **Sources:** our design.
- **Baseline:** `[ ]` no reset.
- **Arabic and RTL:** The reset label is one Arabic word.

### PRM-285 Settings and the export

- **Parent / sub-features:** children PRM-285.1 (include), PRM-285.2 (exclude), PRM-285.3 (import)
- **What it does:** A personal data export includes the person's own settings values, and a workspace export includes the workspace values, each with the scope that held them.
- **Rules and edge cases:**
  - 1. Included: account and device values for the person, and workspace values for a workspace export.
  - 2. Excluded: another person's device values, and values at a scope the exporter cannot read.
  - 3. Each value is exported with its key, scope, value and the time it was set.
  - 4. The export does not include the catalog descriptions, which are documentation.
  - 5. An import does not restore settings unless the importer chooses to, and the choice is recorded.
  - 6. A test asserts that a workspace export contains no account-level values.
- **Data:** `settings`.
- **API and events:** the export generator.
- **UI:** A settings section in the export preview.
- **Repo placement:** `packages/core/src/privacy/archive.ts`, `packages/core/src/settings/index.ts`.
- **Dependencies:** PRM-280, PRM-211, PRM-214.
- **Acceptance:**
  - [ ] Two include groups.
  - [ ] Two exclude groups.
  - [ ] Four fields per value.
  - [ ] No catalog descriptions.
  - [ ] Import of settings is optional and recorded.
  - [ ] The scope test exists.
- **Test plan:** the scope test in CI, manual script (export and read the settings section).
- **Sources:** our design.
- **Baseline:** `[ ]` settings are not exported.
- **Arabic and RTL:** Keys stay in Latin and the section heading is Arabic.

### PRM-286 Settings that cannot be changed at all

- **Parent / sub-features:** children PRM-286.1 (list), PRM-286.2 (reason), PRM-286.3 (display)
- **What it does:** A short list of values is fixed by design and shown as read-only with the reason, so nobody looks for a way to change them.
- **Rules and edge cases:**
  - 1. Fixed: the password minimum policy, the KDF parameter floor, the attempt limit ladder, the denial sentence set, the audit immutability rule, and the region permanence.
  - 2. Each is listed with one line saying why it is fixed, such as "changing this would weaken every account".
  - 3. A fixed value is not a setting in the catalog at all, so there is no key to write.
  - 4. The page shows the fixed list under a heading, read-only.
  - 5. A customer request to change one of these is answered with the reason, and the answer is the same for every workspace.
  - 6. A test asserts that no route accepts a write for a fixed key name.
- **Data:** no table.
- **API and events:** none.
- **UI:** The read-only fixed list.
- **Repo placement:** `packages/core/src/settings/catalog.ts`, `apps/web/src/app/(settings)/`.
- **Dependencies:** PRM-280, PRM-088, PRM-282.
- **Acceptance:**
  - [ ] Six fixed values.
  - [ ] Each has a one-line reason.
  - [ ] Fixed values are not catalog keys.
  - [ ] The list is shown read-only.
  - [ ] One answer for every workspace.
  - [ ] The write test exists.
- **Test plan:** the write test in CI, manual script (read the fixed list).
- **Sources:** our design.
- **Baseline:** `[ ]` no fixed list.
- **Arabic and RTL:** Each reason is one Arabic line under its value.

### PRM-287 A setting that is deprecated

- **Parent / sub-features:** children PRM-287.1 (mark), PRM-287.2 (behavior), PRM-287.3 (removal)
- **What it does:** A setting can be marked deprecated, which keeps its stored value working while hiding it from the interface, and removal waits one release.
- **Rules and edge cases:**
  - 1. A deprecated entry stays in the catalog with a `deprecated` flag and a replacement key where one exists.
  - 2. Its stored value keeps applying, so behavior does not change silently.
  - 3. The interface hides it and the settings page notes the replacement once for anyone who had set it.
  - 4. Removal happens no earlier than one release after deprecation, and the removal migrates stored values to the replacement.
  - 5. A read of a deprecated key returns the value and a warning in development builds only.
  - 6. A test asserts that a deprecated key still resolves while its flag is set.
- **Data:** `settings_catalog.deprecated`.
- **API and events:** none.
- **UI:** The one-time note about the replacement.
- **Repo placement:** `packages/core/src/settings/catalog.ts`.
- **Dependencies:** PRM-280, PRM-284, PRM-283.
- **Acceptance:**
  - [ ] Deprecation is a flag with an optional replacement.
  - [ ] The stored value still applies.
  - [ ] The interface hides it with a one-time note.
  - [ ] Removal waits a release and migrates.
  - [ ] The warning appears in development only.
  - [ ] The resolve test exists.
- **Test plan:** the resolve test in CI, manual script (deprecate a fixture key).
- **Sources:** our design.
- **Baseline:** `[ ]` no deprecation path.
- **Arabic and RTL:** The one-time note is one Arabic sentence naming the replacement.

### PRM-288 The catalog test

- **Parent / sub-features:** children PRM-288.1 (checks), PRM-288.2 (failure), PRM-288.3 (scope)
- **What it does:** A test compares the catalog against the code and the spec, and a mismatch fails the build rather than drifting quietly.
- **Rules and edge cases:**
  - 1. Checks: every key read by the app is in the catalog; every catalog key has a description; every catalog key has a default; every entry's minimum role matches the spec table; no two entries share a key.
  - 2. The test also asserts that no key in the catalog is missing from the settings page that owns it.
  - 3. A failure names the key and the missing fact.
  - 4. The test runs in the existing unit job and takes under 5 seconds.
  - 5. The spec table it compares against lives in this file and is parsed by the test.
  - 6. Adding a setting without the spec row fails the test, which is the intended friction.
- **Data:** the table in this entry.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/settings-catalog.test.ts` (new).
- **Dependencies:** PRM-280, PRM-282, PRM-060.
- **Acceptance:**
  - [ ] Five checks.
  - [ ] Page ownership is checked.
  - [ ] Failures name the key and fact.
  - [ ] The test runs in the unit job under 5 seconds.
  - [ ] The spec table is parsed.
  - [ ] A missing spec row fails.
- **Test plan:** the test in CI, manual script (add a key without a spec row).
- **Sources:** our design.
- **Baseline:** `[ ]` no catalog test.
- **Arabic and RTL:** No interface text.

### PRM-289 Reading a setting without permission

- **Parent / sub-features:** children PRM-289.1 (reads), PRM-289.2 (no leak), PRM-289.3 (audit)
- **What it does:** A person can read the effective value of a setting that affects them, and cannot read values at a scope they do not belong to.
- **Rules and edge cases:**
  - 1. Readable to any member: settings that affect their own experience, with the effective value and its source.
  - 2. Readable to owners and admins: every workspace value, including who set it and when.
  - 3. Not readable: another workspace's values, another person's device values, and any value at a scope the caller is not part of.
  - 4. A read of a value the caller cannot see returns not-found rather than forbidden, per PRM-085.
  - 5. Bulk reads are limited to 100 keys per request and the excess is refused.
  - 6. A read that returns a value the caller cannot change carries the reason it is read-only.
- **Data:** `settings`.
- **API and events:** `GET /api/settings`.
- **UI:** The read-only display with reasons.
- **Repo placement:** `packages/core/src/settings/index.ts`.
- **Dependencies:** PRM-281, PRM-282, PRM-085.
- **Acceptance:**
  - [ ] Two readable groups.
  - [ ] Three not-readable cases.
  - [ ] Not-found rather than forbidden.
  - [ ] 100 key cap.
  - [ ] Read-only reasons are included.
  - [ ] The scope test exists.
- **Test plan:** the scope test in CI, manual script (read another workspace's value).
- **Sources:** our design.
- **Baseline:** `[ ]` no scoped reads.
- **Arabic and RTL:** Reason labels are the same fixed Arabic words as PRM-282.
