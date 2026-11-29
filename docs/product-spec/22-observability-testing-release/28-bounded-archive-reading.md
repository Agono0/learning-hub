# 22.28 Bounded archive reading

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/archive-limits.ts` (410 lines): a bounded ZIP reader for untrusted .apkg and .epub files that parses the central directory itself, validates every header before inflating, and inflates only requested entries; `ArchiveLimits` (line 65) with `maxInputBytes`, `maxEntryBytes`, `maxEntries`, `maxTotalBytes`; `APKG_LIMITS` (line 80): input 100 MiB, entry 64 MiB, 100000 entries, total 128 MiB; `EPUB_LIMITS` (line 87): input 100 MiB, entry 16 MiB, 50000 entries, total 128 MiB; `INFLATE_PUSH_CHUNK` 4096; `MAX_DEFLATE_RATIO` 1032; `ArchiveLimitError` with codes not-zip, limit, unsupported, corrupt, duplicate; `openBoundedZip(bytes, limits, observe)` at line 151 returning names, has and read. This is the repo's own safety work, and the spec adds release and test rules.

### REL-2625 The four limits

- **Parent / sub-features:** REL-2501 area 22.
- **What it does:** Every archive is checked against four numbers before anything is read.
- **Rules and edge cases:**
  - 1. 1. Input over `maxInputBytes` is refused before parsing, with the sizes in the message.
  - 2. 2. More than `maxEntries` central entries is refused.
  - 3. 3. An entry whose declared size is over `maxEntryBytes` is refused.
  - 4. 4. A total declared size over `maxTotalBytes` is refused, and the actual inflated bytes are also capped.
  - 5. 5. APKG allows 100 MiB input, 64 MiB per entry, 100000 entries, 128 MiB total.
  - 6. 6. EPUB allows 100 MiB input, 16 MiB per entry, 50000 entries, 128 MiB total.
  - 7. 7. A refusal is an `ArchiveLimitError` with code limit.
  - 8. 8. A test builds an archive at and over each limit and asserts the code.
- **Data:** none.
- **API and events:** none. Events: `import.refused` (`new`).
- **UI:** a plain refusal with the size and the limit.
- **Repo placement:** `packages/core/src/archive-limits.ts:65`.
- **Dependencies:** REL-2501.
- **Acceptance:**
  - [ ] Each of four limits is tested.
  - [ ] The message names the limit.
- **Test plan:** a four-limit test; an at-limit test; a message test.
- **Sources:** `packages/core/src/archive-limits.ts:65` to `:92`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The refusal text is bilingual.

### REL-2626 Lying headers

- **Parent / sub-features:** REL-2625.
- **What it does:** A header that lies about size cannot force a large allocation.
- **Rules and edge cases:**
  - 1. 1. Declared and actual sizes are both enforced.
  - 2. 2. Only requested entries are inflated.
  - 3. 3. Inflation uses a streaming inflater with a 4096 byte push chunk.
  - 4. 4. A header that says small but inflates large is stopped at the cap with code limit.
  - 5. 5. A header that says large but is small is refused by the declared check.
  - 6. 6. Overlapping entries are detected before inflation.
  - 7. 7. A structurally invalid local or central header gives code corrupt.
  - 8. 8. A test builds a small-lie archive and a large-lie archive and asserts both refused without growth past the cap.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/archive-limits.ts:151`.
- **Dependencies:** REL-2625.
- **Acceptance:**
  - [ ] Both lie directions are refused.
  - [ ] Overlaps are caught.
- **Test plan:** a small-lie test; a large-lie test; an overlap test.
- **Sources:** `packages/core/src/archive-limits.ts:1` to `:20`.
- **Baseline:** `[x]` described in the header, tests `[unverified]`.
- **Arabic and RTL:** Not applicable.

### REL-2627 The expansion ratio

- **Parent / sub-features:** REL-2625.
- **What it does:** An entry cannot expand more than a deflate stream physically can.
- **Rules and edge cases:**
  - 1. 1. `MAX_DEFLATE_RATIO` is 1032, from the format's maximum.
  - 2. 2. A declared ratio above it is refused as corrupt, `[unverified]` code path.
  - 3. 3. A real stream cannot exceed the ratio, so a check beyond it is a sign of a bad header.
  - 4. 4. The ratio is not a tuning knob and a change needs a spec note.
  - 5. 5. The check runs before inflation.
  - 6. 6. A refusal says the file looks damaged.
  - 7. 7. The ratio is imported by tests, not copied.
  - 8. 8. A test builds a header with ratio 2000 and asserts refusal.
