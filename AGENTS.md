# AGENTS.md — operating manual for Learning HUB

**Read this before changing anything.** It is written for AI coding agents and
applies equally to humans.

> **⚠️ OWNER RULE — NON-NEGOTIABLE FOR EVERY AGENT (see rules 14 & 17):**
> locally you may ONLY run `npm run typecheck`, `npm run lint`, and
> `npm run format:check`, and the tests for what you changed (`npm test`, or the
> suite you touched). Never build locally (`npm run build`, `app:build`,
> `android:build`, `web:tauri`, `worker:deploy`): builds have no local gate.
> **CI has been paused on this repo since 2026-12-03**, so the local gate is the
> gate until it comes back; when CI is re-enabled, CI green is the gate again.
>
> **Where local runs are not allowed, every instruction to run something in this file reads as
> conditional.** The owner's standing order can close the box: no gate, generator, typecheck, test,
> scanner, door, build or script. Then reading, editing, git and the GitHub API are the whole of the
> work, and the pull request body says which checks could not be run and what was checked instead -
> "verified by reading, nothing run" is a complete body (rules 15 and 17). The command in any rule
> below is the proof where the toolchain may be run and local runs are allowed, and this paragraph is
> the other half of every one of them.

This file tells you what this project is, the rules that
keep it from breaking, and the exact recipes for common changes. When this file

> and your instincts disagree, this file wins; when this file and the code
> disagree, the code wins — then fix this file in the same change.

---

## 1. What this project is

Learning HUB is an all-in-one, research-backed learning system: spaced
repetition (FSRS-6), curricula you can import from any AI, a practice engine,
mastery tracking (BKT + Elo), focus/habit/motivation tools, notes, reading and
AI tutors. It ships as:

| Target            | Runs                                        | Backend                                   | Database                               |
| ----------------- | ------------------------------------------- | ----------------------------------------- | -------------------------------------- |
| Web               | `npm run dev`                               | Next.js route shims → handlers (Node)     | better-sqlite3, `data/learning-hub.db` |
| Windows / Android | Tauri 2 (`apps/native`)                     | **same handlers** in a webview Web Worker | sqlite-wasm on OPFS                    |
| Agents            | `apps/mcp` (MCP), `apps/cli`, `apps/server` | same `packages/*`                         | same DB                                |

One codebase, every platform. Why: [docs/adr/0001](docs/adr/0001-one-codebase-hub-worker.md).

## 2. Repo map

```
packages/core         Pure domain logic + zod schemas. NO I/O. Bottom of the graph.
  src/<domain>/        New domains live in folders…
  src/<domain>.ts      …with a thin public entry → @learning-hub/core/<domain>
packages/db           The ONLY SQLite writer: schema.ts, migrations/, repos/, review-service.ts
packages/ai-adapters  The ONLY AI-SDK importer (providers, networkFetch seam)
apps/web
  app/<page>/page.tsx  Pages (client components)
  app/api/**/route.ts  Thin shims → src/server/handlers (web target only)
  src/server/handlers  Runtime-neutral backend (Request → Response)
  src/hub/             In-webview backend for native apps (worker, registry, protocol)
  src/lib/transport.ts THE only way UI talks to the backend
  src/ui/              Shared UI kit — use it
  src/components/      App shell + navigation model (nav.ts)
apps/native           Tauri 2 shell (thin Rust: dialogs, fs, http, notifications)
apps/mcp | cli | server  Other hosts over the same packages
apps/worker          Cloudflare worker: rooms, boss raids, library share (deploy: npm run worker:deploy)
apps/extension       Browser extension: quick-add cards, save-to-read, friction capture (M21)
docs/                 Architecture, ADRs, native, curriculum, learning science
scripts/              Build/dev tooling (new-feature, tauri-web, tauri-android…)
```

**Dependency rule** (never invert it):
`apps/* → packages/{core,db,ai-adapters}`, `db → core`, `ai-adapters → core`,
`plugins → core` only. `core` imports nothing app-specific and never `ai`.
`apps/worker` uses `packages/db`-adjacent types only.

## 3. Hard rules — never break these

1. **No raw `fetch` in UI code.** Use `apiGet / apiSend / apiUpload / apiStream / apiDownload`
   from `@/lib/transport`. Raw fetch silently breaks the native apps.
2. **Handlers are runtime-neutral.** No static `node:*`, `fs`, `path`, `better-sqlite3`
   imports in `src/server/handlers`, `src/hub`, `src/lib` (ESLint-enforced). Node-only work
   goes behind a dynamic `import()` + runtime check, or an injected port (see `src/server/storage.ts`).
3. **Every API route is registered** in `apps/web/src/hub/handlers-registry.ts`
   (test-enforced by `apps/web/tests/hub-registry.test.ts`).
4. **Schema changes = `schema.ts` + a migration** in `packages/db/src/migrations/`.
   Never edit/renumber a shipped migration. Never drop/rename a column without an ADR.
5. **zod at every boundary** (HTTP bodies/queries, MCP args, imports, AI replies, plugin defs).
6. **Multi-row writes are transactional** (`withTransaction`) — async work before, events after commit.
7. **One grading path.** Card/exercise grades go through `executeReview` /
   `executeBatchReview` (`packages/db/src/review-service.ts`). Never update FSRS/XP/mastery by hand.
8. **Append-only tables stay append-only:** `revlog`, `xp_events`, `friction_events`, `elo_events`.
9. **Every AI feature has a manual mode** (works with provider `none`; test-enforced).
10. **Never change the native origin**: `identifier` or `useHttpsScheme` in
    `apps/native/src-tauri/tauri.conf.json` — users' data lives in OPFS scoped to it.
