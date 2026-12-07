# Decisions

The single place decisions live. Both sides of the push read and append here.

**This file is append-only.** Newest at the end. Each block carries a date and four fields: Decision, Why, Scope, Status. Never edit or delete an existing block; if a decision changes, append a new block that supersedes it and say which one it supersedes.

**This file records decisions; it does not confer authority.** A block here records what was decided and why. It does not outrank a current instruction from the person whose project this is, and a block that conflicts with one is amended rather than cited. If a decision is made in a chat and is not here, it is not yet a recorded rule.

**Merge rule for this file:** conflicts are tail appends and are certain. Resolve by keeping both blocks and ordering them by date. Never pick one side.

---

## 2026-12-02 - One decisions file, append-only

- **Decision:** Both sides record rulings in this file, append-only, newest at the end, in the block format above.
- **Why:** Rules were being cited from chat, so the same rule was restated differently by different people and some rules existed only in a conversation nobody could search.
- **Scope:** Every lane and both integration sides.
- **Status:** Active.

## 2026-12-02 - Typecheck standard, and what a killed compiler means

- **Decision:** Try the native compiler first: `node_modules/@typescript/typescript-linux-x64/lib/tsc -p <project> --noEmit`. If it is killed with **exit 137 and zero diagnostics**, that is the OOM killer on that box and the head is **UNMEASURED**, never green. Fall back to the JS compiler: `NODE_OPTIONS=--max-old-space-size=1600 node node_modules/typescript/lib/tsc.js -p <project> --noEmit`, which completes each db project in 48-60s at 1.54 GB peak on a 2 GB box.
- **Why:** Five lanes lost time to the wrong binary, and one 10.4s measurement from a larger box was briefly broadcast as a house standard before it was checked against a 2 GB box, where the same command is killed in 12 seconds.
- **Scope:** Every gate report on every box.
- **Status:** Active.
- **Reporting rule:** every gate report states which compiler ran, whether it completed, and the peak RSS if it came from the fallback. Exit 137 with zero diagnostics is a killed process: report UNMEASURED rather than retrying silently until something exits 0.

## 2026-12-02 - A gate report proves what it measured

- **Decision:** Every gate report carries two lines that make the claim a fact: the `require.resolve('@learning-hub/core/package.json')` path from inside the worktree under test, and the result of planting a deliberate type error in a file in that worktree and seeing the compiler report it at that path.
- **Why:** A worktree whose `node_modules` is a symlink to the main checkout resolves workspace packages to the main checkout, so a green run measures main's code and not the branch.
- **Scope:** Every gate run in a worktree.
- **Status:** Active.

## 2026-12-02 - Spec 52 over UIC-003

- **Decision:** Spec 52 governs where it meets UIC-003.
- **Why:** Ruled by the user's side; the ruling was relayed without its rationale.
- **Scope:** Spec 52 and UIC-003 work.
- **Status:** Active.

## 2026-12-02 - Announcer queue numbers

- **Decision:** The announcer queue numbers stand as ruled.
- **Why:** Ruled by the user's side; the ruling was relayed without its rationale.
- **Scope:** Announcer queue.
- **Status:** Active.

## 2026-12-02 - Purge record restored on manual cleanup

- **Decision:** The purge record is restored when cleanup is run manually.
- **Why:** Ruled by the user's side; the ruling was relayed without its rationale.
- **Scope:** Purge and cleanup paths.
- **Status:** Active.

## 2026-12-02 - Keyless refusal at all three sites

- **Decision:** A question with no answer key is refused at all three sites rather than defaulted, and no deduction is applied. This includes the sitting path, where an unkeyed question was previously scored as answered and wrong and then had the negative-marking deduction applied on top (`paper.ts:180-181`, `:210`).
- **Why:** A learner must not be penalised for answering a question nobody keyed. A default would silently score it.
- **Scope:** Sitting, practice and review scoring paths.
- **Status:** Active. The sitting-path defect is open until fixed.

## 2026-12-02 - Partial credit refused until implemented

- **Decision:** Partial credit is refused until it is actually implemented.
- **Why:** Ruled by the user's side; the ruling was relayed without its rationale.
- **Scope:** Grading.
- **Status:** Active.

## 2026-12-02 - Vault recovery key dormant

