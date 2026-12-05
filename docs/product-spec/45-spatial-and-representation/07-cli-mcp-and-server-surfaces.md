# 45.07 Command line, MCP and Node server surfaces for dual coding and context variability

**Status:** reachable - `apps/web/src/server/handlers/cognitive/dual-coding/route.ts` exists and the import graph reaches it; `apps/web/tests/context-variability-integration.test.ts` imports it; not driven in a browser.

Repo read on branch `docs/product-spec-1`, code read at `main`. Template: `../00-entry-template.md`. The dual-coding analysis (SPR-501, SPR-502) and the context-variability store (SPR-601 to SPR-603) are also reachable from the `learning-hub` command line, from MCP tools for outside assistants, and for dual coding from the Node server in `apps/server`. These hosts call the same core and repository functions as the web handlers, so most of the behavior is shared. This file records what each host accepts and where it differs from the web route, so a client does not depend on the wrong host. Numbers marked "by calculation" were worked out from the code, not run. Test files were not read, so each Test plan names what is missing.

### SPR-701 Dual-coding analysis on the Node server, the command line and MCP

- **Parent / sub-features:** SPR-501, SPR-502
- **What it does:** A user or an outside assistant can run the same dual-coding analysis as the web page without opening the app. The command `learning-hub dualcoding`, the MCP tools `dual_coding_analyze` and `dual_coding_evaluate`, and the Node server routes `GET` and `POST /cognitive/dual-coding` each call `analyzeDualCoding` and return the same `{ ok, analysis }` envelope. None of them read or write the database.
- **Rules and edge cases:**
  1. Empty text on the scan path is replaced by `Concept definition` in every host (web handler, Node server `getDualCoding`, MCP `dual_coding_analyze`, CLI `analyze`). The query schemas default `text` to an empty string, so the replacement happens after validation. Hosts agree on this.
  2. The full evaluation needs non-empty text in every host. The Node server and MCP use `z.string().min(1)`. The CLI checks the `--text` value itself and prints the usage line with exit code 1.
  3. Retention inputs are 0 to 1 in the server and MCP schemas. The CLI parses `--verbal` and `--visual` itself and rejects a value that is not a number between 0 and 1 with exit code 1. A card id must be a positive integer in all hosts. No host checks that the card exists.
  4. The CLI subcommands are `analyze` (alias `scan`) and `evaluate` (alias `eval`). The subcommand defaults to `analyze` only when no argument is given. AS-BUILT: the subcommand is read from the first argument, so `dualcoding --text "x"` treats `--text` as an unknown subcommand and prints the usage text without running a scan.
  5. AS-BUILT: the CLI helper takes the argument after a flag as its value without checking that it is not another flag. `--verbal` as the last argument is ignored and the engine default 0.7 is used, with no error. `analyze` ignores `--image` and `--diagram`; only `evaluate` reads them.
  6. The scan path sets both image flags to false, so it never reports a dual-coded card, and its composite equals the verbal default 0.7 with factor 1. Only `evaluate` can show a factor above 1.
  7. `--json` prints `{ ok: true, analysis }` on one line. Without it the CLI prints a banner with percentages to one decimal, the factor as `Nx vs verbal-only`, the modality, the visual prompt, and a "Next step" hint when the card is not dual coded.
  8. AS-BUILT: the `dual_coding_evaluate` tool description says that 70 percent per channel gives a composite of 91 percent and about a 2.3x cut in forgetting. The composite is right. By calculation the factor is `0.3 / 0.09 = 3.33`, because `calculateDualCodingRetention` divides single-channel forgetting by dual-channel forgetting. The 2.3x figure does not match the code.
  9. Dual-channel forgetting is floored at 0.001, so retentions of 0.9 and 1.0 give factor 100 (by calculation). A verbal retention of 1 gives factor 1 because single-channel forgetting is 0.
  10. The Node server mounts these two routes in the cognitive route table with the summaries "dual-coding viability analysis for a snippet" and "composite retention, channel forgetting reduction, modality suggestions".
- **Data:** none. No host stores an analysis.
- **API and events:** `GET /cognitive/dual-coding?cardId&text` and `POST /cognitive/dual-coding` on the Node server (`apps/server`); MCP tools `dual_coding_analyze` and `dual_coding_evaluate`; CLI `learning-hub dualcoding [analyze|evaluate]`. No events.
- **UI:** none. The CLI prints a text banner.
- **Repo placement:** `apps/server/src/routes/cognitive.ts` (schemas near line 128, handlers near line 774, routes near line 930), `apps/mcp/src/tools/dualcoding.ts`, `apps/cli/src/commands/dualcoding.ts`, `apps/web/src/server/handlers/cognitive/dual-coding/route.ts`, core `packages/core/src/dualcoding/index.ts`. Tests: `apps/web/tests/cognitive-dual-coding-flow-api.test.ts` (exists, contents not read); no CLI or MCP test file for these tools was found by name.
- **Dependencies:** SPR-501, SPR-502.
- **Acceptance:**
  - [ ] An empty `text` scan returns the analysis for `Concept definition` in the server, MCP and CLI.
  - [ ] `learning-hub dualcoding evaluate --text "x" --verbal 1.5` exits with code 1 and prints the invalid probability message.
  - [ ] `learning-hub dualcoding --text "x"` prints the usage text (AS-BUILT) until the argument parser is changed.
  - [ ] The `dual_coding_evaluate` description states a factor that matches `calculateDualCodingRetention` for the example it gives.
  - [ ] The four hosts return identical `analysis` objects for the same input.
