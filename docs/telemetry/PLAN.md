# Telemetry plan: GlitchTip for errors, Umami for analytics

Status: plan only. The code that implements Phase A lands on this same branch after this
document, and the diff is meant to match what is written here. Where this plan and the code
disagree, the plan is what gets corrected.

Read at `f0494110` (main, 7 Dec 2026). Every `file:line` below was opened at that sha. Where a
claim comes from another lane's read and I did not re-check it, it says so.

Two rules the whole document obeys:

- **Free and self-hosted, both services.** No licence, no paid tier, no cloud service, no
  free-tier-of-a-cloud-service. Every price below is hosting, and hosting only.
- **Nothing in this document was built, run, typechecked or rendered.** CI is off at repo level
  and that is the owner's rule. Verification status is in section 12.

---

## 1. The decision in one page

- **Errors go to GlitchTip, behind the seam that already exists.** `apps/web/src/lib/telemetry.ts`
  is already the one place a crash leaves the app, with dedupe, sanitising, an endpoint
  indirection and a consent mode (`review | automatic | off`). GlitchTip becomes the sink behind
  that seam. It does not become a second error path.
- **Analytics go to Umami, through one module in `lib/`,** not a script tag in the layout, so the
  same consent mode and the same env-inert rule apply to it.
- **Both are inert when their env vars are unset, and never run in the test environment.** A
  deployment with no telemetry env is a working app that sends nothing, and says so once in the
  log.
- **No new dependency.** Both services speak plain HTTP and this repo already owns a fetch port
  (`apps/web/src/server/net.ts`). The repo's supply-chain gate compares every manifest against the
  lockfile (`scripts/check-supply-chain.mjs`, `lockDrift`), and a dependency added without running
  an install would fail that gate on main. That is why the client below is 400 lines we own rather
  than an SDK.
- **Step zero is consolidation, not new events.** The crash rules exist three to six times over.
  Adding a sink to a path that has four fingerprints would add a fifth. Section 2 is that work and
  it comes before anything new.

---

## 2. What already exists, and the diff against it

This is not a greenfield telemetry system. It is a crash path that works and a metrics system that
does not exist.

### 2.1 The seam (client)

| What | Where | What it does today |
| --- | --- | --- |
| `reportError(error, context)` | `apps/web/src/lib/telemetry.ts:137` | sanitises, 60s in-memory dedupe, POSTs the payload, never throws |
| `reportCrash(error, context, {ask})` | `apps/web/src/lib/telemetry.ts:337` | the one entry: `off` drops, `automatic` sends, `review` parks for the prompt |
| `sendPendingCrash` / `dismissPendingCrash` / `flushHeldCrash` | `:391`, `:432`, `:438` | the review prompt's Send, Not now, and the held-offline flush |
| `crashMode()` | `:277` | reads `privacy.crash-reports.mode`, default `review` |
| `sanitizeString` / `sanitizeContext` | `:69`, `:93` | strips GH tokens, bearer headers, URL passwords, key=value secrets, user paths |
| `setTelemetryEndpoint` | `:42` | endpoint indirection; default `POST /api/v1/telemetry/crash` |

Six importers. The boundaries are `apps/web/app/error.tsx` (route segment) and
`apps/web/app/global-error.tsx` (root), both calling `reportCrash(..., { ask: true })`;
`apps/web/src/components/CrashReportPrompt.tsx` is the review prompt; `apps/web/src/ui/ErrorBoundary.tsx`
is the widget-sized boundary with an `onError` seam.

### 2.2 The policy (core)

- `packages/core/src/crash-client/` — `buildReport`, `crashScreenDecision`, `decideSend`,
  `interpretResponse`, `nextAfterHold`. The review/held/offline rules live here, not in the app.
- `packages/core/src/logging/scrub.ts` — `CRASH_REDACTION_RULES`, `redactCrashText`,
  `traceSpan`, `vaultAnalyticsEvent`, `QUARTERLY_SAMPLE`. This is the written privacy policy for
  all four paths (trace, crash, analytics, diagnostic log) and the plan below obeys it.
- `packages/core/src/platform-telemetry/index.ts` — 127 lines, twelve pure exports, **no app
  importer**, read only by `packages/core/tests/platform-telemetry.test.ts`. It re-declares the
  endpoint, the payload shape, the dedupe window and a scrubber.
- `packages/core/src/platform-crash-telemetry/index.ts` — the worker's rules as a pure contract
  (platform enum, field limits, capped body reader, sanitise, deterministic fingerprint). **It has
  a test**: `packages/core/tests/platform-crash-telemetry.test.ts`, which also reads
  `apps/worker/src/telemetry.ts` and asserts the worker still matches the contract.

### 2.3 The sink (worker)

`apps/worker/src/telemetry.ts` — `handleCrashTelemetry`: zod schema with `CRASH_LIMITS`, capped
body read, `sanitizeText`, `sanitizeCrashReport`, `redactUrlCredentials`, `computeCrashFingerprint`
(`:208`), an IP rate-limit map (`:228`), then GitHub issue create-or-comment. Routed at
`apps/worker/src/index.ts:710`.

### 2.4 Server side: what exists

- `apps/web/src/lib/api.ts:351` — `withRoute` already times every handler: `Date.now()` before,
  `recordRouteTiming({ path, method, ms, status })` after.
- `apps/web/src/server/route-timing.ts` — a 100-entry ring of slow (>=750ms) and failed routes,
  scrubbed paths, `console.warn` on each, `slowRoutes()` to read it. Per-process, lost on restart,
  and its own header says it "is not a metrics system".
- `apps/web/src/instrumentation.ts` — `register()` for the Node runtime; the Node half
  (`instrumentation-node.ts`) registers the pinned transports, installs process crash capture and
  starts the ticks the web host owns. A root-level `apps/web/instrumentation.ts` used to sit beside
  it, and Next never loaded it once the app had a `src` directory.
- `apps/server/src/index.ts` — the headless REST server (native http, no framework), its own
  `dispatch`, its own guard.
- **No logging framework, no metrics counters, no traces.** `console.*` appears in 38 files under
  `apps/web/src` and `apps/server/src` (`grep -rl "console\." | wc -l`); the rest of the tree's
  console use is CLI output.

### 2.5 The gaps worth closing (why this is worth doing at all)

1. `appLog.crash(error)` in `apps/web/app/error.tsx` records the error **name only**, no stack,
   into a 500-entry ring that dies with the tab (`apps/web/src/lib/log.ts:52,124`, read by
   `settings/DiagnosticsSection.tsx`). The most common crash in the app is the one with the
   thinnest record.
