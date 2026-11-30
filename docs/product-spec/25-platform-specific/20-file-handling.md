# 25. Platform-specific: file handling

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per file interaction surface.

### PLAT-244 File pickers per platform

- **Parent / sub-features:** PLAT-001, PLAT-040, PLAT-080.
- **What it does:** How the app asks for files on each platform.
- **Rules and edge cases:**
  1. Every platform uses its native picker: Android document picker, iOS document picker, desktop open dialog, web file input; no custom file browsers in v1 (new rule).
  2. Pickers request the narrowest access: specific files, never broad storage permission (aligns with PLAT-004 and PLAT-160).
  3. Picked files are copied into app storage before use; the app never depends on the original path staying valid (new rule).
  4. A revoked or vanished source file after picking surfaces a named error with a re-pick action (new rule).
- **Data:** None new.
- **API and events:** None.
- **UI:** Pickers.
- **Repo placement:** Platform picker bridges (`unknown`: confirm locations).
- **Dependencies:** PLAT-004, PLAT-160.
- **Acceptance:**
  - [ ] No broad storage permission is requested.
  - [ ] Vanished sources surface a named error.
- **Test plan:** Picker walkthroughs per platform.
- **Sources:** Platform picker conventions; rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-245 Export formats and naming

- **Parent / sub-features:** PLAT-244.
- **What it does:** What exports look like per platform.
- **Rules and edge cases:**
  1. Export formats are identical across platforms for the same content type; platform differences are packaging only (folder vs share sheet) (new rule).
  2. File names are safe on every supported filesystem: no characters Windows forbids, length capped at proposal 100 characters, NFC Unicode (new rule; aligns with the NFC rule in DISC-007).
  3. Arabic and other non-ASCII names export intact; the name sanitizer never strips non-ASCII characters (new rule).
  4. Exports carry a date in ISO format in the default name (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Export dialogs.
- **Repo placement:** Export code (`unknown`: confirm location).
- **Dependencies:** PLAT-244, DISC-007.
- **Acceptance:**
  - [ ] An Arabic-named export round-trips on Windows.
  - [ ] Names are filesystem-safe everywhere.
- **Test plan:** Cross-platform export audit.
- **Sources:** Our design; NFC rule from RFC 6763 via `../research/local-discovery-sync-08.md` section 9 (verified concept).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Core of rule 3.

### PLAT-246 Import validation

- **Parent / sub-features:** PLAT-244.
- **What it does:** Checking imported files before they touch data.
- **Rules and edge cases:**
  1. Every import is validated before any write: format version, schema, size limits; a failed validation reports the first problem found, in plain language (new rule).
  2. Imports are atomic: a failed import changes nothing (new rule).
  3. Oversized imports are rejected before parsing with the limit named (aligns with bounded-body validation, LSYN-008).
  4. Import of a newer format version than the app supports fails with an update-required message (aligns with DISC-054 style).
- **Data:** None new.
- **API and events:** Import failure events with stage names.
- **UI:** Import errors.
- **Repo placement:** Import code (`unknown`: confirm location).
- **Dependencies:** LSYN-008.
- **Acceptance:**
  - [ ] Failed imports change nothing.
  - [ ] Errors name the first problem plainly.
- **Test plan:** Malformed-import injection tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Error copy localized.
