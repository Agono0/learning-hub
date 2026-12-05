# 18.74 YouTube and entity ingest

**Status:** reachable - `apps/web/src/server/handlers/reading/ingest/route.ts` exists and the import graph reaches it; `apps/web/tests/reading-route-shims.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the HTML entity decoder and the YouTube address, track and transcript functions in `ingest.ts`. Outputs were observed by running copies of the functions, not the repo test runner. Observed defects: one oversize numeric entity throws, double encoded captions keep their entities, any 11 letter word is taken as a video id, and a non English caption track is used with no notice. All four are fixed in `feat/L7i`: the code point is range-checked, caption text is decoded twice at most, a bare id needs a digit or a symbol, and the chosen track's language and kind are returned so the item can say what it imported.

### YTV-001 HTML entity decoding: double encoding and a crash

- **Parent / sub-features:** YTV-000 video and entity ingest. Children YTV-002, YTV-003.
- **What it does:** How `decodeHtmlEntities` behaves on real inputs. It is used for page titles, EPUB attributes and caption text.
- **Rules and edge cases:**
  1. Verified by reading: one pass replaces `&name;`, `&#123;` and `&#x7B;` forms; a named entity is looked up in a table of 14 names (amp, lt, gt, quot, apos, nbsp, mdash, ndash, hellip, lsquo, rsquo, ldquo, rdquo, copy), case insensitive; any other name is left as it is.
  2. Observed: `&amp;lt;` gives `&lt;` (one level only, so double encoded text keeps its entity); `&amp;#39;` gives `&#39;`; `&eacute;caf&eacute;` is unchanged (no accented letters, no `&euro;`, `&times;`, `&laquo;` and so on); `&AMP;` gives `&`; `&#x41;&#66;` gives `AB`; `&#0;x` is unchanged; `&nbsp;a` gives a plain space then `a` (the non breaking space is turned into an ordinary one).
  3. Observed defect: `&#x110000;` and `&#99999999999;` make the function throw a RangeError, because `String.fromCodePoint` rejects values above 0x10FFFF and the code only checks that the number is finite and above 0; one such entity in a page or caption makes the whole extraction fail (the route's handling of the thrown error was not traced, unverified).
  4. Observed: `&#xD800;` (a lone surrogate) is returned as an invalid character that later breaks encoding to UTF-8 (a lone surrogate becomes the replacement character on write, general knowledge, unverified here).
  5. Rule: the code point must be 1 to 0x10FFFF and not in the surrogate range 0xD800 to 0xDFFF and not a control code other than tab, line feed and carriage return; otherwise the entity is left as text (never throws).
  6. Rule: the named table grows to at least the 100 most common HTML named entities (a proposal; the exact list is to be taken from the HTML standard table, not from memory) and keeps unknown names as text.
  7. Rule: a caption payload is decoded twice when the first pass leaves `&#` or `&amp;` followed by a name or number (a bounded second pass, never a third), because caption services often double encode quotes; page text decodes once.
  8. Rule: the output of decoding is data only; it is never inserted as HTML anywhere (the reader renders Markdown without raw HTML, verified in `Markdown.tsx`).
- **Data:** No stored data; a pure function.
- **API and events:** `decodeHtmlEntities(input)` (exists, to be hardened).
- **UI:** Titles and transcript text shown in the reader and inbox.
- **Repo placement:** packages/core/src/ingest.ts (exists)
- **Dependencies:** YTV-002, YTV-003
- **Acceptance:**
  - [ ] `&#x110000;` and `&#99999999999;` do not throw and stay as text.
  - [ ] `&#xD800;` stays as text.
  - [ ] `&eacute;` becomes the accented letter after the table grows.
  - [ ] A caption with `&amp;#39;` shows an apostrophe, not `&#39;`.
  - [ ] A third level of encoding is not decoded.
  - [ ] `&nbsp;` keeps its current result (an ordinary space).
- **Test plan:** Tests (core, `ingest.test.ts`, `describe('YTV-001 HTML entity decoding')`): `entity_amp_lt_gt_quot`, `entity_numeric_decimal_hex`, `entity_numeric_arabic_code_point`, `entity_double_encoded_one_level_today`, `entity_overflow_no_longer_throws`, `entity_surrogate_stays_text`, `entity_zero_stays`, `entity_control_code_stays`, `entity_unknown_name_stays`, `entity_named_case_insensitive`, `entity_eacute_decoded`, `caption_double_encoded_decoded_twice`, `no_third_pass`, `nbsp_becomes_space`. `entity_overflow_throws_today` is retired, not deleted: it recorded a RangeError that the code point check now makes impossible, and `entity_overflow_no_longer_throws` carries that history in its body.
- **Sources:** `packages/core/src/ingest.ts` (lines 40 to 80 and 345 to 510), `apps/web/src/server/handlers/reading/ingest/route.ts` (lines 1 to 30 and 73 to 230) and `packages/core/tests/ingest.test.ts` (lines 87 to 115); the quoted outputs were produced by running a copy of those functions here (Node 22, type stripping, not the repo test runner), so they are observed results on the stated inputs.
- **Baseline:** `[x]` decoding of common and numeric entities, overflow safety, surrogates and control codes, a table of the common named entities, and the bounded caption second pass. `[ ]` the Arabic and RTL row below is covered by one test only; the full named table is still a curated subset, not the whole HTML standard table.
- **Arabic and RTL:** Arabic text arrives as raw characters or numeric entities and decodes correctly through the numeric path; `entity_numeric_arabic_code_point` decodes five Arabic code points written as decimal entities.

### YTV-002 YouTube address and id parsing

- **Parent / sub-features:** YTV-001, YTV-003.
- **What it does:** What counts as a valid video address, with observed results for real shapes.
- **Rules and edge cases:**
  1. Observed accepted forms: a bare 11 character id (`dQw4w9WgXcQ`); `https://youtu.be/<id>?t=5`; `https://www.youtube.com/watch?v=<id>&list=x`; `https://m.youtube.com/shorts/<id>`; `https://www.youtube.com/live/<id>?feature=share`; `https://music.youtube.com/watch?v=<id>`; an `embed` path is also accepted (by reading); the id must match 11 letters, digits, underscore or dash.
  2. Observed rejections: `https://youtube.com/watch?v=short` gives null; an address without a scheme (`youtube.com/watch?v=<id>`) gives null, since it is not a URL and not an 11 character string.
  3. Observed quirk: any 11 character word is accepted as an id, for example `programming`; so a pasted word of exactly 11 letters passes the check and then fails later at the watch page, with a confusing error instead of 'enter a valid address'.
  4. Observed quirk: the host test is `endsWith('youtube.com')`, so `https://notyoutube.com/watch?v=<id>` also gives the id; this is harmless here because the route builds its own canonical address `https://www.youtube.com/watch?v=<id>` from the id alone (verified at route lines 153 to 161), so the pasted host is never fetched.
  5. Verified: the existing test checks the watch address with extra parameters, the short link, and that a non YouTube address gives null.
  6. Rule: a bare id is accepted only when the whole input has no spaces and contains at least one digit, uppercase letter, underscore or dash (proposal), so ordinary 11 letter words are not taken as ids.
  7. Rule: the host must equal `youtube.com`, `www.youtube.com`, `m.youtube.com`, `music.youtube.com`, `youtube-nocookie.com` or `www.youtube-nocookie.com` or be `youtu.be`; `notyoutube.com` is refused.
  8. Rule: an address without a scheme is retried once with `https://` added.
  9. Rule: a playlist address with no `v` gives a specific message 'This is a playlist, open a single video'; a channel or user address gives 'This is a channel page'.
  10. Rule: the timestamp parameter (`t=5` or `start=5`) is read and stored as a start offset in seconds so the reader can open at that point (proposal).
- **Data:** Proposed `start_seconds` on the source row (migration 088 placeholder).
- **API and events:** `extractYoutubeVideoId(urlOrId)` (exists); route `mode: 'youtube'`.
- **UI:** Import sheet field with an error line naming the problem.
- **Repo placement:** packages/core/src/ingest.ts (exists)
- **Dependencies:** YTV-001, YTV-003
- **Acceptance:**
  - [ ] `programming` is refused with the address message.
  - [ ] `notyoutube.com` is refused.
  - [ ] `youtube.com/watch?v=dQw4w9WgXcQ` without a scheme is accepted.
  - [ ] A playlist address gets the playlist message.
  - [ ] `t=90` is stored as 90 seconds.
  - [ ] All today's accepted forms still work.
- **Test plan:** Tests (core, `ingest.test.ts`, `describe('YTV-002 YouTube address parsing')`; the older case still covers watch, short link and a foreign address): `id_bare_valid`, `id_word_programming_refused`, `id_all_lowercase_letters_refused`, `youtu_be_with_t`, `watch_with_list`, `shorts_m_host`, `live_with_feature`, `embed_path`, `music_host_ok`, `notyoutube_refused`, `no_scheme_retried`, `short_id_null`, `playlist_message`, `channel_message`, `t_90_start_seconds`. `id_word_programming_accepted_today` and `notyoutube_accepted_today` are retired: both recorded a behaviour the parser no longer has, and the replacement test body says what the old one documented.
- **Sources:** `packages/core/src/ingest.ts` (lines 40 to 80 and 345 to 510), `apps/web/src/server/handlers/reading/ingest/route.ts` (lines 1 to 30 and 73 to 230) and `packages/core/tests/ingest.test.ts` (lines 87 to 115); the quoted outputs were produced by running a copy of those functions here (Node 22, type stripping, not the repo test runner), so they are observed results on the stated inputs.
- **Baseline:** `[x]` the parser, the stricter bare id, the host list, the scheme retry, the named problems (`invalid`, `playlist`, `channel`) and the start offset. `[ ]` storing `start_seconds` on the source row waits on the migration; the three messages are not user-facing text until the import sheet reads the problem codes.
- **Arabic and RTL:** The three problems need Arabic strings in the import sheet, and they are not written yet: the core returns `invalid`, `playlist` and `channel` and the sheet has to render them. Addresses stay left to right.

### YTV-003 Caption track choice and transcript sections

- **Parent / sub-features:** YTV-001, YTV-002.
- **What it does:** How a watch page becomes a transcript, with observed outputs.
- **Rules and edge cases:**
  1. Verified route limits: the watch page is capped at 5 MiB and the caption file at 2 MiB, each with a 20 second timeout, through `boundedFetchText`; failures return fixed generic messages that do not echo the address; the caption address comes from the fetched page and gets no host allowlist (a repo comment says the hosts are undocumented), so protection against private addresses rests on `boundedFetchText` (not read here, unverified).
  2. Observed: the track choice prefers a manual English track, then an automatic English track (`kind` 'asr'), then the first track in the list whatever its language: with tracks es, en (asr) and en, the result is the manual en address; with no English track the first track is used, so a Spanish transcript is imported with no notice.
  3. Observed: the title has a trailing ' - YouTube' removed (`My Talk - YouTube` gives `My Talk`); a page with no caption markers gives a null address and the route answers that captions are unavailable and suggests pasting the transcript.
  4. Verified by reading: the track list is found by scanning for the `"captionTracks":[` marker and matching brackets for at most 50,000 characters, honoring strings and escapes; a list longer than that gives no captions.
  5. Observed: for a timed text file with cues at 0, 30, 61.5 and 125 seconds the sections are `## [00:00]` (cues at 0 and 30 joined), `## [01:01]` and `## [02:05]`; a new section starts when a cue is 60 seconds or more after the section's first cue; the heading shows the first cue's time as minutes and seconds with no hours, so a cue at 3725 seconds shows `[62:05]`.
  6. Observed: json3 payloads work the same way (cues at 0 and 500 ms with a newline only text are dropped; a cue at 59,999 ms joins the first section and one at 60,000 ms starts a new section); the `<p t="1000">` form gives `## [00:01]`; an empty or non XML payload gives an empty string.
  7. Observed defect: caption text keeps `&#39;` after one decode when the file is double encoded (see YTV-001), so a transcript shows `Hello &#39;world&#39;`.
  8. Rule: when the chosen track is not English, the item records the track language and the reader shows 'Transcript language: Spanish' (the user may pick another track in a later step).
  9. Rule: headings show hours when the time reaches 3600 seconds (`[1:02:05]`).
  10. Rule: automatic captions are flagged 'auto captions, may contain errors' in the item notes.
  11. Rule: a transcript is stored with the video title and the canonical address; no video or audio file is downloaded.
- **Data:** Proposed source fields `caption_language`, `caption_kind` (`manual` or `auto`).
- **API and events:** `extractYoutubeCaptionTrackFromHtml`, `parseYoutubeCaptionPayload` (exist); route `mode: 'youtube'` (exists).
- **UI:** Import sheet result line, a language and kind note, section headings that feed the survey step.
- **Repo placement:** packages/core/src/ingest.ts, apps/web/src/server/handlers/reading/ingest/route.ts (exist)
- **Dependencies:** YTV-001, YTV-002
- **Acceptance:**
  - [ ] With tracks es, en (asr), en the manual English one is used.
  - [ ] With only es the item says the language is Spanish.
  - [ ] A cue at 3725 seconds has the heading `[1:02:05]`.
  - [ ] Auto captions show the warning note.
  - [ ] A double encoded caption shows an apostrophe.
  - [ ] A page with no captions gives the paste message.
- **Test plan:** Tests (core, `ingest.test.ts`, `describe('YTV-003 caption track choice and transcript sections')`; the older case still covers the track list, XML and json3): `track_manual_en_preferred`, `track_asr_en_second`, `track_first_when_no_english_documented`, `track_language_returned`, `title_suffix_removed`, `no_marker_null`, `brackets_over_50000_null`, `sections_0_30_joined_61_5_new`, `section_boundary_59_999_vs_60_000`, `heading_over_an_hour_shows_hours`, `json3_newline_event_dropped`, `p_t_form_parsed`, `empty_payload_empty`, `double_encoded_apostrophe_decoded`. The route limits are already covered by `apps/web/tests/youtube-bounded.test.ts`, which existed before this entry and is unchanged.
- **Sources:** `packages/core/src/ingest.ts` (lines 40 to 80 and 345 to 510), `apps/web/src/server/handlers/reading/ingest/route.ts` (lines 1 to 30 and 73 to 230) and `packages/core/tests/ingest.test.ts` (lines 87 to 115); the quoted outputs were produced by running a copy of those functions here (Node 22, type stripping, not the repo test runner), so they are observed results on the stated inputs.
- **Baseline:** `[x]` the track choice, parser, route limits, hour headings, the track language and kind, the auto caption flag and the caption entity fix. `[ ]` storing `caption_language` and `caption_kind` on the source row waits on the migration, and the reader's language note and auto caption warning land with the reading UI head; the safety of the caption fetch still rests on `boundedFetchText`, which was not read here.
- **Arabic and RTL:** Arabic captions parse as plain text; the heading time stays in ASCII digits in storage; the reader shows the digit set the user chose. The `auto captions` and `Transcript language` notes need Arabic strings with the reading UI head.
