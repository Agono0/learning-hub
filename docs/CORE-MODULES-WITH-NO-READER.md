# Core modules with tests and no reader, and what wiring each would take

This file is the record for #8000. That issue was the count, it is closed, and the numbers and the rules behind them live here now, so a reader who finds the closed issue knows where they went.

The file is produced by a parser run outside the repository, so a durable sentence about it belongs in whatever produces it, not in the file: an edit made here survives until the next regeneration and then vanishes.

It lists every module under `packages/core/src` that a test imports and nothing else does, and sorts each one by what wiring it would actually take. When this file and the code disagree, the code wins, then fix this file in the same change.

Nothing here was measured by running a script in the repository: the lists come from parsing import statements across the tree at `origin/main` (`bcf60edfdbd15c3ad7a8ff7cafc18530cf375490`), and the rules below say exactly how, so any row can be re-derived or contradicted.

## How the population was found

The unreachable set is the repository's own: `scripts/module-callers-baseline.json`, 464 modules, 457 of them under `packages/core/src`. The reader test is an import graph built from the import statements in 17,218 `.ts`, `.tsx`, `.mts`, `.cts`, `.mjs`, `.cjs`, `.js` and `.jsx` files, with every file under `tests/`, `__tests__/` or named `*.test.ts(x)` excluded from the reader set. A module is counted here when one of those test files imports it and nothing else does.

Of the 457 core modules in that baseline, 307 have a test and no reader, 29 have a test and something outside tests imports them, 6 more are read through a barrel (below), and the remaining 115 have no test at all and are a different question. This is a floor, not a total: a module that is not in `module-callers-baseline.json` already has a name-level path to a route or a page and is outside this list by construction, `packages/db/src` and `packages/ai-adapters/src` are not swept, and a module with neither a test nor a reader is not counted here.

### Every import form in the tree, and whether the graph follows it

The count below is a claim about a resolver, so here is what the tree actually contains. Every specifier in the tree falls in one row; the third column is how many of them the graph resolves to a file.

| specifier form | seen | resolved to a file |
| --- | ---: | ---: |
| relative, no extension (`../focus`) | 22,164 | 22,010 |
| relative, extension written (`./x.js`) | 352 | 349 |
| `@learning-hub/core` bare | 197 | 197 |
| `@learning-hub/core/src/...` source path | 12 | 12 |
| `@learning-hub/core/...` subpath | 8,379 | 8,365 |
| `@learning-hub/db` bare | 1,306 | 1,306 |
| `@learning-hub/db/...` subpath | 2,138 | 2,133 |
| tsconfig alias `@/` | 14,528 | 14,507 |
| other package (npm) | 21,494 | not source |

All three kinds are parsed: 61,454 static `import ... from`, 9,032 `import(...)` and 84 `require(...)`. The subpath form resolves to `packages/core/src/...` and `packages/db/src/...` because that is what every app's `tsconfig.json` says it means (`"@learning-hub/core/*": ["../../packages/core/src/*"]` in `apps/web`, `apps/cli`, `apps/mcp`, `apps/server`, `apps/worker` and `apps/extension`; `"@/*": ["./src/*"]` in `apps/web`, and to `apps/web/src` again from `tests/e2e`).

The 19 unresolved `@learning-hub/core` and `@learning-hub/db` specifiers are all inside `scripts/*.test.mjs` (fixtures such as `@learning-hub/core/x`, `@learning-hub/db/repos/things`, `@learning-hub/core/no/such/module`, written to test the checker scripts themselves) plus one template literal in `scripts/new-feature.mjs`. None of them names a real module, so none can be hiding a reader.

### A type import is not a reader

`import type { X } from './x'` names a type at compile time and never calls the module. Counting it as reach would mean a module whose functions run nowhere looks used, so it does not count, and the modules it was hiding are in the population with their reference named:

- `billing/payment-links.ts` - `billing/refund-request.ts:10` is `import type { InvoicePayState } from './payment-links'`; `applyLinkPayment`, `decidePaymentLink` and `linkVisibility` are called from nowhere.
- `footnotes/notes.ts` - `footnotes/export.ts:9` is `import type { NumberedNote } from './notes'`.
- `observability/spec-registry.ts` - `observability/spec-registry.baseline.ts` imports its types.

These are the rows to read first, because the code exists, has tests, and nothing calls it.

### Re-exported is not read: a name has to arrive somewhere

A barrel lets a caller reach a module by importing a name from a package path without naming the file, so an `export * from './x'` line is a route and not a reader. It is also not proof of use: a module can be re-exported by a barrel nobody consumes. The rule here is that a name has to arrive: the module's exported names are matched against every named import of every barrel that reaches it, following `export *` chains up to three levels, and a match is then confirmed by reading the barrel line and the consuming import line.