- **Decision:** The vault recovery key stays dormant.
- **Why:** Ruled by the user's side; the ruling was relayed without its rationale.
- **Scope:** Vault.
- **Status:** Active.

## 2026-12-02 - Admin delete routes unreachable by design

- **Decision:** The admin delete routes stay unreachable by design.
- **Why:** Ruled by the user's side; the ruling was relayed without its rationale.
- **Scope:** Admin routes.
- **Status:** Active.

## 2026-12-02 - Focus-soundscape retired

- **Decision:** The focus soundscape is retired.
- **Why:** Ruled by the user's side; the ruling was relayed without its rationale.
- **Scope:** Focus surfaces.
- **Status:** Active.

## 2026-12-02 - CI runs on main only

- **Decision:** CI is restored on push to main and by manual dispatch. There is no pull_request trigger, and none is added without asking. Runs are grouped by ref with cancel-in-progress, so a burst of merges cancels superseded runs instead of queueing them. Main is expected to be green. A red main is the top priority, ahead of any queue work, and the response is to fix forward immediately, not to revert and hope. native-check.yml is PR-only, so it stays on the ci-parked branch (3b70a0190) and is not restored.
- **Why:** On 2026-12-01 at 23:24 EET Ag ordered CI turned off and the workflows deleted while the push finished, because 224 runs had queued and the oldest waited about two hours. At 01:47 EET on 2026-12-02 he said it is fine if CI runs on main only (WhatsApp, "خلاص لو ال ci هتشتغل علي ال main بس"). That is the whole of what he authorised. With main-only CI a head's typecheck is still unverified before it merges, and CI reports within minutes after. Cancelling on main trades completeness for speed: a main commit overtaken by a newer one does not finish its own run, and the newer run covers it.
- **Scope:** Every merge and every lane.
- **Status:** Active.

## 2026-12-02 - native-check is restored, on main pushes

- **Decision:** `.github/workflows/native-check.yml` is restored with the body it had before it was parked, and one change: it triggers on a push to main that touches the native shell paths, plus manual dispatch. It has no pull_request trigger, because CI is main-push only (the entry above) and adding one is a change of that policy, not a detail of this one. The routing comment in `ci.yml`, the header of `native.yml`, `docs/ci.md` and the CI entry above are corrected to say the same thing, and `scripts/check-workflow-routing.mjs` fails when any of them names a workflow that is not in the tree.
- **Why:** The workflow was deleted with the other five by `e0ee169d6` and never restored, while four documents kept routing Rust work to it. A Rust-only change was therefore checked by nothing that compiles Rust, and a green PR read as proof the shell was tested. It was not. The trade this decision accepts: a Rust break lands and is caught on main within minutes, after the merge rather than before it. That follows from main-only CI, and the cost is stated here so a later reader does not take a green PR for a compiled shell.
- **Scope:** Every change under `apps/native`, `packages`, the tauri scripts, `apps/web/next.config.ts`, `package.json` or `package-lock.json`.
- **Status:** Active.

## 2026-12-02 - What a green CI claim meant between 21:00 and 23:24

- **Decision:** A green CI result from 21:00 to 23:24 on 2026-12-01 carries doubt and is not evidence that a head was verified.
- **Why:** The queue held 224 runs with the oldest waiting about two hours, and one merge-candidate check failed at 21:31 and passed twice on the same sha. Whether that was a flake or queue starvation was not established, and the answer to a green is the same either way.
- **Scope:** Any claim in a report or PR body that cites CI from that window.
- **Status:** Active.

## 2026-12-02 - A skipped test file is a failure

- **Decision:** A gate report states the number of test files that failed to load. A skipped file counts as a failure, not as a skip. "2 passed 6 skipped" is never green.
- **Why:** main carried a handlers-registry that could not load (two imports of route files that exist nowhere, introduced by 1f3f65f93, fixed by a3d31a688). A suite that loads the registry fails at module load and vitest reports the files as skipped, which reads as green at a glance and covers nothing.
- **Scope:** Every gate report.
- **Status:** Active.

## 2026-12-02 - After any union-resolve of a shared file, check the tree

