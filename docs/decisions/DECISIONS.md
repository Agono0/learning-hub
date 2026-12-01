# Decisions

The single place decisions live. Both sides of the push read and append here.

**This file is append-only.** Newest at the end. Each block carries a date and four fields: Decision, Why, Scope, Status. Never edit or delete an existing block; if a decision changes, append a new block that supersedes it and say which one it supersedes.

**A ruling here outranks a ruling in a chat.** If a chat and this file disagree, this file wins. If a decision is made in a chat and is not here, it is not yet a rule.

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

## 2026-12-02 - This file records decisions; it does not outrank a person

- **Decision:** A ruling recorded here is the record of a decision, not a constitution. It does not outrank a current instruction from the user's channel or from the agent coordinating the work. When a block here conflicts with a current instruction, the block loses and is amended by appending a new block that names which one it supersedes.
- **Why:** The header said a ruling here outranks a ruling in a chat, which would let a repo file grant itself authority over the people working in it. Authority comes from the person, not from the document that records what they decided.
- **Scope:** Every lane and both integration sides.
- **Status:** Active.