Six modules had a name arrive that way, and each is read in production through its barrel. They are counted on the barrel line above, not in the 307, because the barrel is what makes them look read:

- `knowledge-space/closure.ts` - `knowledge-space/index.ts:17` is `export * from './closure'`, and `apps/web/src/components/knowledge-space-closure.ts:11` imports `computeStateClosure` and `computeKnowledgeSpaceBase` from `@learning-hub/core/knowledge-space`.
- `exam-sim/index.ts` - `exam-sim.ts` is `export * from './exam-sim/index'`, and `packages/db/src/repos/exam-grading.ts:25` imports `GradingState`, `QuestionResult` and `ScoreOverride` from `@learning-hub/core/exam-sim`.
- `platform-storage/web-fallbacks.ts` - `platform-storage.ts` and `platform-storage/index.ts` re-export it, and `apps/web/src/platform/install-pwa.ts:18` and `apps/web/src/platform/storage.ts:20` import from `@learning-hub/core/platform-storage`.
- `watch/folder.ts` - `watch/index.ts:1` is `export * from './folder'`, and `apps/web/src/lib/watch-store.ts:27` imports `newWatch` and `removeWatch` from `@learning-hub/core/watch/index`.
- `watch/dedupe.ts` - `watch/index.ts:4` is `export * from './dedupe'`, and `apps/web/src/components/capture/intake/WatchedFolderPanel.tsx:53` imports `dedupe` from `@learning-hub/core/watch/index`.
- `watch/health.ts` - `watch/index.ts:5` is `export * from './health'`, and `apps/web/src/lib/watch-handle.ts:22` imports `FailureKind` from `@learning-hub/core/watch/index`.

Those six are **not** in the lists below. Of the 307, 116 are re-exported by some non-test barrel with no name arriving, so the barrel does not carry a reader to any of them. That 116 is a scan result, not a maintained count: it is one short of the 117 this line carried before, and I could not account for the difference. One consequence worth knowing before reading the graph: `packages/core/src/watch` is re-exported the same way and is live production code that `apps/web` calls, not dead code.

### Two functions in a wired module that still have no caller

`knowledge-space/closure.ts` left this list when #8110 wired it into the studio, and two of its exports left nothing behind: `computeStateInterior` and `isClosedKnowledgeState` are still called from nowhere. The interior answers "what is the largest valid state inside this set of items"; the closed check answers "is this set a state at all". Both need an item set the learner picks, and the studio has no picker.

What would wire them is a picker over the learner's items. A lane that adds one should call these two rather than write a third version of the same predicate. That is a feature waiting, not a mystery.

## The three answers, and the rule behind each

There is no fourth answer here, and the absence of it is the finding: **no module in this population has a table and a repo already waiting for it.**

- **B - the write does not exist.** At least one exported function returns an object, and no table carries the module's concept. A table has to be designed first, which is a decision rather than a task.
- **C - a pure transform.** Functions, but every one returns a primitive, or returns a description of what something does rather than a record to keep. Nothing needs storing; something needs to call it.
- **D - nothing should read it.** No exported function at all: types, constants, decision records. If nothing reads it, it should not carry a claim or a test.

An earlier version of this file had a bucket A - "a table and a repo already exist, so the work is a seam and a route" - with five modules in it. Reading those five showed the rule behind it was wrong. Each matched a table by name and none of them writes anything:

- `outline/notes.ts` - counts notes per outline section from a `SectionNote[]` the caller supplies; the `notes` table is page notes, a different feature.
- `focus/streak.ts` - computes a streak from `SessionDay[]`; the `streaks` table is a different feature.
- `private-vault/tags.ts` - limits and checks over values passed in (`tagCheck`, `folderBlob`, `tagScope`); the `tags` table belongs to capture.
- `private-vault/share-link.ts` - functions that describe what a share does and write nothing; `share_links` is the page-share table.
- `footnotes/notes.ts` - numbers, deletes and exports footnotes inside a document string (`numberedNotes(doc)`, `deleteFootnote(doc, label)`); the `notes` table is page notes.

A table whose name matches a module's concept is not evidence that the module produces a record that table should hold. The rule that produced bucket A was a name comparison, and it produced five false seams out of five. Any future bucket A needs a module read first.

## Where to distrust this

These are name-and-signature rules, not a semantic audit. They mis-bucket at the edges, and every failure found while checking them is worth naming, because the count is only as good as the parser under it.

The first is the bucket-A collapse above: a name match is not a seam.

