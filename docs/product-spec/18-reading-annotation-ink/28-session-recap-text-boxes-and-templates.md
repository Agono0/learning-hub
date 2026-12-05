# 18.28 Session recap, text boxes and templates

**Status:** reachable - `apps/web/src/server/handlers/reading/[id]/route.ts` exists and the import graph reaches it; `apps/web/tests/reading-route-shims.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover recaps, next steps, color sets, text boxes, stamps, page templates and merge. Core annotation is 18.3.

### TRK-001 Reading session recap

- **Parent / sub-features:** TRK-000 session recap. Children TRK-002 to TRK-008.
- **What it does:** At the end of a reading session a short recap lists what was read, marked and left open.
- **Rules and edge cases:**
  1. Recap shows pages read, highlights made and notes added.
  2. It is a card, not a modal.
  3. It is skippable and can be turned off.
  4. Numbers are local.
  5. No streak or comparison language.
  6. Open items link to the list.
- **Data:** derived.
- **API and events:** none.
- **UI:** a recap card.
- **Repo placement:** `packages/core/src/reading/recap.ts` (new), tests `packages/core/tests/recap.test.ts` (new)
- **Dependencies:** BMK-004, ARV-001
- **Acceptance:**
  - [ ] Counts shown.
  - [ ] Skippable.
  - [ ] No streak text.
  - [ ] Links to open items.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRK-002 Next step suggestions

- **Parent / sub-features:** TRK-001.
- **What it does:** One next step after a reading session, chosen by fixed rules from data that exists: the highlight triage counts and the highlight weights. No suggestion code exists.
- **Rules and edge cases:**
  1. Verified data available after a session: for the source, the number of highlights by triage state (0 new, 1 kept, 2 discarded), those with a card (`card_id` not null), their `strength`, the source `position` (integer percent), `status` and `last_read_at`.
  2. Verified: highlights have no page or location and no date of last triage, so a rule cannot say 'untriaged since yesterday'; the rule can use `created_at` only.
  3. Rule 1: when the source has 3 or more highlights in state 0 created in this session, suggest 'Sort the 5 new highlights' (the count shown, up to 10 then '10 or more') and link to the triage list for that source.
  4. Rule 2: otherwise, when the source has kept highlights (state 1) without a card, suggest 'Make cards from the 4 kept highlights' and link to the card maker; the app does not create anything.
  5. Rule 3: otherwise, when `position` is under 100, suggest 'Continue from 40 percent' with the next chunk size from HRS-001.
  6. Rule 4: otherwise, when `position` is 100 or more, suggest 'Finished: look back at your 6 kept highlights' (no suggestion when there are none).
  7. Rule 5: at most one suggestion; the first rule that matches wins, and the reason is a fixed sentence listing the numbers that triggered it, for example 'because 5 highlights from this session are not sorted'.
  8. Rule 6: a dismissal is stored per source and per rule (`reading.suggestion_dismissed:<sourceId>:<rule>`) and the same rule is not shown again for that source until its counts change by 3 or more; other rules may still appear.
  9. Rule 7: a session with no highlight and no position change shows no suggestion.
  10. Rule 8: the rules live in one core table with each rule's id, condition, text key and link, so the list in the spec and the code are the same list (a test checks the ids).
- **Data:** Proposed storage of dismissals in the existing settings area or a small table `reading_suggestion_dismissals(source_id, rule, counts_at_dismissal, dismissed_at)` (migration 091 placeholder); no change to `sources` or `highlights`.
- **API and events:** Proposed pure `nextReadingStep({source, highlights, session, dismissals})` returning `{rule, reasonKey, params, link} | null`; event `reading.suggestion_shown` with the rule id only.
- **UI:** One line under the session recap with the reason, an action link and a dismiss control.
- **Repo placement:** `packages/core/src/reading/next-step.ts` (new), tests `packages/core/tests/next-step.test.ts` (new)
- **Dependencies:** RPI-001
- **Acceptance:**
  - [ ] 5 new highlights from the session give the sort suggestion with the count 5.
  - [ ] With none new and 4 kept without cards, the card suggestion shows 4.
  - [ ] With nothing to sort or turn into cards and position 40, the suggestion says to continue from 40 percent.
  - [ ] A dismissed rule does not return until its counts change by 3 or more.
  - [ ] A session with no activity gives no suggestion.
  - [ ] The suggestion never creates a highlight or card.
- **Test plan:** Tests (core, new; none exist): `five_new_highlights_gives_sort_rule_count_5`, `two_new_highlights_skips_sort_rule`, `kept_without_card_gives_card_rule_count_4`, `position_40_gives_continue_rule`, `position_100_with_6_kept_gives_look_back`, `position_100_with_none_gives_null`, `only_one_suggestion_first_rule_wins`, `reason_lists_the_numbers`, `dismissed_rule_hidden_until_counts_change_3`, `dismissed_rule_other_rules_still_show`, `no_activity_gives_null`, `rule_ids_match_spec_list`, `suggestion_creates_no_rows` (count rows before and after).
- **Sources:** `packages/db/src/schema.ts` (`sources`, lines 258 to 275, `highlights`, lines 277 to 296), `packages/db/src/repos/reading.ts` (`listSources`, lines 74 to 88, `updateSource`, lines 155 to 193, `deleteSource`, lines 195 to 207), `apps/web/src/server/handlers/reading/route.ts` and `apps/web/src/server/handlers/reading/[id]/route.ts`, and `apps/web/src/server/handlers/tasks-worklog/export/route.ts` (the one CSV export read, a text/csv attachment); all of it by reading, none run.
- **Baseline:** `[ ]` no suggestion code exists; the data the rules read (triage state, card link, strength, integer position, status) exists in the tables read; there is no per highlight page or triage date.
- **Arabic and RTL:** Reason sentences are message keys with plural forms for Arabic; numbers follow the interface digit setting.

### TRK-003 Annotation color and tag sets

- **Parent / sub-features:** TRK-001.
- **What it does:** Users define a small set of highlight colors with names and meanings.
- **Rules and edge cases:**
  1. Up to 6 colors.
  2. Each has a name and short meaning.
  3. Defaults are provided with names.
  4. Changing a name updates the list.
  5. Deleting a color asks what to do with marks.
  6. Names are used in export.
- **Data:** `color_sets`, migration `073` (placeholder).
- **API and events:** none.
- **UI:** a color manager.
- **Repo placement:** `packages/core/src/reading/color-sets.ts` (new), tests `packages/core/tests/color-sets.test.ts` (new)
- **Dependencies:** ARV-002
- **Acceptance:**
  - [ ] Max 6.
  - [ ] Names required.
  - [ ] Delete asks.
  - [ ] Export uses names.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** default names exist in both languages.

### TRK-004 Typed text boxes on pages

- **Parent / sub-features:** TRK-001.
- **What it does:** Text boxes can be placed on PDFs and ink pages with font size, color and alignment.
- **Rules and edge cases:**
  1. Boxes sit above ink in the stack (LYR-001).
  2. Fonts are system fonts only.
  3. Resize by handle or numeric fields.
  4. Text is real text and searchable.
  5. Edit by double tap or Enter.
  6. Boxes export as text in PDF overlays.
- **Data:** object rows.
- **API and events:** event `ink.textbox_added`.
- **UI:** a text tool.
- **Repo placement:** `packages/core/src/reading/textbox.ts` (new), tests `packages/core/tests/textbox.test.ts` (new)
- **Dependencies:** LYR-001, INX-002
- **Acceptance:**
  - [ ] Above ink.
  - [ ] Searchable text.
  - [ ] Numeric resize.
  - [ ] Exports as text.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** text boxes take the paragraph direction; alignment start follows direction.

### TRK-005 Stamps and stickers

- **Parent / sub-features:** TRK-001.
- **What it does:** A small set of stamps (check, question, star, arrow) can be placed on pages.
- **Rules and edge cases:**
  1. Stamps are vector shapes shipped with the app.
  2. Each has a name for screen readers.
  3. Size and color change like shapes.
  4. Stamps are objects in the stack.
  5. No third party sticker packs.
  6. Export draws them in vector.
- **Data:** object rows.
- **API and events:** none.
- **UI:** a stamp palette.
- **Repo placement:** `packages/core/src/reading/stamps.ts` (new), tests `packages/core/tests/stamps.test.ts` (new)
- **Dependencies:** LYR-001
- **Acceptance:**
  - [ ] Four stamps.
  - [ ] Named.
  - [ ] Vector export.
  - [ ] No packs.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRK-006 Page templates for notes

- **Parent / sub-features:** TRK-001.
- **What it does:** Ink pages choose from blank, ruled, grid, dotted and Cornell layouts.
- **Rules and edge cases:**
  1. Templates are vector.
  2. Spacing options: 5, 7 and 10 mm (proposal).
  3. Template is the bottom layer and locked.
  4. Changing a template never moves ink.
  5. Template shows in export optionally.
  6. Arabic ruled pages start lines from the right edge.
- **Data:** page row.
- **API and events:** none.
- **UI:** a template picker.
- **Repo placement:** `packages/core/src/reading/page-templates.ts` (new), tests `packages/core/tests/page-templates.test.ts` (new)
- **Dependencies:** LYR-001
- **Acceptance:**
  - [ ] Five templates.
  - [ ] Locked layer.
  - [ ] Ink unmoved.
  - [ ] Export option.
- **Test plan:** visual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** margin lines for Cornell mirror on RTL pages.

### TRK-007 Annotation shortcuts for fast marking

- **Parent / sub-features:** TRK-001.
- **What it does:** Keys apply the last used color and kind to the selection in one action.
- **Rules and edge cases:**
  1. Key repeats the last highlight style.
  2. Number keys pick colors 1 to 6.
  3. Shortcuts come from the registry.
  4. Selection toolbar mirrors them.
  5. Undo is one step.
  6. Works with external keyboards on tablets.
- **Data:** none.
- **API and events:** none.
- **UI:** a toolbar.
- **Repo placement:** `packages/core/src/reading/fast-marking.ts` (new), tests `packages/core/tests/fast-marking.test.ts` (new)
- **Dependencies:** PSG-001, TRK-003
- **Acceptance:**
  - [ ] Repeat key.
  - [ ] Number keys.
  - [ ] One undo.
  - [ ] Toolbar mirrors.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRK-008 Annotation conflicts across devices

- **Parent / sub-features:** TRK-001.
- **What it does:** Two devices annotating the same text merge both, and duplicates are flagged for cleanup.
- **Rules and edge cases:**
  1. Both marks are kept.
  2. Same range same color becomes one with a note.
  3. Edits conflicts keep both versions.
  4. Merge never loses ink.
  5. The list shows a conflict mark.
  6. Tests simulate two devices.
- **Data:** conflict rows.
- **API and events:** event `reading.annotation_conflict`.
- **UI:** a conflict mark.
- **Repo placement:** `packages/core/src/reading/annotation-conflicts.ts` (new), tests `packages/core/tests/annotation-conflicts.test.ts` (new)
- **Dependencies:** HND-004, ARV-007
- **Acceptance:**
  - [ ] Both kept.
  - [ ] Duplicates flagged.
  - [ ] Ink never lost.
  - [ ] Tests exist.
- **Test plan:** two device test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