2. `withRoute` catches the error, returns a JSON envelope, and the stack goes to `console.error`
   only — invisible unless someone is watching dyno logs at that moment. 1,084 handlers.
3. `apps/server/src/index.ts` has no error capture at all; a thrown handler is a 500 and a line.
4. `route-timing.ts` keeps only slow and failed routes, only in memory, and never leaves the
   process. There is no count of anything, and no p50/p95.
5. Nothing records what a learner actually did: no signup, session, deck, grade, exam or
   subscription event exists anywhere.

### 2.6 Drift appendix (the argument for step zero)

Read by the inventory lane at `450c2603a`, re-checked by me at `f0494110` except where marked.
One rule, several definitions:

| Rule | Definitions |
| --- | --- |
| the crash endpoint string | `apps/worker/src/index.ts:710`, `apps/web/src/lib/telemetry.ts:42`, `packages/core/src/platform-telemetry/index.ts:16` |
| the crash payload shape | `apps/web/src/lib/telemetry.ts:25`, `packages/core/src/crash-client/index.ts:70`, `packages/core/src/platform-telemetry/index.ts:26`, `apps/worker/src/telemetry.ts:42` (+`CRASH_LIMITS` `:17`), `packages/core/src/vault/crash-report.ts:17` |
| dedupe / fingerprint | the seam's 60s map `apps/web/src/lib/telemetry.ts:39`; `platform-telemetry`'s `shouldReportCrash` + `prunableFingerprints`; the worker's `computeCrashFingerprint` `:206` and its rate-limit map `:228`; `platform-crash-telemetry`'s `crashFingerprint` + `rateLimitAllows` |
| secret stripping | the seam twice (`:69`, `:93`); `platform-telemetry`'s `stripCrashSecrets`; `platform-crash-telemetry`'s `sanitizeCrashReportText`; the worker's `sanitizeText` + `redactUrlCredentials`; `logging/scrub.ts`'s `redactCrashText` |

**The consolidation, and one correction to the instruction that produced it.** The instruction was
to delete `platform-crash-telemetry` as unread and untested. It is unread by the app, but it is
tested, and that test is the only thing that holds the worker's rules still: it imports the
contract *and* reads `apps/worker/src/telemetry.ts` to assert the worker has not drifted from it.
Deleting the module means deleting that test and leaving the worker's limits unchecked.

So step zero is:

1. `packages/core/src/platform-telemetry/index.ts` becomes **the contract the web seam imports**:
   endpoint, payload type, dedupe window, fingerprint, scrubber. This is a refactor of a live path
   and it is named as one: `apps/web/src/lib/telemetry.ts` keeps its public functions and its
   behaviour, and its private scrubber and dedupe map are replaced by the contract's.
2. `platform-crash-telemetry` **stays**, and `apps/worker/src/telemetry.ts` imports it instead of
   keeping its own copies of the platform enum, field limits and fingerprint. That is the same
   consolidation, in the other direction, without deleting the test that proves it.
3. `logging/scrub.ts` stays the text redactor for the *policy* paths (`redactCrashText` is used by
   `vault/crash-report.ts` and the telemetry policy route). One text redactor for crash text, one
   dedupe rule, one payload type — not two of each.

If the owner prefers the deletion, it has to take `packages/core/tests/platform-crash-telemetry.test.ts`
with it and the worker keeps its own copy. That is a worse trade, and this line is the record of it.

### 2.7 The two consent surfaces, and the question for the owner

`privacy.crash-reports.mode` (`packages/core/src/settings/registry.ts:715`, device scope, default
`review`) governs the seam. `packages/core/src/vault/crash-report.ts` has **its own** consent flag
and a 256 KB cap, wired by a support route. Those are two consents for the same class of data.

**Settled, see 2.9:** they are one consent with two roles. `crashMode()` reads it, the preview
route stops trusting the request body, and `crashReportConsent` stays a pure description. GlitchTip
is fed by the seam only; a report sent through the support route still does not reach it, and that
is the route's job, not the sink's.

### 2.8 The consolidation, commit by commit

Six commits, in this order. Each one leaves no two scrubbers live at once and removes no rule
before its replacement exists.

| # | Commit | What changes | Why it sits here |
| --- | --- | --- | --- |
| **C1** | no behaviour change | `logging/scrub.ts` gains a PEM private-key rule and one token-length floor; `platform-telemetry` gains `sanitizeContext` and a platform fallback | **R1**: the worker redacts PEM private keys at `apps/worker/src/telemetry.ts:112-115` and core has no PEM rule (`platform-telemetry/index.ts:80-89`). C1 must land before C3, or C3 stops redacting private keys on the server. That is a precondition, not a preference |
| **C2** | the seam imports the contract | `lib/telemetry.ts` deletes its dedupe map (`:39`), payload type (`:25`), endpoint literal (`:42`) and scrubber (`:69`, `:93`) and imports them | the replacement exists only after C1 |
| **C3** | the worker delegates | `apps/worker/src/telemetry.ts` calls core's sanitizer and the moved `redactUrlCredentials`; its own copies go | depends on C1 |
| **C4** | the preview route reads the device setting | `support/crash-report/route.ts` stops trusting `body.consent` (section 2.9) | independent, and it lands before the sink so the consent story is coherent when GlitchTip arrives |
| **C5** | the sink swap | GlitchTip lands in the same commit that removes GitHub issue creation and `GITHUB_ISSUE_TOKEN` from both env types (`apps/worker/src/index.ts:51`, `telemetry.ts:280`) | **no commit may exist in which a crash has no destination**: in that commit a real crash is held locally and lost with the tab. If GlitchTip cannot land here, C5 waits |
| **C6** | *no commit* | nothing is deleted | the worker importing the contract in C3 is what removes the duplicate. `platform-crash-telemetry` stays: its test is the guard that the worker has not drifted, and deleting a guard to remove a module is the wrong trade (section 2.6) |

The risks, each one the reason the order is what it is:

- **R1, PEM.** C1 before C3, or private keys stop being redacted on the server.
- **R2, token floors disagree.** Core catches `gh[pousr]_` at 20+ and `github_pat_` at 20+; the
  worker catches them at 16+ and 22+. A 16-19 character token is caught by one and not the other.
  Ruling: take the shorter floor per prefix, **16 and 20**, because a missed secret is a breach and
  a stripped word is cosmetic. The floor is tested in both directions: a real-shaped 16-character
  token is redacted, and a legitimate 16-character string that is not a token is not. The number
  that matters: this app's own generated secrets are 64 hex characters
  (`randomBytes(32).toString('hex')`), its shortest real credential is a provider key of 40+ and a
  base32 TOTP secret of 32, and the longest legitimate text at or above the floor is a 40-character
  git sha, which the 41-character base64 rule already leaves alone and the floor at 16 would eat.
  So the floor is applied **only to runs that also look like a credential** (a known prefix, or
  mixed case + digits with no separators), never to every long word: a floor chosen for one format
  and blind to another reads as safety without being any.
