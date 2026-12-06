# 13.84 Sentence mining settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SMN-001, SMN-002, SMN-003, SMN-004, SMN-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SMN-001 Mining source registration

- **Parent / sub-features:** SET-001.
- **What it does:** the learner registers text sources (books, articles pasted or imported) that mining extracts sentences from.
- **Rules and edge cases:**
  1. Sources import as files or pasted text; size limits follow archive limits (verified).
  2. Each source lists its sentence count and language detection result with an override.
  3. Sources stay local unless the learner shares them (SHS rules).
  4. Deleting a source keeps cards already made from it, stated in the flow.
  5. Sources tag their language from the content list (LPK-002).
- **Data:** Source rows.
- **API and events:** Sentence-mining module.
- **UI:** Source list.
- **Repo placement:** Settings; mining.
- **Dependencies:** LPK-002, SET-001, SHS-001.
- **Acceptance:**
  - [ ] Language override works (unit test).
  - [ ] Delete keeps cards (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (sentence-mining, archive limits verified).
- **Baseline:** [~] mining exists; [ ] source management.
- **Arabic and RTL:** Arabic detection verified against fixtures.

### SMN-002 Candidate ranking settings

- **Parent / sub-features:** SMN-001.
- **What it does:** sentence candidates rank by learner-set criteria: length window, presence of target words, dictionary coverage.
- **Rules and edge cases:**
  1. The length window sets in words with Arabic tokenization (verified language module).
  2. Target-word lists come from decks, tags or the weakness radar (ARE-310).
  3. Ranking weights are fixed and shown; the learner tunes inputs, not weights.
  4. The candidate list explains each sentence's rank reasons inline.
  5. Ranking runs offline.
- **Data:** Criteria rows in settings store.
- **API and events:** Sentence-mining module.
- **UI:** Criteria settings; rank reasons.
- **Repo placement:** Settings; mining.
- **Dependencies:** ARE-310, DIC-001, LPK-002, SMN-001.
- **Acceptance:**
  - [ ] Rank reasons match criteria (unit test).
  - [ ] Offline ranking (manual check).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (sentence-mining verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic tokenization used throughout.

### SMN-003 Card creation from sentences

- **Parent / sub-features:** SMN-002.
- **What it does:** a mined sentence becomes a card with the target word cloze-deleted; the learner edits before saving.
- **Rules and edge cases:**
  1. The card previews with the cloze applied and the dictionary gloss (DIC block) if enabled.
  2. The created card links its source sentence and source (MMC-003 attribution pattern).
  3. Batch creation reviews one by one; no blind accept-all.
  4. Duplicate detection (DTA-003) runs before saving.
  5. Created cards enter the deck chosen at batch start, respecting DEK-001 limits.
- **Data:** Card rows with source links.
- **API and events:** Card routes; mining module.
- **UI:** Creation flow.
- **Repo placement:** Mining; cards.
- **Dependencies:** DEK-001, DIC-001, DTA-003, MMC-003, SMN-002.
- **Acceptance:**
  - [ ] Source link on card (unit test).
  - [ ] No accept-all path (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (sentence-mining verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Cloze renders correctly in Arabic.

### SMN-004 Mining session history

- **Parent / sub-features:** SMN-002.
- **What it does:** mining sessions keep a local history: source, sentences reviewed, cards created, so re-mining never re-shows rejected sentences.
- **Rules and edge cases:**
  1. Rejections persist per source; a reset per source exists with counts.
  2. History lists sessions with their stats.
  3. History stays local per ANL-001 and deletes with analytics (ANL-005).
  4. Reviewed-but-skipped sentences can resurface on demand with a filter.
  5. The history renders offline.
- **Data:** Session rows; rejection rows.
- **API and events:** Sentence-mining module.
- **UI:** History list.
- **Repo placement:** Mining; settings.
- **Dependencies:** ANL-001, ANL-005, SMN-002.
- **Acceptance:**
  - [ ] Rejected sentences absent on re-mine (unit test).
  - [ ] ANL-005 clears history (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SMN-005 Mining and exam prep tie-in

- **Parent / sub-features:** SMN-002.
- **What it does:** mining sources can scope to an exam's syllabus topics (ARE-381) so candidates prioritize exam-relevant vocabulary.
- **Rules and edge cases:**
  1. The scope picker lists the learner's exams with mapped topics.
  2. Rank reasons state when the exam scope influenced a rank.
  3. The scope never hides non-exam candidates; it reorders only.
  4. Practice generation (ARE-314) from mined cards follows normal rules.
  5. The scope choice persists per mining session.
- **Data:** Scope rows per session.
- **API and events:** Mining module; exam routes.
- **UI:** Scope picker.
- **Repo placement:** Mining; exams.
- **Dependencies:** ARE-314, ARE-381, SMN-002, SMN-003.
- **Acceptance:**
  - [ ] Scope reorder without hiding (unit test).
  - [ ] Rank reasons note scope (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
