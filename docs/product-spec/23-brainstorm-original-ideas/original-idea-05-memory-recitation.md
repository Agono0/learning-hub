> ORIGINAL IDEAS (proposals, separate count). Replacement copy, no duplicate credit. A study aid, not religious or pronunciation certification.

# Original idea lane, chunk 5: memorization and recitation workflows

- Lane: original ideas (brainstorming), separate from sourced product research.
- Status: reviewable proposals only. Not sourced product behavior, not a verified implementation, not authority to build.
- Every entry is labeled **original idea**.
- Quranic and recitation claims are cited with a full URL or marked UNCERTAIN. Nothing here is a religious ruling; the app should present recitation features as study aids.
- Open questions kept open, not solved: who certifies religious content, how children's voices are protected, and whether a page layout can be licensed for use.
- Raw file length is reported with `wc -l` at delivery and is not a feature count.

---

## OI-H1 (original idea) Page-anchored memory cues without shipping page images

**Problem.** People who memorize a printed mushaf remember where a verse sits on the page: top third, after the second line break, near the margin note. Digital review usually shows a single verse in isolation, which removes the spatial cue that the memorizer actually uses, and then the learner cannot find the verse in the physical copy they carry to the mosque.

**Proposed behavior.**

- The app stores each verse's position in a declared page layout: page number, line number, and position within the line, for a named layout edition.
- A review card can use the position as a cue: a faint page outline with the target region highlighted, or the neighboring verse's first words, or the line above. The learner then recalls the verse.
- A "find it on the page" exercise asks the learner to place a verse on the page outline, which trains the spatial map directly.
- Page images are not bundled by default. The layout coordinates are the data, and the app renders its own outline, which avoids shipping a scanned mushaf and its licensing questions.
- If a user supplies their own scanned pages, the app can overlay the coordinates, but the images stay local.

**Data.**

- `layout_edition(id, name, page_count, line_count, source, license_note)`.
- `verse_position(verse_id, edition_id, page, line, order_in_line)`.
- `spatial_cue(card_id, cue_type, params_json)`.

**UI.**

- A page outline with the target band highlighted, and a toggle to hide the cue after the first attempt.
- A "where is this verse" grid exercise per page.

**API.**

- `GET /layouts/{edition}/verses/{id}/position` and `GET /layouts/{edition}/pages/{n}` returning ordered verse spans.
- `POST /exercises/spatial/grade` with the learner's placement.

**Risks and unresolved choices.**