- **R3, the seam redacts more after C2.** `sanitizeCrashText` adds emails, query-carrying URLs,
  long base64 runs, known item ids and titles. Reports contain **less** after this commit than
  before, so a field that goes empty later is that rule working, not a bug.
- **R4, platform.** The seam casts platform; the contract returns null outside the four. The
  replacement falls back to `other`. A dropped report is never the fallback.
- **R5, path shape.** Core writes `/home/[USER]/`, the worker writes `<home>`. Core's form wins;
  stored stacks change shape from C2 on, and historical ones are not migrated.
- **`redactUrlCredentials` moves, it is not replaced by a regex.** It is a linear scanner written
  after a regex backtracked quadratically on long input, and the runtime that receives hostile
  input is the one that would pay for that again. Its comment moves with the code.

### 2.9 The consent wiring (C4)

There is one consent with two roles, and they can disagree in one direction today.

- `crashMode()` (`apps/web/src/lib/telemetry.ts:249`) is the live consent: it reads
  `privacy.crash-reports.mode`, returns `review | automatic | off`, defaults to `review` on anything
  unrecognised or on a throw, and is read in `reportCrash` (`:314`) and in `sendPendingCrash`.
- `crashReportConsent({ chosen })` (`packages/core/src/vault/crash-report.ts:65`) is not state at
  all: it is a pure description of what a choice permits, plus the settings line.
- Its only caller is `apps/web/src/server/handlers/support/crash-report/route.ts:47`, fed from the
  request body, with `consent` defaulting to `review` in the schema (`:31`).

The disagreement: the device can say `review` or `off` while a POST with `consent: 'automatic'`
gets back a preview saying automatic sending is permitted and shown in settings. It is contained
(that route stores and forwards nothing), but a permission statement that contradicts the stored
setting is the kind of thing that ends up quoted in a privacy answer.

**Decision:** `crashMode()` stays the reader; the preview route reads the same device setting
instead of the body; `crashReportConsent` stays the pure description it is. The split is right, the
wiring is wrong. A small step inside the consolidation, not a new feature.

### 2.10 What a crash does when GlitchTip is unreachable

The held-report path already exists and is the answer. `sendPendingCrash` asks `decideSend`; when
the decision is `hold` it writes the report to `localStorage` under `lh.crash.held` and clears the
pending state, and `flushHeldCrash` sends it once when the browser is back online and drops it after
24 hours. After this PR the same rule covers GlitchTip: a failed POST (timeout, 5xx, DNS) is a
`hold`, never a loss and never a retry storm. Three consequences worth stating:

- the client POST gets a 4s timeout, so a hanging GlitchTip cannot hold a page open;
- the held report is one report with a 24h life: it is a grace note, not a queue;
- a server-side crash with GlitchTip unreachable is a console line and nothing else. The server
  does not buffer: a dyno that restarts has nowhere to keep it.


---

## 3. Errors: GlitchTip

### 3.1 Capture points

Every one of these ends in `reportCrash` / `reportError` and therefore behind `crashMode`. Nothing
captures by itself.

**Client**

| Point | Where | What it catches today |
| --- | --- | --- |
| root boundary | `apps/web/app/global-error.tsx:16` | the root layout or shell throwing |
| route boundary | `apps/web/app/error.tsx:19` | any page segment throwing |
| widget boundary | `apps/web/src/ui/ErrorBoundary.tsx` (`onError`) | one subtree crashing |
| window | `initGlobalErrorHandlers` (`telemetry.ts:445`) | uncaught errors, unhandled rejections |
| prompt | `CrashReportPrompt.tsx` → `sendPendingCrash` | the person pressing Send in `review` mode |

**Server**

| Point | Where | Why there |
| --- | --- | --- |
| every API handler | `apps/web/src/lib/api.ts:351` (`withRoute` catch) | this is the only place 1,084 handlers' errors pass through before becoming a JSON 500 |
| process | `apps/web/src/instrumentation-node.ts` (`registerNodeRuntime()`, from `src/instrumentation.ts`) | uncaught exceptions and unhandled rejections outside any request |
| headless server | `apps/server/src/index.ts` (`dispatch`) | the REST server's own 500s |
| worker sink | `apps/worker/src/telemetry.ts` | already receives the seam's payload; it becomes the forwarder |

**Boundaries that swallow today, and will report after this PR:** `withRoute`'s catch (returns an
envelope, logs to console), `aiErrorResponse` (`api.ts:68`, returns a 502 and logs), the worker's
`handleCrashTelemetry` (returns a 4xx/5xx and logs), and `apps/server`'s guard rejections.

**Not captured, named rather than implied:** native Tauri/Android crash dumps (they need a native
SDK and a symbol upload; the seam can carry a JS error from the webview, not a Rust panic), and
the Cloudflare Worker's own exceptions (it has no `process`; its errors would go through the same
envelope endpoint, and that is Phase B).

### 3.2 What an event carries

Field by field, and the same list is the code's allow list, not a filter applied afterwards:

| Field | Value | PII |
| --- | --- | --- |
| `event_id` | 32 hex, generated | no |
| `timestamp` | event time | no |
| `level` | `error` / `fatal` | no |
| `platform` | `javascript` (client) / `node` (server) | no |
| `release` | `GLITCHTIP_RELEASE` or app version | no |
| `environment` | `GLITCHTIP_ENVIRONMENT` or `production` | no |
| `transaction` | the route **pattern** with ids replaced (`/cards/:id`), never the raw URL | no (query dropped) |
| `exception.values[].type` | error name | no |
| `exception.values[].value` | error message, after `redactCrashText` | message text can hold user content, so it is redacted by the same rules as the stack |
| `exception.values[].stacktrace.frames[]` | `filename`, `lineno`, `colno`, `function`, `in_app` | filenames only; paths home-stripped |
| `tags.route` | route pattern | no |
| `tags.method` | HTTP method | no |
| `tags.component` | boundary name | no |
| `extra` | **empty by design** | — |
| `request` | **never sent** | — |
| `user` | **never sent** in Phase A | — |
| `breadcrumbs` | last 20, each `{category, message, timestamp}`, message redacted | redacted |