- **Decision:** After a union-resolve of a shared file, list every added line that references another path and verify each referenced path is present in the merged tree. For handlers-registry.ts, every entry a merge adds names the route file it points at, and that file is confirmed present in the merged tree. Checking that main's own entries survived is a check on the file and is not enough.
- **Why:** The 1f3f65f93 merge kept registry lines whose route files were not in the tree. The entries looked implemented because they were there.
- **Scope:** Every merger and every lane that resolves a conflict on a shared file.
- **Status:** Active.

## 2026-12-02 - Where code with no production caller lives

- **Decision:** Three cases. (1) Test-only code, meaning assertions or conformance harnesses about shipped files, lives in tests/contracts and never in src. (2) Implementation whose consumer is a named later head in the same spec area may live in src. The body names the consumer head and the wiring registry carries the module as owed to that head. If the consumer head is dropped, the module is deleted in the same step. (3) A module that will never have a caller is dead code and is deleted, not kept as planned.
- **Why:** #1220 moved five conformance modules out of the bundle into tests/contracts; #1222 stages four EPUB modules owed to the EPB-008 route and the reading UI head. A staged module whose consumer never arrives fills the registry with entries nobody can act on.
- **Scope:** Every head that adds a module.
- **Status:** Active.

## 2026-12-02 - A bare vitest run from the repo root uses the 5 s default

- **Decision:** There is no root vitest config, so `npx vitest run <file>` from the repo root silently uses vitest's 5000 ms default, while every scripted run (`npm run test`, `npm run test --workspaces`) uses the package's own config: 30000 ms in packages/core, packages/db and apps/worker, 120000 ms in apps/web. When a test times out, check which config the run used and forward-merge main before touching any timeout.
- **Why:** packages/core/tests/i18n-lanes.test.ts measured 6025 ms on a 1-CPU box at c4457d28 and 107 ms at 9222c18e. The six seconds was one test's per-key `Object.keys(en).filter(...)` over 6673 lane keys against a 7914-key merged catalog, about 52.8M comparisons plus 6673 array allocations and matcher constructions; 9222c18e replaced it with a single Map pass at 00:27. The same test passed under the package's 30 s config the whole time, so the "flake" was an ad-hoc-run flake only, and raising a timeout would have hidden a test that was already fixed.
- **Scope:** Anyone running or debugging vitest in this repo.
- **Status:** Active.

## 2026-12-02 - A test asserts a derived number, not a hand-counted one

- **Decision:** A test that asserts a hand-counted number where the shipped catalog should be read is a defect even when it passes. The i18n legacy count is hardcoded at 1241, so adding one legacy key fails an assertion whose message points at lanes. The fix derives the number and goes in whichever head next touches i18n, not in its own PR.
- **Why:** The assertion measures the author's count, not the catalog, and fails for a reason its message does not name.
- **Scope:** Every test that compares against a count of shipped content.
- **Status:** Active.

## 2026-12-02 - This file records decisions; it does not confer authority

- **Decision:** A block here records what was decided and why. It does not outrank a current instruction from the person whose project this is, and a block that conflicts with one is amended rather than cited. Scope and status lines describe the decision, not a mandate.
- **Why:** A lane read the preamble's claim that these blocks govern every lane and correctly refused to treat a repo file as authority. That refusal was right and it should not depend on each reader having the same instinct.
- **Scope:** Every lane and every merger.
- **Status:** Active.

## 2026-12-02 - This file records decisions; it does not outrank a person

- **Decision:** A ruling recorded here is the record of a decision, not a constitution. It does not outrank a current instruction from the user's channel or from the agent coordinating the work. When a block here conflicts with a current instruction, the block loses and is amended by appending a new block that names which one it supersedes.
- **Why:** The header said a ruling here outranks a ruling in a chat, which would let a repo file grant itself authority over the people working in it. Authority comes from the person, not from the document that records what they decided.
- **Scope:** Every lane and both integration sides.
- **Status:** Active.

## 2026-12-02 - The i18n read-site sweep is per key, not per file

- **Decision:** The read-site sweep is per key and checks every call site, not per file.
- **Why:** A key existing in the catalog is not a key being rendered: the guard checks that keys exist while the page renders the literal key, and a per-file check misses the second call site.
- **Scope:** Lane i18n and accessibility.
- **Status:** Decided.

## 2026-12-02 - The exam-profile source note is English-only until its follow-up