The second is the resolver. `apps/web/app/focus/page.tsx:33` imports `@learning-hub/core/src/focus`, a source-path specifier the first graph did not resolve, so `focus.ts` looked unreachable while a page imported it; resolving that form drops it (333 lines).

The third is the barrel, above: five modules were being read through `export *` chains the first graph treated as export lines rather than routes.

The fourth is the parser itself, and it cut both ways. An early version paired an `import` line with a later `export ... from` line, which gave `private-vault/key-destroy.ts` and `private-vault/offline-state.ts` phantom readers; another version stopped accumulating a multiline import at 30 lines, which silently dropped the imports in `packages/core/tests/platform-ios-edge.test.ts:38` and eleven like it. Both are fixed by parsing whole statements rather than lines, and both were found by checking a row against `grep` rather than by re-reading the totals.

A fifth thing to keep in mind: `exam-rules/transliterate.ts` returns objects and so lands in B, but it is an engine with a `CommitInput`, so it is half B and half C. Read a row before acting on it. B is the largest bucket because "returns an object" is a wide net, not because every module in it needs a table designed.

## The counts

- B, computes a record nothing stores: 214 modules, 27,354 lines.
- C, a pure transform with no caller: 64 modules, 4,934 lines.
- D, no exported function at all: 29 modules, 270 lines.
- Total: 307 modules, 32,558 lines.

**7 of those are fixtures or `test-support` modules, and they are not defects.** A fixture module imported only by tests is doing what it is for, so tests-import-it-and-nothing-else is correct there. They are listed separately below and the class proper is 300 modules and 31,669 lines.

**3 of the 307 are type-referenced and never called**, and they are inside the counts, not beside them: `billing/payment-links.ts`, `footnotes/notes.ts`, `observability/spec-registry.ts`.

## The thirteen modules that assert a record nothing writes

These are the part that matters. Each returns, in its type and in the value it hands back, a claim that something was written, kept or audited, and nothing in the tree performs it: none of the modules on this page imports `@learning-hub/db`. A reader cannot tell them from working code, and their tests pass because the module's own behaviour is correct. The claim is about a world outside it.

- `billing/dispute.ts` - 173 lines, bucket B, claims `keepsCharge`. Owner: billing lane.
- `billing/refund-request.ts` - 155 lines, bucket B, claims `audit`, `keepsRecord`. Owner: billing lane.
- `billing/payment-links.ts` - 136 lines, bucket B, claims `settlesInvoice`. Owner: billing lane. Type-referenced only, by `packages/core/src/billing/refund-request.ts`.
- `private-vault/deletion-record.ts` - 218 lines, bucket B, claims `auditProofIsTheIdAndTime`, `keepsTheLabel`. Owner: private-vault lane, #7995.
- `private-vault/vault-export.ts` - 215 lines, bucket B, claims `keepsAPartOnlyWithItsManifestEntry`. Owner: private-vault lane, #7995.
- `private-vault/generator.ts` - 200 lines, bucket B, claims `writesField`. Owner: private-vault lane, #7995.
- `private-vault/clock-window.ts` - 197 lines, bucket B, claims `keepsAMonotonicCounter`, `keepsTheOriginalSignedTime`, `recordsTheZoneName`, `storesItemTimesInAbsoluteTime`. Owner: private-vault lane, #7995.
- `private-vault/share-link.ts` - 192 lines, bucket C, claims `keepsTheItemId`. Owner: private-vault lane, #7995.
- `private-vault/secret-shares.ts` - 187 lines, bucket B, claims `recordsTheActorAndTime`, `recordsTheThresholdAndCount`. Owner: private-vault lane, #7995.
- `private-vault/comments.ts` - 178 lines, bucket B, claims `keepsWhatTheyRead`, `keepsWhatTheySaw`. Owner: private-vault lane, #7995.
- `private-vault/capture.ts` - 159 lines, bucket B, claims `writesCiphertext`. Owner: private-vault lane, #7995.
- `private-vault/tags.ts` - 159 lines, bucket C, claims `keepsOlderUnlessChosen`. Owner: private-vault lane, #7995.
- `private-vault/checklist.ts` - 157 lines, bucket B, claims `keepsEverythingInside`, `keepsNoOtherTrace`. Owner: private-vault lane, #7995.

All thirteen are B or C. Three are billing and ten private-vault, and every one already has an owner, so none of them is claimed by the work below.

## Every family, as a work order

Fixture and `test-support` modules are left out of these lists and named at the end.

### private-vault - 38 modules, 6,482 lines

