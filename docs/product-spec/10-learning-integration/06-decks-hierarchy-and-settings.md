# 10.6 Decks, hierarchy and deck settings

**Status:** reachable - `apps/web/src/server/handlers/decks/route.ts` exists and the import graph reaches it; `apps/web/tests/cognitive-expansion-routes.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `9fac79ef` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the container a card lives in: the deck row, its settings, its lifecycle and the ways a deck travels. Card content is in `05-card-formats-and-authoring.md`, scheduling parameters in `02-scheduling-comparison.md`, session flow in `04-review-session-and-card-state.md`.

Read in the tree before writing:

- `decks` (`packages/db/src/schema.ts:93`): id, name, description, emoji default `📚`, `desiredRetention` (real, null inherits the global setting), `delayedFeedback` (boolean, default false), `fsrsWeights` (JSON array of 21 numbers, null inherits global weights), createdAt, and a unique index on `name`.
- `cards`: `deckId` references `decks.id` with `onDelete: 'cascade'`; `tags` JSON; `sourceKey` unique.
- `revlog` and `revlogUndos` for per-deck statistics.
- `packages/core/src/fsrs.ts`: `forecastNext30Days`, `leitnerBox`, `leitnerHistogram`, `leechCandidates`, `formatRotation`.
- `packages/core/src/anki-export.ts`, `anki-import/`, and `packages/core/src/share-channels/` for travel.
- Web: `apps/web/app/decks`, `apps/web/src/server/handlers/review/route.ts`.

There is no parent deck column and no presets table today. Both facts matter for the entries below and are stated as baselines rather than assumed.

### DKC-001 A deck is the unit of settings and the unit of counting

- **Parent / sub-features:** root of 10.6. Children DKC-002 (presets), DKC-003 (retention and weights), DKC-009 (tags). Related SCH-006 limits.
- **What it does:** A deck holds cards, carries its own scheduling settings, and is the level at which daily limits, retention, weights and statistics are counted. A card belongs to exactly one deck.
- **Rules and edge cases:**
  - 1. `cards.deckId` is required, so a card with no deck cannot exist. Deleting a deck deletes its cards through the cascade, and the delete confirmation states the card count.
  - 2. Deck names are unique through `decks_name_idx`. A create with an existing name is refused with the name, not silently suffixed.
  - 3. Every deck setting that is null inherits the global setting: `desiredRetention` null means the learner's global retention target, `fsrsWeights` null means the global weights. A null is never read as zero.
  - 4. Per-deck counts (due, new, learning, suspended) are computed from `cards` and never stored, so they cannot drift from the rows.
  - 5. A deck is the scope for a session unless the caller asks for a set of decks (SES-001 rule 10).
  - 6. The emoji is display only; a missing emoji renders the default rather than a gap.
  - 7. A deck with zero cards is valid and shows an empty state with three actions: add a card, import, or delete.
  - 8. Deck description is plain text, not markdown, and is escaped on render.
  - 9. A deck's name change does not touch `sourceKey` values, which are derived from course and lesson, not from the deck name.
  - 10. Creating a deck from a card editor creates it and assigns the card in one transaction.
- **Data:** `decks` (exists). No new column.
- **API and events:** deck routes (`[~]`: confirm under `apps/web/src/server/handlers/`), MCP `cards` tool exposes deck operations (`[~]`). Events `deck.created`, `deck.renamed`, `deck.deleted`.
- **UI:** deck list on `apps/web/app/decks`, a deck header with the four counts, a settings sheet, and a delete dialog that names the card count.
- **Repo placement:** repo `packages/db/src/repos/cards.ts` (exists, deck reads live there), handler (`[~]`), page `apps/web/app/decks` (exists), tests `packages/core/tests/cards.test.ts`.
- **Dependencies:** SCH-006 daily limits, DKC-003, SES-001.
- **Acceptance:**
  - [ ] A duplicate deck name is refused with the name in the message.
  - [ ] A null `desiredRetention` resolves to the global value in a test, not to 0.
  - [ ] Deleting a deck deletes its cards and the dialog states the count.
  - [ ] Counts match a direct `select count(*)` on a fixture.
- **Test plan:** handler tests for create, rename, delete; a resolution test for the null settings; a UI test for the empty deck state.
- **Sources:** our design; the table, the unique index and the cascade were read in `packages/db/src/schema.ts`.
- **Baseline:** `[x]` the table, the unique name index, the cascade and the three per-deck setting columns exist.
- **Arabic and RTL:** Deck names are user text and render in their own direction; the emoji sits on the reading side of the name; the counts row keeps a fixed order so numbers do not swap sides between languages.

### DKC-002 Deck presets instead of per-deck copies

- **Parent / sub-features:** DKC-001. Children DKC-002.1 (preset row), DKC-002.2 (assign), DKC-002.3 (edit and detach).
- **What it does:** Settings that repeat across decks live in a named preset, and a deck points at a preset instead of copying values. Editing the preset changes every deck that uses it, and a deck that needs its own value detaches into a copy.
- **Rules and edge cases:**
  - 1. A preset holds the scheduling fields that are currently per deck: desired retention, delayed feedback, weights, daily new and review limits, learning steps and fuzz. The set is fixed and versioned, not free-form key value.
  - 2. A deck has either its own values or a preset id. Both at once is a state the schema forbids, because two sources of truth would disagree after one edit.
  - 3. Editing a preset affects every deck using it, and the confirm dialog lists those decks by name.
  - 4. Detaching copies the preset values onto the deck and clears the preset id; later preset edits then leave that deck alone.
  - 5. Deleting a preset that is in use is refused; the user detaches or reassigns first.
  - 6. A preset carries a name unique per workspace, and the name is not shown to learners in a shared deck export.
  - 7. A new deck gets the default preset, so a fresh deck is never in a half-configured state.
  - 8. Presets are exported with the deck's settings when the export includes settings, and a preset that is not present on import becomes an inline copy with a notice.
  - 9. An imported preset never overwrites a local preset of the same name; the import creates a suffixed name instead.
  - 10. The presets are the only place where a scheduling default is edited in bulk, so a settings screen does not need a "apply to all decks" button.
- **Data:** `deck_presets(id, name, settings JSON, created_at)` and `decks.preset_id` (`new`), migration number is a placeholder (`040` or later, assigned at implementation).
- **API and events:** `GET/POST/PATCH/DELETE /api/deck-presets`, `POST /api/decks/:id/preset` to assign, `POST /api/decks/:id/preset/detach`. Events `deck.preset.created`, `deck.preset.assigned`, `deck.preset.detached`.
- **UI:** a Presets screen under deck settings, a preset picker in the deck settings sheet, a "used by N decks" line, and a detach action with the copied values shown before saving.
- **Repo placement:** core `packages/core/src/deck-presets.ts` (`new`), repo `packages/db/src/repos/decks.ts` (`new`), handler `apps/web/src/server/handlers/decks/presets/route.ts` (`new`), page `apps/web/app/decks/presets/page.tsx` (`new`).
- **Dependencies:** DKC-001, DKC-003, SCH-003, SCH-006.
- **Acceptance:**
  - [ ] A deck with a preset and its own values cannot be written.
  - [ ] Editing a preset changes every assigned deck in one test.
  - [ ] Detach copies the values and later preset edits do not reach that deck.
  - [ ] Deleting an assigned preset is refused.
  - [ ] An imported preset with a clashing name is suffixed, never merged.
- **Test plan:** state tests over the assign and detach transitions; handler tests for the four routes; an import test with a name clash; UI test for the used-by list.
- **Sources:** our design. Preset inheritance in `../research/anki-inventory-02-scheduling.md` (deck presets) is an idea input; the numbers in that file are examples and none are adopted.
- **Baseline:** `[ ]` no presets table and no `preset_id`; the per-deck columns are the only settings today.
- **Arabic and RTL:** Preset names are user text; the used-by list is right aligned in Arabic and each deck name keeps its own direction inside the line.

### DKC-003 Per-deck retention target and weights

- **Parent / sub-features:** DKC-001. Children DKC-003.1 (retention range), DKC-003.2 (per-deck weights), DKC-003.3 (fallback to global).
- **What it does:** A deck may set its own retention target and its own FSRS weights, so a deck of exam-critical material can be pushed harder than a casual deck.
- **Rules and edge cases:**
  - 1. `decks.desiredRetention` accepts 0.5 to 0.97 inclusive; a value outside is refused with the range, not clamped silently.
  - 2. Null means inherit the learner's global target. The effective value is resolved in one function so the scheduler, the forecast and the settings screen cannot disagree.
  - 3. A per-deck value changes the interval scale from the next review onward; existing due dates are not rewritten, and the settings screen says so before saving.
  - 4. `decks.fsrsWeights` must be an array of exactly 21 finite numbers; a wrong length or a non-finite value fails validation.
  - 5. Per-deck weights come from `optimizeFsrsWeights` run on that deck's own review history, and the optimizer floor of 50 reviews applies per deck, not per account.
  - 6. A deck below the floor cannot get its own weights and the button is disabled with the count shown, rather than producing weights from too little data.
  - 7. A deck with weights uses them in `estimateRecall` through `decayFromWeights`, so a session sorted by weakest recall uses the deck's own model.
  - 8. Clearing the weights returns the deck to the global vector, and the previous deck vector is kept in a history list for one-click restore (`proposal`).
  - 9. Both settings travel in the deck export when settings are included, and an import applies them only to the imported deck.
  - 10. The forecast for a deck uses the deck's retention target, so two decks with the same cards and different targets show different projected workloads, which is the point of the setting.
- **Data:** `decks.desiredRetention`, `decks.fsrsWeights` (both exist). A `proposal` history table for weight versions is `new`.
- **API and events:** deck settings route (`[~]`), optimizer route (`[~]`, confirm whether optimization is triggered from the deck screen or the analytics screen). Events `deck.retention.changed`, `deck.weights.optimized`, `deck.weights.cleared`.
- **UI:** a retention slider with the range printed, a warning line about future intervals only, an optimize button with its review count, and a before-and-after comparison of log loss.
- **Repo placement:** `packages/core/src/fsrs.ts` (`calculateRetrievability`, exists), `packages/core/src/fsrs-optimizer.ts` (`MIN_OPTIMIZER_REVIEWS`, `optimizeFsrsWeights`, `evaluateFsrsWeights`, exist), `packages/core/src/study-session/` (`decayFromWeights`, exists), page `apps/web/app/decks` (exists), tests `fsrs-optimizer.test.ts`.
- **Dependencies:** SCH-001, SCH-002, SCH-003, SES-009.
- **Acceptance:**
  - [ ] 0.49 and 0.98 are refused with the range in the message.
  - [ ] Null resolves to the global target in one place, proven by a test on the resolver.
  - [ ] A weight vector of 20 or 22 numbers is refused.
  - [ ] The optimizer refuses a deck with 49 reviews and reports the count.
  - [ ] Changing the target does not rewrite existing due dates.
- **Test plan:** unit tests for the range check, the length check and the resolver; an optimizer test at the floor boundary; a forecast test with two targets; UI test for the disabled button.
- **Sources:** our design; the columns, the optimizer floor and `decayFromWeights` were read in the tree. Desired retention per deck appears in `../research/anki-inventory-02-scheduling.md` as an idea input, and no number from that file is adopted.
- **Baseline:** `[x]` both columns exist and the optimizer has its floor; the UI, the history and the forecast split are `[~]` or `[ ]`.
- **Arabic and RTL:** Percentages use the locale's percent sign placement and the learner's digits; the slider direction mirrors in RTL while its value order does not.

### DKC-004 New-card intake and daily caps per deck

- **Parent / sub-features:** DKC-001. Children DKC-004.1 (new per day), DKC-004.2 (intake order), DKC-004.3 (cap interaction with the scheduler).
- **What it does:** A deck decides how many new cards enter study each day and in what order, so a large imported deck does not arrive as one impossible pile.
- **Rules and edge cases:**
  - 1. New cards per day is a per-deck number, with a workspace cap that no deck may exceed. The cap is `proposal` (default 20 per deck, 200 per day across decks).
  - 2. The count of new cards introduced today is derived from `revlog` rows whose card `state` was New at review time, not from a counter that can drift.
  - 3. Intake order is one of: creation order, `sourceKey` order (course order), random with a stored seed, or manual position. The order is stored on the deck, not on each card.
  - 4. Manual position reuses the position concept Anki calls new-card order; the schema needs a `cards.intakePosition` column (`new`) because none exists today.
  - 5. A card never studied keeps its position when other cards are added, so a manual order is stable across imports.
  - 6. Raising the cap mid-day takes effect on the next session build and never hides cards already started (SCH-006 rule 2).
  - 7. Lowering the cap never un-starts a card already graded today.
  - 8. A deck with the cap at 0 introduces nothing and says so in the header, instead of appearing broken.
  - 9. New cards that fail validation (CRD-001) are not counted against the cap, since they cannot be studied.
  - 10. The cap interacts with the exam prep plan (XPR-002), which plans reviews only and never introduces new cards; a prep plan therefore does not consume the new-card budget.
  - 11. Unused allowance does not roll over: the day's count is derived from today's `revlog` rows (rule 2), so tomorrow starts at the cap again, never at cap plus leftovers, because a banked allowance is a debt the deck quietly signed the learner up for.
- **Data:** `decks` needs `newPerDay`, `intakeOrder`, `intakeSeed` (`new`), and `cards` needs `intakePosition` (`new`). Migration number placeholder.
- **API and events:** deck settings route, session build; events `deck.new_limit.changed`, `card.intake.reordered`.
- **UI:** settings fields for the cap and the order, a drag handle on the card list when the order is manual, and a header line "3 new today of 20".
- **Repo placement:** `packages/core/src/review.ts` (session build, exists), `packages/core/src/cards.ts` (order helpers, `new`), page `apps/web/app/decks` (exists), tests `review.test.ts`.
- **Dependencies:** SCH-006, SCH-005 day boundary, CRD-001, XPR-002.
- **Acceptance:**
  - [ ] The new-today count matches the number of first-ever reviews today on a fixture.
  - [ ] Manual order survives adding ten new cards.
  - [ ] A cap of 0 shows the header line and no new cards.
  - [ ] Raising the cap mid-day changes the next session only.
  - [ ] An exam prep plan introduces no new cards.
- **Test plan:** unit tests for the derived count and the order stability; a session test at the cap boundary; UI test for the header line.
- **Sources:** our design; the session builder and the day-key rule were read in the tree. Daily new limits in `../research/anki-inventory-02-scheduling.md` are an idea input; our numbers are our own.
- **Baseline:** `[ ]` no new-per-day or intake-order column exists; the session builder has no intake rule.
- **Arabic and RTL:** The header line uses translated words with the numbers in the learner's digits; drag handles sit on the reading side so the drag direction matches the reading direction.

### DKC-005 Rename, merge, archive and delete a deck

- **Parent / sub-features:** DKC-001. Children DKC-005.1 (rename), DKC-005.2 (merge), DKC-005.3 (archive), DKC-005.4 (delete with undo window).
- **What it does:** A deck can be renamed, merged into another deck, archived so it stops appearing in study, or deleted with a short undo window.
- **Rules and edge cases:**
  - 1. Rename is a single field update and is refused when the name collides with another deck (DKC-001 rule 2).
  - 2. Merge moves every card to the target deck in one transaction, keeps card ids and therefore `revlog` history, and refuses when the target is the source.
  - 3. Merge resolves a `sourceKey` clash by keeping the target's row and detaching the incoming one, and the report lists how many cards were detached rather than dropped.
  - 4. The source deck is deleted at the end of a successful merge, and the confirmation states the card count and the target name.
  - 5. Merge never merges scheduling settings; the target deck keeps its own retention, weights and limits.
  - 6. Archive sets a flag that removes the deck from the deck list, from sessions and from the planner, while keeping every row for stats and export.
  - 7. Delete requires typing the deck name when the deck holds more than 100 cards (`proposal` for the threshold), and the undo window is 30 seconds (`proposal`).
  - 8. Undo of a delete restores the deck and its cards with their scheduling state, because the rows are soft-deleted until the window closes.
  - 9. A delete that includes cards with review history writes a tombstone per card for sync (HIS entries), so another device does not resurrect them.
  - 10. An archived deck still counts toward storage and still exports.
  - 11. Deleting the last deck is allowed; the app then shows the empty deck state rather than creating a placeholder deck silently.
- **Data:** `decks` needs `archivedAt` and `deletedAt` (`new`); soft delete uses the existing sync tombstone path. Migration number placeholder.
- **API and events:** `PATCH /api/decks/:id`, `POST /api/decks/:id/merge`, `POST /api/decks/:id/archive`, `DELETE /api/decks/:id`, `POST /api/decks/:id/restore`. Events `deck.merged`, `deck.archived`, `deck.deleted`, `deck.restored`.
- **UI:** row menu with rename, merge, archive, delete; a merge dialog with the target picker and the clash count; a toast with undo for delete.
- **Repo placement:** repo `packages/db/src/repos/cards.ts` (exists) plus a deck repo (`new`), handler `apps/web/src/server/handlers/decks/route.ts` (`new`), page `apps/web/app/decks` (exists), tests for the merge clash rule (`new`).
- **Dependencies:** HIS tombstones and sync, DKC-001, IMP entries.
- **Acceptance:**
  - [ ] Merge keeps card ids and `revlog` rows and reports detached cards.
  - [ ] Merging a deck into itself is refused.
  - [ ] Delete writes one tombstone per card.
  - [ ] Undo inside the window restores the deck with scheduling state intact.
  - [ ] An archived deck disappears from sessions and the planner and still exports.
- **Test plan:** transaction tests for merge and delete; a sync test with two devices; UI test for the undo toast; manual script merging two decks with overlapping `sourceKey`.
- **Sources:** our design. Merge semantics for imported decks in `../research/anki-inventory-03-templates-addons-sync.md` are an idea input only.
- **Baseline:** `[~]` delete exists through the cascade; there is no archive, merge or undo path, and a hard cascade delete means undo is impossible today.
- **Arabic and RTL:** The typed confirmation accepts the name in either direction and compares after normalization; the undo toast sits at the reading start side.

### DKC-006 Deck health and forecast

- **Parent / sub-features:** DKC-001. Children DKC-006.1 (forecast), DKC-006.2 (leech and leitner views), DKC-006.3 (health signals).
- **What it does:** The deck screen shows what the next 30 days look like, how the deck's cards are distributed across memory strength, and which cards are wasting the learner's time.
- **Rules and edge cases:**
  - 1. The forecast uses `forecastNext30Days` with the deck's effective retention target (DKC-003), and the chart states that assumption under it.
  - 2. A forecast is reviews per day, not minutes; minutes are a separate projection using the deck's mean review time and are labelled as an estimate.
  - 3. The leitner views come from `leitnerBox` and `leitnerHistogram`, and the box definition is printed on the screen so the chart is readable without documentation.
  - 4. Leech candidates come from `leechCandidates` with the deck's threshold (SCH-007) and are listed with their lapse counts, not only counted.
  - 5. Health signals are: cards with no review in 90 days and a due date in the past, cards suspended by the leech rule, and cards whose source block was deleted (LRN-001). Each signal links to a filtered list.
  - 6. The health panel is read-only. Every fix is an explicit action on the listed cards.
  - 7. A deck with fewer than 20 reviews shows the counts and hides the charts, because a forecast from a handful of reviews is decoration.
  - 8. The forecast excludes suspended cards and states the exclusion.
  - 9. Charts render as text values for a screen reader through a table alternative, not only as an image.
  - 10. Nothing on this screen writes; opening it never changes a due date.
- **Data:** reads `cards`, `revlog`, `decks`. No new table.
- **API and events:** stats handler (`apps/web/src/server/handlers/review/stats`, exists) extended with deck scope (`[~]`). No events.
- **UI:** deck analytics tab with the forecast chart, the box histogram, the leech list and the health signals; each chart has a table view toggle.
- **Repo placement:** `packages/core/src/fsrs.ts` (all four functions exist), `packages/core/src/analytics.ts` (exists), page `apps/web/app/decks` (exists), tests `fsrs.test.ts`.
- **Dependencies:** DKC-003, SCH-007, LRN-001, area 16 accessibility.
- **Acceptance:**
  - [ ] The forecast uses the deck's target and says so.
  - [ ] Suspended cards are excluded and the exclusion is stated.
  - [ ] Each chart has a table alternative that a screen reader can read.
  - [ ] A deck below 20 reviews hides charts and shows counts.
  - [ ] Opening the panel writes nothing, proven by a row-count test.
- **Test plan:** unit tests for the forecast call arguments; a snapshot test of the table alternative; a write-free test on the read path.
- **Sources:** our design; the four functions and the analytics module were read in the tree. Leech thresholds in `../research/anki-inventory-02-scheduling.md` are an idea input.
- **Baseline:** `[~]` the functions exist and a review stats handler exists; the deck analytics tab and the health signals are `[ ]`.
- **Arabic and RTL:** Chart axes mirror their reading order while the time axis still runs in the reading direction of the locale; the table alternative uses translated headers.

### DKC-007 Export and share a deck

- **Parent / sub-features:** DKC-001. Children DKC-007.1 (native export), DKC-007.2 (Anki export), DKC-007.3 (share link), DKC-007.4 (import back).
- **What it does:** A deck leaves the app as a native archive, an Anki package or a share link, and comes back with or without its review history, depending on what the user chose.
- **Rules and edge cases:**
  - 1. The native archive holds the deck row, its cards with content, its settings and its media, plus a manifest with a format version and a checksum.
  - 2. Review history is a separate option. With it off the archive contains no `revlog` rows and the manifest says so; with it on the archive carries them and states the size.
  - 3. Anki export goes through `anki-export.ts` and is a compatibility path, not the primary one; what it preserves must be written down and tested (IMP-012).
  - 4. A share link publishes through `share-channels` with visibility link or invite (PRM-013), and the published manifest is verified on import as the channel code already does.
  - 5. The share link never carries review history unless the owner ticks it, and the default is off, because history is personal data about the owner's study behavior.
  - 6. Import from a link runs through `share-channel-import` and shows the deck's card count, settings and history flag before writing.
  - 7. An imported deck with the same name gets a suffix, and its `sourceKey` values are rewritten with an import scope prefix so they cannot collide with local cards (`proposal`).
  - 8. Media over the size cap is refused at publish time with the offending file named, not dropped.
  - 9. A deck that contains a card referencing a private page (LRN-001) exports the card text only and drops the page link, with a count of dropped links in the report.
  - 10. Re-importing an updated shared deck updates cards by `sourceKey` and keeps local scheduling state, as CRD-001 rule 4 requires.
- **Data:** no new table for native export; the archive format is versioned in the manifest. `shareChannelManifests`, `shareChannelSubscriptions`, `shareChannelItems` exist for the link path.
- **API and events:** export route (`new`), share publish through `packages/core/src/share-channels/publish.ts` (exists), import through `import.ts` (exists). Events `deck.exported`, `deck.shared`, `deck.imported`.
- **UI:** export sheet with the history toggle and the format choice, a share dialog with the visibility choice and the link, and an import preview.
- **Repo placement:** `packages/core/src/anki-export.ts` (exists), `packages/core/src/share-channels/` (exists), `packages/db/src/repos/share-channel-*.ts` (exist), handler (`new`), page `apps/web/app/decks` (exists).
- **Dependencies:** IMP-012, PRM-013, PRM-014, HIS export path, area 15 export entries.
- **Acceptance:**
  - [ ] An export with history off contains no `revlog` rows, proven by a zip listing test.
  - [ ] A share link with history off carries no history even after the owner views their own stats.
  - [ ] Re-importing an updated deck updates by `sourceKey` and keeps FSRS state.
  - [ ] An oversized media file is refused with its name.
  - [ ] Dropped private page links are counted in the report.
- **Test plan:** archive round trip with and without history; a share publish and import test with a fixture channel; a media size test; a `sourceKey` collision test.
- **Sources:** our design; the export, channel and import modules were read in the tree. Anki export semantics in `../research/gap8-learning-mechanics-detail.md` section 2.2 are a comparison, and its switch list is an idea input only.
- **Baseline:** `[~]` `anki-export.ts` and the share channel path exist; the native archive, the history toggle and the import preview are `[ ]`.
- **Arabic and RTL:** The export sheet and the share dialog mirror; the archive's manifest is language neutral (keys in English), and card text keeps its own direction inside the archive.

### DKC-008 Starter decks and templates

- **Parent / sub-features:** DKC-001. Children DKC-008.1 (template definition), DKC-008.2 (install), DKC-008.3 (no network at install).
- **What it does:** The app ships a small set of starter decks for common goals, and a user can install one as a normal deck they own and edit.
- **Rules and edge cases:**
  - 1. A starter deck is a JSON definition in the repo, installed by a local function with no network call.
  - 2. Installing copies cards into the user's own deck; the template stays unmodified and later template updates never reach an installed copy.
  - 3. Each starter deck declares its language, its card count and its source line, and the picker shows all three before install.
  - 4. A starter deck with fewer than 20 cards is refused at build time, so an empty template cannot ship (`proposal`).
  - 5. Installed cards carry a `source` value naming the template and a `sourceKey` scoped to the install, so reinstall creates a second deck rather than duplicating cards inside one.
  - 6. Uninstalling is a deck delete, with the same undo window (DKC-005 rule 7).
  - 7. Starter decks are language specific; an Arabic starter deck uses Arabic content and is not a translation of an English one at runtime.
  - 8. No starter deck may require a paid service or a network fetch to be usable.
  - 9. The picker lists a deck's tags before install so a learner can tell two similar decks apart.
  - 10. A template's cards are validated by `validateCardContent` at build time, so a broken template fails CI rather than the learner's install.
- **Data:** definitions in the repo, no table. Installed rows use existing `decks` and `cards`.
- **API and events:** `GET /api/decks/templates` (reads bundled definitions), `POST /api/decks/templates/:id/install`. Event `deck.template.installed`.
- **UI:** a templates tab in the deck list with cards for each starter deck, a preview of the first three cards, and an install button with the count.
- **Repo placement:** `packages/core/src/deck-templates/` (`new`), definitions under `curricula/` or a new `packages/core/src/deck-templates/data/` (`new`), page `apps/web/app/decks` (exists), a build test (`new`).
- **Dependencies:** CRD-001, DKC-005, area 13 language policy.
- **Acceptance:**
  - [ ] Installing works with the network disabled.
  - [ ] A template with a broken card fails the build test.
  - [ ] Reinstalling creates a second deck, not duplicate cards.
  - [ ] The picker shows language, count and source.
  - [ ] An installed deck can be edited freely without touching the template.
- **Test plan:** a build test over every template; an install test with the network mocked off; a reinstall test; UI test for the picker.
- **Sources:** our design. Template galleries in `../research/appflowy-inventory-05-templates.md` are an idea input only.
- **Baseline:** `[ ]` no template module and no bundled deck definitions exist.
- **Arabic and RTL:** Each template declares its own language and direction, and the picker renders each card preview in that direction rather than the app's.

### DKC-009 Tags as a cross-deck axis

- **Parent / sub-features:** DKC-001. Children DKC-009.1 (tag editing), DKC-009.2 (tag tree), DKC-009.3 (filtering).
- **What it does:** Cards carry tags, and tags work across decks, so a learner can study "all of chapter 3" regardless of which deck the cards sit in.
- **Rules and edge cases:**
  - 1. `cards.tags` is a JSON string array; an empty array is the default and is not null.
  - 2. A tag is compared after trimming and case folding, so `Cell` and `cell` are one tag, and the stored form keeps the first spelling used.
  - 3. A tag may not contain a comma or a newline; the editor refuses both, because those break the filter string syntax.
  - 4. Hierarchical tags use a separator (`::`) and a filter on a parent tag matches its children, with the rule stated in the filter help.
  - 5. Renaming a tag updates every card that carries it in one transaction, and the count is shown before confirming.
  - 6. Deleting a tag removes it from every card and deletes no card.
  - 7. A filter can combine tags with and without a deck, and the session builder accepts the combination (SES-009).
  - 8. Tag suggestions come from the user's own tags only; no global tag list is fetched.
  - 9. A card may carry at most 30 tags (`proposal`); beyond that the card is a filing cabinet and the editor says so.
  - 10. Tags appear in export and in the Anki path as Anki tags, with the separator preserved as text.
- **Data:** `cards.tags` (exists). A `proposal` `tags(id, name, parent_id)` table would make rename and tree views cheap; until then rename is a scan over cards.
- **API and events:** card routes and a tag route (`new`), filter parsing through `parseStudySessionFilter` (exists). Events `tag.renamed`, `tag.deleted`.
- **UI:** tag input with suggestions, a tag panel in the deck sidebar with counts, and a filter chip bar.
- **Repo placement:** `packages/core/src/cards.ts` (tag helpers, `new`), `packages/core/src/study-session/` (filter parsing, exists), page `apps/web/app/decks` (exists), tests (`new`).
- **Dependencies:** SES-009, DKC-001, DBS-020 for database-side tags if they converge.
- **Acceptance:**
  - [ ] `Cell` and `cell` resolve to one tag with the first spelling kept.
  - [ ] A tag containing a comma is refused.
  - [ ] A parent tag filter matches child tags.
  - [ ] Renaming a tag updates every card in one transaction.
  - [ ] Deleting a tag deletes no cards.
- **Test plan:** unit tests for normalization, the separator rule and rename; a filter test with parent and child; a UI test for suggestions.
- **Sources:** our design; `cards.tags` and the filter parser were read in the tree. Tag hierarchies in `../research/obsidian-inventory-12-tags-navigation.md` are an idea input only.
- **Baseline:** `[~]` the column and the filter parser exist; rename, the tag panel and the hierarchy rule are `[ ]`.
- **Arabic and RTL:** Tag names are user text and render in their own direction inside chips; the chip bar mirrors and each chip keeps its text direction, and the separator renders as a neutral character in both directions.