- **Decision:** `source_note` is English-only; the Arabic counterpart is a separate follow-up, `exam-profile-note-arabic`, and the follow-up cites this entry.
- **Why:** `source_note` is a stored column with no Arabic counterpart, so an Arabic value needs a column and a migration.
- **Scope:** Exam profile.
- **Status:** Decided.

## 2026-12-02 - A stacked head must not carry its own copy of a module

- **Decision:** A head that stacks on another that already adds a module must not add its own copy; a head that carries two copies of one module is broken before it reaches a merge.
- **Why:** The peer-sync-mode stack, where the same module exists under two numbers and the two upper heads each added a byte-identical copy of it.
- **Scope:** Migrations.
- **Status:** Decided.

## 2026-12-02 - A head inherits main's migrations; only an added file can duplicate

- **Decision:** A head inherits what main has; only a file the head adds can duplicate on merge; a merge that removes a migration is a schema rollback.
- **Why:** The earlier reading that heads carried duplicate copies of main's modules was measured against the wrong base and is retracted.
- **Scope:** Migrations.
- **Status:** Decided.

## 2026-12-02 - A renumber hides from an add/delete filter

- **Decision:** A renumber hides from an add/delete filter.
- **Why:** `git log --diff-filter=AD` with default rename detection returns nothing for a commit that renames a migration file, because git reports it as R rather than as D plus A, so a head that renumbered a module reads as neither added nor deleted. Use `--no-renames` before concluding a head neither added nor deleted a module.
- **Scope:** Migrations measurement.
- **Status:** Decided.

## 2026-12-02 - A head never renumbers a migration

- **Decision:** A head never renumbers a migration; the number is assigned at merge as main's max+1, and any renumber commit in a head's history comes out in the rebase.
- **Why:** A rename of a file that is on main is a schema rollback that passes every gate: the file still exists, the array still has an entry, the id is still increasing.
- **Scope:** Migrations.
- **Status:** Decided.

## 2026-12-02 - A drop check runs with rename detection off as well as on

- **Decision:** A drop check runs with `--no-renames` as well as with rename detection.
- **Why:** A rename shows as R and is invisible to `--diff-filter=D`, so the deletion check alone cannot prove nothing was moved.
- **Scope:** Migrations measurement.
- **Status:** Decided.

## 2026-12-02 - The renumber pass was the lead's automation, not a lane defect

- **Decision:** The renumber pass and the id edits were an automation pass on the lead's side, and are recorded as that side's automation rather than as a defect in this lane.
- **Why:** Recorded so the history is accurate rather than attributing the change to the wrong side.
- **Scope:** Migrations history.
- **Status:** Decided.

## 2026-12-02 - A symbol referenced only by tests is not wired

- **Decision:** A symbol referenced only by tests is not wired, it is documented; where code with no production caller lives is decided by three cases.
- **Why:** A test that calls a function proves it runs, not that the product uses it. The three cases: test-only code lives in `tests/contracts` and never in `src`; implementation whose consumer is a named later head may live in `src` with the module carried as owed to that head; a module that will never have a caller is dead code and is deleted. The examples: `preflightWrite`, `isStorageFullError` and `clearCatalogCache` have no caller outside their tests, `shred.ts`'s exports are referenced nowhere outside that file, and a registry entry resolved to no file at all.
- **Scope:** Measurement, audits and module placement.
- **Status:** Decided.

## 2026-12-02 - A deletion screen states the item's size, not the space freed

- **Decision:** A screen that describes a deletion states the size of the item being deleted, not the amount that will be freed.
- **Why:** The size of the item is a verifiable fact; the amount freed is a prediction that dedupe, shared blobs and quota accounting can make wrong. Showing sizes is fine, predicting the outcome is not, and this recurs on every screen that shows what a deletion saves.
- **Scope:** Storage and any surface describing a deletion.
- **Status:** Decided.

## 2026-12-02 - An audit's negative is only as strong as its search

- **Decision:** An audit's negative is only as strong as the search behind it; search for the thing under other names, callers, mounts, constants and renders, not only the expected name.
- **Why:** Three negatives in one audit were wrong the same way, each because the search used the expected name for a thing that exists under another. A negative that came from one name is a hypothesis, not a finding.
- **Scope:** Audits and measurement.
- **Status:** Decided.

## 2026-12-02 - A deletion check runs head against its merge base