Never sent, by construction rather than by filtering: request bodies, headers, cookies,
authorization, query strings, response bodies, localStorage, IndexedDB, and any user content.

The app has a **public id** (`principal`/workspace id is exposed to the client already). Phase B may
attach it as `user.id` so "how many people hit this" is answerable; Phase A does not, because the
consent mode that exists is about crashes, not about identifying a person, and that is a decision
the owner has to make rather than one this PR takes.

### 3.3 Grouping, releases, source maps

- **Grouping** uses GlitchTip's default fingerprint (exception type + the top in-app frame). The
  worker already computes its own fingerprint for GitHub issues; that one stays for the GitHub
  path and does not become the GlitchTip one, because GlitchTip's grouping is better when it can
  see frames.
- **Releases:** `GLITCHTIP_RELEASE` defaults to the app version plus `HEROKU_RELEASE_VERSION` when
  present, so an issue can be read against a release without anyone typing a sha.
- **Source maps:** the client bundle is minified; without maps the frames point at `chunk-*.js:1:48213`.
  `glitchtip-cli sourcemaps inject/upload` is the supported path and it is **not in this PR**: it
  needs a build step, and the build is off. Named as a gap in section 10.
- **Commit association** needs a repo integration (GitLab/Grafana/bitbucket-style); the repo lives
  on GitHub and GlitchTip's documented integrations are GitLab and Grafana. Out, with that reason.

### 3.4 GlitchTip features, one row each

| Feature | What it does | Use here | Configured by | Heroku side |
| --- | --- | --- | --- | --- |
| Projects + DSN | one project = one ingest key and one issue stream | **two projects**: `learning-hub-web` (browser) and `learning-hub-server` (Next node + headless server). Separate because a browser error and a server error with the same name are different bugs, and the two have different noise floors | owner, in the GlitchTip UI | DSNs go in Config Vars |
| Issue grouping / fingerprinting | clusters events into issues | default grouping; custom fingerprint only for the worker's GitHub path | nobody (defaults) | none |
| Stack traces | readable frames | client and server stacks; source-mapped after Phase B | — | none |
| Releases | tag events with a version | `GLITCHTIP_RELEASE` | owner sets one var | yes, one var |
| Alerts + thresholds | email/webhook when an issue crosses a rule | one alert: a new issue in `-server`, and one: an issue seen > 20 times in an hour | owner, in UI | none |
| Uptime monitoring | periodic GET/POST with expected status | monitor `/api/health` every 5 min, expect 200 (Phase B: it needs the app to have a health route; check) | owner, in UI | none |
| Tracing / performance | transactions and spans, p50/p95 per group | **yes, this version supports it** (GlitchTip documents `tracesSampleRate` and a Performance page). Phase A sends one transaction per API route; spans in Phase B | `GLITCHTIP_TRACES_SAMPLE_RATE` | yes, one var |
| Logs | structured log ingest, searchable, trace-correlated | **not used in Phase A.** The app's log is a 500-entry client ring; shipping it would be a second logging framework, and the plan does not add one. Phase B candidate | — | none |
| Cold storage (DuckDB) | archives old events to Parquet, queryable | **off.** It is an extra service and an S3-or-disk dependency on a 0.5 GB dyno | owner if ever | would be |
| Teams / membership | org members and roles | one member (the owner); `bro`'s lane gets a read-only member only if he wants it | owner | none |
| Auth tokens / API | scripted access | used by the CLI for source maps (Phase B) | owner | none |
| MCP server | query GlitchTip from an AI client | **out of scope**: it is a reader, and the owner reads the UI | — | none |
| CLI | source map inject/upload | Phase B | — | none |
| Grafana data source | GlitchTip as a Grafana source | **not used**: it needs Grafana, which is another 200 MB service on a box that has none to give (section 10) | — | no |
| GitLab error tracking | GlitchTip as GitLab's error backend | **out**: the repo is on GitHub | — | no |
| Session tracking / release health | GlitchTip's own SDK guidance says to set `auto_session_tracking = false` because GlitchTip does not support session tracking | **not used**, and the crash-free rate is computed from our own counts (section 10) rather than asked of the tool. GlitchTip is Sentry-protocol compatible, not Sentry feature-compatible; nothing in this plan assumes parity | — | none |
| Event quota / retention controls | per-org event limits and retention | set retention to 30 days, and a per-project event cap as the brake (arithmetic in section 8) | owner | none |

### 3.5 The worker's GitHub sink is removed (C5)

`apps/worker/src/telemetry.ts` creates GitHub issues today: with `GITHUB_ISSUE_TOKEN` (`:426`) it
searches open issues labelled `crash-report` (`:448`), matches on a fingerprint, comments on a match
or creates an issue titled by `makeIssueTitle` (`:353`), and returns an error when the token is
unset (`:432`). It is reached only from `POST /api/v1/telemetry/crash`.

**`Agono0/learning-hub` is a public repository.** Every crash a real person hits would become a
public issue carrying a stack trace, a route and device facts. That exposure exists today, by
design, and this work is what ends it: GlitchTip is private, groups by fingerprint properly, and
needs no token in the worker's env.

So the consent chain, the seam, the held-report path, the `appLog` ring and the worker proxy all
stay. The sink behind the proxy becomes GlitchTip. GitHub issue creation is **removed, not flagged
off**, and `GITHUB_ISSUE_TOKEN` comes out of both env types in the same commit (C5).
`apps/worker/tests/telemetry.test.ts:185-291` and `apps/worker/tests/hardening.test.ts:135-163`
assert the GitHub behaviour and are rewritten against the forwarder in that commit; a test that
still asserts a deleted sink is worse than no test.


---

## 4. Performance: traces, spans, web vitals

Three different questions, three different sources. This section says which source answers which.

| Question | Answered by | Phase |
| --- | --- | --- |
| which route is slow, and how slow at p50/p95 | GlitchTip transactions from `withRoute` | A |
| which page feels slow to a real browser | Umami `type: 'performance'` payloads (LCP, CLS, FCP, TTFB) | A |
| which query inside a route is slow | spans around the db client | B |
| which AI provider call is slow | spans around `remoteFetch` in `ai-adapters` | B |
| is the dyno saturated | **not answered by either tool**; Heroku metrics or `log-runtime-metrics` | out of scope, named |

**Phase A transaction.** `withRoute` already computes `ms` and status. It gains a second call: build
a transaction (`op: 'http.server'`, `transaction: route pattern`, `http.method`, `http.status_code`)
and send it to GlitchTip at `GLITCHTIP_TRACES_SAMPLE_RATE`. The route pattern comes from
`scrubPath` (`apps/web/src/lib/request-timing.ts`), so ids never enter a transaction name.