- **B** (35): `private-vault/clients.ts` 492L, `private-vault/key-destroy.ts` 406L, `private-vault/never-store.ts` 356L, `private-vault/backup-code.ts` 299L, `private-vault/mobile-input.ts` 261L, `private-vault/recovery-test.ts` 234L, `private-vault/browser-tab-key.ts` 228L, `private-vault/deletion-record.ts` 218L (claims `auditProofIsTheIdAndTime`, `keepsTheLabel`), `private-vault/vault-export.ts` 215L (claims `keepsAPartOnlyWithItsManifestEntry`), `private-vault/pairing.ts` 201L, `private-vault/generator.ts` 200L (claims `writesField`), `private-vault/clock-window.ts` 197L (claims `keepsAMonotonicCounter`, `keepsTheOriginalSignedTime`, `recordsTheZoneName`, `storesItemTimesInAbsoluteTime`), `private-vault/document-marks.ts` 192L, `private-vault/one-time-codes.ts` 187L, `private-vault/secret-shares.ts` 187L (claims `recordsTheActorAndTime`, `recordsTheThresholdAndCount`), `private-vault/comments.ts` 178L (claims `keepsWhatTheyRead`, `keepsWhatTheySaw`), `private-vault/recording.ts` 165L, `private-vault/health-check.ts` 164L, `private-vault/journal.ts` 164L, `private-vault/scale.ts` 161L, `private-vault/capture.ts` 159L (claims `writesCiphertext`), `private-vault/checklist.ts` 157L (claims `keepsEverythingInside`, `keepsNoOtherTrace`), `private-vault/offline-state.ts` 139L, `private-vault/usage-view.ts` 94L, `private-vault/storage-floor.ts` 91L, `private-vault/notification-timing.ts` 87L, `private-vault/support-bundle.ts` 87L, `private-vault/make-room.ts` 77L, `private-vault/ceremony.ts` 74L, `private-vault/key-state.ts` 71L, `private-vault/write-queue.ts` 61L, `private-vault/store.ts` 59L, `private-vault/save.ts` 56L, `private-vault/resume.ts` 52L, `private-vault/reveal.ts` 47L
- **C** (3): `private-vault/share-link.ts` 192L (claims `keepsTheItemId`), `private-vault/tags.ts` 159L (claims `keepsOlderUnlessChosen`), `private-vault/security-mail.ts` 115L

### original-ideas - 7 modules, 1,508 lines

- **B** (7): `original-ideas/normalization-ladder.ts` 287L, `original-ideas/hijri-window.ts` 256L, `original-ideas/joining-drills.ts` 219L, `original-ideas/wall-clock-schedule.ts` 195L, `original-ideas/audio-rights.ts` 190L, `original-ideas/conjugation-grid.ts` 189L, `original-ideas/package-recall.ts` 172L

### exam-rules - 7 modules, 1,033 lines

- **B** (6): `exam-rules/transliterate.ts` 315L, `exam-rules/aids.ts` 182L, `exam-rules/packs.ts` 178L, `exam-rules/results.ts` 150L, `exam-rules/input-hints.ts` 73L, `exam-rules/search.ts` 46L
- **C** (1): `exam-rules/numerals.ts` 89L

### observability - 4 modules, 970 lines

- **B** (2): `observability/spec-registry.ts` 736L (type-referenced only), `observability/docs-links.ts` 184L
- **D** (2): `observability/contributor-docs.baseline.ts` 36L, `observability/docs-links.baseline.ts` 14L

### ambient - 7 modules, 924 lines

- **B** (7): `ambient/scene-engine.ts` 299L, `ambient/storage-budget.ts` 150L, `ambient/image-rules.ts` 115L, `ambient/fallbacks.ts` 102L, `ambient/presets.ts` 97L, `ambient/scene-meta.ts` 82L, `ambient/image-provenance.ts` 79L

### focus - 12 modules, 914 lines

- **B** (10): `focus/stats-breakdown.ts` 137L, `focus/ring.ts` 119L, `focus/session-integrity.ts` 99L, `focus/partner/pairing.ts` 79L, `focus/partner/timing.ts` 64L, `focus/partner/privacy.ts` 51L, `focus/partner/shared-device.ts` 50L, `focus/partner/early-end.ts` 48L, `focus/partner/membership.ts` 42L, `focus/breaks/room-breaks.ts` 39L
- **C** (2): `focus/streak.ts` 135L, `focus/partner/claims.ts` 51L

### planner - 4 modules, 764 lines

- **B** (4): `planner/blocks.ts` 271L, `planner/block-conflicts.ts` 224L, `planner/inputs.ts` 149L, `planner/learning.ts` 120L

### billing - 5 modules, 752 lines