- **Decision:** A deletion check runs the head against its merge base, never against `origin/main`.
- **Why:** A head cut before main's latest migrations reports each of those migrations as a deletion it never made. Three instrument failures tonight shared one root cause: a comparison against the wrong reference, read as a fact.
- **Scope:** Deletion checks and audits.
- **Status:** Decided.

## 2026-12-02 - A test names the collection, not its members

- **Decision:** A test that names two members of a collection is a hand-counted number wearing a test's clothes; the collection is the fixture, so the test iterates it.
- **Why:** A named instance rots the moment a member is added, renamed or removed. The test keeps passing while covering less than it claims, and the number it encodes is never checked against the collection again.
- **Scope:** Exam partial-credit refusal and its tests.
- **Status:** Decided.

## 2026-12-02 - Proprietary licence, all rights reserved

- **Decision:** The repository is proprietary. `LICENSE` is replaced by an all-rights-reserved notice, copyright Abdelrhman Mohamed 2026, that grants no licence to anyone and names the prohibitions one per line: no copying, no modification, no redistribution, no derivative works, no commercial use, no sublicensing, no removing notices, and no use of the software or its source to train, fine-tune, distil, evaluate or benchmark machine-learning models or to build a dataset for that. It also states that no right is granted in the ideas, concepts, methods or designs described in the software. All 17 `package.json` files carry `"license": "SEE LICENSE IN LICENSE"` — chosen over `"UNLICENSED"` because it names the file that carries the terms, so npm and SPDX scanners read "proprietary, see LICENSE" rather than "unlicensed", and it stays correct if the terms are ever tightened. `THIRD-PARTY-NOTICES.md` is added and lists every LGPL, MPL and custom-licence dependency with its version. The README badge and its License section are updated to match.
- **Why:** The user asked (WhatsApp, 2026-12-02 02:25 EET) that nobody be able to steal the code, modify the project, republish it or take the ideas. On visibility he reversed inside a minute: private at 02:26:31, then "طب خلاص" at 02:27:08, then public at 02:27:12, then the strictest licence at 02:27:23. The last instruction wins and it is public plus the strictest licence, and this block records the reversal rather than a settled preference, because it is not one. MIT granted everyone everything, which is the opposite of what he wants.
- **Scope:** The whole `Agono0/learning-hub` tree: the licence text, every `package.json` license field, the third-party notices, and the README's licence statements. No product code changes.
- **Status:** Active.
- **Limits recorded with the decision, because they are part of it:** MIT was already granted to everyone who received an earlier snapshot, and it cannot be withdrawn from them; the two existing forks (`star4droid/learning-hub`, `ahmgomaa/learning-hub`) keep their MIT rights to the code as it stood. Copyright protects the expression, not the idea, so no licence stops someone reimplementing the concept from what they read. A public repo can still be forked through GitHub regardless of licence, which is why the README says so rather than the licence implying otherwise. The LGPL (libvips via sharp) and MPL (axe-core, lightningcss, web-push) dependencies are accepted as they are and are not to be swapped, rewritten or vendored in a modified form. `Agono0/gym-management-system` is not covered by this block; it is a four-author team project under Apache-2.0 and needs its own decision.

## 2026-12-03 - An arrow about reading order mirrors; a coordinate does not

- **Decision:** An arrow or chevron that means "next", "back", "open", "previous" or "continue" carries `rtl:-scale-x-100` (or `rtl:rotate-180`) on the icon, because it points along the reading direction; an icon that names an object or a machine action (undo, redo, reply, a media transport control) does not mirror. A hand-placed inset in a style object uses `insetInlineStart`, not `left`, whenever the bar or track it sits on sizes itself with `width`. Physical coordinates stay physical where the coordinate _is_ the surface: a canvas node, a projected graph position, a time axis, a numeric chart axis, a virtualised row pinned to both edges, an offscreen a11y honeypot, and a transform-centering pair (`left-1/2 -translate-x-1/2`) whose container is the element it centres on.
- **Why:** `<html dir>` follows the locale already, so flex, grid and logical utilities mirror by themselves; what stays broken in Arabic is exactly the physical residue a class ratchet counts plus the two things it cannot see - an arrow drawn pointing one way, and an inset written by hand. `left: 65%` on a bar that fills by `width` drifts to the far end in Arabic while the fill it annotates starts at the near end. The centering pair is the one physical inset that is correct in both directions: `left-1/2` with `-translate-x-1/2` measures from the same edge the transform pulls back toward, and converting only the inset would push the element a half-width the wrong way.
- **Scope:** `apps/web` navigation icons and inline insets; `apps/web/tests/rtl/mirrored-navigation.test.ts` is the ratchet, and `physical-direction-baseline.json` falls from 120 occurrences in 54 files to 8 in 7, each named above.
- **Status:** Active.