**Web vitals.** Collected in the browser by the same `lib/analytics.ts` module with
`PerformanceObserver`: LCP (`largest-contentful-paint`), CLS (`layout-shift`, session windows),
FCP (`paint`), TTFB (`navigation`). **INP is deliberately not sent**: a correct INP needs the
event-timing interaction pipeline and a 98th-percentile window; a wrong number is worse than a
missing one, and the plan would rather name the hole. One `performance` payload per page load,
sent once, after `visibilitychange` to `hidden` or at 10s, whichever first.

**Server and database timing (Phase B).** The db client is one module (`packages/db`), so a span
there is one wrapper: `db.query` with `db.system: 'sqlite'`, `db.operation`, and the statement's
**shape** (first keyword + table), never the SQL text, because a statement can carry a value.
`remoteFetch` gets `http.client` spans with host and status, never the URL's query.

---

## 5. Analytics: Umami

### 5.1 How events get there

One module: `apps/web/src/lib/analytics.ts`. It builds a Umami v3 collection payload
(`POST {UMAMI_HOST}/api/send`, body `{type, payload}`), validated against the fields the server
accepts (verified against the Umami source at `src/app/api/send/request-schema.ts`): `website`
(uuid), `hostname`, `url`, `referrer`, `title`, `language`, `screen`, `name`, `data`, `timestamp`,
`id`, `lcp`/`inp`/`cls`/`fcp`/`ttfb`.

Three senders, one builder:

- **pageview** — on `pathname` change in the app shell. The `url` is the pathname with ids
  replaced, the query string is **dropped** (`?q=` in this app can hold a search term), the hash is
  dropped.
- **event** — `trackEvent(name, data)` for the catalog in section 6.
- **performance** — section 4.

No `window.umami`, no script tag, no cookies. Consent and env-inert are decided in the module, so
there is exactly one place that can decide not to send.

### 5.2 Rules the module enforces

| Rule | Why |
| --- | --- |
| event names are from a closed union in the module, not free strings | a typo in a call site must not create a new event; the union is also the catalog the dashboards are built on |
| event names <= 50 chars, string data <= 500, <= 50 properties | Umami's documented limits; enforced before send, not discovered by a 400 |
| no user id in Phase A | `id` (distinct id) is supported by Umami and is the one field that would let a dashboard say "per learner". Not sent until the owner decides, same reason as `user.id` in section 3.2 |
| no content in `data` | only counts, enums, durations and booleans; the type is `Record<string, number | string | boolean>` with string values from a union where possible |
| query strings dropped | search terms and ids travel in them |
| DNT / GPC respected | `navigator.doNotTrack === '1'` or `navigator.globalPrivacyControl === true` sends nothing. This is a browser-level signal, not a new settings surface |
| inert without env, never in tests | `NEXT_PUBLIC_UMAMI_HOST` + `NEXT_PUBLIC_UMAMI_WEBSITE_ID` unset → no-op; `NODE_ENV === 'test'` / `VITEST` → no-op |

**`privacy.analytics.mode` is decided: yes.** It mirrors `crashMode()`'s shape — device scope,
`review | automatic | off` becomes `on | off`, default `on` — and it governs Umami the way
`crashMode` governs the seam. **Off means no request leaves the device at all**, not a request
without identifiers. The setting lands with its own row in the registry and its keys in both
catalogs, in the same commit as the module that reads it. Browser DNT/GPC is checked as well,
because a person who set it at the browser level should not have to find a switch.

### 5.3 Umami features, one row each

Version note: the current self-hosted release is v3 (docs read at v3.5). Features below are marked
with the version they arrived in where the docs say so, because a self-hosted install is whatever
he deploys.

| Feature | What it does | Use here | Configured by | Heroku side |
| --- | --- | --- | --- | --- |
| Web analytics | pageviews, visitors, sessions, bounce, duration, realtime | the whole app, 294 pages | module + env | host + website id |
| Custom events | named events | section 6's catalog, ~12 events | code | none |
| Event properties | typed data per event | counts, grades, durations, enums | code | none |
| Goals | mark an event as a conversion | `signup.completed`, `review.first`, `exam.submitted` | owner, in UI | none |
| Funnels | ordered steps, drop-off | signup → first deck → first review → day-2 return | owner, in UI | none |
| Journeys | path analysis between pageviews | which surfaces follow the dashboard | owner, in UI | none |
| Retention | returning visitors by cohort day | D1/D7/D30 of study sessions | owner, in UI | none |
| Segments | saved filters over any report | "mobile", "ar", "beta" | owner, in UI | none |
| Cohorts | grouped visitors, v3.0+ | signup-week cohorts | owner, in UI | none |
| Boards | dashboards of report widgets, v3.1+ | three boards: acquisition, learning loop, reliability | owner, in UI | none |
| Share links | public read-only dashboard URL | **off by default.** A share link publishes aggregate numbers to anyone holding it, which is a decision the owner makes when he wants one, not a default this plan turns on | owner, in UI | none |
| UTM / campaigns | source/medium/campaign from the URL | only if he runs a campaign; the app has no marketing site yet | owner | none |
| Referrers | where visits came from | inbound links to public pages (`/share/*`, `/embed/*`) | nobody | none |
| Revenue + attribution | attach a value to an event, attribute it | `subscription.changed` with plan + amount bucket; attribution only if a campaign exists | code + owner | none |
| Session replays | recorded DOM sessions, **included in self-hosted v3.1+** | **off by default** and not in Phase A: it is a recorder in the client bundle (size), a storage bill on his Postgres, and the one feature here that captures content. Enabled only after the exclusion test in 5.4 passes and he says yes | owner | needs disk |
| Heatmaps | click/scroll maps, **included in self-hosted v3.2+** | **off by default**, same gate as replays: a heatmap is aggregate, but the recorder that feeds it is not | owner | needs disk |
| Links | short links + click tracking | **not used**: no outbound campaign links exist | — | none |
| Pixels | 1x1 tracking pixel | **not used**: same | — | none |
| Email reports | scheduled report emails | **out**: Cloud only, and cloud is excluded by the owner's rule | — | — |
| API | read data programmatically | used by nothing in this PR; the owner's escape hatch for a question the UI cannot answer | owner | none |
| MCP | query Umami from an AI client | **out of scope** for now. Included in self-hosted v3.4+ and off by default; it is a reader, and turning it on is his call | — | none |
| Teams | members and roles | one member | owner | none |
| Distinct IDs | identify a visitor | **not used in Phase A** (section 5.2) | — | none |
| Tags | group events by a label, v2.11+ | **not used**: one deployment, nothing to A/B | — | none |
| Performance | Core Web Vitals per page | section 4 | code | none |
| Error tracking | JS errors into Umami, v3.5+ | **off on purpose**: errors go to GlitchTip. Two error sinks is two places to look and one of them will be wrong | — | none |
| Filters + compare | date ranges, comparison | day-over-day on the boards | nobody | none |

