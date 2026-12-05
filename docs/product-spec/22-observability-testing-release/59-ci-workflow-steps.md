# 22.59 CI workflow steps and curriculum docs script

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `.github/workflows/ci.yml` lines 1 to 350 and `scripts/gen-curriculum-docs.ts` lines 1 to 22, both read in full. Job level coverage is in 22.03. Neither file was run. Findings: install and browser steps repeat across jobs; the fetch smoke needs sudo and a Linux runner; actions are pinned by major tag; the format check step is the one that goes red for unformatted spec files.

### REL-2817 CI triggers, permissions and concurrency

- **Parent / sub-features:** REL-2674
- **What it does:** The CI workflow runs on main pushes, pull requests and by hand with read only rights.
- **Rules and edge cases:**
  - 1. It runs on pushes to main, on pull requests to main and by manual dispatch.
  - 2. There is no paths filter on purpose, so a docs only change still produces the required check.
  - 3. The comment states a docs only run costs one green run and that the nightly pipeline ships nothing for it.
  - 4. The token has contents read only.
  - 5. Runs of the same ref share a concurrency group and an older run is cancelled when a new one starts.
  - 6. Two environment variables skip a CUDA download and turn off Next telemetry.
  - 7. The skip of the CUDA download is justified by the app using only the CPU runtime, a claim not tested here.
  - 8. A check asserts the triggers, the permission and the group key.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/ci.yml`:`:1` to `:29`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/ci.yml`:`:1` to `:29`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2818 CI static job

- **Parent / sub-features:** REL-2674
- **What it does:** The static job runs typecheck, lint, format check and commit message check.
- **Rules and edge cases:**
  - 1. The job has a 20 minute limit and checks out the full history.
  - 2. It uses Node 24 with the npm cache and installs with the offline preferring ci command.
  - 3. Typecheck, lint and the prettier format check run in that order as separate steps.
  - 4. The format check is the step that turns the docs check red when a spec file is unformatted.
  - 5. The commit message check runs on pull requests only, between the base and head commits.
  - 6. A failed step stops later steps in the job.
  - 7. Action versions are pinned by major tag, as REL-402 notes.
  - 8. A check asserts the four steps and the pull request condition.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/ci.yml`:`:43` to `:73`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/ci.yml`:`:43` to `:73`
- **Baseline:** `[x]` exists, pin style `[~]`.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2819 CI unit and e2e jobs

- **Parent / sub-features:** REL-2674
- **What it does:** The unit job runs every workspace test and the e2e job builds a database first.
- **Rules and edge cases:**
  - 1. The unit job has a 30 minute limit and runs the workspace test command for every workspace that has one.
  - 2. The e2e job has a 30 minute limit.
  - 3. The e2e job creates the schema and the seed data before the tests.
  - 4. The comment says the schema and seed are idempotent and never touch a real user database.
  - 5. The e2e tests use their own config file.
  - 6. Both jobs repeat the checkout, Node setup and install steps, a finding for maintenance.
  - 7. Neither job uploads artifacts in the lines read.
  - 8. A check asserts the limits and the two database commands.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/ci.yml`:`:75` to `:121`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/ci.yml`:`:75` to `:121`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2820 CI ui smoke shards

- **Parent / sub-features:** REL-2674
- **What it does:** The ui job runs the browser smoke tests in three shards against the production build.
- **Rules and edge cases:**
  - 1. The job needs the prod job and uses the build it uploads.
  - 2. Three shards run in parallel on ports 3100, 3101 and 3102 and fail fast is off.
  - 3. Each shard has a 40 minute limit and reads its port from an environment variable.
  - 4. The comment says dev server compiles had made shards slow and one serial league test had timed out.
  - 5. The browser cache key uses the runner OS and the browser tool version.
  - 6. The tests run with the production flag set and a shard fraction of three.
  - 7. The browser install step depends on a cache hit and a system deps step runs on a hit.
  - 8. A check asserts the matrix, the needs line and the shard argument.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/ci.yml`:`:123` to `:190`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/ci.yml`:`:123` to `:190`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2821 CI artifacts