## 2026-12-03 - Built-in page starters are package data, and the new page button uses them

- **Decision:** The gallery's built-in starter set is static data in `packages/core/src/templates/builtins/` (six starters, English and Arabic, no artwork, no links out), addressed by an id prefixed `builtin:`. Three callers read it and none keeps its own copy: `GET /api/templates` lists the workspace's templates first and the starters after them, `POST /api/templates {action:'create-page'}` creates a page from a starter, and `POST /api/pages {starterId}` is the new page flow. A starter is never a `page_templates` row, so it cannot be saved over, versioned or deleted; delete answers 409 `built_in` rather than 404, because a caller was just shown the card.
- **Why:** PGS-124 promises "built in, personal and imported templates", and `page_templates.builtIn` was always false: a new workspace opened the gallery on "No templates yet", and the new page button posted `{title:'Untitled page'}`, so a learner's first minute in the product was an empty editor. The starters give that button something to create: a Cornell note, a lecture capture, a course hub, an exam plan, a reading note, a weekly review, each with the sections, prompts and review steps already written.
- **Scope:** `packages/core/src/templates/builtins/`, `apps/web/src/server/handlers/templates/route.ts`, `apps/web/src/server/handlers/pages/route.ts`, `apps/web/src/components/pages/NewPageStarterPicker.tsx`, `PageWorkspace.tsx`, `TemplateGallery.tsx`, their tests. No migration, no schema change, no new dependency.
- **Status:** Active.
- **Not decided here:** whether a starter may also create child pages or seed cards. It does neither; a starter writes one page body.

## 2026-12-05 - Lexicon checks match whole words, in every script

- **Decision:** A cue, risk phrase or audit marker in the Feedback Studio and the Implementation Intentions rubric counts only when it stands as a whole word or phrase, judged with Unicode letter and digit lookarounds. ASCII `\b` is not used for this: it sees no boundary around an Arabic word. Text is folded with `normalizeArabic` before matching, and an Arabic cue may wear the article "ال".
- **Why:** Substring matching read "deadline" as a specific reference, "wince" as a reason and "checkout" as a verification prompt, and non-English feedback matched nothing at all, so Arabic feedback scored as English task feedback with zero confidence. Scores for English text change only where a marker used to match inside a longer word.
- **Scope:** `packages/core/src/feedback-studio`, `packages/core/src/implementation-intentions`. Not the other engines.
- **Status:** Active.
## 2026-12-05 - A vault version is a whole body under its own wrapped key, and the cap is a count

- **Decision:** A saved version of a private vault item is the whole body sealed under a fresh content key, and that content key is wrapped by the item key with the vault, the item and the version number as associated data. Identical content is recognised by a keyed fingerprint of the plaintext before anything is sealed, so a save that changes nothing writes no version. The number of versions an item keeps is a count of 200 by default, adjustable between 10 and 200, and a pinned version is never dropped by it.
- **Why:** ENC-380 rules 1 and 2 ask for a full body per version and a key per version, and both fall out of the same choice: rotating the item key rewraps 32 bytes per version instead of re-encrypting every body, and an old version opens with the key the person still has rather than a diff against a body they may have lost. Binding the version number means a stored row cannot be renumbered or moved to another item without failing the tag, which is what makes the list's ordering trustworthy. The count over a duration follows ENC-1079's recorded ruling: a count is deterministic and visible, an age rule makes versions vanish for age rather than replacement, and copy that states retention in days promises something the enforcement cannot show.
- **Scope:** `packages/core/src/private-vault/versions.ts`, `packages/core/tests/vault-versions.test.ts`, the `vault_item_versions` table (migration 717), `packages/db/src/repos/vault-versions.ts`, `apps/web/src/components/VaultHistoryPanel.tsx`, and the `vault-items` i18n lane in both locales. No existing table changes shape and no dependency is added.
- **Status:** Active.
- **Not decided here:** ENC-382's 365-day retention default, which the same ruling supersedes and which this change does not build. If a time-based deletion policy is ever wanted it needs its own entry and its own enforcement, because a duration hidden inside the count rule is exactly the silent loss ENC-1079 argues against.


