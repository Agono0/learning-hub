# 16.89 Prerequisite check panel

**Status:** reachable - `apps/web/app/api/curriculum/graph/remedial/route.ts` exists and the import graph reaches it; `apps/web/tests/routes-smoke.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the prerequisite check on the curriculum page, read from `RemedialPanel.tsx`, the remedial route handler and the core engine. No test file for the engine or panel was found by name. Claims about learning benefit in code comments are unverified.

### RMP-001 Prerequisite verdict rules

- **Parent / sub-features:** RMP-000 prerequisite check. Children RMP-002, RMP-003.
- **What it does:** The exact rule that says 'pause' or 'clear', as the code does it today.
- **Rules and edge cases:**
  1. Verified `evaluateRemedialPause(target, nodes, edges, minMastery = 0.7)`: it looks only at DIRECT prerequisites (edges whose `to` is the target), in edge order, and returns at the first problem.
  2. Verified trigger 1: a prerequisite with mastery below the threshold (strictly less than 0.70) blocks, with the text 'Prerequisite "X" mastery (N%) is below required 70%.' where N is the rounded percent.
  3. Verified trigger 2: a prerequisite with 3 or more lapses blocks ('has 3 recent lapses'); it is checked only if trigger 1 did not fire for that prerequisite.
  4. Verified: a prerequisite that is missing from the node list is skipped, not treated as weak; with no problem the result is `blocked false` with no reason.
  5. Verified: only one blocking prerequisite is reported, so a learner with 3 weak prerequisites sees one and finds out about the next after fixing it. Proposal: return all blocking prerequisites in order of lowest mastery, still showing the lowest first.
  6. Verified: indirect prerequisites (a prerequisite of a prerequisite) are never checked; the weakest root can hide behind a strong middle concept. Proposal: an option `depth` default 1, up to 3.
  7. Verified: mastery exactly 0.70 passes; 0.699 shows as 70 percent but blocks, because the text rounds. Rule: when the rounded percent equals the threshold, show one decimal (69.9 percent).
- **Data:** `ConceptNode {id, title, mastery 0..1, lapses >= 0}`, `PrerequisiteEdge {from, to, strength}`; result `{blocked, conceptId, remedialConceptId?, reason?}`. No stored data.
- **API and events:** `evaluateRemedialPause` (exists); proposed `evaluateRemedialPauseAll` returning a list.
- **UI:** Shown by RMP-002.
- **Repo placement:** packages/core/src/knowledge-graph/index.ts (exists)
- **Dependencies:** RMP-002
- **Acceptance:**
  - [ ] Mastery 0.69 on one direct prerequisite blocks with remedial id that prerequisite.
  - [ ] Mastery 0.70 and lapses 2 gives clear.
  - [ ] Mastery 0.90 and lapses 3 blocks with the lapse text.
  - [ ] A prerequisite missing from the nodes is skipped.
  - [ ] Mastery 0.699 shows '69.9%' in the reason (after the fix).
- **Test plan:** Tests (new, `packages/core/tests/remedial.test.ts`; none by name was found): `weak_prereq_blocks` (0.69 gives blocked and text contains '69%'), `exact_threshold_passes` (0.70), `lapses_3_blocks` (0.9 and 3), `lapses_2_clear`, `missing_node_skipped`, `first_in_edge_order_reported`, `trigger_1_wins_over_trigger_2`, `indirect_not_checked_default`, `depth_2_finds_root_when_enabled`, `rounding_699_shows_decimal`, `all_variant_sorted_by_mastery`.
- **Sources:** `apps/web/src/components/RemedialPanel.tsx`, `apps/web/src/server/handlers/curriculum/graph/remedial/route.ts` (re-exported by `apps/web/app/api/curriculum/graph/remedial/route.ts`) and `packages/core/src/knowledge-graph/index.ts` (read).
- **Baseline:** `[x]` the engine with both triggers exists (verified); multiple blockers, depth and the rounding fix are `[ ]`. The repo comment that a pause saves weeks is a claim and is unverified.
- **Arabic and RTL:** Reason texts need Arabic versions with the chosen digits; the concept titles are shown as stored.

### RMP-002 Check panel and its silent states

- **Parent / sub-features:** RMP-001.
- **What it does:** What the panel and route do, including three answers the panel drops.
- **Rules and edge cases:**
  1. Verified: the panel is a card with a select 'Concept to check' (option value is the concept TITLE, not an id) and queries `GET /api/curriculum/graph/remedial?conceptId=<title>` only when something is chosen.
  2. Verified: with no concepts the card shows 'Import a curriculum to enable prerequisite checks'; while loading it shows a pulsing 48 px block; on error 'Check failed, retry.' with no retry button.
  3. Verified in the route: a missing `conceptId` gives 400 `{ok:false,error}`; no direct prerequisites gives `result: null` and a message 'No prerequisites registered...'; prerequisites without any mastery row give `result: null` and 'No mastery data yet...'; otherwise the verdict with threshold 0.7.
  4. Verified defect by reading, not run: the panel renders only `q.data.result`, so for the two null answers it shows nothing at all and never shows the route's `message` or the `prereqs` list; the learner sees an empty card after choosing, which looks like a hang. Fix: show the message and the prerequisite list with percent and attempts.
  5. Verified: lapses are always 0 in this GET (nodes are built with `lapses: 0`), so trigger 2 (3 lapses) can never fire from the panel; only the POST with caller nodes can use it. Fix: read lapses from the mastery or card data, or remove the trigger text from the panel's promise.
  6. Verified: prerequisites with no mastery row are dropped from the nodes, so one practiced strong prerequisite plus one never practiced prerequisite gives 'Clear to proceed'. Rule: unpracticed prerequisites show as 'no data' and the verdict reads 'Clear on 1 of 2 (1 has no data)'.
  7. Verified: mastery is matched by skill name equal to the concept title, exact and case sensitive; a name that differs by case or a trailing space has no data. Rule: match case insensitive on trimmed names.
  8. Verified: `masteryPct` is a fraction rounded to 2 decimals despite its name; the panel never shows it. Rule: show percent.
- **Data:** Response `{ok, result|null, prereqs: {name, masteryPct|null, attempts}[], message?}`; React Query key `['curriculum-remedial', conceptId]`; no stored data.
- **API and events:** `GET /api/curriculum/graph/remedial?conceptId` (exists); `POST` same path with nodes and threshold (exists, threshold 0 to 1, default 0.7, default node mastery 0.5 when none given).
- **UI:** Card: select, loading block, three result states (pause, clear, no data), list of prerequisites with percent and attempts, retry button on error.
- **Repo placement:** apps/web/src/components/RemedialPanel.tsx (exists)
- **Dependencies:** RMP-001, RMP-003
- **Acceptance:**
  - [ ] A concept with no edges shows the 'No prerequisites registered' message.
  - [ ] A concept whose prerequisites have no mastery rows shows the 'No mastery data' message and the list with 'no data'.
  - [ ] A mix of one strong and one unpracticed prerequisite shows 'Clear on 1 of 2 (1 has no data)'.
  - [ ] The list shows each prerequisite with percent and attempts.
  - [ ] A failed request shows a Retry button that repeats it.
  - [ ] Case differences in names still match.
- **Test plan:** Tests (new, `apps/web/tests/remedial-panel.test.tsx`; none by that name): `no_concepts_shows_import_hint`, `null_result_shows_message` (fails today), `mixed_data_shows_partial_verdict`, `prereq_list_shows_percent_and_attempts`, `error_shows_retry`, `case_insensitive_name_match`, `missing_concept_id_400`, `post_default_mastery_0_5_documented`, `lapses_from_data_after_fix`, `option_value_is_title_documented`.
- **Sources:** `apps/web/src/components/RemedialPanel.tsx`, `apps/web/src/server/handlers/curriculum/graph/remedial/route.ts` (re-exported by `apps/web/app/api/curriculum/graph/remedial/route.ts`) and `packages/core/src/knowledge-graph/index.ts` (read).
- **Baseline:** `[~]` the select, the loading and error lines, the verdict states and the route's honest null answers exist (verified); showing the null messages, prerequisite list, partial verdict, lapses and retry are `[ ]`. 20/49 and 25/155 mention this panel at page level.
- **Arabic and RTL:** Select label, states and messages need Arabic text; the prerequisite names are shown as stored; the icons do not mirror.

### RMP-003 Acting on a pause

- **Parent / sub-features:** RMP-001, RMP-002.
- **What it does:** What the learner can do after 'Pause recommended'; today the panel only reports.
- **Rules and edge cases:**
  1. Verified (before this slice): the panel had no button after a pause; it named the weak prerequisite only inside the reason text and gave no link to practice it.
  2. Rule: a pause card has 2 actions: 'Practice [prerequisite]' (opens a session filtered to that skill) and 'Continue anyway' (hides the pause for this concept for 24 hours).
     - Built: 'Continue anyway', shipped in `apps/web/src/lib/remedial-override.ts` plus the pause card in `RemedialPanel.tsx`.
     - Not built: 'Practice [prerequisite]'. It waits on a review-side skill filter: the review session start route takes no skill or concept filter today, so a button would open an unfiltered session and pretend to do something it does not. Ship the button together with that filter, not before.
  3. Rule: 'Continue anyway' is always allowed; the pause is advice and never locks content.
  4. Rule: choosing 'Continue anyway' records the override with the weakest prerequisite name and its mastery at that moment, so a later review can see what was known when the learner chose to go on. The panel keeps that record; a review list that reads it is still open.
  5. Rule: the verdict is not cached beyond the 30 second React Query window (proposal) so the result changes soon after practice.
  6. Rule: the status line is announced with `role=status`; the pause state also uses the shield icon plus text, not color alone (verified: amber and green tints only).
- **Data:** Built local `remedialOverrides: {[concept]: {concept, prereq, masteryPct, at, until}}` under `localStorage['learning-hub.remedial-overrides']`, at most 100 entries (oldest dropped), read after mount and written defensively so a blocked storage quota never breaks the check.
- **API and events:** Existing check route; session start with a skill filter (not verified to exist here).
- **UI:** Pause card with the 'Continue anyway' button, the override note with the remaining time and an Undo, and the status announcement. The 'Practice' button is absent until its filter exists.
- **Repo placement:** apps/web/src/components/RemedialPanel.tsx (exists)
- **Dependencies:** RMP-001, RMP-002
- **Acceptance:**
  - [ ] Pause shows 'Practice X' and 'Continue anyway'. Continue anyway is built; 'Practice X' waits on the review-side skill filter.
  - [x] Continue anyway hides the pause for 24 hours and keeps content open.
  - [ ] The override is listed in the review list with the mastery at that time. Recorded by the panel; no review list reads it yet.
  - [ ] The verdict is re-fetched after 30 seconds. React Query's default staleTime is 0, so the result does refetch on the next mount; a documented 30 second window is not set.
  - [x] The change of state is announced through the live announcer.
- **Test plan:** Tests (built, `apps/web/tests/remedial-override.test.ts`, 11): `override_hides_24h`, `override_expires_after_24h`, `override_recorded_with_mastery`, `override_cap_100`, `override_pruned_on_write`, `override_cleared_per_concept`, `override_remaining_text`, `override_parse_defensive`, `override_round_trip`, `panel_offers_continue_and_undo`, `panel_stores_and_announces`. Still open: `pause_shows_two_actions`, `practice_opens_filtered_session`, `refetch_after_30s`, `status_role_announced`, `clear_state_has_no_actions`.
- **Sources:** `apps/web/src/components/RemedialPanel.tsx`, `apps/web/src/server/handlers/curriculum/graph/remedial/route.ts` (re-exported by `apps/web/app/api/curriculum/graph/remedial/route.ts`) and `packages/core/src/knowledge-graph/index.ts` (read) and our design.
- **Baseline:** `[~]` 'Continue anyway', the 24 hour override with its note and Undo, and the announcement are built (verified by running `apps/web/tests/remedial-override.test.ts`); 'Practice [prerequisite]' is blocked on a review-side skill filter that does not exist in the review session start route, so it is deliberately not shipped.
- **Arabic and RTL:** Button labels and the override note need Arabic text.
