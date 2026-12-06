# 13.56 AI settings depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: AIG-001, AIG-002, AIG-003, AIG-004, AIG-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### AIG-001 Per-feature AI toggles

- **Parent / sub-features:** AIF-001.
- **What it does:** every feature in the AI registry (verified AI_FEATURES) has its own on-off toggle; the master toggle sets all at once and shows the per-feature state.
- **Rules and edge cases:**
  1. Turning a feature off removes its entry points everywhere, including context menus and quick actions.
  2. The master toggle never silently re-enables a feature the learner turned off individually.
  3. Feature rows state what data each feature sends, in plain language, from the registry's declared fields.
  4. New registry features default to off until the learner sees the feature's row.
  5. Toggle states sync per account.
- **Data:** Per-feature flags in settings store.
- **API and events:** AI settings module (verified).
- **UI:** Feature toggle list.
- **Repo placement:** Settings; AI.
- **Dependencies:** AIF-001.
- **Acceptance:**
  - [ ] Disabled feature has no reachable entry point (UI test).
  - [ ] Registry and toggle list match (unit test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (ai transport, settings verified).
- **Baseline:** [~] registry exists; [ ] toggles.
- **Arabic and RTL:** Feature descriptions are catalog entries.

### AIG-002 AI request data preview

- **Parent / sub-features:** AIG-001.
- **What it does:** before the first use of any AI feature, the learner sees exactly which fields the request sends, with a real example from their data.
- **Rules and edge cases:**
  1. The preview renders from the actual request builder, not hand-written copy.
  2. Card content in the example is real user content with a re-pick option, never placeholder text.
  3. Acknowledging the preview is per feature, stored, and revocable by re-opening it.
  4. The preview states the envelope version (verified ENVELOPE_VERSION 1) in technical details.
  5. Declining leaves the feature off with no nagging.
- **Data:** Acknowledgment rows per feature.
- **API and events:** AI transport module.
- **UI:** Preview sheet.
- **Repo placement:** Settings; AI; feature entry points.
- **Dependencies:** AIG-001.
- **Acceptance:**
  - [ ] Preview fields equal the sent payload (unit test).
  - [ ] Decline leaves feature off (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (ai transport verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Preview copy translates; example content stays in its original language.

### AIG-003 AI output insertion review

- **Parent / sub-features:** AIG-001.
- **What it does:** AI-generated text never lands directly in cards or notes; it enters through a review step with accept, edit, discard.
- **Rules and edge cases:**
  1. The review step shows the source content and the generated output side by side.
  2. Accepted text passes the same validation as hand-written content (verified validateCardContent).
  3. The card or note records that AI generated the accepted text, visible in its history.
  4. Batch generation reviews item by item with remaining count; no accept-all button exists.
  5. Discarded output keeps no copy.
- **Data:** Provenance flag on content rows.
- **API and events:** AI transport; card routes.
- **UI:** Review step.
- **Repo placement:** AI features; cards; notes.
- **Dependencies:** AIG-001, NTE-001.
- **Acceptance:**
  - [ ] No write path bypasses the review step (handler test).
  - [ ] Provenance flag set on accepted content (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (cards verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Generated Arabic passes the same bidi rules as hand-written text.

### AIG-004 AI offline and failure states

- **Parent / sub-features:** AIG-001.
- **What it does:** AI features state their connectivity requirement inline and fail with plain retry states, never spinners without end.
- **Rules and edge cases:**
  1. Every AI entry point checks connectivity first and shows offline state with the OFF-001 statement linked.
  2. Failures show the error class (network, refusal, quota) in plain words with retry.
  3. A failed request never consumes a retry automatically more than once.
  4. Retry caps follow the degraded-network rules (OFF-005).
  5. No AI feature degrades non-AI functionality when unavailable.
- **Data:** None.
- **API and events:** AI transport module.
- **UI:** State screens.
- **Repo placement:** AI features.
- **Dependencies:** AIG-001, OFF-001, OFF-005.
- **Acceptance:**
  - [ ] Offline entry points show the offline state (UI test).
  - [ ] Auto-retry fires at most once (handler test).
- **Test plan:** UI; handler.
- **Sources:** Repo code (ai transport verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Error strings are catalog entries.

### AIG-005 AI usage log

- **Parent / sub-features:** AIG-001.
- **What it does:** a local log lists every AI request: feature, time, fields sent, outcome, with per-entry and full clear.
- **Rules and edge cases:**
  1. The log stores no content bodies, only field names and sizes.
  2. Entries persist 30 days (`proposal`) then auto-delete; the screen says so.
  3. The log exports as JSON for support cases, scrubbed like diagnostic logs (STG-005).
  4. The privacy dashboard (PER-006) links the log from its AI row.
  5. Clearing the log never affects the features themselves.
- **Data:** Log rows, local only.
- **API and events:** AI transport module.
- **UI:** Log list.
- **Repo placement:** Settings; AI; privacy.
- **Dependencies:** AIG-001, PER-006, STG-005.
- **Acceptance:**
  - [ ] Log rows contain no content strings (unit test).
  - [ ] Auto-delete removes aged rows (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
