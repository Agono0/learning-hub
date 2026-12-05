# RemNote Anki-import behavior — docs-only research chunk (narrow)

Area: RemNote → Anki import destination behavior only (chunk 18). Per peer note, these two articles are in scope for importer semantics; no Anki background repeated. Claim tags: `[V]` source-verified, `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown.

## 1. Sources and fetch measurements

All times measured with the shell `date` command around the call on 2026-11-29 ~00:58 EET; not estimated.

| #   | URL                                                                         | Status                     | Measured time                          |
| --- | --------------------------------------------------------------------------- | -------------------------- | -------------------------------------- |
| A1  | https://help.remnote.com/en/articles/6751471-importing-from-anki            | Fetched (dated 2026-08-15) | 192 ms wall clock, 2-URL batch with A2 |
| A2  | https://help.remnote.com/en/articles/8664083-switching-from-anki-to-remnote | Fetched (dated 2026-10-06) | same batch                             |

## 2. Import pipeline [V A1]

- Source: an `.apkg` file, exported from Anki with "Include scheduling information", "Include deck presets" and "Include media" checked (Anki-side steps listed on the page). [V A1]
- RemNote side: username menu > Import > Anki > Select .apkg files; decks within the file can be deselected before "Import Cards"; large imports can take several minutes. [V A1]
- Imported cards do NOT flood the review queue: they route to a separate "Need to Learn" queue and are introduced into daily practice gradually at the user's pace. (Same routing as other imports, chunk 16 §3.) [V A1]
- Imported decks become documents tagged `Anki Deck`, so they can be found and reworked later (reorganizing, adding references). [V A1]
- Review history / card schedules ARE preserved on import. [V A1, A2]

## 3. What converts and what does not [V A1]

- Supported: basic flashcards, cloze, image occlusion (both Anki-native and Image Occlusion Enhanced), and most custom note types. [V A1]
- Limitations: [V A1]
  - Note-type CSS is not imported; cards will look different (RemNote custom CSS can replicate some).
  - Custom JavaScript on note types is unsupported; JS-dependent cards may not display correctly.
  - On-the-fly TTS (no generated audio files) will not read text.
  - Image occlusion note types must keep their original note-type and field names to import.
  - The tag picker shows at most 2,000 tags (performance limit; the 2,000 most frequent are chosen). Workaround documented for huge decks (e.g. full AnKing): pre-filter notes in Anki's browser, export selected notes as a new .apkg, import that.

## 4. Destination model differences (RemNote side) [V A2]

The switching guide maps Anki concepts onto RemNote structures (RemNote-side facts only):

- No decks: cards live inline in notes; organization is folders + documents; practice scope can be any folder, document, or combination. [V A2]
- Card creation: `Question == Answer` (Basic), `<>` bidirectional, `{{...}}` cloze anywhere, image occlusion via hover button on any image (with AI text-label selection, labels, links, sequence cards). [V A2]
- RemNote-only card forms that replace multi-template setups: multi-line (`===`), list-answer (`==1.` — items shown one at a time but scheduled together), table-generated cards (`/table`, each row/column can generate a card, positioned as the replacement for custom note types). [V A2]
- Ancestor bullets appear on each card as context (indentation replaces wordy questions). [V A2]
- Practice equivalents: global queue via the sidebar due count, custom schedulers under Settings > Schedulers, statistics under the Flashcards > Statistics tab, document prioritization from the Flashcard Home. [V A2]
- Sharing/collaboration: Share button on documents; Shared Flashcards section in the sidebar; collaboration on notes and cards. [V A2]
- Platform: desktop app for offline access, free mobile app; plugins and themes via the user menu. [V A2]

## 5. Overlap notes

- Card syntax detail (`==`, `<>`, `{{}}`, image occlusion, multi-line) is already owned by chunk 14; only the Anki-mapping angle and the list-answer/table-card forms (new here) are unique. The `==1.` list-answer syntax and `/table` card generation were not in chunk 14's sources and are unique to this chunk.
- "Need to Learn" queue routing was stated in chunk 16 §3 from the importers article; A1 confirms and details it (gradual self-paced introduction).
- No Anki-internal information is claimed here; Anki product research belongs to the other worker.

## 6. Proposed Learning Hub design hints (proposal — NOT RemNote documentation)

- Data model hint (proposal): import as a queue-preserving operation — bring in scheduling history so migrated learners keep their intervals, but stage new material in a holding queue so the daily queue is not flooded. [I]
- Data model hint (proposal): tag imported batches by source (`Anki Deck`) so provenance stays queryable and rework can be incremental. [I]
- Data model hint (proposal): accept lossy presentation fidelity (CSS/JS dropped) while preserving learning state (schedules), and document the loss classes explicitly. [I]
- Data model hint (proposal): structured card generation from tables as a substitute for user-defined card templates. [I]

## 7. Proposed acceptance checks (proposed tests only)

- [ ] Importing an .apkg with scheduling information preserves each card's interval/due state.
- [ ] Imported cards appear in a Need to Learn queue, not in the day's due reviews.
- [ ] An imported deck document carries the `Anki Deck` tag.
- [ ] A note type renamed in Anki fails or skips image-occlusion import, and renaming it back restores import (per the documented limitation).
- [ ] A deck with more than 2,000 tags shows only the 2,000 most frequent in the tag picker.
- [ ] `Question ==1.` yields a card whose items are revealed one at a time but scheduled as a unit.

## 8. Unknown / not covered

- Whether "deck presets" affect anything in RemNote after import (the export step requires them; destination effect not stated). [U]
- Exact Need to Learn introduction mechanics (covered by the unfetched "Managing New Cards" article). [U]
- Media handling edge cases (which media types in the .apkg import successfully). [U]
