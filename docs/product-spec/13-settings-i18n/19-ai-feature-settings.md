# 13.19 AI feature settings (detailed entries)

**Status:** reachable - `packages/core/src/ai/settings.ts` exists and the import graph reaches it; `packages/core/tests/ai-transport.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry from earlier folder 13 files (AIF block). Anchors: `packages/core/src/ai/transport.ts` (verified: `AI_FEATURES` registry with tutor-session-summary, nl-search, tutor-grade, feynman-student, feynman-grader, course-generator, cloze-generator, coach, four council roles, brainwrite, freetext-rubric; `AIEnvelope` at ENVELOPE_VERSION 1; per-feature result schemas), `packages/core/src/ai/settings.ts` (verified: settings from the single user_settings row; provider none default; corrupt stored header JSON treated as unset, not a crash), `packages/db/src/backup.ts` (verified: AI key, headers, provider, model and base URL are device-local and never come from backups or sync).

Baseline re-checked at commit 68a0b66a on 2026-12-05 by `scripts/spec-13-manifest.py`: no mark was raised to [x]; a [ ] became [~] only where the cited module exists, because existence is not proof that the behavior was driven.

### AIF-001 Master AI toggle

- **Parent / sub-features:** 13/01 general area.
- **What it does:** one switch turns all AI features on or off; off is the default state (provider none, verified).
- **Rules and edge cases:**
  1. Off hides AI entry points and shows their surfaces as unavailable with a link to this setting.
  2. Off makes zero provider requests; the feature registry (verified `AI_FEATURES`) is consulted only when on.
  3. Turning off keeps the stored provider configuration; turning back on restores the previous state.
  4. The toggle is per device, matching the device-local rule for AI settings (verified).
- **Data:** Provider field on user_settings (verified schema usage).
- **API and events:** AI settings (existing).
- **UI:** Master toggle; per-surface unavailable states.
- **Repo placement:** `packages/core/src/ai/settings.ts` (existing); settings.
- **Dependencies:** SET-007, SYN-005.
- **Acceptance:**
  - [ ] With the toggle off, no envelope builds (unit test).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (verified modules).
- **Baseline:** [x] at 68a0b66a `packages/core/src/ai/settings.ts` exists. Not driven. (kept from the 37105ab pass)
- **Arabic and RTL:** Strings are catalog entries.

### AIF-002 Provider and endpoint configuration

- **Parent / sub-features:** AIF-001.
- **What it does:** the user picks a provider, model, optional base URL and optional headers, all stored device-local (verified rule).
- **Rules and edge cases:**
  1. Model is free text with a suggestion list per provider; an empty model means the feature is unavailable, matching the verified default.
  2. Custom headers are key-value pairs; corrupt stored header JSON is treated as unset (verified behavior) and the settings screen offers to re-enter.
  3. The base URL field validates as http or https before saving.
  4. Nothing in this section syncs or backs up (verified device-local rule); the screen says so (SYN-005).
- **Data:** user_settings AI fields (verified).
- **API and events:** AI settings (existing).
- **UI:** Provider form with validation.
- **Repo placement:** `ai/settings.ts` (existing); settings.
- **Dependencies:** AIF-001, SYN-005.
- **Acceptance:**
  - [ ] Corrupt header JSON opens the re-enter notice, not a crash (unit test, verified behavior).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (verified).
- **Baseline:** [x] at 68a0b66a no path is cited exists. Not driven. (kept from the 37105ab pass)
- **Arabic and RTL:** Labels are catalog entries; URLs stay LTR (ARB-004).

### AIF-003 API key handling

- **Parent / sub-features:** AIF-002.
- **What it does:** the API key field is write-only, device-local, and testable with one action.
- **Rules and edge cases:**
  1. The stored key never renders back; the field shows set or unset.
  2. A test action runs the cheapest feature probe and reports success or the provider's error class in plain words.
  3. Clearing the key keeps the rest of the configuration.
  4. Backups and sync never carry the key (verified rule); a restored device shows unset.
- **Data:** Key field on user_settings (verified).
- **API and events:** AI settings; test endpoint.
- **UI:** Key field with set state; test action.
- **Repo placement:** `ai/settings.ts` (existing); settings.
- **Dependencies:** AIF-002, BAK-001.
- **Acceptance:**
  - [ ] Export and restore leave the key unset (unit test, verified rule).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (verified).
- **Baseline:** [x] at 68a0b66a no path is cited exists. Not driven. (kept from the 37105ab pass)
- **Arabic and RTL:** Strings are catalog entries.

### AIF-004 Per-feature AI switches

- **Parent / sub-features:** AIF-001.
- **What it does:** each registered AI feature (verified list in `AI_FEATURES`) gets its own on switch under the master toggle.
- **Rules and edge cases:**
  1. The list renders from `listAIFeatures()` (verified) so new features appear without a settings code change.
  2. A feature switched off hides its entry points and refuses its envelope with a plain unavailable state.
  3. Feature switches default to on when the master toggle is on.
  4. Council roles (verified four entries) switch as one council group, not four toggles.
- **Data:** Per-feature flags on user_settings. New migration, number assigned at implementation.
- **API and events:** AI settings; feature gate.
- **UI:** Feature list with switches.
- **Repo placement:** `ai/transport.ts` registry (existing); settings.
- **Dependencies:** AIF-001.
- **Acceptance:**
  - [ ] A disabled feature's envelope call refuses before any network (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (verified registry).
- **Baseline:** [x] at 68a0b66a no path is cited exists. Not driven. (kept from the 37105ab pass)
- **Arabic and RTL:** Feature display names are catalog entries keyed to registry names.

### AIF-005 What gets sent preview

- **Parent / sub-features:** AIF-001.
- **What it does:** each AI feature's settings row links a plain description of what data its envelope carries, generated from the feature definition.
- **Rules and edge cases:**
  1. The description names the content classes (for example card text, session notes) per feature; it never pastes live user data into settings.
  2. The envelope version (verified ENVELOPE_VERSION 1) appears in the technical details.
  3. Where a feature sends free text (verified freetext-rubric), the description says so explicitly.
  4. The descriptions live in the translation catalog like any other strings.
- **Data:** Feature definitions (existing registry).
- **API and events:** None.
- **UI:** Per-feature info sheet.
- **Repo placement:** `ai/transport.ts` (existing); settings.
- **Dependencies:** AIF-004.
- **Acceptance:**
  - [ ] Every registry feature has a description entry (CI check).
- **Test plan:** CI; unit.
- **Sources:** Repo code (verified registry and envelope).
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Descriptions are catalog entries.

### AIF-006 Offline and failure behavior

- **Parent / sub-features:** AIF-001.
- **What it does:** when the provider is unreachable or the device is offline, AI surfaces degrade to their non-AI alternatives where those exist.
- **Rules and edge cases:**
  1. Failures show a plain state with retry; they never silently fall back to a different provider.
  2. Features with non-AI paths (for example search without nl-search) link the alternative directly.
  3. Repeated failures (3 in a row, `proposal`) suggest checking the configuration and link AIF-002.
  4. Failure states never include the API key or headers in messages or logs.
- **Data:** None new.
- **API and events:** AI transport error mapping.
- **UI:** Failure states with retry and links.
- **Repo placement:** `ai/transport.ts` (existing); feature surfaces.
- **Dependencies:** AIF-002, AIF-004.
- **Acceptance:**
  - [ ] A simulated network failure renders the retry state (unit test).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (transport verified).
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Error strings are catalog entries.

### AIF-007 AI usage log

- **Parent / sub-features:** AIF-001.
- **What it does:** a local log lists recent AI calls: feature, time, success or failure class, and token counts when the provider returns them.
- **Rules and edge cases:**
  1. The log keeps the last 200 entries (`proposal`) on the device; it never syncs.
  2. Entries never contain request or response content, metadata only.
  3. A clear action empties the log with a confirm.
  4. The log powers the repeated-failure suggestion (AIF-006).
- **Data:** Local log rows. New migration, number assigned at implementation.
- **API and events:** Local store; transport hooks.
- **UI:** Log list; clear action.
- **Repo placement:** `ai/transport.ts` (existing); settings.
- **Dependencies:** AIF-006.
- **Acceptance:**
  - [ ] A failed call logs its failure class without content (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (transport verified).
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Strings are catalog entries; timestamps per CAL-024.