- **B** (4): `billing/dispute.ts` 173L (claims `keepsCharge`), `billing/standing-discount.ts` 172L, `billing/refund-request.ts` 155L (claims `audit`, `keepsRecord`), `billing/payment-links.ts` 136L (claims `settlesInvoice`) (type-referenced only)
- **C** (1): `billing/price-change.ts` 116L

### links - 4 modules, 734 lines

- **B** (4): `links/link-mentions.ts` 283L, `links/footnote-rules.ts` 260L, `links/citation-grammar.ts` 143L, `links/health-scan.ts` 48L

### exam-prep - 5 modules, 720 lines

- **B** (5): `exam-prep/guardrails.ts` 201L, `exam-prep/timezone.ts` 156L, `exam-prep/adherence.ts` 144L, `exam-prep/exam-day.ts` 133L, `exam-prep/observance.ts` 86L

### link-index - 4 modules, 659 lines

- **B** (4): `link-index/schedule.ts` 213L, `link-index/incremental.ts` 178L, `link-index/access.ts` 135L, `link-index/local.ts` 133L

### discovery - 6 modules, 658 lines

- **B** (5): `discovery/diagnostics.ts` 228L, `discovery/android-errors.ts` 132L, `discovery/desktop-errors.ts` 104L, `discovery/querier.ts` 92L, `discovery/announce-rate.ts` 84L
- **D** (1): `discovery/index.ts` 18L

### shelf - 7 modules, 634 lines

- **B** (7): `shelf/search.ts` 116L, `shelf/metadata.ts` 112L, `shelf/storage.ts` 110L, `shelf/sort.ts` 97L, `shelf/views.ts` 74L, `shelf/dupes.ts` 69L, `shelf/covers.ts` 56L

### i18n - 3 modules, 622 lines

- **B** (1): `i18n/dates.ts` 207L
- **C** (2): `i18n/transliterate.ts` 329L, `i18n/collation.ts` 86L

### local-sync - 6 modules, 592 lines

- **B** (5): `local-sync/payload.ts` 159L, `local-sync/power.ts` 120L, `local-sync/scope.ts` 95L, `local-sync/order-keys.ts` 84L, `local-sync/tombstone-retention.ts` 61L
- **C** (1): `local-sync/attachments.ts` 73L

### maint - 8 modules, 562 lines

- **B** (1): `maint/dashboard.ts` 57L
- **C** (7): `maint/snapshots.ts` 126L, `maint/design-system.ts` 72L, `maint/dod.ts` 72L, `maint/libs.ts` 72L, `maint/bugs.ts` 71L, `maint/pr.ts` 52L, `maint/guide.ts` 40L

### footnotes - 7 modules, 530 lines

- **B** (5): `footnotes/export.ts` 115L, `footnotes/refs.ts` 98L, `footnotes/popover.ts` 72L, `footnotes/search.ts` 58L, `footnotes/xref.ts` 39L
- **C** (1): `footnotes/notes.ts` 141L (type-referenced only)
- **D** (1): `footnotes/index.ts` 7L

### marketplace - 4 modules, 527 lines

- **B** (4): `marketplace/browse.ts` 162L, `marketplace/install-dialog.ts` 129L, `marketplace/featured.ts` 120L, `marketplace/versions.ts` 116L

### exam-sim - 7 modules, 518 lines

- **B** (6): `exam-sim/direction.ts` 93L, `exam-sim/visibility.ts` 75L, `exam-sim/key-review.ts` 70L, `exam-sim/health.ts` 67L, `exam-sim/oral-reading.ts` 64L, `exam-sim/audit-log.ts` 60L
- **C** (1): `exam-sim/numerals.ts` 89L

### focus-lock - 4 modules, 484 lines

- **B** (3): `focus-lock/resume.ts` 176L, `focus-lock/scene-lock.ts` 147L, `focus-lock/lock-reporting.ts` 95L
- **C** (1): `focus-lock/battery.ts` 66L

### collaborative - 2 modules, 483 lines

- **B** (2): `collaborative/session.ts` 295L, `collaborative/structure-ops.ts` 188L

### outline - 6 modules, 474 lines

- **B** (5): `outline/pane.ts` 103L, `outline/guess.ts` 100L, `outline/search.ts` 78L, `outline/progress.ts` 66L, `outline/jump.ts` 65L
- **C** (1): `outline/notes.ts` 62L

### content - 3 modules, 469 lines

- **B** (2): `content/media-blocks.ts` 134L, `content/render.ts` 78L
- **C** (1): `content/rules.ts` 257L

### time - 4 modules, 409 lines

- **B** (2): `time/toasts.ts` 126L, `time/session.ts` 122L
- **C** (2): `time/inventory.ts` 81L, `time/codes.ts` 80L

### keyfirst - 4 modules, 376 lines