11. **Untrusted content never renders as HTML.** Use `<Markdown>` from `@/ui` (no raw HTML).
12. **Never commit secrets or build output** — keystores, `.env`, `target/`, `.next*/` (see `.gitignore`).
13. **Don't weaken tests to make them pass.** Fix the code, or explain in the PR why the test was wrong.
14. **Autonomous push & zero breakage.** Always push changes autonomously without waiting for routine confirmation. Strictly verify before pushing with the LOCAL gate (rule 17): `npm run typecheck`, `npm run lint`, `npm run format:check` (advisory today - see rule 17), plus the tests for what you changed while CI is paused. **Where local runs are not allowed (the owner rule at the top of this file), the gate is what you read and the PR body says which of those four could not be run and what was checked instead** - the push is not held for a command the box may not run. When CI is re-enabled the tests go back to CI and the local gate is typecheck, lint and format again.
15. **A green gate before merge.** While CI is paused (since 2026-12-03), merge only on a green local gate. A PR body states what was run and what was not, plainly: "verified by reading, nothing run, counts come from the door at landing" is a correct and complete body. Pass counts in a landing record come from the door at landing — the door's output is the record, and the author's claim is not. A check that could not complete is reported as killed with the reason it died — killed is neither a pass nor a failure, so say which. When CI is re-enabled this rule returns to CI green before merge: wait for every GitHub Actions check on the head commit to finish and verify that it succeeded, and never merge while CI is running, failing or cancelled. While CI is paused a PR's head commit has zero check-runs - `GET /repos/<owner>/<repo>/commits/<sha>/check-runs` returns `total_count: 0` - which is the paused state and not a pass, so a lane that says it is waiting on checks is waiting on nothing.
16. **Continuous pipelined productivity.** While a check runs — CI while it is enabled, or a long local suite while it is paused — do not wait idly. Immediately advance to the next priority task, feature, or verification on the project in parallel.
17. **The local gate while CI is paused (applies to every agent).**
    CI has been paused on this repo since 2026-12-03, so the local gate is the gate. It is a
    permission, never an obligation: lanes may run `npm run typecheck`, `npm run lint`,
    `npm run format:check` and the tests for the files they changed, and a body that says none of
    them was run is still a complete body (rule 15).
    **`npm run format:check` is advisory today, not part of the gate.** The tree
    fails it, so no push is failed by it, and `scripts/run-checks.mjs` does not
    run it. Run it if you like, and say what it reported rather than leaving it
    out; the whitespace-only pass that makes the tree pass is tracked on #3419,
    and it adds `format:check` to the gate in the same change. Remove this
    paragraph there.
    No agent runs a build locally: `npm run build`, `web:tauri`, `app:build`,
    `android:build`, `worker:deploy` have no local gate and do not run on the machine.
    On a box with about 2 GB of RAM the `apps/web` typecheck cannot complete (every partition is
    killed, exit 137, before any diagnostics). Report it as did-not-fit, not as clean; see
    `docs/BUILD-MEMORY-CEILING.md`. A check that cannot complete on the machine is reported as
    killed, with its peak and the reason: killed is not a pass and not a failure.
    When CI is re-enabled the CI gate returns: typecheck, lint and format stay local and the tests
    run in CI again.
18. **Pull before push.** Other agents work on this repo concurrently. Before
    every push: `git fetch` origin, rebase/merge your branch onto
    `origin/main`, and resolve any conflicts locally. Where local runs are
    allowed, re-run the LOCAL verification gate (rule 17: typecheck + lint +
    format:check) first; where they are not, the fetch-and-rebase is still
    required and the PR body says the gate was not run. Then push.
    Never force-push shared branches.
    **Before opening or updating a PR, run `node scripts/check-branch-base.mjs`.**
    It prints how far the branch is ahead of and behind `origin/main`, and
    refuses a branch that is behind at all or ahead by more than the commits
    meant for it. A worktree at an old base is clean, so `git status` says ready
    while the diff a reviewer sees is not the change that was written. Where a
    local script may not run, ask the same question with git - `git rev-list
    --left-right --count origin/main...HEAD` - and put the two numbers in the PR
    body.
19. **Delete merged branches locally.** After any branch is successfully
    merged on GitHub, delete the branch locally (`git branch -d <branch>` or
    `git branch -D <branch>`) to save space and keep the repository clean.
    Never delete branches on GitHub — only clean up the local clone, leaving
    `main` as the sole persistent local branch. The reason is that a remote
    branch is the only pointer to its commits if a merge is later reverted, a
    squash is redone, or someone needs the original shape of a change; a stale
    branch costs nothing, and deleting one through the API is irreversible. A
    cleanup instruction that does not say local means local.

    **Observed, not a rule somebody set:** the remote refused a push to a branch named
    `test/capture-organize-archive-store` with `remote rejected ... (failed)` and no further
    detail, and the same commit pushed to `fix/capture-organize-archive-store` on the first try.
    Which layer refuses it is not known from that message, so treat this as an observation to test
    rather than a naming rule to rely on; a lane that believes it is a rule will not try the next
    prefix.
20. **A filter that can match everything proves nothing.** When a check filters on a field that can be
    null or empty, the empty value matches every row and the check clears work it never looked at.
    Confirm the filter can tell the two apart before you trust what it cleared. Example: `git log
    --since=<verdict time> -- <paths>` with the paths taken from a JSON field that is null on many
    commits matches every commit, so "a commit touched this file after the verdict" was true for
    nearly every issue the check was run on, and the count it produced was worthless.

21. **A folded close lands once, not twice.** Re-applying a close onto a
    `main` that has since gained the same change produces a duplicate rather
    than a conflict, and a duplicate of a returning block is silent: the first
    return wins and the second never runs, so it compiles and passes every
    gate while its contents are dead. Check that there is exactly one of the
    thing, not that your change is present.

