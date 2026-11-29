# 24.117 Exam results transcript export depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-810+). Anchors: results ARE-592, certificates ARE-609, verification ARE-594, privacy ARE-316.

### ARE-810 Transcript scope and ownership

- **Parent / sub-features:** ARE-592.
- **What it does:** the learner can export a transcript: their exam results across workspaces in one document; the transcript is the learner's own record.
- **Rules and edge cases:**
  1. The transcript lists exams taken, dates, scores and bands where used (ARE-474); it never includes other learners' data, enforced.
  2. The learner generates it from their own results area; teachers generate class reports instead (ARE-585), documented.
  3. The learner chooses the included workspace set and date range before export, tested.
  4. The transcript states on its face that it is app-generated and not an official institutional document.
  5. Generation works offline from local data; missing synced data marks as such, tested.
- **Data:** Computed from result rows.
- **API and events:** Exam routes.
- **UI:** Transcript export flow.
- **Repo placement:** Results area; exports.
- **Dependencies:** ARE-474, ARE-592.
- **Acceptance:**
  - [ ] Own-data-only (unit test).
  - [ ] Offline generation (integration test).
- **Test plan:** Unit; integration.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Transcript template localizes; RTL layout correct.

### ARE-811 Transcript content contract

- **Parent / sub-features:** ARE-810.
- **What it does:** the transcript follows a fixed section contract: identity line, results table, notes; content matches what the results surfaces show.
- **Rules and edge cases:**
  1. Sections: learner display name (as set by the learner), the results table, and a notes section explaining bands and labels, documented.
  2. Every row traces to a result the learner can see in the app; no derived or hidden metrics appear, enforced.
  3. Practice results (ARE-765) never appear on the transcript, enforced and tested.
  4. Scores render exactly as the result views render them, including locale numerals (FRM rules).
  5. The notes section explains the app-generated statement of ARE-810 in the export's locale.
- **Data:** Computed from result rows.
- **API and events:** Exam routes.
- **UI:** Transcript document.
- **Repo placement:** Exports.
- **Dependencies:** ARE-765, ARE-810, FRM-001.
- **Acceptance:**
  - [ ] Row traceability (unit test).
  - [ ] Practice exclusion (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Full Arabic template; numerals follow locale choice.

### ARE-812 Transcript formats

- **Parent / sub-features:** ARE-810.
- **What it does:** the transcript exports as PDF for sharing and as a structured data file for the learner's own reuse; both formats document their fields.
- **Rules and edge cases:**
  1. PDF renders with the print-surface rules: one summary first page, RTL support, embedded fonts (FNT rules), tested.
  2. The data export uses a documented JSON schema with version field; the schema version bumps with changes, documented.
  3. Field names in the data export ship in English with a localized dictionary in help, stated.
  4. Both formats carry the generation date and app version in a footer or metadata block, tested.
  5. No other formats ship; requests route to the docs feedback channel, documented.
- **Data:** Export files.
- **API and events:** Export routes.
- **UI:** Format picker.
- **Repo placement:** Exports.
- **Dependencies:** ARE-810, FNT-001.
- **Acceptance:**
  - [ ] PDF rendering (manual pass, both locales).
  - [ ] Schema validity (unit test).
- **Test plan:** Manual; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** PDF template verified in Arabic; metadata direction-neutral.

### ARE-813 Transcript honesty and verification boundary

- **Parent / sub-features:** ARE-810.
- **What it does:** the transcript is self-asserted: it carries no verification claim; the verification feature (ARE-594) applies to certificates only.
- **Rules and edge cases:**
  1. The transcript states it is self-asserted by the app user and carries no institutional verification, printed on the document.
  2. Verification links or codes never appear on transcripts; they belong to certificates (ARE-594), enforced.
  3. The docs explain the difference in one short article linked from the export flow.
  4. Recipients who need assurance are directed to the certificate verification flow where a certificate exists, stated.
  5. Copy review checks the honesty lines each release.
- **Data:** None.
- **API and events:** None.
- **UI:** Transcript footer.
- **Repo placement:** Exports; help.
- **Dependencies:** ARE-594, ARE-810.
- **Acceptance:**
  - [ ] Honesty line presence (UI test).
  - [ ] No verification codes (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Honesty lines localize in both locales.

### ARE-814 Transcript privacy in sharing

- **Parent / sub-features:** ARE-810.
- **What it does:** sharing a transcript is the learner's explicit act per share; the app never auto-sends transcripts anywhere.
- **Rules and edge cases:**
  1. Transcripts leave the app only through the system share sheet after explicit learner action, enforced.
  2. The share flow warns once that the recipient sees all results in the chosen range, with a do-not-show-again choice, tested.
  3. Family sharing (ARE-694) shows results inside the app per its scope; transcripts are a separate export act, documented.
  4. No transcript data feeds workspace stats or teacher views beyond what those surfaces already show (ARE-316 rules).
  5. The share log records that an export happened (time and format), never the recipient, documented.
- **Data:** Export log rows.
- **API and events:** Export routes.
- **UI:** Share flow.
- **Repo placement:** Exports.
- **Dependencies:** ARE-316, ARE-694, ARE-810.
- **Acceptance:**
  - [ ] Explicit-share-only (code review check).
  - [ ] Log content (unit test).
- **Test plan:** Code review; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Warning text localizes.

### ARE-815 Transcript history and regeneration

- **Parent / sub-features:** ARE-810.
- **What it does:** the app keeps no transcript archive; each export regenerates from current data, and the docs state why.
- **Rules and edge cases:**
  1. Exports regenerate on demand; the app stores only the export log line (ARE-814), not the files, documented.
  2. Regenerated transcripts reflect current data including regrades (ARE-466) with their effective dates.
  3. The learner keeps their own exported files; the docs state the app cannot reproduce an old export byte-for-byte if data changed.
  4. Data-clearing rules remove the export log with other history (RCL rules).
  5. Help states the regenerate-don't-archive model in one line on the export surface.
- **Data:** Export log rows only.
- **API and events:** Export routes.
- **UI:** Export surface.
- **Repo placement:** Exports.
- **Dependencies:** ARE-466, ARE-810, RCL-002.
- **Acceptance:**
  - [ ] No archive (code review check).
  - [ ] Log clearing (unit test).
- **Test plan:** Code review; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help line localizes.