### 5.4 Wired is not the same as allowed to collect

Two different questions, and this plan keeps them apart on purpose. "Wired" means the code path
exists and can be proven with synthetic data on a machine that has no real person on it. "Allowed"
means real people's data may flow through it. Every surface below has both, and the second one is
the owner's switch, not a default.

| Surface | Wired and verifiable with synthetic data | Allowed to collect real data |
| --- | --- | --- |
| Pageviews | yes, this PR | yes |
| The eight business events (section 6) | yes, this PR | yes: counts, enums and bucketed durations only |
| Web vitals | yes, this PR | yes |
| GlitchTip errors | yes, this PR (synthetic errors only) | yes, behind `crashMode` |
| Transactions | yes, at 1% | yes |
| Session replay | no | **no, off by default** |
| Heatmaps | no | **no, off by default** |
| Analytics share links | n/a | **no, off by default** |
| Anything that captures private content | no | **no** |

**The gate for anything in the second group turning on.** Before a content-capturing surface is
enabled, there has to be a test that shows the payload does not contain the things this app is
most careful about: the vault, notes, credentials, message text, card text, and the workspace id.
A sentence in a document saying "we exclude them" is not the gate; a test that builds a payload
from a page containing a vault item, a note and a token, and asserts none of their contents appear
anywhere in the serialized payload, is. Until that test exists, replay and heatmaps stay off, and
the setting that would turn them on does not ship.

This is also why the Umami feature table above marks replay, heatmaps and share links as included
in the self-hosted platform but off here: the capability is not the permission.

---

## 6. The business event catalog

The rule: an event exists because someone will ask a question that needs it, and the question is
written down next to it. Clicks are not events.

**Server-truth events** (the domain already emits them on the bus, `packages/core/src/events.ts`,
20 named events; these are the ones worth a dashboard row):

| Event (bus) | Payload today | Question it answers |
| --- | --- | --- |
| `review.completed` | `cardId, grade, xpEarned` | how many cards are graded per day, and what the grade mix is |
| `review.batch.completed` | `count` | how big a review session really is |
| `card.created` | `deckId, count` | are decks being filled, and how fast |
| `streak.updated` / `streak.broken` | `current, best` / — | is the streak loop working, and where does it break |
| `focus.completed` | `durationMs` | focused minutes per day |
| `quest.completed`, `goal.completed`, `habit.checked`, `achievement.unlocked` | ids | which motivation loop actually fires |
| `cards.bulk.changed` | `action, changed, unchanged` | is bulk editing used, or is it dead UI |
| `course.staffed` / `course.unstaffed` | `courseId` | teacher churn on courses |

**Client events** (new, from the call sites that already exist):

| Event | Call site | Data | Question |
| --- | --- | --- | --- |
| `signup.completed` | the setup submit (`apps/web/src/components/FirstRunGate.tsx`, `POST /api/auth/setup`) | `method: 'device'` | how many people finish setup per week |
| `session.started` | `apps/web/app/study-session/timer/page.tsx` | `kind: 'timer'` | sessions per day, per active learner |
| `deck.created` | `apps/web/app/decks/page.tsx` (`createDeck`) | `source: 'manual'` | do new learners create a deck in their first session |
| `ingest.completed` | `apps/web/src/components/UniversalIngestStudio.tsx`, `components/capture/ScanToCards.tsx` | `kind` (the ingest kind the request carried, or `scan`), `cards` (banded) | is ingest the way cards get in |
| `review.session.ended` | `apps/web/src/components/QuickReviewWidget.tsx` | `cards`, `durationS` (both banded) | how long a review session runs |
| `exam.submitted` | `apps/web/src/components/exam-profiles/ExamSittingStudio.tsx` | `questions`, `scoreBucket` | exam sittings per week, and pass rate |
| `subscription.changed` | `apps/web/src/components/billing/SubscriptionSection.tsx` | `plan`, `action: 'cancel' | 'pause' | 'resume' | 'uncancel'` | cancellations, pauses, churn |
| `share.created` | `apps/web/src/components/share/PlanSharePanel.tsx` | `channel: 'link'` | is sharing used |

**Corrected against the code, not the other way round.** Four of these rows first named data the app
cannot produce: `/api/auth/setup` has no password or passkey, neither ingest studio creates a deck,
the ingest kind is the request's own vocabulary rather than a second one, and the billing route
speaks in `cancel | pause | resume | uncancel`. A plan a reviewer cannot check against the code is
worse than no plan, so the rows moved to what the call sites actually have.

That is 8 client events plus 9 bus events mapped. It is deliberately not 100: an event per click
makes a dashboard nobody trusts.

`review.completed` fires per card. Sending one Umami event per card would be the firehose this
plan is avoiding, so the client sends **`review.session.ended`** with a count, and the per-card
detail stays where it already lives: the database. Same for `card.created`.

---

## 7. Where the analysis happens

Three boards, each with the question it exists to answer:

| Board | Questions |
| --- | --- |
| **Acquisition** | how many people arrived, from where, and how many finished signup (funnel: visit → signup → first deck) |
| **Learning loop** | sessions per active learner, cards graded per session, day-1/7/30 retention, where a funnel from signup to first review drops |
| **Reliability** | errors per release, which route fails most, p95 by route, crash-free-ish rate (errors / requests, from GlitchTip + our own counts) |

GlitchTip's side has three saved views: `-web` issues by release, `-server` issues by transaction,
and the performance page filtered to `http.server` transactions.

---

## 8. Sampling, retention and volume

All assumptions are labelled; the arithmetic is shown so it can be redone with better numbers.
The app is pre-release ("التطبيق لسه متنشرش للناس"), so the base case is **20 daily active people**.

| Quantity | Assumption | Per day | Per month (30d) |
| --- | --- | --- | --- |
| pageviews | 20 DAU × 40 pages | 800 | 24,000 |
| custom events | 20 DAU × 30 events | 600 | 18,000 |
| performance payloads | 1 per page load | 800 | 24,000 |
| **Umami total** | | **2,200** | **66,000** |
| API requests | 20 DAU × 250 | 5,000 | 150,000 |
| errors at 0.5% | 0.5% of requests | 25 | 750 |
| transactions at 10% | 10% of requests + pageviews | 580 | 17,400 |
| spans per transaction | 3 (route, db, fetch) | 1,740 | 52,200 |
| **GlitchTip total** | errors + transactions + spans | **2,345** | **70,350** |