- **Test plan:** a host parity test that sends one input to the web handler, the server route, the MCP tool and the CLI `--json` and compares the JSON; CLI argument tests for the missing-value and no-subcommand cases; a check of the tool description numbers.
- **Sources:** `apps/mcp/src/tools/dualcoding.ts`, `apps/cli/src/commands/dualcoding.ts`, `apps/server/src/routes/cognitive.ts`, `apps/web/src/server/handlers/cognitive/dual-coding/route.ts`, `packages/core/src/dualcoding/index.ts` (read in full).
- **Baseline:** [x] all three hosts exist and share the engine; [ ] CLI argument handling and the MCP description figure.
- **Arabic and RTL:** the CLI banner and the visual prompts are English. Arabic text passes through as an argument, but modality keywords are English (SPR-502), so Arabic text always gets `concrete_exemplar`.

### SPR-702 The ctxv command

- **Parent / sub-features:** SPR-601, SPR-602, SPR-603
- **What it does:** The command `learning-hub ctxv` logs where the user studies, manages performance goals and prints a short recall audit from the terminal. It calls the same repository functions as the web handler (`packages/db/src/repos/context-variability.ts`), so limits, dedupe and the 3 hour open-session cap of SPR-601 apply unchanged.
- **Rules and edge cases:**
  1. Grammar: `ctxv status`, `start <place> [--noise N]`, `end`, `log <place> <startISO> <endISO> [--noise N]`, `audit [--days N]`, `goal add <label> <place> <from> <to>`, `goal archive <id>`, and `goal` alone to list active goals. The command name is `ctxv`, not `context-variability`. With no subcommand it runs `status`.
  2. `--json` works on every subcommand except `goal archive`, which always prints `Archived.`.
  3. A place or label with spaces must be quoted by the shell. Any `--flag` other than `--json` consumes the next argument as its value.
  4. `status` prints `Studying at <place> since <start>` or `No open session.`, then the 10 newest sessions with `(open)` on unfinished ones. Web returns 20.
  5. `start` prints `Started at <place>.` or `Already studying at <place>.` when the same place is already open (the `created` flag of SPR-601). An invalid `--noise` value is a validation error: the message goes to stderr and the exit code is 1.
  6. `end` with no open session prints `No open session to end.` and exits with 1, as the web route returns 404.
  7. `log` needs all three positionals. It prints `Logged.` or `Already logged.` and shares the dedupe on start and place.
  8. `audit` reads `--days` as a number and clamps it to 7 to 365; a non-number falls back to 60. AS-BUILT: the web API and the MCP tool reject out-of-range values instead. The command offers no time zone option, so time-of-day buckets use the server offset (SPR-603).
  9. The text output of `audit` is the report headline, one line per place (key, review count, success percent), the advice lines, and one line per goal with its status and reviews to familiar. `--json` prints the audit and report only, without the open session, sessions or goal list that the web GET also returns.
  10. `goal add` converts `from` and `to` with `Number`, so a non-number becomes NaN and is rejected by the repository as a validation error. The command has no noise option for goals. AS-BUILT: web and MCP accept a goal `noise`; the CLI cannot set it.
  11. `goal archive` needs an integer id and prints `Goal not found.` with exit code 1 when the id is unknown or already archived.
  12. Validation and limit errors (SPR-601 and SPR-602) print their message to stderr with exit code 1. Other errors are rethrown.
  13. There is no tags option, so CLI sessions never carry tags.
- **Data:** the same context session and goal tables as SPR-601.
- **API and events:** none. The command calls the repository directly in the local process.
- **UI:** terminal text only.
- **Repo placement:** `apps/cli/src/commands/context-variability.ts` (156 lines, exports `contextVariabilityCommand`), registered in `apps/cli/src/index.ts`; repo functions in `packages/db/src/repos/context-variability.ts`; tests `apps/web/tests/context-variability-integration.test.ts` (exists, contents not read); no CLI test by name was found.
- **Dependencies:** SPR-601, SPR-602, SPR-603.
- **Acceptance:**
  - [ ] `ctxv start library` twice prints `Started at library.` then `Already studying at library.`
  - [ ] `ctxv end` with nothing open exits with code 1.
  - [ ] `ctxv audit --days 3` runs with a 7 day window (AS-BUILT clamp).
  - [ ] `ctxv start library --noise windy` exits with code 1 and names the allowed levels.
  - [ ] `ctxv goal add "Exam hall" library 22 6` is accepted with a wrapping window, and the unquoted form `ctxv goal add Exam hall 22 6` reads `Exam` as the label and `hall` as the place.
