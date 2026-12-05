# 17.32 Chat and email imports

**Status:** reachable - `packages/core/src/streaks.ts` exists and the import graph reaches it; `packages/core/tests/streaks-zone.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover chat exports, privacy, message picking, links, email files, voice imports and dates. Core capture is 17.1 to 17.16.

### CHT-001 Import a chat export as notes

- **Parent / sub-features:** CHT-000 message imports. Children CHT-002 to CHT-008.
- **What it does:** A chat export file (text) imports as dated notes, with names and times, nothing uploaded elsewhere.
- **Rules and edge cases:**
  1. Parser handles plain text exports with date, name and text lines.
  2. Preview shows counts, date range and participants.
  3. A participant can be excluded before import.
  4. Media files are ignored unless included in the zip and chosen.
  5. Import runs on device.
  6. Parse failures list line numbers.
- **Data:** import job.
- **API and events:** event `capture.chat_imported`.
- **UI:** an import wizard.
- **Repo placement:** `packages/core/src/capture/chat-import.ts` (new), tests `packages/core/tests/chat-import.test.ts` (new)
- **Dependencies:** FDV-007, CLN-003
- **Acceptance:**
  - [ ] Preview first.
  - [ ] Exclude participants.
  - [ ] On device.
  - [ ] Failures listed.
- **Test plan:** fixture exports.
- **Sources:** export formats vary per app and version (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Arabic names and mixed text lines keep direction.

### CHT-002 Privacy rules for imported chats

- **Parent / sub-features:** CHT-001.
- **What it does:** Imported chats are marked as containing other people's messages and default to local only.
- **Rules and edge cases:**
  1. Default local only.
  2. A notice states others' messages are included.
  3. Share needs a second confirm.
  4. Participants list is shown.
  5. Delete is easy and complete.
  6. No analysis beyond search.
- **Data:** flag.
- **API and events:** none.
- **UI:** a notice.
- **Repo placement:** `packages/core/src/capture/chat-privacy.ts` (new), tests `packages/core/tests/chat-privacy.test.ts` (new)
- **Dependencies:** CLN-002
- **Acceptance:**
  - [ ] Local only default.
  - [ ] Notice.
  - [ ] Second confirm to share.
  - [ ] Complete delete.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CHT-003 Pick messages to keep

- **Parent / sub-features:** CHT-001.
- **What it does:** The user selects messages to keep rather than importing everything.
- **Rules and edge cases:**
  1. Select by range or by search.
  2. Selected count shown.
  3. Context lines optional.
  4. Unselected data is dropped, not stored.
  5. Undo before saving.
  6. Keyboard selection.
- **Data:** selection.
- **API and events:** none.
- **UI:** a message picker.
- **Repo placement:** `packages/core/src/capture/chat-select.ts` (new), tests `packages/core/tests/chat-select.test.ts` (new)
- **Dependencies:** CHT-001
- **Acceptance:**
  - [ ] Range and search.
  - [ ] Count.
  - [ ] Dropped not stored.
  - [ ] Keyboard.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CHT-004 Links and files from chats

- **Parent / sub-features:** CHT-001.
- **What it does:** Links found in a chat can be pulled into captures with the date they were shared.
- **Rules and edge cases:**
  1. Links listed with sender and date.
  2. Pick which to save.
  3. Duplicates follow BKL-005.
  4. No link is fetched on import.
  5. Titles come later by user action.
  6. Dead links are not checked.
- **Data:** link rows.
- **API and events:** none.
- **UI:** a link list.
- **Repo placement:** `packages/core/src/capture/chat-links.ts` (new), tests `packages/core/tests/chat-links.test.ts` (new)
- **Dependencies:** BKL-005
- **Acceptance:**
  - [ ] Listed.
  - [ ] Pick.
  - [ ] No fetch.
  - [ ] Dedupe.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CHT-005 Email thread import

- **Parent / sub-features:** CHT-001.
- **What it does:** A saved email file (eml) imports as a note with headers and attachments listed.
- **Rules and edge cases:**
  1. Parses headers, plain text body and attachments.
  2. HTML bodies are reduced to text.
  3. Remote content is never loaded.
  4. Attachments follow file rules.
  5. Sender and date kept as text.
  6. Preview first.
- **Data:** import job.
- **API and events:** event `capture.eml_imported`.
- **UI:** a preview.
- **Repo placement:** `packages/core/src/capture/eml-import.ts` (new), tests `packages/core/tests/eml-import.test.ts` (new)
- **Dependencies:** EML-001, CAP-005
- **Acceptance:**
  - [ ] Headers.
  - [ ] Text body.
  - [ ] No remote content.
  - [ ] Preview.
- **Test plan:** fixture.
- **Sources:** `packages/core/src` email capture code (EML-*) not re-read (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CHT-006 Voice message imports

- **Parent / sub-features:** CHT-001.
- **What it does:** Audio files from chats import as voice notes with optional transcript on device.
- **Rules and edge cases:**
  1. Accepted formats listed.
  2. Duration shown.
  3. Transcript optional.
  4. Large files follow limits.
  5. Delete removes the file.
  6. Source chat name kept as text.
- **Data:** attachments.
- **API and events:** none.
- **UI:** an audio item.
- **Repo placement:** `packages/core/src/capture/voice-import.ts` (new), tests `packages/core/tests/voice-import.test.ts` (new)
- **Dependencies:** VOX-001
- **Acceptance:**
  - [ ] Formats listed.
  - [ ] Optional transcript.
  - [ ] Limits.
  - [ ] Source kept.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CHT-007 Date and timezone handling in imports

- **Parent / sub-features:** CHT-001.
- **What it does:** Reading dates and times out of exported chats. No chat import exists yet, and the platform's own parser gives different instants for the same text in different zones and for date only versus date and time text, so an import must not call it on raw export text.
- **Rules and edge cases:**
  1. Observed (Cairo): `03/04/2026` is read as month first (March 4, `2026-03-03T22:00:00Z`); `13/04/2026` is Invalid Date; `04/13/2026` is April 13; the parser never reads day first, so every day first export with a day of 12 or less is silently wrong and one with a day over 12 is lost.
  2. Observed: date only text in ISO form is read as UTC midnight (`2026-04-03` gives `2026-04-03T00:00:00Z` in all three zones) while the same text with a time (`2026-04-03 14:05`) is read in the machine's zone (Cairo `12:05Z`, UTC `14:05Z`, New York `18:05Z`); an import of the same file on two devices therefore stores different instants.
  3. Observed: `2026-02-30` is accepted and becomes `2026-03-02` (the parser rolls over an impossible day); `03.04.2026 14:05` (dotted, day first in much of Europe) is read as March 4; a bracketed export line `[3/4/26, 14:05:09]` is Invalid; Arabic Indic digits (`٠٣/٠٤/٢٠٢٦`) are Invalid.
  4. Observed: `3/4/26, 2:05 PM` is read as March 4 at 14:05 local (month first, 12 hour clock with the PM mark handled), but the 24 hour form with seconds in brackets is not.
  5. Verified (core): the day bucket of an instant is its UTC date unless the caller passes the offset in minutes (`localDayKey`), so an imported message at 23:30 local in Cairo lands on the next UTC day; the import must store the instant and let the day be computed with the learner's offset at read time.
  6. Rule: the import never uses the platform parser on export text; a small parser for the formats named below returns `{ instant, ok }`, and the order of day, month and year comes from an explicit choice.
  7. Rule: the learner is asked for the order when it cannot be known: the preview scans the first 200 dates; if any first number is over 12 the order is day first, if any second number is over 12 it is month first, if both occur the file is flagged as inconsistent, and if neither occurs (all numbers 12 or less) the learner chooses between 'day first' and 'month first' and sees the same 3 sample lines read both ways.
  8. Rule: formats recognised (proposal): `D/M/YY`, `D/M/YYYY`, `DD.MM.YYYY`, `YYYY-MM-DD`, with a time `H:mm`, `H:mm:ss` or 12 hour with `AM` or `PM`, optional brackets and a comma or a space between; two digit years are read as 2000 to 2099 and the preview says so; Arabic Indic and Persian digits are folded to Western digits first.
  9. Rule: the zone is a choice with the device zone as the default and a list of zones; an export with an explicit offset or `Z` keeps it; the local time is turned into an instant with the zone's rules for that date, and a local time that does not exist (the hour skipped when the clocks go forward) or exists twice (when they go back) is listed as a warning with the rule used (the earlier instant for a repeated hour, the next valid time for a skipped hour); Egypt's change dates are taken from the zone data, never from a fixed date list.
  10. Rule: an impossible date (`2026-02-30`, month 13, hour 25) is not rolled over: the line is listed as invalid with its line number, kept as text with no time, and the count appears in the preview; the learner can import the rest.
  11. Rule: the stored value is a UTC instant in ISO form with milliseconds, plus the original text of the date (`rawDate`) so a wrong choice can be fixed by re-reading without the file.
  12. Rule: the preview shows the first 5 lines as the learner will see them stored (local date and time and the UTC instant), the counts of ok, ambiguous and invalid lines, and does not allow the import until the order is chosen when it is ambiguous.
- **Data:** Proposed fields on the imported message row (migration 091 placeholder): `occurred_at` (UTC ISO text), `raw_date` (text), `date_order` (`dmy`, `mdy`, `ymd`), `zone` (IANA name).
- **API and events:** Proposed `parseImportDates(lines, { order, zone })` returning `{ rows, invalid, ambiguous }` (pure, in core) and a preview function for the first 200 dates.
- **UI:** A format step before the import with a day first or month first picker, a zone picker, a preview of 5 lines and a list of invalid lines with numbers.
- **Repo placement:** `packages/core/src/capture/import-dates.ts` (new), tests `packages/core/tests/import-dates.test.ts` (new)
- **Dependencies:** TZN-001
- **Acceptance:**
  - [ ] A file whose dates include `13/04/2026` is read day first without asking.
  - [ ] A file with only dates up to the 12th asks, and shows `03/04/2026` as March 4 and as April 3.
  - [ ] `2026-02-30` is listed as invalid and is not stored as March 2.
  - [ ] The same file imported with the Cairo zone and the New York zone gives instants 6 hours apart for `2026-04-03 14:05` (observed: 12:05Z and 18:05Z).
  - [ ] An hour that does not exist in the chosen zone is listed with the rule used.
  - [ ] Arabic Indic digits give the same instant as Western digits.
- **Test plan:** Tests (core, new; fixed zones given to the parser, not the machine's): `platform_parser_reads_month_first_today` (documents, `03/04/2026`), `platform_parser_rejects_13_04_today` (documents), `platform_date_only_is_utc_but_datetime_local_today` (documents), `platform_rolls_over_feb_30_today` (documents), `order_detected_day_first_from_13`, `order_detected_month_first_from_second_number_over_12`, `order_inconsistent_file_flagged`, `order_ambiguous_asks_and_shows_two_readings`, `iso_date_with_zone_cairo_and_new_york_differ`, `explicit_offset_kept`, `bracketed_line_with_seconds_parsed`, `twelve_hour_pm_parsed`, `two_digit_year_2026`, `impossible_date_listed_not_rolled`, `skipped_hour_rule`, `repeated_hour_rule`, `arabic_indic_digits_folded`, `stored_instant_utc_with_raw_text`, `preview_blocks_import_until_order_chosen`.
- **Sources:** Observed by running a probe script; the runtime date parser, probed with a script under three time zones (Africa/Cairo, UTC and America/New_York; Node 22; the engine used by the app was not checked, so the results are for this engine only), and `packages/core/src/streaks.ts` (`localDayKey` and `dayKey`: a UTC day unless the caller passes the offset in minutes); no chat import code exists in the repo files read (`packages/core/src` has no chat or email import module), so every rule below is a proposal built on those observed behaviors.
- **Baseline:** `[ ]` no import date reading exists; the platform parser's behavior was observed and is unsuitable for export text; the format parser, the order detection, the zone rules, the invalid list and the preview are `[ ]`; no chat import was found in the repo.
- **Arabic and RTL:** Arabic Indic and Persian digits are folded before parsing; right to left exports can put the time before the date in the visible line, so the parser reads fields by pattern and not by position in the line.

### CHT-008 Import evidence table

- **Parent / sub-features:** CHT-001.
- **What it does:** A table of import formats with state and fixtures.
- **Rules and edge cases:**
  1. States verified, partial, open.
  2. Fixtures named.
  3. Updated per batch.
  4. Steps for open.
  5. No state without evidence.
  6. In the folder index.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/capture/import-evidence.ts` (new), tests `packages/core/tests/import-evidence.test.ts` (new)
- **Dependencies:** CHT-001
- **Acceptance:**
  - [ ] Table.
  - [ ] Fixtures.
  - [ ] Updated.
  - [ ] Steps.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