- Layout editions differ. The mushaf in general use today is commonly described as the 1924 Cairo edition in the Hafs reading (https://en.wikipedia.org/wiki/Qira%27at), but page breaks differ between printed editions. A position stored against one edition is wrong in another, so the edition must be explicit on every card.
- Coordinates must come from a licensed or public-domain source, and that is a data-sourcing problem this file does not solve (OPEN). Whether a page layout can be licensed at all, and on what terms, is unresolved.
- Some learners memorize from a mobile app, not a printed page, so the spatial cue may be meaningless to them. The cue should be optional and off by default.
- Storing a whole page's verse spans is easy; rendering a usable outline at phone size is a design problem, not a data one.

**Grounding.**

- The Hafs reading and the Cairo edition as the common baseline: https://en.wikipedia.org/wiki/Qira%27at

---

## OI-H2 (original idea) Similar-verse discrimination drills from a similarity index

**Problem.** The hardest failures in memorization are not forgotten verses but confusable ones: verses that share a phrase or a rhyme and differ in one word or one ending. A learner who reviews verses one at a time passes every card and still mixes them up in recitation. Reviewing them apart actively hides the problem.

**Proposed behavior.**

- The app builds a similarity index over the text: shared n-grams, shared openings, shared endings, and same rhyme. Pairs above a threshold become "confusable pairs".
- A drill shows one member of a pair and asks either for the continuation, or for "which surah is this from", or for the differing word. The pair is reviewed together, so the discrimination is practiced, not the isolated verse.
- The learner can mark a pair as "I mix these", which raises its review weight independently of the individual verses' schedules.
- The index is computed locally from the text the app already has, so no external service is needed.

**Data.**

- `similarity_pair(verse_a, verse_b, score, shared_features[], source: 'computed'|'authored')`.
- `confusion_flag(learner_id, pair_id, count, last_seen)`.
- `discrimination_attempt(pair_id, asked_for, answered, correct)`.

**UI.**

- A side-by-side diff view with the differing words highlighted, and a "next word" drill that hides the rest.
- A per-learner list of confusable pairs, sortable by how often they are mixed.

**API.**

- `GET /quran/similar?verse_id=&threshold=` returning ranked pairs with the shared features.
- `POST /drills/discrimination/grade`.

**Risks and unresolved choices.**

- Text normalization matters here. If the index compares raw strings, diacritic and orthographic variants will distort similarity; if it compares a skeleton, it may merge genuinely different words. The normalization policy must be explicit and separate from grading policy.
- Threshold tuning is empirical. Too low floods the learner with pairs; too high misses the ones that matter. Open: start with authored pairs from a teacher, then add computed ones.
- The set of canonical similar verses (mutashabihat) is a known topic in Quranic study, and a teacher's list is more trustworthy than a computed one. This file does not claim the computation replaces that knowledge (UNCERTAIN).
- Copyright and source licensing for the text itself must be checked before shipping any index.

**Grounding.**

- The Quran is divided into 30 parts of varying length, with further half-part divisions, which gives a natural granularity for grouping drills: https://en.wikipedia.org/wiki/Juz%27

---

## OI-H3 (original idea) Listen, recite, compare, with an explicit no-tajweed-scoring boundary

**Problem.** Recitation practice needs a listener. Most learners do not have one daily. Audio recording plus comparison is the obvious substitute, but the tempting version, automatic tajweed scoring, is a claim the app cannot honestly make without a validated model, and a wrong correction on recitation is worse than no correction.

**Proposed behavior.**

- The app plays a reference recitation, the learner records, and the app aligns the recording to the expected text at word level and shows a diff: missed words, repeated words, wrong order, long pauses.
- The app grades text accuracy and completeness only. It explicitly does not grade tajweed, makharij, or elongation, and says so in the results view.
- A declared reading is part of the deck: the app compares against the text of the declared riwaya, so a legitimate variant is never marked as a mistake.
- The recording and the alignment are saved with the attempt, so a teacher can review later and give the part the app cannot.
- A "teacher handoff" export produces the recording plus the diff for a human to comment on.

**Data.**

- `recitation_deck(deck_id, riwaya, text_source, reference_audio_refs[])`.
- `recitation_attempt(attempt_id, audio_ref, alignment[], text_accuracy, completeness, notes)`.
- `teacher_review(attempt_id, reviewer, comments[], created_at)`.

**UI.**

- Waveform with word markers, a colored diff strip, and a clear "text only" label on the score.
- A record button that shows input level, and a retry that keeps the previous attempt for comparison.

**API.**

- `POST /recitation/align` with audio plus expected text returns word-level alignment and timing.
- `POST /recitation/attempts` and `GET /recitation/attempts/{id}/handoff`.

**Risks and unresolved choices.**

- Alignment quality on non-native pronunciation and on children's voices is unknown here (UNCERTAIN). A poor alignment produces false "missed word" flags, which is exactly the kind of error that erodes trust.
- Multiple valid readings exist. There are ten recognized schools of recitation, differing in vowels, consonants, stops and sometimes whole words (https://en.wikipedia.org/wiki/Qira%27at). Comparing against the wrong text will mark correct recitation wrong.
- Recording storage and privacy: voice is personal data. Retention, deletion, and who can hear a recording need explicit settings. Children's voices need a stricter rule than adults', and this file does not define it (OPEN).
- Any future tajweed scoring must be validated against human teachers before it is shown as a score. Until then it should not exist in the UI. Who has the standing to certify religious content, and whether a certification feature should exist at all, is OPEN.

**Grounding.**

- Ten recognized readings and the distinction between qira'at and tajwid: https://en.wikipedia.org/wiki/Qira%27at
- The 30-part division and its half-parts, useful as review granularity: https://en.wikipedia.org/wiki/Juz%27

---

## OI-H4 (original idea) Two queues: new memorization and retention, with fragility by position

**Problem.** Memorization apps often treat a memorized verse like a vocabulary card: one item, one interval. That fails for long texts. A learner can hold the first lines of a page and lose the middle, or hold a whole page at home and lose it under stress. The scheduler needs to know where in the passage the weakness is, not just whether the passage was recalled once.

**Proposed behavior.**

- Two queues per learner: new memorization (short, daily, capped) and retention (long, spread). A verse moves from new to retention only after a clean recall on two separate days.
- Each recall records the position of the first error and the position of any repeated stumble. Fragility is computed per region (start, middle, end) and per boundary (the join between two memorized passages), which are the places people actually break.
- Review items can be regions, not whole passages: "the middle third of this page" is a legitimate review unit.
- A "boundary drill" reviews the last line of one passage and the first line of the next together, because the join is where recall fails.
- Load caps are hard: if the new queue is behind, the app reduces new items rather than pushing retention reviews past their due date.

**Data.**

- `passage(id, text_range, page, juz, hizb)`.
- `memorization_state(learner_id, passage_id, queue, clean_days, first_error_positions[], fragility_by_region)`.
- `boundary_pair(passage_a, passage_b, drill_state)`.

**UI.**

- A page heat map showing fragile regions, and a queue view with today's new items and due retention separately.
- A boundary drill card that shows the last words of one passage and asks for the next.

**API.**

- `GET /memorization/queues` and `GET /memorization/fragility?passage=`.
- `POST /memorization/recall` with error positions.

**Risks and unresolved choices.**

- Fragility by position needs enough attempts per passage to be meaningful. With few attempts it will overfit to one bad day. Unresolved: start with a simple positional error count and only model it after N attempts.
- Passage boundaries are a text-structure question: verse, line, page, hizb. The app needs a primary unit and a way to compose units, or the data will fragment.
- Hard caps can starve a learner who falls behind for a week. Open: a recovery mode that pauses new items entirely and states the date retention returns to normal.
- This design says nothing about how much memorization is healthy per day. That is a teacher's or learner's call.

**Grounding.**

- Thirty parts of varying length with half-part divisions, as the natural unit hierarchy: https://en.wikipedia.org/wiki/Juz%27

---

## OI-H5 (original idea) Hands-free audio review with deferred grading

**Problem.** Much review time happens away from a screen: walking, commuting, cooking. A phone-first app loses that time. Audio review exists in some products as passive listening, but passive listening is not retrieval, and retrieval is what makes review work.

**Proposed behavior.**

- A hands-free session plays a prompt (a word, a definition, a verse opening), waits a learner-set number of seconds, then plays the answer. The learner says their answer aloud before the answer plays.
- The session records short audio clips per item. Grading is deferred: the learner reviews the clips later in a batch, marking each as right, close, or wrong, or letting the app align them against the expected text.
- Items are chosen by the normal scheduler, so the audio session is a real review, not a separate mode with its own history.
- Controls work without looking: play, repeat, skip, mark, all mapped to large tap zones and to headset buttons where the platform allows.

**Data.**

- `audio_session(session_id, learner_id, started_at, item_ids[], settings)`.
- `audio_response(session_id, card_id, clip_ref, duration, self_grade, alignment_result)`.
- `session_settings(wait_seconds, answer_after_wait, repeat_count)`.

**UI.**

- A minimal player with three large controls and a spoken item number, plus a later batch review screen with a queue of clips.
- A "resume where you stopped" state, since sessions get interrupted.

**API.**

- `GET /review/audio-session?limit=` returning items in scheduler order with prompts and answers.
- `POST /review/audio-session/{id}/responses` with clips and self-grades.

**Risks and unresolved choices.**

- Self-grading is noisy, and learners are generous with themselves. Unresolved: combine self-grade with alignment, and weight self-graded items lower in the model.
- Audio prompts for Arabic vocabulary need pronunciation, and text-to-speech quality for Arabic varies. A bad voice teaches a bad pronunciation.
- Recording in public is awkward. A "listen and think, no recording" mode is needed, but then there is no evidence of retrieval at all.
- Battery and background audio behavior differ across platforms, which is a Tauri and OS integration problem, not a design one.

**Grounding.**

- Marks and letters are separate code points, so an alignment against expected text must normalize deliberately: https://www.unicode.org/reports/tr15/