## 2026-12-06 - Account browse of a Drive is not requested; an embed is a URL a person hands us

- **Decision:** The app does not ask for a Drive-wide read scope and does not browse a connected account's files. A Drive file reaches a page the way any other embed does: the person pastes its link, the host is recognised, and the sandboxed frame renders it. BLK-053.3's "account browse" half is decided against, not deferred.
- **Why:** Browsing an account needs an OAuth grant that reads every file the account can see, held by a product with no evidence that anyone wants to browse rather than paste. The narrow permission story is the harder thing to get back: once the grant exists it is in every consent screen and every security review, and it buys a feature that a pasted link already covers. The spec's own rule asked for a decision record before any browse work; this is that record.
- **Scope:** `packages/core/src/blocks/embeds.ts` and `apps/web/src/components/pages/editor/renderers/EmbedBlock.tsx` keep their paste-a-link path unchanged. No OAuth scope, no Drive client, no new dependency, no migration.
- **Status:** Active.
- **Not decided here:** what happens if a real user asks to browse their Drive. That reopens on evidence of the request, and the grant is reviewed on its own terms then.

## 2026-12-07 - The server version list is not built, and here is what it would require

- **Decision:** The history of a private vault item stays on the device, in `lh.private-vault.v1` through `apps/web/src/lib/private-vault-controller.ts`. No route reads `packages/db/src/repos/vault-versions.ts`, the `vault_item_versions` table or migration 732, and they are not deleted: unwired code does not get removed here, it gets wired. Nothing about this is urgent, and no route is written until the five points below are decided.
- **Why:** The 2026-12-05 record above decides how a version is sealed and how many an item keeps; it does not ask for a database-served list anywhere, and the panel's own copy - history goes with the vault - describes a local list. The panel, both refusals and the count are reachable on `/private-vault` today, so the missing piece is not a surface. What is missing is a design that can answer the five points below without producing a second list that disagrees with the first, which is the failure the record's "one list" language exists to prevent.
- **Scope:** This entry only. `packages/core/src/private-vault/versions.ts`, `packages/db/src/repos/vault-versions.ts`, the `vault_item_versions` table, migration 732, `apps/web/src/lib/private-vault-controller.ts` and `apps/web/src/components/VaultHistoryPanel.tsx` are unchanged by it. No route, no client, no migration, no dependency.
- **Status:** Active.
- **Not decided here:** the five constraints a server list has to settle first.
  1. **Sealing shape.** The 2026-12-05 record seals each version under a fresh content key wrapped by the item key, with the vault, the item and the version number as associated data. The device store does not: it keeps revisions under the item key, and `VersionRecord.sealed` is absent for exactly that reason. Uploading a device's versions as they are would import a shape the record rejects, so a first upload has to re-seal every version at unlock, where the plaintext and the key are in memory. That is a re-seal of every version on every device, not a copy.
  2. **Version numbers.** Because the version number is bound as associated data, the server cannot renumber what it receives. Either the client keeps its numbers and the server accepts client-assigned versions under a per-item uniqueness rule, or the upload re-seals with numbers the server assigns. Both are workable; they are not interchangeable, and the choice has to be made before the payload is designed.
  3. **The count's scope.** `vault.history.limit` is a device-scoped setting today (`packages/core/src/settings/registry.ts`, `scope: 'device'`). A server that enforces the pin limit and the count needs a workspace-scoped number, or two devices disagree and the server has nothing to enforce. Moving the setting is a user-visible change of its own.
  4. **The fingerprint.** "Identical content writes no version" is a keyed fingerprint of the plaintext, computed before sealing. The server holds no plaintext, so the check stays a client rule and the server has to tolerate receiving a save it already holds, which means the dedupe cannot be the server's guarantee.
  5. **Migration on unlock.** "A device's local versions upload once, then the server is the truth" needs a policy the app does not have: what happens to a device that has not been unlocked since the change, to a version the server refuses, to a device that uploads twice, and to a restore that writes a version while another device is uploading. Until that policy exists, a first upload can lose history, which is the one outcome the record rules out.
