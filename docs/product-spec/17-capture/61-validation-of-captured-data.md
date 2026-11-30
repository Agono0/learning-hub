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
- **What it does:** Property tests and fixed boundary cases for text normalization and file checks, with real inputs and exact expected outputs.
- **Rules and edge cases:**
  1. Fixed cases for VLD-001: ' hello ' gives 'hello'; 'a\r\nb' and 'a\rb' both give 'a\nb'; 'e' followed by U+0301 gives the single character U+00E9 (NFC); the Arabic word 'مَكْتَبَة' with diacritics stays byte for byte unchanged except NFC (no mark is removed).
  2. Property: for any random string s, `normalize(normalize(s)) === normalize(s)` (idempotent), checked over 1000 strings from a seeded generator (seed 11) covering Latin, Arabic, CJK, emoji with joiners and lone combining marks.
  3. Property: normalizing never changes the count of Arabic letters (characters in U+0621 to U+064A); the test counts before and after.
  4. Property: normalize never throws and never returns null for input up to 1 MB; a 1 MB string finishes under 100 ms (proposal target).
  5. Boundary: an empty string gives '' and is later rejected by the empty submit rule, not by normalization; a string of only whitespace gives ''.
  6. Boundary: text of exactly 20000 characters is accepted and 20001 is refused (proposal cap from QIB-001).
  7. Odd files: a PNG with a wrong extension `.pdf` is detected by its first bytes and refused with 'This is not a PDF'; a truncated JPEG is refused with 'The image is damaged'; a zip bomb style file with an extracted size over 500 MB is refused before extraction.
  8. Lone surrogate characters in input are replaced by U+FFFD and counted in a warning.
- **Data:** Seeded generator seed 11, 1000 strings; 4 odd files as byte fixtures; fixed case list of 8 pairs.
- **API and events:** Functions under test: `normalizeText(s)`, `detectFileType(bytes, name)`, `validateSize(n)`.
- **UI:** No UI beyond the error messages quoted in the cases.
- **Repo placement:** `packages/core/src/validate/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** VLD-001
- **Acceptance:**
  - [ ] The 8 fixed pairs give the listed outputs.
  - [ ] 1000 random strings are idempotent.
  - [ ] Arabic letter counts are equal before and after.
  - [ ] 20000 accepted and 20001 refused.
  - [ ] A PNG named .pdf is refused with the stated message.
  - [ ] A 1 MB string normalizes in under 100 ms.
- **Test plan:** Vitest `packages/core/tests/text-validation.test.ts`: `trim_cases`, `crlf_cr_to_lf`, `nfc_composes_e_acute`, `arabic_diacritics_kept`, `idempotent_1000_seed_11`, `arabic_letter_count_stable`, `one_mb_under_100ms`, `empty_and_whitespace`, `cap_20000_ok_20001_refused`, `png_named_pdf_refused`, `truncated_jpeg_refused`, `lone_surrogate_replaced_warned`.
- **Sources:** our design
- **Baseline:** `[ ]` normalization is not implemented as a shared function; the nearest existing text folding is `normalizeAnswer` in `packages/core/src/practice/text.ts` (read), which removes diacritics and so must not be reused for capture text.
- **Arabic and RTL:** no direction-specific behavior.