- **B** (3): `keyfirst/lists.ts` 143L, `keyfirst/telemetry.ts` 65L, `keyfirst/focus-return.ts` 62L
- **C** (1): `keyfirst/flows.ts` 106L

### categorization - 2 modules, 360 lines

- **B** (1): `categorization/gcm-attention.ts` 323L
- **D** (1): `categorization/index.ts` 37L

### settings - 2 modules, 330 lines

- **B** (2): `settings/shortcut-bindings.ts` 227L, `settings/calendar-feed.ts` 103L

### audio - 6 modules, 306 lines

- **B** (6): `audio/layering/ducking.ts` 62L, `audio/pack-rules/harness.ts` 62L, `audio/layering/layers.ts` 52L, `audio/layering/boundary.ts` 48L, `audio/layering/levels.ts` 46L, `audio/layering/layering-statement.ts` 36L

### template-doc - 1 modules, 284 lines

- **B** (1): `template-doc/text.ts` 284L

### notifications - 4 modules, 272 lines

- **B** (4): `notifications/catchup.ts` 128L, `notifications/push.ts` 60L, `notifications/prohibited.ts` 46L, `notifications/dnd-statement.ts` 38L

### prompts - 6 modules, 257 lines

- **B** (4): `prompts/tidy.ts` 55L, `prompts/resume.ts` 36L, `prompts/a11y.ts` 28L, `prompts/review.ts` 28L
- **C** (2): `prompts/wording.ts` 76L, `prompts/reset.ts` 34L

### destructive - 3 modules, 235 lines

- **B** (2): `destructive/bulk.ts` 82L, `destructive/wording.ts` 63L
- **C** (1): `destructive/classes.ts` 90L

### srl - 1 modules, 227 lines

- **B** (1): `srl/srl-session-record.ts` 227L

### platform-audio - 1 modules, 205 lines

- **B** (1): `platform-audio/index.ts` 205L

### integrity - 2 modules, 204 lines

- **B** (2): `integrity/counts.ts` 108L, `integrity/orphans.ts` 96L

### discover - 1 modules, 192 lines

- **B** (1): `discover/checks.ts` 192L

### display - 3 modules, 190 lines

- **B** (2): `display/safe-area.ts` 73L, `display/refresh.ts` 63L
- **C** (1): `display/dynamic-type.ts` 54L

### forms - 2 modules, 190 lines

- **B** (2): `forms/hidden-fields.ts` 137L, `forms/report.ts` 53L

### a11y - 1 modules, 187 lines

- **C** (1): `a11y/error-prevention.ts` 187L

### analytics-retention - 1 modules, 167 lines

- **B** (1): `analytics-retention.ts` 167L

### errors - 2 modules, 164 lines

- **B** (1): `errors/kinds.ts` 132L
- **C** (1): `errors/schema.ts` 32L

### authoring - 1 modules, 162 lines

- **B** (1): `authoring/revisions.ts` 162L

### history-rules - 1 modules, 155 lines

- **B** (1): `history-rules/activity-log.ts` 155L

### media - 1 modules, 152 lines

- **B** (1): `media/captions.ts` 152L

### notification-center - 1 modules, 147 lines

- **B** (1): `notification-center/workspace-mute.ts` 147L

### reporting - 1 modules, 144 lines

- **B** (1): `reporting/invites.ts` 144L

### assignments - 1 modules, 136 lines

- **B** (1): `assignments/states.ts` 136L

### usage - 1 modules, 129 lines

- **C** (1): `usage/start-line.ts` 129L

### platform-ondevice - 1 modules, 126 lines

- **B** (1): `platform-ondevice/index.ts` 126L

### share-channels - 1 modules, 123 lines

- **B** (1): `share-channels/recipient-pages.ts` 123L

### bridge - 1 modules, 120 lines

- **B** (1): `bridge/routes.ts` 120L

### sessions - 2 modules, 116 lines

- **B** (2): `sessions/breaks.ts` 66L, `sessions/summary.ts` 50L

### deletion - 1 modules, 115 lines

- **B** (1): `deletion/shared.ts` 115L

### access - 2 modules, 108 lines

- **B** (1): `access/grant-sync.ts` 52L
- **C** (1): `access/expiry-notice.ts` 56L

### webhooks - 1 modules, 96 lines

- **B** (1): `webhooks/catalog.ts` 96L

### platform-prompt-bounds - 1 modules, 95 lines

- **C** (1): `platform-prompt-bounds/index.ts` 95L

### knowledge-graph - 1 modules, 94 lines

- **B** (1): `knowledge-graph/time-filter.ts` 94L

### watch - 1 modules, 91 lines

- **B** (1): `watch/naming.ts` 91L