- **Test plan:** CLI tests with an in-memory database for every subcommand and for the exit codes; a parity test against the web route for the limit errors.
- **Sources:** `apps/cli/src/commands/context-variability.ts`, `packages/db/src/repos/context-variability.ts` (read in full), `apps/cli/src/index.ts` (registration lines).
- **Baseline:** [x] command shipped; [ ] time zone, tags and goal noise options, and a decision on clamp versus reject.
- **Arabic and RTL:** place names are kept as Unicode letters (SPR-601), so an Arabic place works in a quoted argument. Output is plain text and carries no direction marks.

### SPR-703 The ctxv MCP tools and the host parity table

- **Parent / sub-features:** SPR-601, SPR-602, SPR-603, SPR-702
- **What it does:** Three MCP tools let an outside assistant read the context audit, record study sessions and manage goals. Each tool calls the repository functions directly and returns `{ ok: true, ... }` or `{ ok: false, error }`.
- **Rules and edge cases:**
  1. `ctxv_audit` takes `windowDays` (integer 7 to 365, default 60) and optional `tzOffsetMinutes` (-840 to 840). It returns `ok` plus the audit and the report. It does not return the open session, recent sessions or the goal list.
  2. `ctxv_session` takes `action` `start`, `end` or `log`, plus `place` (max 60), `startedAt`, `endedAt` (max 40 each) and `noise`. `start` and `log` need a place, and `log` needs both times; a missing value gives `{ ok: false, error }`. `start` returns the session and the `created` flag.
  3. AS-BUILT: `end` with no open session returns `{ ok: true, session: null }`, because `endContextSession` returns null and the tool does not check it. The web route answers 404 and the CLI exits with 1, so a client must read the null.
  4. `ctxv_goal` takes `action` `add` or `archive`. `add` needs label, place, `startHour` and `endHour` and accepts `noise`. `archive` needs a positive `id` and returns `{ ok: false, error: "Goal not found or already archived." }` when no goal matches.
  5. Validation and limit errors (SPR-601, SPR-602) are returned as `{ ok: false, error }` with no status code. Other errors are thrown.
  6. The tools have no tags field and no id on `end`, so MCP sessions never carry tags and `end` always closes the newest open session. The web `end` action accepts an optional positive `id`.
  7. The goal `noise` is stored and is used by the goal readiness script: the second line says near silence, background noise or some background sound, and without noise says to notice the sounds the learner expects. This is also true on the web route, so SPR-602 describes the script lines too briefly.
  8. Parity: place limits and the 3 hour cap are identical in the three hosts. They differ in these points: out-of-range audit days (web and MCP reject, CLI clamps), time zone (web and MCP accept it, CLI does not), tags (web only), `end` by id (web only), end with nothing open (web 404, CLI exit 1, MCP ok with null), goal noise (web and MCP only), recent sessions in the audit reply (web 20, CLI status 10, MCP none).
  9. There is no Node server route for context variability. Only the web handler, the CLI and the MCP tools reach it.
- **Data:** the same tables as SPR-601.
- **API and events:** MCP tools `ctxv_audit`, `ctxv_session`, `ctxv_goal`, registered in `apps/mcp/src/index.ts`. No events.
- **UI:** none.
- **Repo placement:** `apps/mcp/src/tools/context-variability.ts` (100 lines), `apps/mcp/src/index.ts`, `packages/db/src/repos/context-variability.ts`, web handler `apps/web/src/server/handlers/context-variability/route.ts`.
- **Dependencies:** SPR-601, SPR-602, SPR-603, SPR-702.
- **Acceptance:**
  - [ ] `ctxv_session` with `action: "end"` and no open session reports the empty state in a way a client can detect (AS-BUILT today: `ok: true` with `session: null`).
  - [ ] `ctxv_goal` with `action: "add"` and `noise: "loud"` stores the noise and the readiness script names background noise.
  - [ ] `ctxv_audit` with `windowDays: 3` is rejected by the tool schema.
  - [ ] An invalid noise value returns `{ ok: false, error }` naming the allowed levels.
  - [ ] The parity differences listed in rule 8 are either removed or kept on purpose and written down.
- **Test plan:** tool-level tests with an in-memory database for each action and error path; a table-driven parity test that runs the same sequence through the web handler, the CLI and the MCP tools and compares the persisted rows.
- **Sources:** `apps/mcp/src/tools/context-variability.ts`, `apps/web/src/server/handlers/context-variability/route.ts`, `packages/db/src/repos/context-variability.ts`, `packages/core/src/context-variability/plan.ts` (read).
- **Baseline:** [x] tools exist; [ ] empty-end signal, tags and end-by-id parity.
- **Arabic and RTL:** tool text is English. Place and label values keep Unicode letters, so Arabic values are accepted.
