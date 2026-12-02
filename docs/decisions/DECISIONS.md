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

## 2026-12-02 - Proprietary licence, all rights reserved

- **Decision:** The repository is proprietary. `LICENSE` is replaced by an all-rights-reserved notice, copyright Abdelrhman Mohamed 2026, that grants no licence to anyone and names the prohibitions one per line: no copying, no modification, no redistribution, no derivative works, no commercial use, no sublicensing, no removing notices, and no use of the software or its source to train, fine-tune, distil, evaluate or benchmark machine-learning models or to build a dataset for that. It also states that no right is granted in the ideas, concepts, methods or designs described in the software. All 17 `package.json` files carry `"license": "SEE LICENSE IN LICENSE"` — chosen over `"UNLICENSED"` because it names the file that carries the terms, so npm and SPDX scanners read "proprietary, see LICENSE" rather than "unlicensed", and it stays correct if the terms are ever tightened. `THIRD-PARTY-NOTICES.md` is added and lists every LGPL, MPL and custom-licence dependency with its version. The README badge and its License section are updated to match.
- **Why:** The user asked (WhatsApp, 2026-12-02 02:25 EET) that nobody be able to steal the code, modify the project, republish it or take the ideas. On visibility he reversed inside a minute: private at 02:26:31, then "طب خلاص" at 02:27:08, then public at 02:27:12, then the strictest licence at 02:27:23. The last instruction wins and it is public plus the strictest licence, and this block records the reversal rather than a settled preference, because it is not one. MIT granted everyone everything, which is the opposite of what he wants.
- **Scope:** The whole `Agono0/learning-hub` tree: the licence text, every `package.json` license field, the third-party notices, and the README's licence statements. No product code changes.
- **Status:** Active.
- **Limits recorded with the decision, because they are part of it:** MIT was already granted to everyone who received an earlier snapshot, and it cannot be withdrawn from them; the two existing forks (`star4droid/learning-hub`, `ahmgomaa/learning-hub`) keep their MIT rights to the code as it stood. Copyright protects the expression, not the idea, so no licence stops someone reimplementing the concept from what they read. A public repo can still be forked through GitHub regardless of licence, which is why the README says so rather than the licence implying otherwise. The LGPL (libvips via sharp) and MPL (axe-core, lightningcss, web-push) dependencies are accepted as they are and are not to be swapped, rewritten or vendored in a modified form. `Agono0/gym-management-system` is not covered by this block; it is a four-author team project under Apache-2.0 and needs its own decision.