### language - 1 modules, 90 lines

- **B** (1): `language.ts` 90L

### platform-weekly - 1 modules, 89 lines

- **B** (1): `platform-weekly/index.ts` 89L

### plans - 1 modules, 87 lines

- **B** (1): `plans/size-limit.ts` 87L

### habits - 1 modules, 86 lines

- **B** (1): `habits/reminder-schedule.ts` 86L

### crypto-random - 1 modules, 83 lines

- **C** (1): `crypto-random.ts` 83L

### deck-options - 1 modules, 82 lines

- **B** (1): `deck-options/interval-fuzz.ts` 82L

### platform-bounded-fetch - 1 modules, 77 lines

- **B** (1): `platform-bounded-fetch/index.ts` 77L

### platform-remote-leagues - 1 modules, 77 lines

- **B** (1): `platform-remote-leagues/index.ts` 77L

### history - 1 modules, 75 lines

- **B** (1): `history/undo.ts` 75L

### designer - 1 modules, 73 lines

- **B** (1): `designer/help.ts` 73L

### publicapi - 1 modules, 72 lines

- **B** (1): `publicapi/errors.ts` 72L

### platform-device-identity - 1 modules, 70 lines

- **C** (1): `platform-device-identity/index.ts` 70L

### platform-board-views - 1 modules, 68 lines

- **B** (1): `platform-board-views/index.ts` 68L

### platform-arena-settlement - 1 modules, 65 lines

- **B** (1): `platform-arena-settlement/index.ts` 65L

### calendar-week-numbers - 1 modules, 64 lines

- **C** (1): `calendar-week-numbers.ts` 64L

### motion - 1 modules, 61 lines

- **B** (1): `motion/claims.ts` 61L

### tasks - 1 modules, 60 lines

- **B** (1): `tasks/occurrence.ts` 60L

### platform-signed-request-ladder - 1 modules, 59 lines

- **C** (1): `platform-signed-request-ladder/index.ts` 59L

### courses - 1 modules, 58 lines

- **C** (1): `courses/feedback-guards.ts` 58L

### platform-headless-composition - 1 modules, 58 lines

- **B** (1): `platform-headless-composition/index.ts` 58L

### platform-hub-protocol - 1 modules, 58 lines

- **C** (1): `platform-hub-protocol/index.ts` 58L

### platform-import-limits - 1 modules, 58 lines

- **B** (1): `platform-import-limits/index.ts` 58L

### platform-webhook-catalog - 1 modules, 58 lines

- **B** (1): `platform-webhook-catalog/index.ts` 58L

### platform-crash-telemetry - 1 modules, 56 lines

- **C** (1): `platform-crash-telemetry/index.ts` 56L

### platform-live-socket - 1 modules, 56 lines

- **C** (1): `platform-live-socket/index.ts` 56L

### platform-curriculum-server - 1 modules, 54 lines

- **C** (1): `platform-curriculum-server/index.ts` 54L

### platform-shortcut-overrides - 1 modules, 54 lines

- **B** (1): `platform-shortcut-overrides/index.ts` 54L

### platform-hub-db-recipe - 1 modules, 53 lines

- **C** (1): `platform-hub-db-recipe/index.ts` 53L

### platform-query-keys - 1 modules, 53 lines

- **C** (1): `platform-query-keys/index.ts` 53L

### platform-study-room - 1 modules, 52 lines

- **C** (1): `platform-study-room/index.ts` 52L

### platform-three - 1 modules, 51 lines

- **C** (1): `platform-three/index.ts` 51L

### platform-worker-input-bounds - 1 modules, 51 lines

- **B** (1): `platform-worker-input-bounds/index.ts` 51L

### platform-ai - 1 modules, 49 lines

- **C** (1): `platform-ai/index.ts` 49L

### platform-host-parity - 1 modules, 48 lines

- **C** (1): `platform-host-parity/index.ts` 48L

### platform-api-error-hook - 1 modules, 47 lines

- **B** (1): `platform-api-error-hook/index.ts` 47L

### platform-global-timer - 1 modules, 47 lines

- **C** (1): `platform-global-timer/index.ts` 47L

### platform-mcp-server - 1 modules, 46 lines

- **B** (1): `platform-mcp-server/index.ts` 46L

### platform-boss-raid - 1 modules, 45 lines

- **C** (1): `platform-boss-raid/index.ts` 45L

### platform-focus-notifier - 1 modules, 45 lines

- **B** (1): `platform-focus-notifier/index.ts` 45L

### platform-tracked-title - 1 modules, 45 lines

- **C** (1): `platform-tracked-title/index.ts` 45L

### platform-worker-body-cap - 1 modules, 45 lines