- **Parent / sub-features:** REL-2674
- **What it does:** The ui and prod jobs upload screenshots and reports with set retention.
- **Rules and edge cases:**
  - 1. Arena shots keep seven days and the actual route shots keep fourteen days.
  - 2. UI screenshots keep seven days and the failure report keeps seven days.
  - 3. Screenshot uploads run always and ignore a missing folder.
  - 4. The report upload runs on failure only.
  - 5. Artifact names carry the shard number.
  - 6. The production build artifact is kept one day and has an error if the files are missing.
  - 7. The build upload leaves out the cache folder and keeps hidden files.
  - 8. A check asserts each name, path and retention.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/ci.yml`:`:192` to `:227`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/ci.yml`:`:192` to `:227`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2822 CI prod job

- **Parent / sub-features:** REL-2674
- **What it does:** The prod job builds the app, runs a production UI pass, a fetch smoke and the native bundle.
- **Rules and edge cases:**
  - 1. The job always runs because the shards need its build, with a 45 minute limit.
  - 2. It caches the Next build folders with a key made from the lockfile hash and a hash of source files.
  - 3. The build runs the root build command and uploads the output.
  - 4. The production UI pass runs the visual spec on port 3101 with the production flag and its own output folder.
  - 5. Screenshots of that pass are kept for fourteen days.
  - 6. The native web bundle builds with the web tauri command.
  - 7. The prod job repeats the browser install steps of the ui job, a finding.
  - 8. A check asserts the order of build, upload, visual pass, fetch smoke and native bundle.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/ci.yml`:`:229` to `:329`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/ci.yml`:`:229` to `:329`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2823 CI pinned fetch smoke

- **Parent / sub-features:** REL-2674
- **What it does:** A step runs a server check inside a network namespace with only loopback.
- **Rules and edge cases:**
  - 1. The step reads the runner network namespace and prints it.
  - 2. It starts a new namespace with the loopback link up and runs the check inside it.
  - 3. It drops every proxy variable before the check runs.
  - 4. The comment says nothing can leave the runner even if the harness is wrong.
  - 5. The script refuses to run outside such a namespace, per the comment, and was not read here.
  - 6. The check expects the server to register a pinned fetch and to refuse outbound fetches when it is missing.
  - 7. The step needs sudo and the unshare tool, so it fits only a Linux hosted runner, a finding.
  - 8. A check asserts the step text and that the script is named.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/ci.yml`:`:317` to `:326`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/ci.yml`:`:317` to `:326`
- **Baseline:** `[x]` exists, script `[ ]`.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2824 CI gate job

- **Parent / sub-features:** REL-2674
- **What it does:** One gate job is the single required check and fails unless every job succeeded.
- **Rules and edge cases:**
  - 1. The gate runs always and needs static, unit, e2e, ui and prod.
  - 2. It prints each needed job and its result.
  - 3. A job fails the gate when its result is not success.
  - 4. The one exception is prod on a pull request with a skipped result.
  - 5. A cancelled or skipped job is a failure otherwise.
  - 6. The job name keeps the old protected check name.
  - 7. The gate uses a small script with jq over the needs data.
  - 8. A check asserts the needs list and the exception line.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/workflows/ci.yml`:`:331` to `:350`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `.github/workflows/ci.yml`:`:331` to `:350`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.

### REL-2825 Curriculum docs generator script

- **Parent / sub-features:** REL-2674
- **What it does:** The script rewrites the published curriculum schema and prompt files from code.
- **Rules and edge cases:**
  - 1. It writes docs/curriculum/lhcf.schema.json with the JSON schema, indented two spaces with a final newline.
  - 2. It writes docs/curriculum/PROMPT.md with the rendered prompt document.
  - 3. It makes the output folder if missing and overwrites both files.
  - 4. Both outputs come from two functions in the curriculum publish module.
  - 5. A core test fails when the files are stale, per the header comment, and was not read here.
  - 6. The script prints one line that names both files.
  - 7. It has no flags and no dry run.
  - 8. A check runs the script in a copy and diffs against the committed files.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/gen-curriculum-docs.ts`:`:1` to `:22`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a check of the workflow text; the workflow was not run in this pass.
- **Sources:** `scripts/gen-curriculum-docs.ts`:`:1` to `:22`
- **Baseline:** `[x]` exists, test link `[ ]`.
- **Arabic and RTL:** No user text; job names and logs are English and for operators only.
