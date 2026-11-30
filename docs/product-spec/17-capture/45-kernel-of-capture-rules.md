# 17.45 Capture routing rules

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover rules that route captures to courses, tags and tasks. Core capture is 17.1 to 17.16.

### KRN-001 Rule model

- **Parent / sub-features:** KRN-000 routing rules. Children KRN-002 to KRN-008.
- **What it does:** A rule has conditions, actions and an order, all stored as plain data.
- **Rules and edge cases:**
  1. Conditions: source, text contains, host, type, time.
  2. Actions: tag, course, task, pin.
  3. First match or all match setting.
  4. Rule names required.
  5. Max 100 rules (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/rules/model.ts` (new), tests `packages/core/tests/model.test.ts` (new)
- **Dependencies:** CLS-001
- **Acceptance:**
  - [ ] Rule saved and applied.
  - [ ] Order respected.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### KRN-002 Rule editor

- **Parent / sub-features:** KRN-001.
- **What it does:** A simple editor builds rules from lists, with a text preview.
- **Rules and edge cases:**
  1. Add condition and action rows.
  2. Preview in a sentence.
  3. Keyboard friendly.
  4. Validation messages.
  5. Arabic labels.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/rules/editor.ts` (new), tests `packages/core/tests/editor.test.ts` (new)
- **Dependencies:** KRN-001
- **Acceptance:**
  - [ ] Preview sentence correct.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### KRN-003 Test a rule on past items

- **Parent / sub-features:** KRN-001.
- **What it does:** Dry run shows which existing captures would match.
- **Rules and edge cases:**
  1. Count and sample.
  2. No change made.
  3. Apply to selection option.
  4. Undo of apply.
  5. Time limit.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/rules/dryrun.ts` (new), tests `packages/core/tests/dryrun.test.ts` (new)
- **Dependencies:** KRN-001
- **Acceptance:**
  - [ ] Dry run changes nothing.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### KRN-004 Rule conflicts and loops

- **Parent / sub-features:** KRN-001.
- **What it does:** Rules cannot trigger each other in loops and conflicts are shown.
- **Rules and edge cases:**
  1. Rules run once per capture.
  2. Conflicting actions listed.
  3. Order resolves.
  4. Warning in editor.
  5. Test with two rules.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/rules/conflict.ts` (new), tests `packages/core/tests/conflict.test.ts` (new)
- **Dependencies:** KRN-001
- **Acceptance:**
  - [ ] No loops.
  - [ ] Warning shown.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### KRN-005 Rules sync and export

- **Parent / sub-features:** KRN-001.
- **What it does:** Rules sync and export. The repo already has a merge that does not undo deletions, which rules must use instead of inventing a new one.
- **Rules and edge cases:**
  1. Verified in `schema.ts`: `sync_tombstones` holds `{id, table_name, record_key, deleted_at}` with a unique index on table and key, so a deleted record is not brought back by a non destructive merge (`mergeBackup`); tombstones have no expiry (verified earlier).
  2. Rule: a rule row has a stable id (ULID, proposal), `updatedAt`, and `deletedAt` kept as a tombstone row so a deleted rule is not restored by another device.
  3. Rule: merge by id: the row with the later `updatedAt` wins; equal times keep the local row; clocks more than 24 hours ahead are treated as now (proposal).
  4. Rule: export is a JSON file `{format: 'lh-capture-rules', version: 1, exportedAt, rules[]}`; import refuses another format name or a higher version with 'This file is from a newer version'.
  5. Rule: local only fields are excluded from export: the last run time, run counts and any device path; a rule that names a deck exports the deck by title and falls back to 'no deck' when the title is not found on import.
  6. Rule: import validates every rule (known condition names, at most 100 rules, tags at most 10 per rule, text at most 200 characters) and shows 'Imported 12, skipped 2' with the skipped reasons; nothing is applied until the user confirms.
  7. Rule: the file never holds capture content, URLs of captured items or the extension rule copy's secrets (none exist).
- **Data:** Rule row `{id, updatedAt, deletedAt|null, when, set}`; export envelope as above; tombstones use table name 'capture_rules' (placeholder).
- **API and events:** Pure `mergeRules(local, remote): rules[]` and `validateRulesFile(json): {rules, skipped[]}` (new); events `rules.exported`, `rules.imported {count, skipped}`.
- **UI:** Rules screen: Export, Import (file picker), result line, confirm sheet before applying.
- **Repo placement:** `packages/core/src/rules/sync.ts` (new), tests `packages/core/tests/sync.test.ts` (new)
- **Dependencies:** KRN-001
- **Acceptance:**
  - [ ] A rule deleted on device A stays deleted after merging with device B's older copy.
  - [ ] Equal timestamps keep the local row.
  - [ ] A version 2 file is refused.
  - [ ] A 101st rule in a file is skipped with a reason.
  - [ ] The export holds no run counts.
  - [ ] Nothing applies before confirm.
- **Test plan:** Tests (new): `merge_later_updatedAt_wins`, `merge_equal_keeps_local`, `tombstone_blocks_restore`, `future_clock_clamped_24h`, `file_wrong_format_refused`, `file_version_2_refused`, `file_101_rules_skips_one`, `export_has_no_run_counts`, `deck_by_title_missing_falls_back`, `import_needs_confirm`, `tag_11_trimmed_or_skipped`.
- **Sources:** `packages/db/src/schema.ts` (`sync_tombstones`, read) and our design.
- **Baseline:** `[ ]` no rule model, merge or file exists; the tombstone table pattern it reuses exists (verified).
- **Arabic and RTL:** File names and format names stay in English; messages exist in Arabic.

### KRN-006 Rule suggestions from habits

- **Parent / sub-features:** KRN-001.
- **What it does:** The app may suggest a rule after repeated manual moves, computed locally.
- **Rules and edge cases:**
  1. After 5 same moves (proposal).
  2. Suggestion only.
  3. Dismiss and never again.
  4. No cloud model.
  5. Explained in text.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/rules/suggest.ts` (new), tests `packages/core/tests/suggest.test.ts` (new)
- **Dependencies:** KRN-001
- **Acceptance:**
  - [ ] Suggest after 5.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### KRN-007 Rules on extension and share captures

- **Parent / sub-features:** KRN-001.
- **What it does:** Rules on browser captures. The extension already makes two kinds of capture from a context menu, so the rule engine must work on exactly what they send.
- **Rules and edge cases:**
  1. Verified menus: 'Save to Learning HUB Reader' (contexts page and link) and 'Create Flashcard from "%s"' (context selection). A link click saves the link target and sends no title; a page click sends the tab title (trimmed, cut at 300 characters); only http and https targets are sent (`buildReaderIngest` returns null otherwise).
  2. Verified card capture: the selection has whitespace collapsed and is cut at `MAX_CARD_FRONT` 1000 characters; a blank selection builds nothing; the card is type basic, the back is 'Source: <url>' or 'Captured from the web', tag `browser-captured`, `source` is the page URL; the deck is the first deck the backend lists (`pickDeckId` takes the first positive id), so every web card lands in one deck.
  3. Verified transport: requests try `http://127.0.0.1:<loopback port>` first, then `http://localhost:3000`, and succeed on the first 2xx; if none answers nothing is saved and nothing is shown to the user (the handler returns silently).
  4. Rule: rule conditions for web captures are `source` ('extension_reader', 'extension_card'), `host` (exact host or a suffix match with a leading dot, such as '.wikipedia.org'), and `selectionLength`; a rule can set deck, tags and priority; it cannot read page text.
  5. Rule: rules run before the request is built, in the extension, from a local copy of the rule list; if the copy is missing the capture goes unchanged (never blocks a capture).
  6. Rule: a deck rule overrides the first deck pick; if the chosen deck no longer exists the request falls back to the first deck and the result says so.
  7. Rule: the extension already asks for `<all_urls>` host access, so no new permission is needed (manifest read); a rule must never add a permission.
  8. Rule: stable order: rules run in list order; the first matching rule that sets a deck wins, tags from all matching rules are merged and deduplicated, capped at 10 tags.
  9. Rule: the capture result is shown (badge text 'Saved' or 'Failed' for 3 seconds, proposal) because today a failed capture is silent.
- **Data:** Extension local rule copy `{version, rules: [{id, when: {source, host, minSelection}, set: {deckId, tags[], priority}}]}`; no page text is stored.
- **API and events:** Pure `applyCaptureRules(request, context, rules): request` in the extension capture module (new); existing `buildReaderIngest`, `buildCardCreate`, `sendToFirst`, `resolveDeck`.
- **UI:** Context menu unchanged; a toolbar badge shows the result for 3 seconds; rules are edited in the app, not in the popup.
- **Repo placement:** `packages/core/src/rules/sources.ts` (new), tests `packages/core/tests/sources.test.ts` (new)
- **Dependencies:** EXN-002
- **Acceptance:**
  - [ ] A card captured on a wikipedia host with a deck rule lands in that deck.
  - [ ] Two matching rules merge tags, capped at 10.
  - [ ] No rule copy means the capture is unchanged.
  - [ ] A missing deck falls back to the first deck and says so.
  - [ ] A failed capture shows the Failed badge.
  - [ ] No new manifest permission is added.
- **Test plan:** Tests (new, `apps/extension/tests/capture-rules.test.ts`): `host_suffix_dot_wikipedia_matches_en`, `exact_host_not_suffix`, `deck_rule_overrides_first_deck`, `missing_deck_falls_back_with_note`, `tags_merged_deduped_cap_10`, `first_deck_rule_wins`, `no_rules_unchanged_request`, `selection_under_min_skips_rule`, `reader_capture_link_has_no_title`, `badge_failed_when_no_backend`, `manifest_permissions_unchanged`. Existing in `capture.test.ts` (7): 'orders native loopback before the web dev server', 'builds an ingest body using the `mode` discriminator the handler expects', 'skips non-http pages and omits blank titles', 'builds a basic card, normalising whitespace and capping length', 'picks the first valid deck id', 'falls through unreachable and failing backends', 'resolves a deck from the first backend that has one'.
- **Sources:** `apps/extension/src/capture.ts`, `apps/extension/src/service-worker.ts` (lines 83 to 177), `apps/extension/src/manifest.json` and `apps/extension/tests/capture.test.ts` (read).
- **Baseline:** `[~]` both web captures, the endpoint order and 7 tests exist (verified); rules, a result badge and a deck choice are `[ ]`; failures are silent today (verified in the click handler).
- **Arabic and RTL:** Menu titles are English only in the manifest and service worker (read); Arabic menu titles need the extension locale files, not present.

### KRN-008 Rule logs

- **Parent / sub-features:** KRN-001.
- **What it does:** Each applied rule is logged on the capture so users see why it moved.
- **Rules and edge cases:**
  1. Log line per rule.
  2. Visible in item details.
  3. Clear on request.
  4. No content in logs.
  5. Search by rule.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/rules/log.ts` (new), tests `packages/core/tests/log.test.ts` (new)
- **Dependencies:** KRN-001
- **Acceptance:**
  - [ ] Log visible.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