- **C** (1): `platform-worker-body-cap/index.ts` 45L

### platform-a11y-surface - 1 modules, 44 lines

- **C** (1): `platform-a11y-surface/index.ts` 44L

### platform-digest-job - 1 modules, 42 lines

- **C** (1): `platform-digest-job/index.ts` 42L

### platform-sqlite-vendor - 1 modules, 41 lines

- **C** (1): `platform-sqlite-vendor/index.ts` 41L

### platform-code-runner-stop - 1 modules, 40 lines

- **C** (1): `platform-code-runner-stop/index.ts` 40L

### platform-extension-worker - 1 modules, 39 lines

- **C** (1): `platform-extension-worker/index.ts` 39L

### platform-id-param - 1 modules, 37 lines

- **C** (1): `platform-id-param/index.ts` 37L

### platform-tauri-shims - 1 modules, 37 lines

- **C** (1): `platform-tauri-shims/index.ts` 37L

### platform-cli-dispatch - 1 modules, 33 lines

- **C** (1): `platform-cli-dispatch/index.ts` 33L

### platform-backup-body-limit - 1 modules, 32 lines

- **C** (1): `platform-backup-body-limit/index.ts` 32L

### platform-cards-limit - 1 modules, 32 lines

- **C** (1): `platform-cards-limit/index.ts` 32L

### platform-web-push - 1 modules, 26 lines

- **C** (1): `platform-web-push/index.ts` 26L

### convert - 1 modules, 10 lines

- **D** (1): `convert/index.ts` 10L

### capture - 1 modules, 8 lines

- **D** (1): `capture/access/index.ts` 8L

### fragments - 1 modules, 8 lines

- **D** (1): `fragments/index.ts` 8L

### data-lifecycle - 1 modules, 4 lines

- **D** (1): `data-lifecycle.ts` 4L

### deps - 1 modules, 4 lines

- **D** (1): `deps.ts` 4L

### incident-response - 1 modules, 4 lines

- **D** (1): `incident-response.ts` 4L

### penhints - 1 modules, 4 lines

- **D** (1): `penhints/index.ts` 4L

### search-policy - 1 modules, 4 lines

- **D** (1): `search-policy.ts` 4L

### test-health - 1 modules, 4 lines

- **D** (1): `test-health.ts` 4L

### platform-a11y-edge - 1 modules, 1 lines

- **D** (1): `platform-a11y-edge.ts` 1L

### platform-browsers-edge - 1 modules, 1 lines

- **D** (1): `platform-browsers-edge.ts` 1L

### platform-chromeos-edge - 1 modules, 1 lines

- **D** (1): `platform-chromeos-edge.ts` 1L

### platform-desktop-edge - 1 modules, 1 lines

- **D** (1): `platform-desktop-edge.ts` 1L

### platform-device-edge - 1 modules, 1 lines

- **D** (1): `platform-device-edge.ts` 1L

### platform-integrations-edge - 1 modules, 1 lines

- **D** (1): `platform-integrations-edge.ts` 1L

### platform-ios-edge - 1 modules, 1 lines

- **D** (1): `platform-ios-edge.ts` 1L

### platform-linux-edge - 1 modules, 1 lines

- **D** (1): `platform-linux-edge.ts` 1L

### platform-shell-edge - 1 modules, 1 lines

- **D** (1): `platform-shell-edge.ts` 1L

### platform-storage-edge - 1 modules, 1 lines

- **D** (1): `platform-storage-edge.ts` 1L

### platform-tauri-edge - 1 modules, 1 lines

- **D** (1): `platform-tauri-edge.ts` 1L

### platform-upgrade-permissions - 1 modules, 1 lines

- **D** (1): `platform-upgrade-permissions.ts` 1L

### platform-windows-edge - 1 modules, 1 lines

- **D** (1): `platform-windows-edge.ts` 1L

### tutor-practice - 1 modules, 1 lines

- **D** (1): `tutor-practice/index.ts` 1L

## Fixtures and test support, which are not defects

- `test-support/quarantine.ts` - 181 lines, bucket B.
- `test-support/flake-report.ts` - 180 lines, bucket B.
- `test-support/flake-signals.ts` - 151 lines, bucket B.
- `test-support/determinism.ts` - 106 lines, bucket B.
- `test-support/durations.ts` - 103 lines, bucket B.
- `outline/fixtures.ts` - 94 lines, bucket D.
- `test-support/fixtures.ts` - 74 lines, bucket B.

A fixture module exists to be imported by tests. The one judgement left in this group is `test-support/`, which is support code for the suite and should stay where it is; the rest are fixtures whose owning test should be checked to be sure it is the only intended reader.

