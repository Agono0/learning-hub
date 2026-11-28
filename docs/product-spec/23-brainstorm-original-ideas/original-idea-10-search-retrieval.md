> ORIGINAL IDEAS (proposals, separate count).

# Original idea lane, chunk 10: search and retrieval inside a study system

- Lane: original ideas (brainstorming), separate from sourced product research.
- Status: reviewable proposals only. Not sourced product behavior, not a verified implementation, not authority to build.
- Every entry is labeled **original idea**.
- Claims are cited with a full URL or marked UNCERTAIN.
- Raw file length is reported with `wc -l` at delivery and is not a feature count.

---

## OI-Q1 (original idea) Three search modes that say which one they are

**Problem.** Arabic search fails in a specific way: a query typed without marks does not find marked text, a query with a hamza does not find the bare alef form, and a query for a root finds nothing because the index only holds surface words. Users then conclude the content is missing. A single fuzzy mode hides the failure but produces irrelevant results the user cannot explain.

**Proposed behavior.**

- Search offers three explicit modes: literal (after NFC), normalized (marks, tatweel, alef variants folded by a stated policy), and root or lemma (morphological expansion).
- The mode is visible in the search bar, and the result count for each mode is shown, so a user can see that literal found nothing while root found four cards.
- Each result shows why it matched: the exact span, the folded difference, or the root and the inflected form that matched.
- The default is normalized, with a one-tap switch. Root search is offered when the query looks like a single Arabic word.
- Query syntax stays simple; advanced operators are documented but not required.

**Data.**

- `search_index(doc_id, locale, literal_terms, normalized_terms, root_terms, lemma_terms, version)`.
- `search_mode_policy(deck_id, default_mode, allowed_modes[])`.

**UI.**

- A mode chip row with counts per mode, and a match explanation line under each result.
- A "search this root" action on any word in a card.

**API.**

- `GET /search?q=&mode=&deck=` returning results with `match_kind` and `span`.
- `POST /index/rebuild` with a pipeline version.

**Risks and unresolved choices.**

- Root expansion needs an analyzer and produces false positives (a root shared by unrelated words). Ranking must reflect that, and the UI must show the root so the user can judge.
- Folding policy in search may differ from grading policy. If they differ, a user will not understand why a card they got "wrong" is found by a folded query. The two policies should share a definition and be documented.
- Index size grows with multiple term sets. Unresolved: store literal and normalized, compute root at query time for single words.

**Grounding.**

- Normalization and canonical equivalence, which the literal and normalized modes must respect: https://www.unicode.org/reports/tr15/
- Root and lemma as analyzer outputs: https://camel-tools.readthedocs.io/en/stable/reference/camel_morphology_features.html

---

## OI-Q2 (original idea) Find the card you half-remember

**Problem.** A learner remembers a card vaguely: it had a word starting with م, it was about travel, the answer was a verb. Normal search needs the exact text. The learner gives up and scrolls, or asks the app a question it cannot answer. This is one of the most common real retrieval tasks in a large personal deck.

**Proposed behavior.**

- A structured "vague search" panel: first letter or letter pattern, part of speech, root if known, topic tag, deck, approximate time added, and whether the card was recently failed.
- The panel composes filters into a query, and the results show a snippet with the matching part highlighted.
- A "sounds like" option for words the learner can say but not spell, using a coarse phonetic key rather than exact letters.
- Recent and failed cards are ranked higher when the filters are weak, because those are the cards people half-remember.
- The panel can be opened from the review screen, so a learner who wants to find a related card does not lose the session.

**Data.**

- `card_attributes(card_id, pos, root, topic_tags[], added_at)`.
- `phonetic_key(card_id, key)`.
- `vague_query_log(query_json, result_count, chosen_card_id)`.

**UI.**

- A compact filter sheet with chips, not a form.
- Result rows with the matched fragment bolded and the deck shown.

**API.**

- `POST /search/vague` with the filter object, returning ranked cards and the reason for each rank.

**Risks and unresolved choices.**

- A phonetic key for Arabic is a design problem with no single right answer; different keys collapse different distinctions. Unresolved: start with a simple consonant-skeleton key and mark it as approximate.
- Topic tags need to exist. Auto-tagging is unreliable, and manual tagging is work. Open: derive tags from deck structure and example sentences first.
- Ranking by recency and failure is a heuristic. It may bury the card the learner wants when the filters are precise, so it must only apply when filters are weak.

**Grounding.**

- Consonant skeletons relate to the root/pattern structure, which analyzers expose: https://camel-tools.readthedocs.io/en/stable/reference/camel_morphology_features.html

---

## OI-Q3 (original idea) Highlight the match in the text the user sees, not the text that matched

**Problem.** When search matches on a normalized form, the matched span does not exist in the displayed text. A naive highlighter either highlights nothing or highlights the wrong characters, and in bidi text a wrong span can visually select the wrong word. The user sees a highlighted fragment that does not contain the query, which looks like a bug.

**Proposed behavior.**