**Disk.** GlitchTip's own install guide gives a ratio: 1,000,000 events/month ≈ 30 GB. At 70,350
events/month that is ~2.1 GB, before grouping. With tracing at 1% instead of 10%: ~7,000
transactions + 21,000 spans + 750 errors ≈ 28,700 events ≈ **0.9 GB**. Heroku Postgres Essential-0
is 1 GB ($5), Essential-1 is 10 GB ($9).

**Decided: `GLITCHTIP_TRACES_SAMPLE_RATE=0.01`**, retention 30 days. At this traffic 10% buys no
extra confidence and costs ~2.3x the volume; 1% of 5,000 requests a day is still 1,500
transactions a month, which shows the shape of a slow route. The rate is a Config Var, so raising
it later is a `heroku config:set` and no deploy.

**Umami storage** is row-per-event in its own Postgres: 66,000 rows/month at ~1 KB ≈ 66 MB/month,
~800 MB/year. Essential-0's 1 GB is a year at this rate; Essential-1 is the safer first choice.

**GlitchTip event quota.** Set a per-project cap at 100,000 events/month as a brake, so a crash
loop cannot fill the disk before anyone notices. That cap is a UI setting, not a plan limit.

---

## 9. PII policy, per field

The app's written policy is `packages/core/src/logging/scrub.ts` (spec 27.17, ENC-164) and this
plan does not weaken it. Rule 2 there says a span is a name and a duration, nothing else; rule 4
says an analytics event for a vault action is the action name with no item id. Both are obeyed.

| Field | GlitchTip | Umami | Rule |
| --- | --- | --- | --- |
| URL / path | route pattern, query dropped | pathname, ids → `:id`, query dropped | ids and queries are where content travels |
| error message | `redactCrashText` (base64, emails, query URLs, known ids/titles) | n/a | `logging/scrub.ts` rule 3 |
| stack | redacted by the same function; home paths stripped | n/a | rules 1, 3 |
| user id | not sent in Phase A | not sent in Phase A | decision, not default |
| IP | never sent by the client; GlitchTip may record the sender's IP server-side (it is a server fact, and it can be turned off in the project) | Umami records the request IP for geo, and hashes it into the session id; it stores country/city, not the raw IP | documented, not hidden |
| email / name / handle | never | never | — |
| card text, note text, chat text | never | never | — |
| request/response bodies | never | never | — |
| cookies / auth headers | never | never | — |
| event `data` | n/a | counts, enums, bucketed durations only | typed as `Record<string, number | string | boolean>` |
| screen / language / referrer | n/a | yes, from the browser, as Umami's own defaults | no content |
| device/browser/os | `platform` only | Umami derives them from the User-Agent | coarse, no fingerprint |

Two things that are **not** in the table because they are not sent at all: the workspace id (the
vault crash report is explicit that it is never sent, not even hashed) and any item title.

---

## 10. What these two cannot do, and what a free self-hosted alternative costs

The premise that needed correcting first: **Umami v3 self-hosted already includes funnels, goals,
journeys, retention, segments, cohorts, boards, session replays (v3.1+) and heatmaps (v3.2+)** —
the cloud-vs-self-hosted table lists all of them as included in the open-source platform. So three
of the four "cannot do" items are not gaps. What is genuinely missing:

| Gap | What it means here | Free self-hosted alternative | Resource cost on his hosting |
| --- | --- | --- | --- |
| **SQL over events** (join errors × behaviour × revenue, arbitrary questions) | neither tool exposes a query language over raw events. Umami has a read API, GlitchTip has an API; neither will `GROUP BY` across both | **(a) a `telemetry_events` table in the Postgres he already pays for**, written by the same `lib/analytics.ts` and `lib/telemetry.ts` modules (one insert per event, same payload); queried with `psql`. **(b)** Metabase: ~1 GB JVM, does not fit beside anything on a 0.5 GB dyno. **(c)** Grafana: ~200–300 MB + Postgres; fits on a 1 GB box, not on the dyno | (a) **$0 and ~0 MB** — rows in the existing database; at 66k rows/month ≈ 66 MB/month. (b) +$7 dyno, and a 1 GB dyno is not enough with the app. (c) +$7 dyno |
| **A crash-free rate / error-to-user ratio** | GlitchTip counts events and affected users only if a user id is sent, which Phase A does not send | compute it from counts we own: errors (GlitchTip) ÷ requests (our own counter, section 4). One number, one table | $0 |
| **Cross-tool joins** (this error on the page where people drop off) | no shared identifier between the two tools | the `telemetry_events` table above, keyed by `release` + `route`, is the join. GlitchTip's `release` tag is a string, so the join is on that string | $0 |
| **Source-mapped browser stacks** | without maps a client stack is `chunk-*.js:1:48213` | `glitchtip-cli sourcemaps inject/upload` (free, open source) run in the build step | needs the build re-enabled; that is a CI decision, not a hosting cost |
| **Native crash dumps** (Tauri/Android) | neither tool sees a Rust panic or an ANR | the Sentry native SDKs are MIT and can point at GlitchTip, but they need a native build and symbol upload | build time only |
| **Synthetic multi-step checks** (signup works end to end) | GlitchTip uptime is a single request | Playwright is already a devDependency and the repo has a UI suite; running it on a schedule is a cron, not a service | $0 extra (a scheduler dyno if he wants it isolated: +$5 Eco, sleeps) |
| **Session replay on native** | Umami's replay is a web recorder | none free | — |

**Named and excluded, one line each, because they are the best tools for the job:**

- **PostHog, self-hosted**: product analytics with SQL, funnels, replay and flags in one — excluded
  because its self-hosted stack is ~37 containers and tens of GB of RAM, which is more than the
  entire Heroku account he has, by an order of magnitude.
- **Sentry feature parity**: GlitchTip speaks the Sentry protocol, not the Sentry feature set.
  Its SDK guidance says to switch off automatic session tracking because it is unsupported, so
  release health, session counts and crash-free sessions are not asked of it; they come from our
  own counts (this section). Anywhere this plan needs a number GlitchTip does not have, it says so
  rather than assuming the protocol implies the feature.
- **Sentry, self-hosted**: the reference error tracker — excluded because its self-hosted stack
  (Kafka, ClickHouse, Redis, ~16+ containers) does not fit either; GlitchTip is the small
  reimplementation of the same protocol, which is why it was chosen.
