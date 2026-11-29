# 17.61 Validation of captured data

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover checks on captured content so bad data does not enter the library. Core capture is 17.1 to 17.16.

### VLD-001 Text normalization
- **Parent / sub-features:** VLD-000 validation. Children VLD-002 to VLD-008.
- **What it does:** Captured text is normalized for whitespace, line endings and Unicode form.
- **Rules and edge cases:**
  1. Trim.
  2. NFC.
  3. Line endings.
  4. Keep Arabic marks.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/validate/text.ts` (new), tests `packages/core/tests/text.test.ts` (new)
- **Dependencies:** FDV-001
- **Acceptance:**
  - [ ] Arabic marks kept.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VLD-002 URL validation
- **Parent / sub-features:** VLD-001.
- **What it does:** Links are parsed, normalized and checked for allowed schemes.
- **Rules and edge cases:**
  1. Allowed http and https.
  2. Others stored as text.
  3. Punycode shown.
  4. Tracking strip.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/validate/url.ts` (new), tests `packages/core/tests/url.test.ts` (new)
- **Dependencies:** WKM-002
- **Acceptance:**
  - [ ] Other schemes stored as text.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VLD-003 File type sniffing
- **Parent / sub-features:** VLD-001.
- **What it does:** Files are checked by content, not only name.
- **Rules and edge cases:**
  1. Magic bytes.
  2. Mismatch warning.
  3. Block list.
  4. Size.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/validate/type.ts` (new), tests `packages/core/tests/type.test.ts` (new)
- **Dependencies:** BDY-004
- **Acceptance:**
  - [ ] Mismatch warned.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VLD-004 Malware safe handling
- **Parent / sub-features:** VLD-001.
- **What it does:** Files are never executed and are opened by safe viewers only.
- **Rules and edge cases:**
  1. No exec.
  2. Safe viewers.
  3. Warning on archives.
  4. No macros run.
  5. Scanner use unverified.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/validate/safe.ts` (new), tests `packages/core/tests/safe.test.ts` (new)
- **Dependencies:** VLD-003
- **Acceptance:**
  - [ ] No execution path.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VLD-005 Media validation
- **Parent / sub-features:** VLD-001.
- **What it does:** Audio and images are checked for decodability on capture.
- **Rules and edge cases:**
  1. Decode test.
  2. Corrupt message.
  3. Keep raw option.
  4. Size caps.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/validate/media.ts` (new), tests `packages/core/tests/media.test.ts` (new)
- **Dependencies:** BDY-001
- **Acceptance:**
  - [ ] Corrupt message shown.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VLD-006 Tag and title rules
- **Parent / sub-features:** VLD-001.
- **What it does:** Tags and titles have length and character rules with clear messages.
- **Rules and edge cases:**
  1. Max 60 characters (proposal).
  2. Allowed characters.
  3. Dedupe.
  4. Message.
  5. Arabic.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/validate/tags.ts` (new), tests `packages/core/tests/tags.test.ts` (new)
- **Dependencies:** VLD-001
- **Acceptance:**
  - [ ] Messages clear.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VLD-007 Server schema validation
- **Parent / sub-features:** VLD-001.
- **What it does:** Server validates every capture field with a schema.
- **Rules and edge cases:**
  1. Schema.
  2. Versions.
  3. Errors specific.
  4. Logging without content.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/validate/schema.ts` (new), tests `packages/core/tests/schema.test.ts` (new)
- **Dependencies:** BDY-007
- **Acceptance:**
  - [ ] Bad input rejected.
- **Test plan:** API test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VLD-008 Validation tests
- **Parent / sub-features:** VLD-001.
- **What it does:** Property tests with random Unicode and files.
- **Rules and edge cases:**
  1. Random Unicode.
  2. Odd files.
  3. Large input.
  4. Boundary.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/validate/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** VLD-001
- **Acceptance:**
  - [ ] Random Unicode safe.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