22. **An issue search is not a pull-request search.** Before you branch on an
    issue, list the open pull requests - drafts included - and check them for the
    issue number in the title, in the branch name, and in the files the issue
    names. An issue that reads as unstarted can already have a draft against it,
    and no issue-level search will ever show you that draft: the issue text keeps
    saying nobody has rendered it, sent it, or fixed it, because nobody has edited
    the issue. Two of three picks in one afternoon duplicated an open draft for
    exactly this reason, and one of the duplicates reached the owner's copy queue
    before anyone noticed. Search the issues and the tree for what is missing;
    fetch the open branches for what is already being built.

23. **A PR that resolves an issue ends its body with `Closes #<n>`, and knows
    what that does not do.** Twelve of the last thirteen landings named their
    issue only in the title and in prose, which GitHub does not read, so the
    issue stayed open through the merge. And a PR landed by pushing its commit
    and closing the PR rather than merging never fires the line at all: close
    that issue by hand, naming the landed sha.

24. **A merge payload is a file, not a shell expression.** Build every merge
    payload into a file and validate it with `jq -e` before sending. An empty
    body is not an error to the API, it is a silent default to
    `merge_method: merge` - which is how #7837 landed as a merge commit instead
    of a squash: a `jq -n` whose program was built with shell interpolation
    failed to parse, the redirect left an empty file behind, and `curl -d @file`
    sent nothing at all. The merge succeeded, so nothing failed loudly; the only
    trace was the shape of the commit on `main`.

    It happened twice in one day. `5b644f572` in the morning, from a `jq -n` whose program failed to
    parse; `3883c5621` (#8183) in the afternoon, from a payload file that was never written at all -
    the call that would have built it exited early on a stale head, and the retry sent `-d @path` at a
    path that did not exist. So check the file, not the program that builds it, in the same line as
    the call:

    ```
    test -s /tmp/merge.json && jq -e '.merge_method=="squash"' /tmp/merge.json >/dev/null && \
      curl --fail-with-body -X PUT ... -d @/tmp/merge.json
    ```

25. **Set the repo-local identity before the first commit.** `/etc/gitconfig` on this box
    carries `Instinct Agent <agent@instinct.com>`, which `check-commit-identity` refuses. Amend
    to the owner address, and set it in the clone before the first commit rather than after the
    refusal:

    ```
    git config user.name "Abdelrhman Mohamed"
    git config user.email "100796146+Agono0@users.noreply.github.com"
    ```

    It is the same class as rule 24: a default that is silently wrong, caught only by a gate, or
    worse, not caught at all. Two lanes hit it in one afternoon and one nearly landed a refused
    commit.

    Name it on the command as well, because a fresh clone has no local config and the default it
    inherits is the one the check refuses:

    ```
    git -c user.name="Abdelrhman Mohamed" \
        -c user.email="100796146+Agono0@users.noreply.github.com" commit -F /tmp/msg.txt
    ```

    Do not count on the hook to catch it. In this environment `GIT_CONFIG_PARAMETERS` sets
    `core.hookspath=/dev/null` at command-line scope, and a repo-level `core.hooksPath` cannot
    override that scope, so `.husky/*` runs nowhere until the variable is cleared for the command.
    Nothing sits between the lane and a wrong commit.

26. **Every landing carries the four `Landed-*` trailers and nothing else trailer-shaped.** The owner
    banned co-authors on 2026-12-01; in his words, never credit a placeholder co-author again, whatever
    name follows it. Nothing in this repository stops a breach: every workflow here is disabled, so the
    refusal in `landing-stamp.yml` rejects a bad push the day Actions is turned on and rejects nothing
    today. The procedure is the enforcement, and it is three steps, done every time:
    1. **Send an explicit `commit_message` on every merge.** Never let GitHub compose it. When no message
       is given it writes the title, the `(#<n>)` and a `Co-authored-by` naming the branch's commit
       author, which is how 26 of the 80 landings in the first window came to be missing the trailer
       set and carrying an extra trailer at the same time.
    2. **Author branch commits as `100796146+Agono0@users.noreply.github.com`**, the account-linked address
       `scripts/land.mjs:112` uses. An unlinked bot identity is the second author GitHub credits:
       `d855e4569` (#4641) carries `Co-authored-by: Instinct Agent <agent@instinct.local>` for exactly
       that reason.
    3. **Write the message as** the title, one short paragraph saying why, then `Landed-By: Agono0`,
       `Landed-Side: instinct`, `Landed-PR: #<n>` and `Landed-Head: <the full 40-character head sha>` as
       the last paragraph, and nothing else trailer-shaped anywhere - no `Co-authored-by`, `Signed-off-by`,
       `Reviewed-by`, `Change-Id`, and no `Closes #<the pull request itself>`.
    4. **Split the message the way the API takes it.** `commit_title` is the title and nothing else;
       `commit_message` is the paragraph and the four `Landed-*` lines and does **not** begin with the
       title. Passing the title in both places is the natural misreading of "write the whole message",
       and GitHub then keeps both: the landed commit opens with the title twice before the paragraph.
       `763a907d4` and the share lane's landing both did it that way. A message already on main with the
       title twice stays - history is not rewritten for it - and the next landing is right.
    Do not audit these by author: every lane commits under that same address, so `git log --author=`
    selects the whole repository. Count by merge path, meaning the absence of the trailers. 26 of the
    80 landings in the first window were like that, naming 5 different commit identities between
    them, so this is not one person's habit.

27. **A ship script stages explicit paths, never `git add -A`.** A dirty worktree plus a sweep is a commit
    nobody described: the script stages work that is deliberately being held back, reports success, and the
    reviewer reads a diff wider than the change the pull request names. So the script names its files, and
    before it commits it asserts that `git status --porcelain` equals exactly that list. Three lanes hit this
    on 2026-12-08; one landed five held-back edits inside a migration pull request, which put a writer
    answering `null` against a `NOT NULL` column on `main` until it was reverted two minutes later.

28. **A table rebuild turns foreign keys off before `BEGIN`, and verifies they came back.** SQLite runs
    an implicit `DELETE FROM` before a `DROP TABLE` when foreign keys are on, so a rebuild of a parent
    cascades into its children - and it raises nothing. Measured on a scratch database with `sources`
    and the six tables that reference it, rows in every one, `PRAGMA foreign_keys = ON` and
    `defer_foreign_keys` inside the transaction:

    ```
    BEFORE (fk on, pragma inside): no error; counts
      {'sources': 3, 'highlights': 0, 'reading_books': 0, 'reading_book_chapters': 0,
       'reading_book_pages': 0, 'reading_positions': 0, 'sq3r_sessions': 0}
    ```

    Every child row gone, exit status zero. `PRAGMA foreign_keys` is ignored inside a transaction, so
    it goes off **before** the transaction and back on in a `finally` - a migration that throws must
    not leave the connection running without FK checks for its lifetime - and the restore is verified
    rather than assumed. `Migration.foreignKeysOff` and `packages/db/src/migrations/rebuild-nullable.ts`
    are the shapes; `client.ts` does the same around its own rebuild. **The one case where the default
    is wrong:** a rebuild that relies on cascade behaviour to clean up rows does nothing with the pragma
    off, so such a step must not declare `foreignKeysOff` and has to clean up explicitly.

29. **A baseline may shrink at land time, never grow.** `scripts/lib/regenerate-generated.mjs` regenerates
    the class A artefacts before a landing commits, and a baseline is not an artefact. An artefact is a
    function of the tree, so rewriting it loses nothing. A baseline is a record of accepted debt, so
    rewriting it at land time erases a decision nobody made and calls it maintenance: the route baseline
    would have been rewritten with 1029 undeclared routes that way, and the landing would have reported
    it as upkeep (#8438). Shrinking is progress and the generator's own `--check` proves it; growth
    refuses the landing with the field, the counts and the entries that would be added, and leaves the
    decision to whoever reads it. **A baseline added to `scripts/generated-paths.json` must be registered
    in `BASELINES` in that module**, or the pass will treat it as an artefact and rewrite it.

### A grep hit is a mention, not a fact

**Open the file and find the line that acts.** A string appearing where the answer was is not the
answer. Two cases produced this rule in one day: a repo file that mentions `workspace_page_bodies`
and only ever reads it, taken for a writer and nearly chosen as the place to test a trigger; and a
test whose name says it covers a gate that no code invokes. Both are the same error at different
layers.

**The other half: a grep miss is not an absence when the name arrives through `export *`.** A
barrel that re-exports a module brings every name in it into scope without naming any of them, so
searching the barrel's own file for a table or a function finds nothing while callers import it
successfully. `quickCaptures` is exported from `@learning-hub/db` and `db.quickCaptures` works, and
`grep quickCaptures packages/db/src/index.ts` returns nothing, because the index does
`export * from './schema'` and `schema.ts` does `export * from './schema/15-...'`. A lane that
trusts the miss concludes the table is unused. Follow the `export *` chain before deciding a name
is absent.

### Rule enforcement table

| Rule | Statement                           | Enforcement mechanism                                                                                                                           |
| ---- | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | No raw `fetch` in UI code           | ESLint `no-restricted-syntax` on `apps/web/{app,src/{components,ui,platform}}`                                                                  |
| 2    | Handlers runtime-neutral            | ESLint `no-restricted-imports` (Node builtins banned in web handlers/hub/lib)                                                                   |
| 3    | API routes registered in hub        | Test: `apps/web/tests/hub-registry.test.ts`                                                                                                     |
| 4    | Schema changes = migration          | Idempotent migration runner (`packages/db/src/migrations/index.ts`) + DDL clone tests                                                           |
| 5    | zod at every boundary               | Zod validation in `readJson`, `readQuery`, MCP argument schemas, CLI inputs                                                                     |
| 6    | Multi-row writes transactional      | `withTransaction` sync wrapper + SQLite `BEGIN IMMEDIATE`                                                                                       |
| 7    | One grading path                    | Structural guard (`packages/db/tests/rules-guard.test.ts`) + `review-service.ts` / `mastery-service.ts`                                         |
| 8    | Append-only tables stay append-only | Structural guard (`packages/db/tests/rules-guard.test.ts` asserts no UPDATE/DELETE on revlog, xp_events, etc.)                                  |
| 9    | Every AI feature has manual mode    | Test: `apps/web/tests/manual-mode-surface.test.ts` & `apps/web/tests/search-nl-api.test.ts`                                                     |
| 10   | Never change native origin          | Code review + OPFS storage scope invariant                                                                                                      |
| 11   | Untrusted content never raw HTML    | `<Markdown>` sanitizer from `@/ui` (ReactMarkdown with no dangerous HTML)                                                                       |
| 12   | Never commit secrets                | Pre-commit git hooks, `.gitignore`, secret-stripping in `backupAll`                                                                             |
| 13   | Don't weaken tests to pass          | CI pull request review & conventional commits                                                                                                   |
| 14   | Autonomous push & zero breakage     | Local gate before push = `npm run typecheck` + `npm run lint` + `npm run format:check` + tests for what changed (rule 17, while CI is paused)   |
| 15   | A green gate before merge           | Local gate green on the head commit while CI is paused; `gh pr checks` green once CI is re-enabled                                              |
| 16   | Continuous pipelined productivity   | Overlap active development cycles while the pending PR's check runs, local or remote                                                            |
| 17   | Local gate while CI is paused       | Pre-push gate = typecheck + lint + format:check + the tests for what changed; builds never run locally; CI takes the tests back when re-enabled |
| 18   | Pull before push                    | no force-pushes; `node scripts/check-branch-base.mjs` refuses a branch behind the base or ahead by more than its own commits |
| 19   | Delete merged branches locally      | Post-merge local cleanup (`git branch -d`) after PR is merged on GitHub; never delete remote branch on GitHub                                   |
| 20   | A filter can distinguish            | Code review: count what the filter matched before reading it as cleared                                                                         |
| 21   | A folded close lands once           | Read the file, not the diff: exactly one of each returning block. A parse check proves it compiles, not that it runs                            |
| 24   | Merge payload is a file, validated  | `test -s` and `jq -e` on the payload file before every `PUT /pulls/<n>/merge`; a squash merge's commit subject ends `(#<n>)`, a merge commit's starts `Merge pull request`. Two merge commits in one day (`5b644f572`, `3883c5621`) from a payload that was empty or missing |
| 25   | Commit identity is the owner's      | `git -c user.email=100796146+Agono0@users.noreply.github.com` on every commit; `check-commit-identity` refuses the `Instinct Agent <agent@instinct.com>` default that `/etc/gitconfig` supplies, and the hooks that would run it are disabled by `GIT_CONFIG_PARAMETERS` |
| 26   | Every landing carries the four trailers | `landing-stamp.yml` refuses a missing `Landed-*` set and any foreign trailer on every push to main; `scripts/land.mjs` refuses both at the door |
| 27   | A ship script stages explicit paths | The script names its files and asserts that `git status --porcelain` equals exactly that list before it commits; no CI check catches a sweep, so the procedure is the enforcement |
| 28   | A rebuild turns foreign keys off outside the transaction | `Migration.foreignKeysOff` makes `runMigrations` toggle `PRAGMA foreign_keys` around the step and restore it in a `finally`, verified; 816 and 817 run `PRAGMA foreign_key_check` in `verify` and throw naming the first broken table |

## 4. Workflow

1. **Understand first.** Read the files you'll touch and their tests. Search for an existing
   helper before writing one (`packages/core/src`, `src/lib/api.ts`, `src/ui`).
2. **Plan small, atomic steps** — each one builds and passes on its own.
3. **Implement** following the recipes below. Pure logic in `core`, persistence in `db`,
   transport in handlers, presentation in pages.
4. **Document as you go:** JSDoc on every export (what + why + units/invariants; cite the
   research for learning-science rules). Update the relevant `docs/*.md`.
5. **Test** (see §6) — add tests for every new function/route.
6. **Commit atomically** with Conventional Commits (commitlint-enforced):
   `feat(core/curriculum): add LHCF slug validation` — one logical change per commit.
7. **Pre-merge checklist:** `.github/pull_request_template.md`.
8. **Autonomous push & verification:** Verify locally (`npm run typecheck`, `npm run lint`, `npm run format:check`, and the tests for what changed — **never build locally**, rule 17), then `git fetch` + rebase/merge onto `origin/main` (rule 18), push branch and open PR autonomously. While CI is paused, the local run is what verifies the change; once CI is re-enabled, CI verifies it.
9. **Green gate before merge:** While CI is paused, verify the local gate on the head commit and put its counts in the PR body, with any killed check named as killed. Once CI is re-enabled, verify remote GitHub Actions completion (`gh pr checks`) instead, and never merge while CI is running or failing.
10. **Pipelined productivity:** While the pending PR's check runs — remote CI, or a long local suite while CI is paused — immediately begin the next task or feature in parallel.
11. **Post-merge local cleanup:** After any branch is successfully merged on GitHub, switch to `main`, pull latest, and delete the branch locally (`git branch -d <branch>`) to conserve disk space (rule 19). Do not delete the branch on GitHub.
12. **A draft PR is marked ready with GraphQL, not REST.** `POST /repos/{owner}/{repo}/pulls/{n}/ready_for_review` does not exist and answers 404; the `markPullRequestReadyForReview` mutation is the only path, so a 404 there is a missing endpoint rather than a permission problem.

13. **Whoever merges writes the four trailers, and nothing else that looks like one.** (The rule is §3 rule 26; this step is how a lane applies it - §3 rule 13 is
    "Don't weaken tests to make them pass", and lanes have looked there and found the wrong rule.) A squash message
    on `main` ends with `Landed-By: Agono0`, `Landed-Side: instinct` (or `bro`), `Landed-PR: #<n>`,
    `Landed-Head: <the full 40-character head sha>`, in that order, as its own final paragraph. This
    binds the lane that merges its own PR, not only the shared lander: `.github/workflows/landing-stamp.yml`
    walks every first-parent commit after `CUTOVER_SHA` on each push, so one unstamped merge is a red
    job on every push from then on, and `main` is not rewritten to fix it. Nothing else that looks like a
    trailer may appear anywhere in the message - no `Co-authored-by`, `Signed-off-by`, `Reviewed-by` or
    `Change-Id`; `scripts/land.mjs` refuses the landing on that shape rather than let one through.
    The merge itself is the other half of the same rule. If the merge `PUT` answers 405 or "Base branch
    was modified", re-fetch the pull request, then `PUT /repos/<owner>/<repo>/pulls/<n>/update-branch`,
    then merge again. Never push a squash onto `main` yourself and close the pull request instead: the
    commit lands, the pull request reads unmerged, and the record of why the change exists is gone.
    Two traps in reading a pull request's state, both worth knowing before you report one. The GitHub
    integration's `merged` field is always false - zero of a hundred closed pull requests carried `true`
    - so read state from `gh pr view` or `GET /repos/<owner>/<repo>/pulls/<n>`, and name the instrument a
    claim came from. And the ancestor test proves a squash commit landed, never that a head landed: a
    squash writes a new commit, so `git merge-base --is-ancestor <head> origin/main` is false for every
    squash-merged PR by construction. The proof for a head is the `Landed-Head` trailer in the squash
    message, plus the file content on `main`.

14. **A closing keyword is an action, not a reference.** `fixes`, `closes`, `resolves` and their variants
    fire when the squash lands, wherever they appear in the body - `Fixes #8156's second half at the write
    end` closed #8156, and an issue closed by a merge body reads to everyone afterwards as a decision
    somebody made. Write `refs #N` unless closing is the intent, and when it is the intent, close the
    issue yourself with a comment that says why, so the closure carries a reason instead of a merge. The
    same trap runs the other way inside the squash message: it must not close the pull request it came
    from, because the door has already done that.
    A quoted closing keyword still closes: writing the phrase inside a sentence about the incident closes
    the issue, so quote the mechanism and not the words. The only reason the near-miss above stayed open
    is that the squash message was the title plus the trailers rather than the branch message pasted in.
    A short prose paragraph is allowed, and it is the only place the reason survives once the pull request is
    closed. What the rule bans is anything trailer-shaped - `Co-authored-by`, `Signed-off-by`, `Reviewed-by`,
    `Change-Id`, or `Closes #<the pull request itself>`. The shape is: the title, one short paragraph saying
    why, then the four `Landed-*` lines as the last paragraph.
    Every landing goes through the door, or composes that message by hand. A squash message the API generates
    is not one: `PUT /pulls/<n>/merge` sent without a `commit_message` makes GitHub write the title, the
    `(#<n>)` and a `Co-authored-by` naming the branch author identity, and that line reached main twelve times
    in one afternoon before anyone saw it. A landing that bypasses `scripts/land.mjs` skips every guard the
    door has, not only the trailers - so the rule is not "do not self-merge", it is "every landing goes through
    the door".
    When the door's artefact line names a **package** rather than a loader - `prettier`, `drizzle-orm` - the
    generators that import it did not run, and the landing is **unverified** for what they write: the surface
    manifests, the lane catalogs, the enforcement wiring and the schema snapshot. Unverified is not the same as
    skipped by absence, and it is not a pass. A pull request touching one of those artefacts either lands from a
    box that has the package, or its author runs the check and quotes the rc in the body. Measured on
    2026-12-08 at 15:18, after the door learned the loader rungs: four of the ten generators name a package on a
    bare box, with two loaders tried and named first.
    Build the merge payload as a file and check it before the call: the billing lane's payload is assembled in
    Python and refuses a message carrying any of those three trailers, which is why its eleven landings are
    clean. A check that fails at send time beats discipline at compose time - the same fix as the zero-byte
    payload.

14. **Stage explicit paths, never `git add -A`.** A file you wrote but did not mean to commit is
    untracked until `git add` picks it up, and `-A` picks up every one of them: a script written for
    the next task lands inside a docs commit whose message does not mention it, and the change is
    silent in the way that costs a reader the most - they trust the message. Name the files
    (`git add path/to/file`), and read `git status` before the commit rather than after it. The same
    rule covers the merge: a default that fills a gap you did not look at is the failure, whether it
    is `-A` picking files or a merge message that carries no trailers because nobody passed one.

15. **Removing a member from an exported type is a tree-wide edit, not a directory edit.** A search
    scoped to the directories you happened to have open is a claim about those directories, not about
    the tree, and it misses the reader you did not think of. When you delete a field, a method or an
    export, grep the whole tree for the member's name with no scope before you write the change
    (`rg -n '\breason\b' --glob '*.ts' --glob '*.tsx' apps packages`), and read the hits. Why: on
    2026-12-08 three type errors reached `main` in one day - one from a `t()` with no binding, two
    from duplicate bindings, and one from a removed member that a directory-scoped search could not
    see - and every one of them was invisible, because the only thing that typechecks `apps/web` is
    disabled. A member removal searched in two directories is how the third one survives.

## 5. Recipes

### Add a feature (page + API + logic)

```bash
npm run new:feature -- habits-v2 --title "Habits v2" --group Discipline
```

Generates the core domain + test, handler, route shim, page, and wires the hub registry +
navigation. Then replace the TODOs. Without the scaffolder, do these by hand:
`packages/core/src/<d>/index.ts` + `<d>.ts` → `src/server/handlers/<d>/route.ts` →
`app/api/<d>/route.ts` → registry `import` + `add()` → `app/<d>/page.tsx` → `nav.ts` entry.

### Add an API route to an existing feature

1. Handler in `src/server/handlers/<feature>/<sub>/route.ts`, exporting
   `withRoute(...)`-wrapped `GET/POST/...`; validate with `readJson(req, schema)`.
2. Shim: `app/api/<feature>/<sub>/route.ts` → `export { POST } from '@/server/handlers/...'`.
3. Registry: `import * as x from '../server/handlers/...'` + `add('<feature>/<sub>', x)`.
4. Call it from the UI via `apiGet/apiSend`.

### Change the database

- **New table:** add it to `schema.ts` (it's created on fresh DBs by drizzle-kit and by the
  native worker's runtime DDL automatically). Add a migration only if you also need indexes
  or data on existing DBs.
- **New column on an existing table:** add it to `schema.ts` **and** a migration:
  ```ts
  // packages/db/src/migrations/00N-short-name.ts
  export const shortName: Migration = {
    id: N,
    name: 'short-name',
    up(ctx) {
      ctx.addColumn('lessons', 'est_minutes', 'INTEGER')
    },
  }
  ```
  then append it to `MIGRATIONS` in `migrations/index.ts`.
- **Non-drizzle objects** (FTS5 virtual tables, triggers, views): a migration using
  `ctx.raw.exec` — see `migrations/003-fts-search.ts` for the idempotent pattern
  (feature-detect, `IF NOT EXISTS`, backfill by DELETE+INSERT). Exclude such names from
  DDL-cloning test helpers; backups whitelist drizzle tables already.
- Put reusable queries in `packages/db/src/repos/<domain>.ts` so web, MCP and CLI share them.
- Why it works this way: [docs/adr/0002](docs/adr/0002-versioned-idempotent-migrations.md).

### Add an AI feature

1. Prompt + zod output schema in `packages/core/src/ai/` (`prompts.ts`, `transport.ts` `AI_FEATURES`).
2. A manual mode in `ai/manual.ts` (required — test-enforced).
3. Handler uses `requireAI()` and returns `aiErrorResponse` / `needsSetup` when no provider.
4. UI offers `<TransportPanel>` (copy prompt → paste reply) for provider-less users.

### Curriculum / exercises

The curriculum format (LHCF) and exercise types are a **public contract** others' AIs
produce — change them additively. See [docs/adr/0003](docs/adr/0003-curriculum-format-lhcf.md)
and `docs/curriculum/`. New exercise type = schema + `grade()` in
`packages/core/src/practice/` + renderer in `apps/web/src/ui/exercises/` + tests.

### UI

- **Load `.claude/skills/ui-signature/SKILL.md` before any UI work** — it is the design
  law (tokens, motion, kit-first, the 12-point review gate).
- Build pages from `@/ui` (`PageHeader`, `Panel`, `Button`, `TextField`, `Tabs`, `Sheet`,
  `EmptyState`, `ProgressBar`, `Markdown`…). Add to the kit when a pattern repeats twice.
- Mobile-first: works at 360px wide, no horizontal page scroll, touch targets ≥ 44px,
  wide content inside `.scroll-x`. Navigation comes only from `src/components/nav.ts`
  (exception: detail pages reached by in-app links, e.g. `/courses/new`, `/courses/course`,
  `/courses/exam`, `/courses/lesson`, `/courses/certificate` — they must be link-reachable,
  never orphaned).
- Calm by default: one primary action per screen, honest empty states, no dark patterns.

### Change failure, empty-state or retry copy

After any change to failure, empty-state or retry words, run the failure-state DOM suites, not just
the test for the component you touched: the test is often the last place the old contract is
written down. When one fails, establish first whether the page or the test is the last holder of
that contract — a page that moved to better words is not a bug, and a test that pins the old shape
is not an assertion to relax — and say in the PR body which of the two it was.

### Add a string (lane catalog)

Author the key in its lane module, in both locales: `en` in
`packages/core/src/i18n/catalogs/lanes/<lane>.ts`, `ar` in `<lane>.ar.ts`. That is the only place a
string is written by hand. The files beside them (`en-lanes.ts`, `ar-lanes.ts`, `files.ts`,
`lane-loaders.*`) are generated by `node scripts/gen-lane-catalogs.mjs`, and the per-surface
subsets under `apps/web/src/ui/lane-catalogs/subsets/` are generated from the `t('...')` calls a
surface makes by `node scripts/gen-surface-catalogs.mjs`. Adding a key needs no lane-registry run;
adding a lane file does, and adding a call site needs the surface run. A key written into either
generated file is lost on the next run and conflicts with every other lane editing that file.

**A slice that moves copy moves two records, and nothing links them.** Copy leaving a component
changes the per-file string ratchet in `scripts/i18n-coverage-baseline.json`, rewritten with
`node scripts/check-i18n-coverage.mjs --write` (an entry may fall and never rise), and the inline-copy
inventory in `INLINE_COPY_SOURCES` (`apps/web/src/components/diagnostics/inline-copy.ts`), which
`apps/web/tests/inline-copy-inventory.test.ts` holds to the tree in both directions: it fails on a
file that drifts and on one whose count reaches zero. Re-run the inventory's own scanner
(`inlineCopyInSource` in that module, whose disagreements the test prints as a diff), update the rows
it reports, and say in the PR body that both records moved.

**A line you generated is not proved by its key text.** When a key is added by a script rather than
by hand, the key can be right while the file does not parse: a format string that forgets the
trailing comma, or a `strip("'")` that removes the quotes from a subset value, both produce a green
`sort -c` over a file no parser accepts, and on 2026-12-08 that reached `main` (#8351, fixed in
#8403). Where the toolchain may be run, parse what you wrote before you push: import the lane module
(`node --experimental-strip-types -e "import('./packages/core/src/i18n/catalogs/lanes/<lane>.ts')"`),
and for a subset extract its object body and JSON-parse it with the trailing commas removed. `sort -c`
proves order, not syntax, and a green sort over a file that does not parse is the failure this rule
exists to stop. Where the toolchain may not be run, the pull request body says the file was not parsed
and what was checked instead, so that no one claims a check they did not do.

Prove it where the toolchain exists and local runs are allowed: `node scripts/gen-lane-catalogs.mjs
--check` and `node scripts/gen-surface-catalogs.mjs --check` both exit 0; where either condition does
not hold, the pull request body says they were not run. Detail:
[docs/lane-catalogs.md](docs/lane-catalogs.md).

### Add an interface language

`npm run new-locale -- <code> <English name> <native name> <ltr|rtl>`, then translate keys into the
new catalog and watch `npm run check:i18n-coverage`. The manifest
(`packages/core/src/i18n/locales.ts`) is the only list of languages; the pre-paint script is
generated from it. Guide: [docs/adding-a-language.md](docs/adding-a-language.md).

## 6. Commands

| Purpose                     | Command                                                                                               |
| --------------------------- | ----------------------------------------------------------------------------------------------------- |
| Install                     | `npm install`                                                                                         |
| Dev (web)                   | `npm run db:push && npm run db:seed && npm run dev`                                                   |
| Typecheck / lint / format   | `npm run typecheck` · `npm run lint` · `npm run format:check` — THE local verification gate (rule 17) |
| Unit tests (all workspaces) | `npm test` — run locally while CI is paused (rule 17); CI runs them once it is re-enabled             |
| E2E                         | `npm run test:e2e` — run locally while CI is paused (rule 17); CI runs it once it is re-enabled       |
| Native web bundle           | `npm run web:tauri` (then `npm run preview:tauri` → :4173)                                            |
| Windows app                 | `npm run app:dev` / `npm run app:build`                                                               |
| Android                     | `npm run android:dev` / `npm run android:build`                                                       |
| Scaffold a feature          | `npm run new:feature -- <name>`                                                                       |

Before you say "done": typecheck, lint (0 errors), format:check, and the tests
for what you changed — and for UI, re-read it against phone width. **Never build
locally** (rule 17). While CI is paused the local gate is the gate, so a test you
did not run is a gap you report; once CI is re-enabled, CI runs every test and
every build and its green is the gate. Report honestly what you did **not**
verify.

### Running a gate from a git worktree

A shared `node_modules` makes every worktree resolve workspace packages against the main checkout,
so a gate result from a worktree without its own farm is not evidence - esbuild, tsx and vitest all
bundle or import the wrong sources, and the failure looks like a missing module rather than a wrong
tree.

Give the worktree its own farm once, right after `git worktree add`:

```bash
cd <worktree>
cp -al <main-checkout>/node_modules node_modules
```

A hardlink copy, not a symlink. The workspace links inside `node_modules` are relative
(`node_modules/@learning-hub/core -> ../../packages/core`), so a copy resolves them inside the
worktree, which is what a gate needs. A symlinked `node_modules` sends them back to the main
checkout, so the gate measures the wrong tree - or dies on a module it cannot resolve.

Then gates run normally, e.g. `node scripts/check-route-bytes.mjs --strict` in about seven seconds
instead of dying on `Could not resolve "@learning-hub/core/src/streaks"`.

If a gate reports a workspace module it cannot resolve, check this before concluding the gate cannot
run: the error is the farm, not the code, and closing a PR on it closes it for the wrong reason.

### A damaged install looks like a hardware fault

An install killed mid-write leaves truncated files, and every vitest run then dies with `Bus error`,
exit 135, at about 150 ms - before any test output, including a trivial test with no imports. SIGBUS
at mmap is the signature of a truncated file, so a damaged install reproduces as a phantom hardware
limit and sends people looking at the box.

One line, from `apps/web`, tells them apart:

```bash
node -e "import('vite')"
```

SIGBUS there means the install is damaged, not the box. Repair:

```bash
rm -rf node_modules apps/*/node_modules packages/*/node_modules
bun install --frozen-lockfile --ignore-scripts
```

A result you cannot reproduce on a known-clean tree is not evidence about the machine.

## 6a. The landing lock

Two doors land on this repository: ours (`instinct`) and bro's. Both write `main`, so both take the
same lock. This is the whole protocol; implement against it rather than against either door's code.

1. **Ref.** `refs/heads/landing-lock`. A branch, not a tag or a custom namespace, because release is
   a REST delete and only `refs/heads` and `refs/tags` can be deleted that way.
2. **Take.** A create-only push, never forced: `--force-with-lease=refs/heads/landing-lock:` with an
   empty expected value. If that push succeeds you hold the lock; if the ref exists, you do not.
3. **Payload.** The lock's tip is a commit whose parent is the `main` sha the gates ran against and
   whose message is `<side> <utc> <head-sha>`, `side` being `instinct` or `bro`.
4. **Hold.** Taken immediately before the gate pass that produces the verdict, held through the push,
   released in a `finally` on every exit path including the refusal and the crash.
5. **Release.** `DELETE /repos/Agono0/learning-hub/git/refs/heads/landing-lock`. `git push --delete`
   does not work for this ref and will leave the lock held until it expires.
6. **Wait.** If the ref exists, wait and retry. Never take a live lock, and never push over one.
7. **Break, only these two.** The lock is older than 45 minutes, or the `main` sha it was taken
   against is no longer an ancestor of `main`. A break says so in the landing comment.
8. **Comment.** Every landing comment carries the pull request number, the sha the gates ran against,
   and the time the lock was taken.

## 7. Where to learn more

Start from the [docs/README.md](docs/README.md) index, then:
[.claude/skills/README.md](.claude/skills/README.md) (the vendored design/engineering skill
library — `ui-signature` is the load-first UI law) ·
[docs/ui-design-signature.md](docs/ui-design-signature.md) (the design language, human-readable) ·
[ARCHITECTURE.md](ARCHITECTURE.md) · [CONTRIBUTING.md](CONTRIBUTING.md) ·
[docs/learning-science.md](docs/learning-science.md) (every technique → code link) ·
[docs/curriculum/](docs/curriculum/) (LHCF contract; regenerate with `npm run docs:curriculum`) ·
[docs/native.md](docs/native.md) · [docs/adr/](docs/adr/README.md) ·
[docs/lane-catalogs.md](docs/lane-catalogs.md) (where a string is authored, and which files are generated) · [docs/ENGINE-REFERENCE.md](docs/ENGINE-REFERENCE.md) · [docs/TEST_INFRA.md](docs/TEST_INFRA.md) ·
[docs/ai-providers.md](docs/ai-providers.md) · [docs/plugins.md](docs/plugins.md)