- **Grafana Cloud / Sentry SaaS / Umami Cloud**: excluded by the no-cloud rule, even at $0.
- **Datadog / New Relic**: excluded on both counts (SaaS, and priced per host).

---

## 11. Hosting: what he sets, in which order, and what it costs

Both services need their own Postgres and their own process. They cannot share the app's 0.5 GB
Basic dyno: GlitchTip's install guide gives 256 MB minimum and 512 MB recommended for the
all-in-one image, and Umami is a Node server that wants a few hundred MB. The app is already on
that dyno.

Both are written as env-configured endpoints, so a Heroku app and a VPS differ only in two
values. **He picks**; the document does not choose for him.

**Option A — his own machine (free).** Docker Compose on any box he already owns with ~1.5 GB of
RAM free: GlitchTip all-in-one + its Postgres, Umami + its Postgres. Hosting cost: **$0**. This is
the only option that costs nothing, and it is the one the free-and-self-hosted rule points at.

**Option B — Heroku, separate apps.** Two more Basic dynos and two Postgres add-ons:

| Item | Plan | Per month |
| --- | --- | --- |
| GlitchTip dyno | Basic ($7, 0.5 GB, always on) | $7 |
| GlitchTip Postgres | Essential-1 ($9, 10 GB) | $9 |
| Umami dyno | Basic ($7, 0.5 GB) | $7 |
| Umami Postgres | Essential-0 ($5, 1 GB) | $5 |
| **Total added hosting** | | **$28** |

Eco dynos are $5 but sleep after 30 minutes idle; an ingest endpoint that sleeps drops events, so
they are not usable here. Prices read from heroku.com/pricing on 7 Dec 2026.

**Order of operations (he does this, not the agent):**

1. Deploy the two services (Option A compose file, or two Heroku apps). Nothing below works before
   this: there is nothing to point at yet.
2. In GlitchTip: create the org, two projects (`-web`, `-server`), copy both DSNs.
3. In Umami: create the website, copy its uuid.
4. On the app: `heroku config:set` the variables below. Setting them all at once is fine; each one
   that is missing leaves its half inert rather than crashing.
5. Deploy the app.
6. Verify (section 12 has the exact checks): one error appears in `-web`, one in `-server`, one
   pageview in Umami's realtime, one custom event.

**Variables.** Full table with purpose and the missing-variable behaviour is `docs/telemetry/ENV.md`,
added by this PR. Summary:

| Variable | Who reads it | Missing means |
| --- | --- | --- |
| `GLITCHTIP_DSN` | Next server, headless server | server errors are logged to console only |
| `NEXT_PUBLIC_GLITCHTIP_DSN` | browser bundle | client errors go nowhere |
| `GLITCHTIP_ENVIRONMENT` | both | `production` |
| `GLITCHTIP_RELEASE` | both | app version (+`HEROKU_RELEASE_VERSION` if set) |
| `GLITCHTIP_TRACES_SAMPLE_RATE` | Next server | `0` (no transactions) |
| `NEXT_PUBLIC_UMAMI_HOST` | browser | no analytics |
| `NEXT_PUBLIC_UMAMI_WEBSITE_ID` | browser | no analytics |
| `UMAMI_HOST` / `UMAMI_WEBSITE_ID` | Next server | no server-side events |
| `TELEMETRY_OFF` | everything | unset; `1` turns both halves off without touching the rest |

`TELEMETRY_OFF=1` is the one-line kill switch: it is the first thing he should set if anything
misbehaves, and it needs no redeploy of the services.

---

## 12. What was not run, and how to verify by hand

**Not run, at all:** no install, no build, no typecheck, no lint, no test, no dev server, no
render. CI is off at repo level by the owner's rule. Nothing in this plan or its code has been
executed.

**What that means for confidence.** The plan's facts are file reads. The code's correctness is
argued, not demonstrated. The two places most likely to be wrong are the stack parser (browser
stack formats differ) and the Umami payload (it must match the version he deploys).

**Verification he can do in five minutes, after the env vars are set:**

1. Open the app with the browser devtools Network tab open. On a route change there should be one
   `POST {UMAMI_HOST}/api/send` with `type: "event"` and no query string in `url`.
2. In Umami's realtime view, one visitor and the path should appear within seconds.
3. Throw on a page (a `throw new Error('telemetry check')` in a button handler, in a local build).
   In `review` mode a prompt appears; press Send; the issue appears in `-web` within a minute.
4. Hit a failing API route (any 500). The issue appears in `-server` with the route pattern as
   `transaction`, not the raw URL.
5. `heroku config:unset NEXT_PUBLIC_UMAMI_HOST` and reload: no `POST /api/send` at all, and the app
   works. Same for the GlitchTip DSN.

---

## 13. Phases

**Phase A — this PR.** The six consolidation commits of section 2.8, in that order, with C5
landing GlitchTip in the same commit that removes the GitHub sink; `withRoute` capture +
transactions; `apps/server` capture; the Umami module with pageviews, 8 events and 4 web vitals;
`docs/telemetry/ENV.md`; tests for the new pure modules and for the token floor in both
directions.

**Phase B — next.** Source maps via the CLI (needs the build); db and `remoteFetch` spans; the
worker forwarding to GlitchTip instead of GitHub (or both); `user.id` / distinct id once the owner
decides; the `privacy.analytics.mode` setting with its switch; native crash reporting.

**Phase C — only if he asks.** Session replays and heatmaps, and only after the exclusion test in
5.4 exists and passes (disk + masking review + that test); the `telemetry_events` table and psql
dashboards; uptime monitor on a real health route; a share link, if he wants one.

---

## 14. Decisions (settled, not open)

1. **Consent.** One consent with two roles (section 2.9): `crashMode()` reads it, the preview route
   stops trusting the request body, `crashReportConsent` stays a pure description.
2. **Identity.** The app's existing public id where a signed-in person exists, a random per-device
   id where none does (`getDeviceIdentity().deviceId`, a UUID in localStorage), and nothing else:
   no email, no name, no content, ever. If the public id is not already exposed to the client, no
   route is added to expose it for analytics; the device id is used instead.
3. **Where the services run.** Env-configured endpoints, so Heroku and a VPS are both just values.
   Section 11 gives both with their real costs and does not pick.
4. **Analytics opt-out.** `privacy.analytics.mode`, mirroring `crashMode`'s shape, default on, off
   means no request leaves the device (section 5.2). Browser DNT/GPC is honoured too.
5. **Tracing.** 1% to start, a Config Var (section 8).