- **Data:** none.
- **API and events:** none.
- **UI:** a damaged file message.
- **Repo placement:** `packages/core/src/archive-limits.ts:149`.
- **Dependencies:** REL-2625.
- **Acceptance:**
  - [ ] Ratio over 1032 is refused.
  - [ ] Tests import the constant.
- **Test plan:** a ratio test; an import test; a message test.
- **Sources:** `packages/core/src/archive-limits.ts:149`.
- **Baseline:** `[x]` the constant exists, the check path `[unverified]`.
- **Arabic and RTL:** The message is bilingual.

### REL-2628 Error codes and what the learner sees

- **Parent / sub-features:** REL-2625.
- **What it does:** Each of five error codes has one plain message.
- **Rules and edge cases:**
  - 1. 1. not-zip: the file is not a zip archive.
  - 2. 2. limit: the file is bigger than the app accepts.
  - 3. 3. unsupported: the file uses a feature the reader does not support, such as an unsupported compression method.
  - 4. 4. corrupt: the file is damaged.
  - 5. 5. duplicate: the archive holds two entries with one name.
  - 6. 6. The message never includes entry names from the archive.
  - 7. 7. A refused import changes nothing in the library.
  - 8. 8. A test triggers each code and asserts the message and an unchanged library.
- **Data:** none.
- **API and events:** none.
- **UI:** five messages.
- **Repo placement:** `packages/core/src/archive-limits.ts:93`.
- **Dependencies:** REL-2625.
- **Acceptance:**
  - [ ] Five codes have messages.
  - [ ] The library is unchanged.
- **Test plan:** a five-code test; a no-names test; an unchanged-library test.
- **Sources:** `packages/core/src/archive-limits.ts:93`.
- **Baseline:** `[x]` the codes exist, messages are `[ ]`.
- **Arabic and RTL:** Five bilingual messages are required.

### REL-2629 Names inside an archive

- **Parent / sub-features:** REL-2625.
- **What it does:** Entry names are normalised and cannot escape.
- **Rules and edge cases:**
  - 1. 1. Backslashes become forward slashes and leading slashes are removed.
  - 2. 2. A name with parent directory parts is refused, `proposal`, since only the two shown normalisations were read.
  - 3. 3. Names are never used as file paths on disk.
  - 4. 4. Duplicate names after normalisation give code duplicate.
  - 5. 5. Directories are listed and never read as files.
  - 6. 6. The names list keeps central directory order.
  - 7. 7. A name is data and never run.
  - 8. 8. A test uses a name with parent parts and a duplicate pair and asserts both refused.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/archive-limits.ts:145`.
- **Dependencies:** REL-2625.
- **Acceptance:**
  - [ ] Duplicates are refused.
  - [ ] Paths do not escape.
- **Test plan:** a parent-parts test; a duplicate test; a directory test.
- **Sources:** `packages/core/src/archive-limits.ts:145`.
- **Baseline:** `[~]` normalisation exists, escape refusal `[unverified]`.
- **Arabic and RTL:** Names with Arabic text are kept as UTF-8, `[unverified]` flag handling.

### REL-2630 Import tests with hostile files

- **Parent / sub-features:** REL-2625.
- **What it does:** A set of fixture files proves the reader is safe.
- **Rules and edge cases:**
  - 1. 1. Fixtures are generated by test code, not stored as large binaries.
  - 2. 2. Each fixture is under 1 MB on disk.
  - 3. 3. The set covers the eight hostile shapes: oversize input, many entries, huge entry, big total, small lie, large lie, overlap, duplicate.
  - 4. 4. Each test checks time under 2 seconds.
  - 5. 5. Each test checks memory stays under a stated bound by the observe probe, which gets cumulative inflated bytes.
  - 6. 6. The probe never sees more than the cap plus one push chunk output.
  - 7. 7. Tests run in the normal suite.
  - 8. 8. A test lists the eight shapes and asserts each has a fixture.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/archive-limits.test.ts` `[unverified]`.
- **Dependencies:** REL-2625.
- **Acceptance:**
  - [ ] Eight shapes are covered.
  - [ ] The repo stays small.
- **Test plan:** an eight-shape test; a time test; a probe test.
- **Sources:** `packages/core/src/archive-limits.ts:151`.
- **Baseline:** `[~]` the observe probe exists, tests not opened.
- **Arabic and RTL:** Not applicable.
