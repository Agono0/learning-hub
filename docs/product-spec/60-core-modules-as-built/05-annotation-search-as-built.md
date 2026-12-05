# 60.5 Annotation search as built (AS-BUILT)

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `packages/core/src/annotations/search.ts`, exported through `packages/core/src/annotations/index.ts`. This file is the as-built record for what `18-reading-annotation-ink/03-annotations-and-highlights.md` entry ANN-011 plans: ANN-011 says baseline `[ ]` "no annotation search exists" and lists `packages/core/src/annotations/search.ts` as new, but the file exists on main and is implemented. Folder 18 is another lane's; nothing there is edited, this entry only records what the code does so that lane can re-verify. Nothing here was run: rules were read in code. No dedicated test file exists for this module on this checkout (`packages/core/tests/annotation-search.test.ts` does not exist; verified by listing the tests directory).

### ASB-101 Annotation search: fields, folding with position mapping, ranking

- **Parent / sub-features:** ASB (annotation search as built). Cross-reference: ANN-011 (planned entry this implements, in folder 18).
- **What it does:** `searchAnnotations(rows, query, limit = 50)` searches a highlight's quote, note and source title together. A highlight is a hit when every query term appears in at least one of the three fields (AND across terms, OR across fields). Each hit carries the matched field, match ranges in the original text, a snippet with rebased ranges, and a score.
- **Rules and edge cases:**
  1. Query terms are the shared-normalizer fold of the query split on spaces, empties dropped (`searchTerms`). An empty or whitespace-only query returns no hits.
  2. Matching uses `foldWithMap`: the text is folded character by character through `normalizeForSearch` (whitespace first collapses to single spaces), and for every folded character the original code unit span is remembered. Matches are reported in the original text, cut on whole character boundaries, so Arabic shaping is never broken mid-cluster.
  3. Field weights: quote 3, note 2, title 1. The displayed field is the highest-weight one that matched; the score is the sum of weight times match count across all fields.
  4. Match ranges per field are the union of all term occurrences, sorted by start and merged when overlapping or adjacent (a later range starting inside the last one extends it).
  5. The snippet is the original text around the first match with a 60 character radius on each side, ellipses added where text was cut, and the match ranges rebased into the snippet (only ranges fully inside the window are kept). With no ranges the snippet is the first 120 characters with no ranges.
  6. Ranking: source recency first (`sourceLastReadAt`, else `sourceAddedAt`, newest first as string compare), then the score descending, then the highlight's `createdAt` descending, then the numeric annotation id descending. This matches ANN-011 rule 5 (source recency first, then match quality).
  7. The default limit is 50 and the result is sliced after sorting.
  8. Where ANN-011 goes further than the code: ANN-011 rule 1 includes the author as a searched field and its API line is `GET /api/search?kinds=annotation`; this module searches quote, note and title only and exposes no route. Those stay open in folder 18.
- **Data:** reads `AnnotationRecord` fields `text`, `note`, `sourceTitle`, `sourceLastReadAt`, `sourceAddedAt`, `createdAt`, `id` (types from `packages/core/src/annotations/types.ts`, verified to exist). Builds nothing persistent.
- **API and events:** `searchAnnotations`, `searchTerms`; types `MatchRange`, `AnnotationHit`. No events; no HTTP route in this package.
- **UI:** none in this package; the hit shape (field, ranges, snippet) is built for a results list with marked matches.
- **Repo placement:** `packages/core/src/annotations/search.ts` (verified, 137 lines), exported from `packages/core/src/annotations/index.ts` (verified). No test file on this checkout (verified); the fold mapping and ranking are untested as built.
- **Dependencies:** `normalizeForSearch` from `packages/core/src/i18n/normalize.ts` (IAB-201), so the Arabic and Latin folds are the shared ones.
- **Acceptance:**
  - [ ] Every term must appear in at least one field or the highlight is not a hit (read in code; no test).
  - [ ] A diacritic-free Arabic query matches a vocalised quote (follows from IAB-201; no test here).
  - [ ] Recency outranks match quality (read in code; no test).
- **Test plan:** add `packages/core/tests/annotation-search.test.ts`: term AND across fields, fold mapping on Arabic text with harakat, snippet radius and rebased ranges, ranking order, empty query. None exists today.
- **Sources:** the file named in the header (read); ANN-011 in `18-reading-annotation-ink/03-annotations-and-highlights.md` (read).
- **Baseline:** [x] the module exists and behaves as described; [~] against ANN-011's full plan because author search, the `/api/search` route and the open-at-anchor UI are not part of this module.
- **Arabic and RTL:** match ranges are computed in the original text so marking a hit does not break Arabic shaping; the folding is the shared ARB-001 normalizer, so diacritic-free queries match vocalised quotes.