- The index stores a mapping from normalized positions back to raw positions, so any match can be projected onto the displayed string.
- Highlighting is computed on raw text spans and rendered with isolation around the span, so the highlight does not disturb the surrounding direction.
- A folded match is shown with a subtle marker on the differing character, so the user sees why it matched ("you searched ا, the card has أ").
- The mapping is versioned with the pipeline, so a reindex cannot produce spans that point at the wrong characters.
- For very long text, highlighting is computed on the visible window only, using the same mapping.

**Data.**

- `normalization_map(doc_id, raw_to_norm[], norm_to_raw[], version)`.
- `match_span(query_id, raw_start, raw_end, folded_chars[])`.

**UI.**

- A highlight style for exact matches and a second style for folded matches, with a legend.
- A "why this matched" tooltip on the folded marker.

**API.**

- `POST /search/highlight` with `{doc_id, query, mode}` returning raw spans and fold notes.

**Risks and unresolved choices.**

- Building and storing a full position map per document is expensive for large decks. Unresolved: compute maps for the top N results only, at render time.
- Inserting isolation characters into the rendered string changes offsets again. The renderer must keep a separate offset space for display.
- Marks can be removed and reinserted, so a fold can change length. The map must handle one-to-many and many-to-one spans.

**Grounding.**

- Logical order versus display order, and why a span can select the wrong visual word: https://www.unicode.org/reports/tr9/
- Canonical decomposition and recomposition, which change string length: https://www.unicode.org/reports/tr15/

---

## OI-Q4 (original idea) Duplicate detection at import and at authoring

**Problem.** Decks accumulate duplicates: the same word added three times with different examples, the same verse in two decks, the same root family split across cards. Duplicates double the review load and make progress look worse than it is. They are almost invisible because the duplicates differ in marks, in a prefix, or in field order.

**Proposed behavior.**

- On import and on card save, the app searches for near-duplicates using the normalized key, the lemma, and the root, and shows candidates with the differing fields highlighted.
- The author chooses: skip, merge (keep one card, combine examples), or keep both with a "distinct because" note.
- A deck-level duplicate report lists clusters and lets an owner resolve them in bulk, with a preview of the effect on review load.
- Merging preserves both cards' review history under the surviving card, with a note, rather than discarding one history.
- Duplicates across decks are reported separately, since a learner may legitimately want the same word in two courses.

**Data.**

- `duplicate_cluster(cluster_id, card_ids[], match_kind, score, status)`.
- `merge_event(card_id, merged_from[], history_policy, ts)`.

**UI.**

- A side-by-side candidate view with the differing fields highlighted and per-field keep controls.
- A bulk resolver with a checkbox list and an estimated minutes-saved figure.

**API.**

- `POST /cards/duplicates` with a card payload returning candidates.
- `POST /duplicates/{cluster}/resolve` with the chosen action.

**Risks and unresolved choices.**

- Near-duplicate detection will flag legitimate pairs (a word and its plural as separate cards). The UI must make "keep both" easy and remember the decision so it does not ask again.
- Merging review histories is not well defined: two histories can disagree about stability. Unresolved: take the more conservative state and record the merge.
- Bulk resolution is destructive at scale. It needs an undo window and a per-cluster record.

**Grounding.**

- Normalized keys and lemma comparison are the two matching layers the detector needs: https://www.unicode.org/reports/tr15/ and https://camel-tools.readthedocs.io/en/stable/reference/camel_morphology_features.html

---

## OI-Q5 (original idea) Zero-result queries become content requests

**Problem.** Search logs are full of queries that returned nothing. In a study app those queries are unusually informative: they are words a learner expected to find, in the spelling the learner uses. That is a ready-made list of missing vocabulary and of spelling variants the app does not handle.

**Proposed behavior.**

- Every zero-result query is logged with the mode, the deck scope, and the learner's locale, without storing who asked.
- Zero-result queries are clustered by normalized key and root, and shown to deck authors as "learners looked for this and it is not here", ranked by frequency.
- A separate view separates two causes: content missing, and content present but unreachable because of a spelling variant. The second is a normalization bug, not an authoring gap, and routes to the search owner.
- Authors can turn a cluster into a card draft with the query pre-filled as the prompt.
- The log is opt-out and excludes any query that looks like personal text (long sentences, names), which is a privacy rule, not a filter for convenience.

**Data.**

- `search_query_log(query_hash, normalized, root, mode, deck_id, result_count, ts)` with no learner id.
- `content_request(cluster_id, count, status, card_id)`.

**UI.**

- An author dashboard tile with the top clusters and a "create card" action.
- A search-owner view of variant failures with example queries.

**API.**

- `GET /search/gaps?deck=` and `POST /content-requests/{cluster}/draft`.

**Risks and unresolved choices.**

- Search logs are sensitive. Even without learner ids, a query can identify a person or reveal a private interest. Aggregation thresholds and retention limits are required.
- A popular zero-result query may be a typo, not a gap. The clustering must separate a repeated typo from a genuine missing word.
- Turning queries into cards risks building a deck out of one learner's spelling mistakes.

**Grounding.**

- Normalization variants are the main non-content cause of a miss, so the two causes must be separated: https://www.unicode.org/reports/tr15/
