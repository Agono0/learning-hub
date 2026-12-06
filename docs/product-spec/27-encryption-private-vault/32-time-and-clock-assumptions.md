# 27.32 Clocks, expiry and ordering

**Baseline recheck, 2026-12-05, main 02520e002e:** 5 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/lib/format.ts` exists and the import graph reaches it; `packages/core/tests/sync-crypto.test.ts` imports it; not driven in a browser.

Every device has its own clock and some of them are wrong. These entries set which times the vault trusts, which it only records, and how ordering survives a clock that jumps.

### ENC-310 Which times are trusted

- **Parent / sub-features:** children ENC-311 (envelope times), ENC-312 (expiry), ENC-319 (limits)
- **What it does:** The vault treats the service time as the reference for anything that expires, and treats a device time as a label for anything that is only recorded.
- **Rules and edge cases:**
  - 1. Expiry decisions use the service time returned in the same response, never the device clock.
  - 2. A record's `created_at` and `updated_at` are device times and are labels, so a wrong device clock produces a wrong label and nothing else.
  - 3. A device time more than 5 minutes from the service time is reported to the person once per session with a fix suggestion.
  - 4. A device time that disagrees by more than 24 hours blocks new sync writes, because ordering cannot be trusted at that distance, stated as a proposal.
  - 5. The person can continue reading and editing locally while writes are blocked, and the app says what is pending.
  - 6. A test asserts that an expiry check ignores a device clock set a year ahead.
- **Data:** `devices.clock_skew_seconds`, `devices.skew_checked_at`.
- **API and events:** every response carries `server_time`; refusal code `clock_skew_too_large`.
- **UI:** The clock warning with the measured difference.
- **Repo placement:** `packages/core/src/vault/time.ts` (new).
- **Dependencies:** ENC-030, ENC-200, ENC-312.
- **Acceptance:**
  - [ ] Expiry uses service time.
  - [ ] Record times are labels.
  - [ ] The 5 minute warning exists.
  - [ ] The 24 hour write block is a proposal.
  - [ ] Local editing continues while blocked.
  - [ ] The year-ahead test exists.
- **Test plan:** unit tests with injected clocks, handler test for the response field.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/clock-trust.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no time policy exists in the vault: `packages/core/src/vault/time.ts` is absent, no response carries `server_time`, no `clock_skew_too_large` code exists and no skew column exists on any table. The repo does measure skew in two other areas (`packages/core/src/exam-sim/timing.ts:26`, `packages/core/src/leagues/signed.ts:142` with `MAX_CLOCK_SKEW_MS` (declared at `:28`)), so the concept exists and the vault policy does not.
- **Arabic and RTL:** The warning states the difference in minutes with Western digits.

### ENC-311 Times inside an envelope

- **Parent / sub-features:** parent ENC-310; children ENC-313 (ordering)
- **What it does:** An envelope may carry a creation time, and a reader treats it as a claim by the writer rather than a fact.
- **Rules and edge cases:**
  - 1. The envelope's `created_at` is inside the authenticated payload, so it cannot be changed without breaking the envelope, and it is still only a claim by whoever wrote it.
  - 2. A reader never uses the envelope time for expiry, retention or pruning decisions.
  - 3. A reader may show the envelope time as "written at" when the record has no other time.
  - 4. An envelope time in the future by more than a day is shown as unverified rather than as a future date.
  - 5. The envelope time is not used to resolve conflicts; that is ENC-313.
  - 6. A test asserts that an envelope with a tampered time fails to open.
- **Data:** envelope field `created_at` inside the authenticated bytes.
- **API and events:** none.
- **UI:** The "written at" line with an unverified marker when applicable.
- **Repo placement:** `packages/core/src/sync-crypto.ts` (verified), `packages/core/src/vault/time.ts` (new).
- **Dependencies:** ENC-310, ENC-001, ENC-313.
- **Acceptance:**
  - [ ] The time is authenticated.
  - [ ] It is never used for expiry.
  - [ ] It may be shown as written-at.
  - [ ] Future times are marked unverified.
  - [ ] It does not resolve conflicts.
  - [ ] The tamper test exists.
- **Test plan:** unit tests for tamper detection and the future case.
- **Sources:** our design; `packages/core/src/sync-crypto.ts` defines the authenticated envelope fields (verified).
- **Baseline:** `[~]` the envelope exists in `packages/core/src/sync-crypto.ts` and its only time field is `exportedAt`, set at `:155` from the device clock; `subtle.encrypt` at `:144` passes no additional data, so the time sits outside the authenticated bytes and a changed `exportedAt` still opens. The spec's premise that the time is inside the authenticated payload has no counterpart in the tree.
- **Arabic and RTL:** The written-at line uses the interface calendar and direction.

### ENC-312 Expiry and the skew allowance

- **Parent / sub-features:** parent ENC-310; children ENC-314 (jumps)
- **What it does:** Expiring tokens, links and sessions allow a small skew and refuse beyond it, so a slightly wrong clock does not break a person's day.
- **Rules and edge cases:**
  - 1. The skew allowance is 60 seconds on either side, stated as a proposal, applied to all expiry checks.
  - 2. An expired item is refused at the service even when the client believes it is still valid, so the client clock cannot extend a lifetime.
  - 3. A not-yet-valid item is refused until the service time reaches its start, with the same allowance.
  - 4. The allowance is a constant, not a per-feature setting, so a feature cannot quietly widen it.
  - 5. A refusal names which side of the window failed, so support can tell "expired" from "clock wrong".
  - 6. A test asserts a token 30 seconds past expiry is accepted and one 90 seconds past is refused.
- **Data:** `CLOCK_SKEW_SECONDS` 60 as a proposal.
- **API and events:** refusal codes `expired`, `not_yet_valid`.
- **UI:** The expired state names the reason.
- **Repo placement:** `packages/core/src/vault/time.ts` (new).
- **Dependencies:** ENC-310, ENC-311.
- **Acceptance:**
  - [ ] The allowance is 60 seconds by proposal.
  - [ ] The service is authoritative.
  - [ ] Not-yet-valid is handled.
  - [ ] The constant is global.
  - [ ] Refusals name the side.
  - [ ] The 30 and 90 second tests exist.
- **Test plan:** unit tests at both boundaries, handler test for the refusal codes.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/clock-trust.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no skew allowance exists: no `CLOCK_SKEW_SECONDS`, and no `expired` or `not_yet_valid` refusal code anywhere in `packages/core/src/vault`. `MAX_CLOCK_SKEW_MS` in `packages/core/src/leagues/signed.ts:28` is a league envelope's freshness window, not an expiry allowance.
- **Arabic and RTL:** The expired state is one Arabic phrase, and the reason is a second short line.

### ENC-313 Ordering without a trusted clock

- **Parent / sub-features:** parent ENC-311; children ENC-315 (conflicts)
- **What it does:** Versions are ordered by a per-device counter plus the device id, not by timestamps, so a wrong clock cannot reorder a person's edits.
- **Rules and edge cases:**
  - 1. Each device keeps a monotonic counter that increases on every write and never resets, even after a reinstall, because the device id is new then.
  - 2. A version is identified by the pair of device id and counter, and the pair orders deterministically.
  - 3. Two devices' versions are ordered by the service's receipt order for the sync batch, and the counter breaks ties within a device.
  - 4. A record's display order in history uses the version order, and the displayed time is a label beside it.
  - 5. A counter that goes backwards on a device is treated as a corrupt chain (ENC-264) and reported, not silently accepted.
  - 6. A test asserts that a device with a clock set back a year still produces later versions than its own earlier writes.
- **Data:** `record_versions.device_id`, `record_versions.counter`.
- **API and events:** none.
- **UI:** History rows show the version order and the time label separately.
- **Repo placement:** `packages/core/src/vault/time.ts` (new), `packages/core/src/vault/versions.ts` (new).
- **Dependencies:** ENC-311, ENC-264, ENC-220.
- **Acceptance:**
  - [ ] Counters are monotonic per device.
  - [ ] A version is device id plus counter.
  - [ ] Receipt order breaks cross-device ties.
  - [ ] History uses version order.
  - [ ] A backwards counter is reported.
  - [ ] The clock-back test exists.
- **Test plan:** unit tests with a simulated clock change, a handler test for receipt ordering.
- **Sources:** our design.
- **Baseline:** `[~]` there is no per-device counter: `packages/core/src/vault/versions.ts` is absent and no `record_versions` table exists. `sync_devices` carries `lastRevision` as text (`packages/db/src/schema.ts:2246`) and `packages/core/src/vault/sync.ts` holds only batching timings (`BATCH_INTERVAL_MS` at `:14`, `IDLE_FLUSH_MS` at `:15`, `MAX_JITTER_MS` at `:16`), so nothing orders two versions deterministically.
- **Arabic and RTL:** The time label uses the interface calendar; the version order is numeric.

### ENC-314 A clock that jumps

- **Parent / sub-features:** parent ENC-312; children ENC-316 (audit time)
- **What it does:** The app detects a clock jump, keeps working, and marks the affected records so a later reader knows the times are suspect.
- **Rules and edge cases:**
  - 1. A jump is detected when the device clock moves backwards by more than 10 minutes, or forward by more than an hour, between two app starts, stated as proposals.
  - 2. On a jump the app writes one marker with the old and new times and continues.
  - 3. Records written while the jump is in effect carry `time_suspect` and the marker id.
  - 4. The marker is not an error and never blocks a write on its own; the 24 hour rule in ENC-310 is the only block.
  - 5. A person can correct a record's time manually, and the correction is recorded as a change with its own version.
  - 6. A test asserts the marker, the flag on new records, and that a manual correction is a new version.
- **Data:** `clock_markers` (new, device local): `id`, `old_time`, `new_time`, `detected_at`; `records.time_suspect`.
- **API and events:** audit `vault.clock_jump_detected`.
- **UI:** The record details show the suspect marker.
- **Repo placement:** `packages/core/src/vault/time.ts` (new).
- **Dependencies:** ENC-312, ENC-313.
- **Acceptance:**
  - [ ] Two jump thresholds exist by proposal.
  - [ ] One marker is written per jump.
  - [ ] Affected records are flagged.
  - [ ] The marker never blocks a write.
  - [ ] Manual correction is a new version.
  - [ ] The marker test exists.
- **Test plan:** unit tests with injected clock values, UI test for the marker.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/clock-trust.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no `clock_markers` table, no `time_suspect` column, and no jump detection in `packages/core/src/vault` or `apps/web/src`.
- **Arabic and RTL:** The marker line is Arabic and shows both times in the interface calendar.

### ENC-315 Conflicts when both clocks are wrong

- **Parent / sub-features:** parent ENC-313; children ENC-319 (limits)
- **What it does:** A conflict is resolved by version order and content, never by which time looks later, so two wrong clocks do not decide a merge.
- **Rules and edge cases:**
  - 1. The conflict resolver compares version order first, and only then applies the record's merge rule (ENC-220).
  - 2. The displayed times of the two sides are shown to the person as labels and are marked suspect if either device had a jump.
  - 3. An automatic resolution never uses a time comparison, and a test asserts the resolver has no time input.
  - 4. When version order is unavailable, because one side came from an import (ENC-250), the import is treated as the older side.
  - 5. The resolution writes a merge version naming both parents, per ENC-265.
  - 6. A test asserts that a later-looking but lower-counter version does not win.
- **Data:** none new.
- **API and events:** none.
- **UI:** The conflict screen with both labels and the suspect markers.
- **Repo placement:** `packages/core/src/vault/time.ts` (new), `packages/core/src/vault/conflicts.ts` (new).
- **Dependencies:** ENC-313, ENC-220, ENC-250.
- **Acceptance:**
  - [ ] Version order decides first.
  - [ ] Labels are shown with suspect marks.
  - [ ] The resolver has no time input.
  - [ ] Imports count as older.
  - [ ] A merge version names both parents.
  - [ ] The later-looking test exists.
- **Test plan:** unit tests over fixture conflicts, a code check that the resolver signature has no time parameter.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/clock-trust.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: `packages/core/src/vault/conflicts.ts` is absent and no resolver takes two versions.
- **Arabic and RTL:** Both labels use the interface calendar and are shown side by side.

### ENC-316 Time in the audit record

- **Parent / sub-features:** parent ENC-314; children ENC-317 (service view)
- **What it does:** An audit event carries the service time as its authoritative time and the device time as a reported field, and the two are never merged into one value.
- **Rules and edge cases:**
  - 1. `occurred_at` is the service time when the service received the event.
  - 2. `reported_at` is the device time, kept as reported, and shown as secondary.
  - 3. A difference over 5 minutes is shown in the audit view, so a reader knows the device clock was off.
  - 4. Sorting and filtering always use `occurred_at`, so a wrong device clock cannot reorder the log.
  - 5. An export carries both fields, because an investigator may need the device's own claim.
  - 6. A test asserts both fields are present and that sorting ignores `reported_at`.
- **Data:** `audit_events.occurred_at`, `audit_events.reported_at`.
- **API and events:** existing audit endpoints from PRM-150.
- **UI:** The audit row with the secondary time and the difference.
- **Repo placement:** `packages/core/src/vault/time.ts` (new), `packages/db/src/repos/audit.ts` (verified area).
- **Dependencies:** ENC-314, PRM-150, ENC-310.
- **Acceptance:**
  - [ ] occurred_at is service time.
  - [ ] reported_at is device time.
  - [ ] The difference is shown over 5 minutes.
  - [ ] Sorting uses occurred_at only.
  - [ ] Exports carry both.
  - [ ] The sort test exists.
- **Test plan:** unit test over a fixture event set, handler test for the sort.
- **Sources:** our design.
- **Baseline:** `[~]` the audit area exists under other names: `workspace_audit_log` (`packages/db/src/schema.ts:4049`) carries one `at` column (`:4059`) and is read by `packages/db/src/repos/workspace-audit-read.ts`; `packages/db/src/repos/audit.ts` does not exist and there are no dual `occurred_at` and `reported_at` fields.
- **Arabic and RTL:** The secondary time is shown smaller and the difference in minutes.

### ENC-317 What the service does with a wrong device clock

- **Parent / sub-features:** parent ENC-316; children ENC-310 (policy)
- **What it does:** The service records the skew, refuses writes beyond the limit, and never corrects a device's stored times.
- **Rules and edge cases:**
  - 1. The service stores the measured skew per device and shows it to the person in device settings.
  - 2. It refuses writes beyond the 24 hour limit and accepts them inside it.
  - 3. It never rewrites a record's device time to match the service time, because the original claim is evidence.
  - 4. It marks a device as `clock_unreliable` after three separate days with skew over 5 minutes, and the device list shows the mark.
  - 5. The mark does not revoke the device and does not change its permissions.
  - 6. A test asserts that a write inside the limit is stored with the device time unchanged and that the mark appears after three days.
- **Data:** `devices.clock_unreliable`, `devices.skew_days`.
- **API and events:** audit `device.clock_unreliable_marked`.
- **UI:** The device row with the skew and the mark.
- **Repo placement:** `packages/core/src/vault/time.ts` (new).
- **Dependencies:** ENC-310, PRM-353.
- **Acceptance:**
  - [ ] Skew is stored per device.
  - [ ] Writes beyond 24 hours are refused.
  - [ ] Stored times are never rewritten.
  - [ ] The mark appears after three days.
  - [ ] The mark changes no permission.
  - [ ] The unchanged-time test exists.
- **Test plan:** unit tests with a fake clock, handler test for the device list fields.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/clock-trust.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: `sync_devices` (`packages/db/src/schema.ts:2234`) has `lastPushAt`, `lastPullAt`, `lastRevision` and `createdAt`, with no skew column and no `clock_unreliable`, and no write path compares a device time with a service time.
- **Arabic and RTL:** The mark is a short Arabic label next to the device name.

### ENC-318 Showing time to a person

- **Parent / sub-features:** parent ENC-316; children ENC-319 (limits)
- **What it does:** Displayed times use the person's timezone, and a time whose source is a device clock is shown with its origin available on demand.
- **Rules and edge cases:**
  - 1. Times render in the person's configured timezone, and the record keeps the original value in UTC.
  - 2. A relative time ("2 hours ago") is computed from the service time when the view was loaded, so a wrong device clock does not shift every label.
  - 3. A hover or tap shows the absolute time and which clock it came from.
  - 4. Arabic dates use the interface calendar setting, and the numerals follow the interface numeral setting.
  - 5. A time in the future by more than a day is shown with the unverified marker rather than as a future date.
  - 6. A test asserts the timezone rendering, the relative computation source, and the origin label.
- **Data:** `settings.timezone`, `settings.calendar`, `settings.numerals`.
- **API and events:** none.
- **UI:** Every timestamp surface.
- **Repo placement:** `apps/web/src/components/timestamp.tsx` (verified area), `packages/core/src/vault/time.ts` (new).
- **Dependencies:** ENC-310, ENC-311.
- **Acceptance:**
  - [ ] Rendering uses the configured timezone.
  - [ ] Relative times use service time.
  - [ ] Origin is available on demand.
  - [ ] Calendar and numerals follow settings.
  - [ ] Future times are marked.
  - [ ] The timezone test exists.
- **Test plan:** UI tests for the component, a unit test for the relative computation.
- **Sources:** our design.
- **Baseline:** `[~]` rendering exists in `apps/web/src/lib/format.ts` (`currentLocale` at `:14`, `formatAppDate` at `:36`, `formatAppTime` at `:40`, `formatAppDateTime` at `:53`); `apps/web/src/components/timestamp.tsx` does not exist. No surface says which clock a time came from, and no relative label is computed from a service time.
- **Arabic and RTL:** The component respects calendar, numerals and direction, and the origin label is Arabic.

### ENC-319 What time handling cannot guarantee

- **Parent / sub-features:** parent ENC-310
- **What it does:** The spec states what the time design cannot establish, so a timestamp is never read as proof.
- **Rules and edge cases:**
  - 1. A device time is a claim by that device and cannot be proven, even when it is authenticated inside an envelope.
  - 2. Service time proves when the service received something and not when it happened.
  - 3. A person who edits a record's time manually changes the label and not the history.
  - 4. The skew limit reduces ordering damage and does not prevent a device from being wrong within it.
  - 5. Nothing here protects against a service that reports a false time, which is a trust assumption the product states openly.
  - 6. A test asserts the limits text lists these five points and that the record details link to it.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text linked from the record details.
- **Repo placement:** `packages/core/src/vault/time.ts` (new).
- **Dependencies:** ENC-310, ENC-311, ENC-316.
- **Acceptance:**
  - [ ] Device time is a claim.
  - [ ] Service time is receipt time.
  - [ ] Manual edits change labels only.
  - [ ] The skew limit is partial.
  - [ ] Service time is trusted by assumption.
  - [ ] The limits test exists.
- **Test plan:** unit test on the constant, manual read with a reviewer.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits text is shipped, and the five statements live in this spec only.
- **Arabic and RTL:** The five limits are Arabic sentences, each naming one case.
