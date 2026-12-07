# Route auth inventory

> **Superseded by [authorisation-map.md](authorisation-map.md).** The unguarded count below does not
> reproduce: a read of every handler at `b7c04114` finds no route without a guard, and the 296 here (261
> after crediting two identity helpers) is an artifact of counting only the files that call
> `requirePrincipal` themselves. Its public list is also wrong for at least `auth/step-up` and
> `auth/session-region`, which call `requirePrincipal` on every method. Quote the map, not this file.

Every handler under `apps/web/src/server/handlers` was walked and each one checked for a
`requirePrincipal` call. This is the state after the collaboration sweep (PR #765), which fixed
the collaboration surface: comments, threads, permissions, grants, link access, guests, history,
the page graph and the daily notes.

If you came here about a route that calls `requirePrincipal(req, { allowMember: true })`, read the
last section first: that call only permits a member session, the route still has to check a seat, and
`pageScope` (`apps/web/src/server/handlers/pages/route.ts:72`) is where that check lives.

- Routes walked: 647 (336 call `requirePrincipal` and are not listed here).
- Public by design, no session expected: **15**.
- Missing a check: **296**, grouped by area below.

The public list is small and deliberate; anything that reads or writes a person's content belongs in
the second group and wants `requirePrincipal` plus a 401 test.

## Public by design

| Route                         | Methods            | Why no session                                                            |
| ----------------------------- | ------------------ | ------------------------------------------------------------------------- |
| `auth/pair`                   | GET, POST          | sign-in, pairing and step-up: the caller has no session yet by definition |
| `auth/session-region`         | GET, POST          | sign-in, pairing and step-up: the caller has no session yet by definition |
| `auth/session-region/confirm` | POST               | sign-in, pairing and step-up: the caller has no session yet by definition |
| `auth/setup`                  | GET, POST          | sign-in, pairing and step-up: the caller has no session yet by definition |
| `auth/step-up`                | GET, POST          | sign-in, pairing and step-up: the caller has no session yet by definition |
| `f/[publicId]`                | GET                | the public form read and submit: the address is the capability            |
| `f/[publicId]/submit`         | POST               | the public form read and submit: the address is the capability            |
| `f/[publicId]/upload`         | POST               | the public form read and submit: the address is the capability            |
| `s/[publicId]`                | GET                | the public site read: the address is the capability                       |
| `s/[publicId]/sitemap.xml`    | GET                | the public site read: the address is the capability                       |
| `webhooks/[id]`               | DELETE, GET, PATCH | inbound webhooks: the provider signs the request, not a session           |
| `webhooks/[id]/deliveries`    | GET                | inbound webhooks: the provider signs the request, not a session           |
| `webhooks/[id]/rotate`        | POST               | inbound webhooks: the provider signs the request, not a session           |
| `webhooks/catalog`            | GET                | inbound webhooks: the provider signs the request, not a session           |
| `webhooks/events`             | GET                | inbound webhooks: the provider signs the request, not a session           |

## Is there a global guard?

Checked before treating any of the rows below as a hole. There is no global session check for API routes.

- **`apps/web/proxy.ts`** (Next 16 middleware) runs on `/api/:path*` and enforces only the host and origin guard from `@learning-hub/core/platform-host-guard` (`packages/core/src/platform-host-guard/index.ts`, the only copy). It refuses a foreign Host or a cross-site Origin. It never looks at a session, a cookie or a principal.
- **`apps/web/app/layout.tsx`** is the UI shell (fonts, providers, `FirstRunGate`). It renders no API route and cannot protect one.
- **No server-action wrapper**: API routes are plain `withRoute(...)` handlers, and `withRoute` maps errors to JSON without touching identity.
- **Shared helpers do guard, but only in two areas.** `src/server/curriculum-identity.ts` (`courseActor`, `bindCourseActor`, `readCourseJson`) and `src/server/social/identity.ts` (`callerOf`, `bindCaller`, `callerAlias`, `withSessionAlias`) both call `requirePrincipal` internally, so a route that imports one is covered without naming the check itself.

Counting that: of the 296 routes in the raw scan, **35 are covered by those helpers** (22 through the social identity helper, 13 through the curriculum identity helper), which leaves **261 that neither call `requirePrincipal` nor go through a helper that does**.

## Probes: what a request with no session actually gets

Five routes were called on a local dev server (`next dev`) against a throwaway database, with no cookie, no authorization header and no body:

| Request                        | Status  | Body                                                     |
| ------------------------------ | ------- | -------------------------------------------------------- |
| `GET /api/bookmarks`           | **200** | `{"groups":[],"ungrouped":[]}`                           |
| `GET /api/notes/export`        | **200** | a zip archive (`manifest.json` inside)                   |
| `GET /api/reading/highlights`  | **200** | `{"highlights":[]}`                                      |
| `GET /api/vault/log-policy`    | **200** | the log policy document                                  |
| `GET /api/social/shared-decks` | 401     | `{"error":"Sign in to continue","code":"auth_required"}` |

Two more, both unguarded but not answering 200 on this request: `api/databases/[id]/views` is POST-only and answered 405 to a GET, and `api/tasks/[id]` answered 400 `Invalid id`, which is the id check running before any identity check.

The shape is clear: routes that go through a shared helper answer 401; the ones that do not answer 200 with real data. The 261 are real, not an artefact of how the scan reads code.

## Missing a check

Grouped by the first path segment, with the handler file for each route.

### ai (7)

| Route              | Methods   | Handler                                                  |
| ------------------ | --------- | -------------------------------------------------------- |
| `ai/chat`          | POST      | `apps/web/src/server/handlers/ai/chat/route.ts`          |
| `ai/chat/sessions` | GET, POST | `apps/web/src/server/handlers/ai/chat/sessions/route.ts` |
| `ai/chat/summary`  | POST      | `apps/web/src/server/handlers/ai/chat/summary/route.ts`  |
| `ai/feynman/grade` | POST      | `apps/web/src/server/handlers/ai/feynman/grade/route.ts` |
| `ai/generate`      | POST      | `apps/web/src/server/handlers/ai/generate/route.ts`      |
| `ai/rubric`        | POST      | `apps/web/src/server/handlers/ai/rubric/route.ts`        |
| `ai/transport`     | POST      | `apps/web/src/server/handlers/ai/transport/route.ts`     |

### analytics (1)

| Route       | Methods | Handler                                           |
| ----------- | ------- | ------------------------------------------------- |
| `analytics` | GET     | `apps/web/src/server/handlers/analytics/route.ts` |

### anchored (1)

| Route      | Methods   | Handler                                          |
| ---------- | --------- | ------------------------------------------------ |
| `anchored` | GET, POST | `apps/web/src/server/handlers/anchored/route.ts` |

### apprenticeship (1)

| Route            | Methods   | Handler                                                |
| ---------------- | --------- | ------------------------------------------------------ |
| `apprenticeship` | GET, POST | `apps/web/src/server/handlers/apprenticeship/route.ts` |

### arena (7)

| Route                | Methods   | Handler                                                    |
| -------------------- | --------- | ---------------------------------------------------------- |
| `arena`              | GET, POST | `apps/web/src/server/handlers/arena/route.ts`              |
| `arena/card/[id]`    | GET       | `apps/web/src/server/handlers/arena/card/[id]/route.ts`    |
| `arena/export`       | GET       | `apps/web/src/server/handlers/arena/export/route.ts`       |
| `arena/history`      | GET       | `apps/web/src/server/handlers/arena/history/route.ts`      |
| `arena/history/[id]` | GET       | `apps/web/src/server/handlers/arena/history/[id]/route.ts` |
| `arena/nemesis`      | GET       | `apps/web/src/server/handlers/arena/nemesis/route.ts`      |
| `arena/progress`     | GET       | `apps/web/src/server/handlers/arena/progress/route.ts`     |

### audio (4)

| Route                     | Methods   | Handler                                                         |
| ------------------------- | --------- | --------------------------------------------------------------- |
| `audio/circadian/commute` | GET, POST | `apps/web/src/server/handlers/audio/circadian/commute/route.ts` |
| `audio/digest`            | GET       | `apps/web/src/server/handlers/audio/digest/route.ts`            |
| `audio/grade`             | POST      | `apps/web/src/server/handlers/audio/grade/route.ts`             |
| `audio/tmr/cues`          | GET, POST | `apps/web/src/server/handlers/audio/tmr/cues/route.ts`          |

### audit (1)

| Route   | Methods | Handler                                       |
| ------- | ------- | --------------------------------------------- |
| `audit` | GET     | `apps/web/src/server/handlers/audit/route.ts` |

### automation-index (1)

| Route              | Methods | Handler                                                  |
| ------------------ | ------- | -------------------------------------------------------- |
| `automation-index` | GET     | `apps/web/src/server/handlers/automation-index/route.ts` |

### automation-messages (1)

| Route                 | Methods   | Handler                                                     |
| --------------------- | --------- | ----------------------------------------------------------- |
| `automation-messages` | GET, POST | `apps/web/src/server/handlers/automation-messages/route.ts` |

### automation-notices (1)

| Route                | Methods   | Handler                                                    |
| -------------------- | --------- | ---------------------------------------------------------- |
| `automation-notices` | GET, POST | `apps/web/src/server/handlers/automation-notices/route.ts` |

### backup (5)

| Route                 | Methods   | Handler                                                     |
| --------------------- | --------- | ----------------------------------------------------------- |
| `backup/health`       | GET, POST | `apps/web/src/server/handlers/backup/health/route.ts`       |
| `backup/restore-plan` | POST      | `apps/web/src/server/handlers/backup/restore-plan/route.ts` |
| `backup/run`          | GET, POST | `apps/web/src/server/handlers/backup/run/route.ts`          |
| `backup/schedule`     | GET, PUT  | `apps/web/src/server/handlers/backup/schedule/route.ts`     |
| `backup/workspace`    | GET, POST | `apps/web/src/server/handlers/backup/workspace/route.ts`    |

### bookmarks (4)

| Route                   | Methods       | Handler                                                       |
| ----------------------- | ------------- | ------------------------------------------------------------- |
| `bookmarks`             | GET, POST     | `apps/web/src/server/handlers/bookmarks/route.ts`             |
| `bookmarks/[id]`        | DELETE, PATCH | `apps/web/src/server/handlers/bookmarks/[id]/route.ts`        |
| `bookmarks/groups`      | POST          | `apps/web/src/server/handlers/bookmarks/groups/route.ts`      |
| `bookmarks/groups/[id]` | DELETE        | `apps/web/src/server/handlers/bookmarks/groups/[id]/route.ts` |

### calendar (1)

| Route      | Methods | Handler                                          |
| ---------- | ------- | ------------------------------------------------ |
| `calendar` | GET     | `apps/web/src/server/handlers/calendar/route.ts` |

### capture (7)

| Route                        | Methods | Handler                                                            |
| ---------------------------- | ------- | ------------------------------------------------------------------ |
| `capture/items`              | GET     | `apps/web/src/server/handlers/capture/items/route.ts`              |
| `capture/items/[id]/accept`  | POST    | `apps/web/src/server/handlers/capture/items/[id]/accept/route.ts`  |
| `capture/items/[id]/defer`   | POST    | `apps/web/src/server/handlers/capture/items/[id]/defer/route.ts`   |
| `capture/items/[id]/discard` | POST    | `apps/web/src/server/handlers/capture/items/[id]/discard/route.ts` |
| `capture/items/[id]/restore` | POST    | `apps/web/src/server/handlers/capture/items/[id]/restore/route.ts` |
| `capture/rules/preview`      | GET     | `apps/web/src/server/handlers/capture/rules/preview/route.ts`      |
| `capture/rules/undo`         | POST    | `apps/web/src/server/handlers/capture/rules/undo/route.ts`         |

### cards (5)

| Route             | Methods           | Handler                                                 |
| ----------------- | ----------------- | ------------------------------------------------------- |
| `cards`           | DELETE, POST, PUT | `apps/web/src/server/handlers/cards/route.ts`           |
| `cards/[id]`      | DELETE, PATCH     | `apps/web/src/server/handlers/cards/[id]/route.ts`      |
| `cards/bullet`    | POST              | `apps/web/src/server/handlers/cards/bullet/route.ts`    |
| `cards/from-text` | POST              | `apps/web/src/server/handlers/cards/from-text/route.ts` |
| `cards/occlusion` | POST              | `apps/web/src/server/handlers/cards/occlusion/route.ts` |

### causal (1)

| Route    | Methods   | Handler                                        |
| -------- | --------- | ---------------------------------------------- |
| `causal` | GET, POST | `apps/web/src/server/handlers/causal/route.ts` |

### cognitive (12)

| Route                             | Methods   | Handler                                                                 |
| --------------------------------- | --------- | ----------------------------------------------------------------------- |
| `cognitive/difficulty-audit`      | GET, POST | `apps/web/src/server/handlers/cognitive/difficulty-audit/route.ts`      |
| `cognitive/dual-coding`           | GET, POST | `apps/web/src/server/handlers/cognitive/dual-coding/route.ts`           |
| `cognitive/feynman-eval`          | GET, POST | `apps/web/src/server/handlers/cognitive/feynman-eval/route.ts`          |
| `cognitive/flow-state`            | GET, POST | `apps/web/src/server/handlers/cognitive/flow-state/route.ts`            |
| `cognitive/generation`            | GET, POST | `apps/web/src/server/handlers/cognitive/generation/route.ts`            |
| `cognitive/gkt`                   | GET, POST | `apps/web/src/server/handlers/cognitive/gkt/route.ts`                   |
| `cognitive/hypercorrection`       | GET, POST | `apps/web/src/server/handlers/cognitive/hypercorrection/route.ts`       |
| `cognitive/interleaving`          | GET, POST | `apps/web/src/server/handlers/cognitive/interleaving/route.ts`          |
| `cognitive/load`                  | GET, POST | `apps/web/src/server/handlers/cognitive/load/route.ts`                  |
| `cognitive/pretesting`            | GET, POST | `apps/web/src/server/handlers/cognitive/pretesting/route.ts`            |
| `cognitive/structural-invariance` | GET, POST | `apps/web/src/server/handlers/cognitive/structural-invariance/route.ts` |
| `cognitive/tmr`                   | GET, POST | `apps/web/src/server/handlers/cognitive/tmr/route.ts`                   |

### cognitive-load (1)

| Route            | Methods   | Handler                                                |
| ---------------- | --------- | ------------------------------------------------------ |
| `cognitive-load` | GET, POST | `apps/web/src/server/handlers/cognitive-load/route.ts` |

### complex-problem-solving (1)

| Route                     | Methods   | Handler                                                         |
| ------------------------- | --------- | --------------------------------------------------------------- |
| `complex-problem-solving` | GET, POST | `apps/web/src/server/handlers/complex-problem-solving/route.ts` |

### conceptual-change (1)

| Route               | Methods   | Handler                                                   |
| ------------------- | --------- | --------------------------------------------------------- |
| `conceptual-change` | GET, POST | `apps/web/src/server/handlers/conceptual-change/route.ts` |

### context-variability (1)

| Route                 | Methods   | Handler                                                     |
| --------------------- | --------- | ----------------------------------------------------------- |
| `context-variability` | GET, POST | `apps/web/src/server/handlers/context-variability/route.ts` |

### contrasting (1)

| Route         | Methods   | Handler                                             |
| ------------- | --------- | --------------------------------------------------- |
| `contrasting` | GET, POST | `apps/web/src/server/handlers/contrasting/route.ts` |

### curiosity (1)

| Route       | Methods   | Handler                                           |
| ----------- | --------- | ------------------------------------------------- |
| `curiosity` | GET, POST | `apps/web/src/server/handlers/curiosity/route.ts` |

### curriculum (13)

| Route                              | Methods           | Handler                                                                  |
| ---------------------------------- | ----------------- | ------------------------------------------------------------------------ |
| `curriculum/accommodations`        | GET, POST         | `apps/web/src/server/handlers/curriculum/accommodations/route.ts`        |
| `curriculum/assignments`           | GET, POST         | `apps/web/src/server/handlers/curriculum/assignments/route.ts`           |
| `curriculum/certificate-check`     | GET               | `apps/web/src/server/handlers/curriculum/certificate-check/route.ts`     |
| `curriculum/certificate-lifecycle` | GET, POST         | `apps/web/src/server/handlers/curriculum/certificate-lifecycle/route.ts` |
| `curriculum/completion-audits`     | GET, POST         | `apps/web/src/server/handlers/curriculum/completion-audits/route.ts`     |
| `curriculum/course-lifecycle`      | DELETE, GET, POST | `apps/web/src/server/handlers/curriculum/course-lifecycle/route.ts`      |
| `curriculum/exam-attempts`         | GET, POST         | `apps/web/src/server/handlers/curriculum/exam-attempts/route.ts`         |
| `curriculum/extensions`            | GET, POST         | `apps/web/src/server/handlers/curriculum/extensions/route.ts`            |
| `curriculum/gradebook`             | GET, POST         | `apps/web/src/server/handlers/curriculum/gradebook/route.ts`             |
| `curriculum/grading`               | GET, POST         | `apps/web/src/server/handlers/curriculum/grading/route.ts`               |
| `curriculum/learner-record`        | GET, POST         | `apps/web/src/server/handlers/curriculum/learner-record/route.ts`        |
| `curriculum/marks`                 | GET, POST         | `apps/web/src/server/handlers/curriculum/marks/route.ts`                 |
| `curriculum/moderation`            | GET, POST         | `apps/web/src/server/handlers/curriculum/moderation/route.ts`            |

### dashboard (2)

| Route                   | Methods      | Handler                                                       |
| ----------------------- | ------------ | ------------------------------------------------------------- |
| `dashboard`             | GET          | `apps/web/src/server/handlers/dashboard/route.ts`             |
| `dashboard/agenda-skip` | DELETE, POST | `apps/web/src/server/handlers/dashboard/agenda-skip/route.ts` |

### databases (19)

| Route                            | Methods       | Handler                                                                |
| -------------------------------- | ------------- | ---------------------------------------------------------------------- |
| `databases`                      | GET, POST     | `apps/web/src/server/handlers/databases/route.ts`                      |
| `databases/[id]`                 | GET, PATCH    | `apps/web/src/server/handlers/databases/[id]/route.ts`                 |
| `databases/[id]/bulk`            | GET, POST     | `apps/web/src/server/handlers/databases/[id]/bulk/route.ts`            |
| `databases/[id]/calendar`        | POST          | `apps/web/src/server/handlers/databases/[id]/calendar/route.ts`        |
| `databases/[id]/cells`           | POST          | `apps/web/src/server/handlers/databases/[id]/cells/route.ts`           |
| `databases/[id]/chart`           | POST          | `apps/web/src/server/handlers/databases/[id]/chart/route.ts`           |
| `databases/[id]/export`          | GET           | `apps/web/src/server/handlers/databases/[id]/export/route.ts`          |
| `databases/[id]/export-audit`    | GET           | `apps/web/src/server/handlers/databases/[id]/export-audit/route.ts`    |
| `databases/[id]/import`          | POST          | `apps/web/src/server/handlers/databases/[id]/import/route.ts`          |
| `databases/[id]/import/mappings` | GET, POST     | `apps/web/src/server/handlers/databases/[id]/import/mappings/route.ts` |
| `databases/[id]/import/markdown` | POST          | `apps/web/src/server/handlers/databases/[id]/import/markdown/route.ts` |
| `databases/[id]/import/rollback` | GET, POST     | `apps/web/src/server/handlers/databases/[id]/import/rollback/route.ts` |
| `databases/[id]/properties`      | POST          | `apps/web/src/server/handlers/databases/[id]/properties/route.ts`      |
| `databases/[id]/query`           | POST          | `apps/web/src/server/handlers/databases/[id]/query/route.ts`           |
| `databases/[id]/rows`            | GET, POST     | `apps/web/src/server/handlers/databases/[id]/rows/route.ts`            |
| `databases/[id]/rows/[rowId]`    | DELETE, PATCH | `apps/web/src/server/handlers/databases/[id]/rows/[rowId]/route.ts`    |
| `databases/[id]/timeline`        | POST          | `apps/web/src/server/handlers/databases/[id]/timeline/route.ts`        |
| `databases/[id]/views`           | POST          | `apps/web/src/server/handlers/databases/[id]/views/route.ts`           |
| `databases/import`               | POST          | `apps/web/src/server/handlers/databases/import/route.ts`               |

### deliberate (1)

| Route        | Methods   | Handler                                            |
| ------------ | --------- | -------------------------------------------------- |
| `deliberate` | GET, POST | `apps/web/src/server/handlers/deliberate/route.ts` |

### dual-coding (2)

| Route                  | Methods   | Handler                                                      |
| ---------------------- | --------- | ------------------------------------------------------------ |
| `dual-coding/cards`    | POST      | `apps/web/src/server/handlers/dual-coding/cards/route.ts`    |
| `dual-coding/sketches` | GET, POST | `apps/web/src/server/handlers/dual-coding/sketches/route.ts` |
| `self-explanation/cards` | POST | `apps/web/src/server/handlers/self-explanation/cards/route.ts` |

### dual-process (1)

| Route          | Methods   | Handler                                              |
| -------------- | --------- | ---------------------------------------------------- |
| `dual-process` | GET, POST | `apps/web/src/server/handlers/dual-process/route.ts` |

### elaborative-interrogation (2)

| Route                            | Methods   | Handler                                                                |
| -------------------------------- | --------- | ---------------------------------------------------------------------- |
| `elaborative-interrogation`      | GET, POST | `apps/web/src/server/handlers/elaborative-interrogation/route.ts`      |
| `elaborative-interrogation/bank` | GET, POST | `apps/web/src/server/handlers/elaborative-interrogation/bank/route.ts` |

### embeddings (1)

| Route               | Methods | Handler                                                   |
| ------------------- | ------- | --------------------------------------------------------- |
| `embeddings/search` | POST    | `apps/web/src/server/handlers/embeddings/search/route.ts` |

### embodied-learning (1)

| Route               | Methods   | Handler                                                   |
| ------------------- | --------- | --------------------------------------------------------- |
| `embodied-learning` | GET, POST | `apps/web/src/server/handlers/embodied-learning/route.ts` |

### epistemic (1)

| Route       | Methods   | Handler                                           |
| ----------- | --------- | ------------------------------------------------- |
| `epistemic` | GET, POST | `apps/web/src/server/handlers/epistemic/route.ts` |

### exam-prep (1)

| Route       | Methods | Handler                                           |
| ----------- | ------- | ------------------------------------------------- |
| `exam-prep` | GET     | `apps/web/src/server/handlers/exam-prep/route.ts` |

### export (1)

| Route    | Methods | Handler                                        |
| -------- | ------- | ---------------------------------------------- |
| `export` | GET     | `apps/web/src/server/handlers/export/route.ts` |

### feedback-studio (1)

| Route             | Methods   | Handler                                                 |
| ----------------- | --------- | ------------------------------------------------------- |
| `feedback-studio` | GET, POST | `apps/web/src/server/handlers/feedback-studio/route.ts` |

### forms (4)

| Route                                       | Methods    | Handler                                                                           |
| ------------------------------------------- | ---------- | --------------------------------------------------------------------------------- |
| `forms/draft/[token]`                       | GET        | `apps/web/src/server/handlers/forms/draft/[token]/route.ts`                       |
| `forms/submission/[token]`                  | GET, PATCH | `apps/web/src/server/handlers/forms/submission/[token]/route.ts`                  |
| `forms/submission/[token]/deletion-request` | POST       | `apps/web/src/server/handlers/forms/submission/[token]/deletion-request/route.ts` |
| `forms/uploads/[hash]`                      | GET        | `apps/web/src/server/handlers/forms/uploads/[hash]/route.ts`                      |

### free-recall (1)

| Route         | Methods   | Handler                                             |
| ------------- | --------- | --------------------------------------------------- |
| `free-recall` | GET, POST | `apps/web/src/server/handlers/free-recall/route.ts` |

### fsrs (1)

| Route           | Methods   | Handler                                               |
| --------------- | --------- | ----------------------------------------------------- |
| `fsrs/optimize` | GET, POST | `apps/web/src/server/handlers/fsrs/optimize/route.ts` |

### games (1)

| Route   | Methods | Handler                                       |
| ------- | ------- | --------------------------------------------- |
| `games` | POST    | `apps/web/src/server/handlers/games/route.ts` |

### habits (5)

| Route                 | Methods | Handler                                                     |
| --------------------- | ------- | ----------------------------------------------------------- |
| `habits`              | POST    | `apps/web/src/server/handlers/habits/route.ts`              |
| `habits/[id]`         | PATCH   | `apps/web/src/server/handlers/habits/[id]/route.ts`         |
| `habits/[id]/entries` | POST    | `apps/web/src/server/handlers/habits/[id]/entries/route.ts` |
| `habits/[id]/plan`    | PUT     | `apps/web/src/server/handlers/habits/[id]/plan/route.ts`    |
| `habits/checkin`      | POST    | `apps/web/src/server/handlers/habits/checkin/route.ts`      |

### highlights (5)

| Route               | Methods | Handler                                                   |
| ------------------- | ------- | --------------------------------------------------------- |
| `highlights`        | GET     | `apps/web/src/server/handlers/highlights/route.ts`        |
| `highlights/bulk`   | POST    | `apps/web/src/server/handlers/highlights/bulk/route.ts`   |
| `highlights/cards`  | POST    | `apps/web/src/server/handlers/highlights/cards/route.ts`  |
| `highlights/export` | GET     | `apps/web/src/server/handlers/highlights/export/route.ts` |
| `highlights/search` | GET     | `apps/web/src/server/handlers/highlights/search/route.ts` |

### home (1)

| Route  | Methods | Handler                                      |
| ------ | ------- | -------------------------------------------- |
| `home` | GET     | `apps/web/src/server/handlers/home/route.ts` |

### hud (2)

| Route              | Methods                  | Handler                                                  |
| ------------------ | ------------------------ | -------------------------------------------------------- |
| `hud/capture`      | DELETE, GET, PATCH, POST | `apps/web/src/server/handlers/hud/capture/route.ts`      |
| `hud/quick-review` | GET                      | `apps/web/src/server/handlers/hud/quick-review/route.ts` |

### ideas (6)

| Route              | Methods       | Handler                                                  |
| ------------------ | ------------- | -------------------------------------------------------- |
| `ideas`            | GET, POST     | `apps/web/src/server/handlers/ideas/route.ts`            |
| `ideas/[id]`       | DELETE, PATCH | `apps/web/src/server/handlers/ideas/[id]/route.ts`       |
| `ideas/brainwrite` | POST          | `apps/web/src/server/handlers/ideas/brainwrite/route.ts` |
| `ideas/council`    | POST          | `apps/web/src/server/handlers/ideas/council/route.ts`    |
| `ideas/evolve`     | POST          | `apps/web/src/server/handlers/ideas/evolve/route.ts`     |
| `ideas/resurface`  | GET           | `apps/web/src/server/handlers/ideas/resurface/route.ts`  |

### images (1)

| Route    | Methods | Handler                                        |
| -------- | ------- | ---------------------------------------------- |
| `images` | POST    | `apps/web/src/server/handlers/images/route.ts` |

### implementation-intentions (1)

| Route                       | Methods   | Handler                                                           |
| --------------------------- | --------- | ----------------------------------------------------------------- |
| `implementation-intentions` | GET, POST | `apps/web/src/server/handlers/implementation-intentions/route.ts` |

### import (1)

| Route    | Methods | Handler                                        |
| -------- | ------- | ---------------------------------------------- |
| `import` | POST    | `apps/web/src/server/handlers/import/route.ts` |

### ingest (1)

| Route               | Methods | Handler                                                   |
| ------------------- | ------- | --------------------------------------------------------- |
| `ingest/multimodal` | POST    | `apps/web/src/server/handlers/ingest/multimodal/route.ts` |

### inquiry (1)

| Route     | Methods   | Handler                                         |
| --------- | --------- | ----------------------------------------------- |
| `inquiry` | GET, POST | `apps/web/src/server/handlers/inquiry/route.ts` |

### interference (1)

| Route          | Methods   | Handler                                              |
| -------------- | --------- | ---------------------------------------------------- |
| `interference` | GET, POST | `apps/web/src/server/handlers/interference/route.ts` |

### invites (1)

| Route            | Methods | Handler                                                |
| ---------------- | ------- | ------------------------------------------------------ |
| `invites/accept` | POST    | `apps/web/src/server/handlers/invites/accept/route.ts` |

### knowledge-space (1)

| Route             | Methods   | Handler                                                 |
| ----------------- | --------- | ------------------------------------------------------- |
| `knowledge-space` | GET, POST | `apps/web/src/server/handlers/knowledge-space/route.ts` |

### layouts (1)

| Route     | Methods   | Handler                                         |
| --------- | --------- | ----------------------------------------------- |
| `layouts` | GET, POST | `apps/web/src/server/handlers/layouts/route.ts` |

### leagues (1)

| Route     | Methods   | Handler                                         |
| --------- | --------- | ----------------------------------------------- |
| `leagues` | GET, POST | `apps/web/src/server/handlers/leagues/route.ts` |

### link-index (1)

| Route                    | Methods   | Handler                                                        |
| ------------------------ | --------- | -------------------------------------------------------------- |
| `link-index/diagnostics` | GET, POST | `apps/web/src/server/handlers/link-index/diagnostics/route.ts` |

### metrics (2)

| Route            | Methods | Handler                                                |
| ---------------- | ------- | ------------------------------------------------------ |
| `metrics/focus`  | GET     | `apps/web/src/server/handlers/metrics/focus/route.ts`  |
| `metrics/streak` | GET     | `apps/web/src/server/handlers/metrics/streak/route.ts` |

### model-inquiry (1)

| Route           | Methods   | Handler                                               |
| --------------- | --------- | ----------------------------------------------------- |
| `model-inquiry` | GET, POST | `apps/web/src/server/handlers/model-inquiry/route.ts` |

### note-properties (2)

| Route                  | Methods                 | Handler                                                      |
| ---------------------- | ----------------------- | ------------------------------------------------------------ |
| `note-properties`      | DELETE, GET, PUT        | `apps/web/src/server/handlers/note-properties/route.ts`      |
| `note-properties/[id]` | DELETE, GET, PATCH, PUT | `apps/web/src/server/handlers/note-properties/[id]/route.ts` |

### note-search (1)

| Route         | Methods | Handler                                             |
| ------------- | ------- | --------------------------------------------------- |
| `note-search` | GET     | `apps/web/src/server/handlers/note-search/route.ts` |

### note-tags (1)

| Route       | Methods          | Handler                                           |
| ----------- | ---------------- | ------------------------------------------------- |
| `note-tags` | GET, PATCH, POST | `apps/web/src/server/handlers/note-tags/route.ts` |

### note-templates (2)

| Route                 | Methods   | Handler                                                     |
| --------------------- | --------- | ----------------------------------------------------------- |
| `note-templates`      | GET, POST | `apps/web/src/server/handlers/note-templates/route.ts`      |
| `note-templates/[id]` | GET, POST | `apps/web/src/server/handlers/note-templates/[id]/route.ts` |

### notes (6)

| Route                        | Methods       | Handler                                                            |
| ---------------------------- | ------------- | ------------------------------------------------------------------ |
| `notes`                      | POST          | `apps/web/src/server/handlers/notes/route.ts`                      |
| `notes/[id]`                 | DELETE, PATCH | `apps/web/src/server/handlers/notes/[id]/route.ts`                 |
| `notes/export`               | GET           | `apps/web/src/server/handlers/notes/export/route.ts`               |
| `notes/import/[id]`          | GET           | `apps/web/src/server/handlers/notes/import/[id]/route.ts`          |
| `notes/import/[id]/confirm`  | POST          | `apps/web/src/server/handlers/notes/import/[id]/confirm/route.ts`  |
| `notes/import/[id]/rollback` | POST          | `apps/web/src/server/handlers/notes/import/[id]/rollback/route.ts` |

### notifications (2)

| Route                 | Methods   | Handler                                                     |
| --------------------- | --------- | ----------------------------------------------------------- |
| `notifications/log`   | GET, POST | `apps/web/src/server/handlers/notifications/log/route.ts`   |
| `notifications/prefs` | GET, PUT  | `apps/web/src/server/handlers/notifications/prefs/route.ts` |

### online (3)

| Route            | Methods   | Handler                                                |
| ---------------- | --------- | ------------------------------------------------------ |
| `online/library` | GET, POST | `apps/web/src/server/handlers/online/library/route.ts` |
| `online/raids`   | POST      | `apps/web/src/server/handlers/online/raids/route.ts`   |
| `online/rooms`   | GET, POST | `apps/web/src/server/handlers/online/rooms/route.ts`   |

### pages (3)

| Route                                          | Methods   | Handler                                                                              |
| ---------------------------------------------- | --------- | ------------------------------------------------------------------------------------ |
| `pages/[id]/suggestions`                       | GET, POST | `apps/web/src/server/handlers/pages/[id]/suggestions/route.ts`                       |
| `pages/[id]/suggestions/[suggestionId]/accept` | POST      | `apps/web/src/server/handlers/pages/[id]/suggestions/[suggestionId]/accept/route.ts` |
| `pages/[id]/suggestions/[suggestionId]/reject` | POST      | `apps/web/src/server/handlers/pages/[id]/suggestions/[suggestionId]/reject/route.ts` |

### peer-instruction (1)

| Route              | Methods   | Handler                                                  |
| ------------------ | --------- | -------------------------------------------------------- |
| `peer-instruction` | GET, POST | `apps/web/src/server/handlers/peer-instruction/route.ts` |

### periodic-notes (2)

| Route                     | Methods        | Handler                                                         |
| ------------------------- | -------------- | --------------------------------------------------------------- |
| `periodic-notes`          | GET, POST, PUT | `apps/web/src/server/handlers/periodic-notes/route.ts`          |
| `periodic-notes/template` | GET, PUT       | `apps/web/src/server/handlers/periodic-notes/template/route.ts` |

### physio (1)

| Route    | Methods      | Handler                                        |
| -------- | ------------ | ---------------------------------------------- |
| `physio` | DELETE, POST | `apps/web/src/server/handlers/physio/route.ts` |

### plugins (1)

| Route                   | Methods | Handler                                                       |
| ----------------------- | ------- | ------------------------------------------------------------- |
| `plugins/contributions` | GET     | `apps/web/src/server/handlers/plugins/contributions/route.ts` |

### practice (1)

| Route                            | Methods | Handler                                                                |
| -------------------------------- | ------- | ---------------------------------------------------------------------- |
| `practice/successive-relearning` | POST    | `apps/web/src/server/handlers/practice/successive-relearning/route.ts` |

### productive-failure (1)

| Route                | Methods   | Handler                                                    |
| -------------------- | --------- | ---------------------------------------------------------- |
| `productive-failure` | GET, POST | `apps/web/src/server/handlers/productive-failure/route.ts` |

### quests (1)

| Route    | Methods | Handler                                        |
| -------- | ------- | ---------------------------------------------- |
| `quests` | POST    | `apps/web/src/server/handlers/quests/route.ts` |

### quotes (2)

| Route         | Methods     | Handler                                             |
| ------------- | ----------- | --------------------------------------------------- |
| `quotes`      | PATCH, POST | `apps/web/src/server/handlers/quotes/route.ts`      |
| `quotes/[id]` | DELETE, PUT | `apps/web/src/server/handlers/quotes/[id]/route.ts` |

### readiness (1)

| Route       | Methods | Handler                                           |
| ----------- | ------- | ------------------------------------------------- |
| `readiness` | GET     | `apps/web/src/server/handlers/readiness/route.ts` |

### reading (6)

| Route                | Methods           | Handler                                                    |
| -------------------- | ----------------- | ---------------------------------------------------------- |
| `reading`            | DELETE, GET, POST | `apps/web/src/server/handlers/reading/route.ts`            |
| `reading/[id]`       | DELETE, PATCH     | `apps/web/src/server/handlers/reading/[id]/route.ts`       |
| `reading/exposure`   | GET, POST         | `apps/web/src/server/handlers/reading/exposure/route.ts`   |
| `reading/highlights` | PATCH, POST       | `apps/web/src/server/handlers/reading/highlights/route.ts` |
| `reading/ingest`     | POST              | `apps/web/src/server/handlers/reading/ingest/route.ts`     |
| `reading/sq3r`       | GET, POST, PUT    | `apps/web/src/server/handlers/reading/sq3r/route.ts`       |

### reciprocal-teaching (1)

| Route                 | Methods   | Handler                                                     |
| --------------------- | --------- | ----------------------------------------------------------- |
| `reciprocal-teaching` | GET, POST | `apps/web/src/server/handlers/reciprocal-teaching/route.ts` |

### recovery (1)

| Route                | Methods | Handler                                                    |
| -------------------- | ------- | ---------------------------------------------------------- |
| `recovery/deletions` | GET     | `apps/web/src/server/handlers/recovery/deletions/route.ts` |

### reminders (2)

| Route             | Methods   | Handler                                                 |
| ----------------- | --------- | ------------------------------------------------------- |
| `reminders/click` | POST      | `apps/web/src/server/handlers/reminders/click/route.ts` |
| `reminders/log`   | GET, POST | `apps/web/src/server/handlers/reminders/log/route.ts`   |

### representations (1)

| Route                              | Methods | Handler                                                                  |
| ---------------------------------- | ------- | ------------------------------------------------------------------------ |
| `representations/translation-deck` | POST    | `apps/web/src/server/handlers/representations/translation-deck/route.ts` |

### retrieval-forgetting (1)

| Route                  | Methods   | Handler                                                      |
| ---------------------- | --------- | ------------------------------------------------------------ |
| `retrieval-forgetting` | GET, POST | `apps/web/src/server/handlers/retrieval-forgetting/route.ts` |

### review (3)

| Route                  | Methods   | Handler                                                      |
| ---------------------- | --------- | ------------------------------------------------------------ |
| `review`               | POST      | `apps/web/src/server/handlers/review/route.ts`               |
| `review/attempt-image` | GET, POST | `apps/web/src/server/handlers/review/attempt-image/route.ts` |
| `review/undo`          | POST      | `apps/web/src/server/handlers/review/undo/route.ts`          |

### scaffolding (1)

| Route         | Methods   | Handler                                             |
| ------------- | --------- | --------------------------------------------------- |
| `scaffolding` | GET, POST | `apps/web/src/server/handlers/scaffolding/route.ts` |

### session-notes (2)

| Route                | Methods       | Handler                                                    |
| -------------------- | ------------- | ---------------------------------------------------------- |
| `session-notes`      | GET, POST     | `apps/web/src/server/handlers/session-notes/route.ts`      |
| `session-notes/[id]` | DELETE, PATCH | `apps/web/src/server/handlers/session-notes/[id]/route.ts` |

### sessions (2)

| Route           | Methods           | Handler                                               |
| --------------- | ----------------- | ----------------------------------------------------- |
| `sessions`      | DELETE, GET, POST | `apps/web/src/server/handlers/sessions/route.ts`      |
| `sessions/[id]` | DELETE, PATCH     | `apps/web/src/server/handlers/sessions/[id]/route.ts` |

### share (2)

| Route          | Methods | Handler                                              |
| -------------- | ------- | ---------------------------------------------------- |
| `share/export` | POST    | `apps/web/src/server/handlers/share/export/route.ts` |
| `share/import` | POST    | `apps/web/src/server/handlers/share/import/route.ts` |

### share-channels (1)

| Route            | Methods | Handler                                                |
| ---------------- | ------- | ------------------------------------------------------ |
| `share-channels` | POST    | `apps/web/src/server/handlers/share-channels/route.ts` |

### skills (1)

| Route    | Methods | Handler                                        |
| -------- | ------- | ---------------------------------------------- |
| `skills` | POST    | `apps/web/src/server/handlers/skills/route.ts` |

### social (24)

| Route                    | Methods   | Handler                                                        |
| ------------------------ | --------- | -------------------------------------------------------------- |
| `social/buddies`         | GET, POST | `apps/web/src/server/handlers/social/buddies/route.ts`         |
| `social/community-items` | GET, POST | `apps/web/src/server/handlers/social/community-items/route.ts` |
| `social/copyright`       | GET, POST | `apps/web/src/server/handlers/social/copyright/route.ts`       |
| `social/duels`           | GET, POST | `apps/web/src/server/handlers/social/duels/route.ts`           |
| `social/enforcement`     | GET, POST | `apps/web/src/server/handlers/social/enforcement/route.ts`     |
| `social/group-messages`  | GET, POST | `apps/web/src/server/handlers/social/group-messages/route.ts`  |
| `social/guild-invites`   | GET, POST | `apps/web/src/server/handlers/social/guild-invites/route.ts`   |
| `social/guild-leaving`   | GET, POST | `apps/web/src/server/handlers/social/guild-leaving/route.ts`   |
| `social/guild-reports`   | GET, POST | `apps/web/src/server/handlers/social/guild-reports/route.ts`   |
| `social/guild-requests`  | GET, POST | `apps/web/src/server/handlers/social/guild-requests/route.ts`  |
| `social/guild-roles`     | GET, POST | `apps/web/src/server/handlers/social/guild-roles/route.ts`     |
| `social/guild-waitlist`  | GET, POST | `apps/web/src/server/handlers/social/guild-waitlist/route.ts`  |
| `social/guilds`          | GET, POST | `apps/web/src/server/handlers/social/guilds/route.ts`          |
| `social/limits`          | GET, POST | `apps/web/src/server/handlers/social/limits/route.ts`          |
| `social/moderation-log`  | GET, POST | `apps/web/src/server/handlers/social/moderation-log/route.ts`  |
| `social/presence`        | GET, POST | `apps/web/src/server/handlers/social/presence/route.ts`        |
| `social/reports`         | GET, POST | `apps/web/src/server/handlers/social/reports/route.ts`         |
| `social/room-codes`      | GET, POST | `apps/web/src/server/handlers/social/room-codes/route.ts`      |
| `social/safeguarding`    | GET, POST | `apps/web/src/server/handlers/social/safeguarding/route.ts`    |
| `social/seasons`         | GET, POST | `apps/web/src/server/handlers/social/seasons/route.ts`         |
| `social/shared-decks`    | GET, POST | `apps/web/src/server/handlers/social/shared-decks/route.ts`    |
| `social/tutor-requests`  | GET, POST | `apps/web/src/server/handlers/social/tutor-requests/route.ts`  |
| `social/tutor-sessions`  | GET, POST | `apps/web/src/server/handlers/social/tutor-sessions/route.ts`  |
| `social/tutors`          | GET, POST | `apps/web/src/server/handlers/social/tutors/route.ts`          |

### spatial (2)

| Route               | Methods   | Handler                                                   |
| ------------------- | --------- | --------------------------------------------------------- |
| `spatial/attempts`  | GET, POST | `apps/web/src/server/handlers/spatial/attempts/route.ts`  |
| `spatial/palace-3d` | GET, POST | `apps/web/src/server/handlers/spatial/palace-3d/route.ts` |

### study-days (1)

| Route        | Methods   | Handler                                            |
| ------------ | --------- | -------------------------------------------------- |
| `study-days` | GET, POST | `apps/web/src/server/handlers/study-days/route.ts` |

### study-session (1)

| Route                   | Methods | Handler                                                       |
| ----------------------- | ------- | ------------------------------------------------------------- |
| `study-session/preview` | GET     | `apps/web/src/server/handlers/study-session/preview/route.ts` |

### sync (1)

| Route  | Methods        | Handler                                      |
| ------ | -------------- | -------------------------------------------- |
| `sync` | GET, POST, PUT | `apps/web/src/server/handlers/sync/route.ts` |

### system-dynamics (1)

| Route             | Methods   | Handler                                                 |
| ----------------- | --------- | ------------------------------------------------------- |
| `system-dynamics` | GET, POST | `apps/web/src/server/handlers/system-dynamics/route.ts` |

### tasks (13)

| Route                    | Methods   | Handler                                                        |
| ------------------------ | --------- | -------------------------------------------------------------- |
| `tasks`                  | GET, POST | `apps/web/src/server/handlers/tasks/route.ts`                  |
| `tasks/[id]`             | PATCH     | `apps/web/src/server/handlers/tasks/[id]/route.ts`             |
| `tasks/[id]/archive`     | POST      | `apps/web/src/server/handlers/tasks/[id]/archive/route.ts`     |
| `tasks/[id]/attachments` | POST      | `apps/web/src/server/handlers/tasks/[id]/attachments/route.ts` |
| `tasks/[id]/complete`    | POST      | `apps/web/src/server/handlers/tasks/[id]/complete/route.ts`    |
| `tasks/[id]/duplicate`   | POST      | `apps/web/src/server/handlers/tasks/[id]/duplicate/route.ts`   |
| `tasks/[id]/reopen`      | POST      | `apps/web/src/server/handlers/tasks/[id]/reopen/route.ts`      |
| `tasks/[id]/restore`     | POST      | `apps/web/src/server/handlers/tasks/[id]/restore/route.ts`     |
| `tasks/[id]/section`     | PUT       | `apps/web/src/server/handlers/tasks/[id]/section/route.ts`     |
| `tasks/[id]/tags`        | PUT       | `apps/web/src/server/handlers/tasks/[id]/tags/route.ts`        |
| `tasks/bulk`             | POST      | `apps/web/src/server/handlers/tasks/bulk/route.ts`             |
| `tasks/order`            | POST      | `apps/web/src/server/handlers/tasks/order/route.ts`            |
| `tasks/paste`            | POST      | `apps/web/src/server/handlers/tasks/paste/route.ts`            |

### tasks-attachments (1)

| Route                    | Methods | Handler                                                        |
| ------------------------ | ------- | -------------------------------------------------------------- |
| `tasks-attachments/[id]` | DELETE  | `apps/web/src/server/handlers/tasks-attachments/[id]/route.ts` |

### tasks-counters (3)

| Route                           | Methods | Handler                                                               |
| ------------------------------- | ------- | --------------------------------------------------------------------- |
| `tasks-counters`                | POST    | `apps/web/src/server/handlers/tasks-counters/route.ts`                |
| `tasks-counters/[id]`           | PATCH   | `apps/web/src/server/handlers/tasks-counters/[id]/route.ts`           |
| `tasks-counters/[id]/increment` | POST    | `apps/web/src/server/handlers/tasks-counters/[id]/increment/route.ts` |

### tasks-finish-day (1)

| Route              | Methods | Handler                                                  |
| ------------------ | ------- | -------------------------------------------------------- |
| `tasks-finish-day` | POST    | `apps/web/src/server/handlers/tasks-finish-day/route.ts` |

### tasks-metrics (1)

| Route           | Methods   | Handler                                               |
| --------------- | --------- | ----------------------------------------------------- |
| `tasks-metrics` | GET, POST | `apps/web/src/server/handlers/tasks-metrics/route.ts` |

### tasks-planner (1)

| Route           | Methods | Handler                                               |
| --------------- | ------- | ----------------------------------------------------- |
| `tasks-planner` | GET     | `apps/web/src/server/handlers/tasks-planner/route.ts` |

### tasks-reminders (2)

| Route                  | Methods | Handler                                                      |
| ---------------------- | ------- | ------------------------------------------------------------ |
| `tasks-reminders`      | POST    | `apps/web/src/server/handlers/tasks-reminders/route.ts`      |
| `tasks-reminders/[id]` | PATCH   | `apps/web/src/server/handlers/tasks-reminders/[id]/route.ts` |

### tasks-schedule (1)

| Route            | Methods | Handler                                                |
| ---------------- | ------- | ------------------------------------------------------ |
| `tasks-schedule` | GET     | `apps/web/src/server/handlers/tasks-schedule/route.ts` |

### tasks-time (4)

| Route             | Methods | Handler                                                 |
| ----------------- | ------- | ------------------------------------------------------- |
| `tasks-time`      | GET     | `apps/web/src/server/handlers/tasks-time/route.ts`      |
| `tasks-time/[id]` | DELETE  | `apps/web/src/server/handlers/tasks-time/[id]/route.ts` |
| `tasks-time/stop` | POST    | `apps/web/src/server/handlers/tasks-time/stop/route.ts` |
| `tasks-time/tick` | POST    | `apps/web/src/server/handlers/tasks-time/tick/route.ts` |

### tasks-worklog (2)

| Route                  | Methods | Handler                                                      |
| ---------------------- | ------- | ------------------------------------------------------------ |
| `tasks-worklog`        | GET     | `apps/web/src/server/handlers/tasks-worklog/route.ts`        |
| `tasks-worklog/export` | GET     | `apps/web/src/server/handlers/tasks-worklog/export/route.ts` |

### telemetry (1)

| Route              | Methods | Handler                                                  |
| ------------------ | ------- | -------------------------------------------------------- |
| `telemetry/policy` | GET     | `apps/web/src/server/handlers/telemetry/policy/route.ts` |

### templates (5)

| Route                   | Methods           | Handler                                                       |
| ----------------------- | ----------------- | ------------------------------------------------------------- |
| `templates`             | DELETE, GET, POST | `apps/web/src/server/handlers/templates/route.ts`             |
| `templates/drafts`      | DELETE, GET, POST | `apps/web/src/server/handlers/templates/drafts/route.ts`      |
| `templates/pack/export` | GET               | `apps/web/src/server/handlers/templates/pack/export/route.ts` |
| `templates/pack/import` | DELETE, POST      | `apps/web/src/server/handlers/templates/pack/import/route.ts` |
| `templates/releases`    | GET, POST         | `apps/web/src/server/handlers/templates/releases/route.ts`    |

### threads (2)

| Route                  | Methods | Handler                                                      |
| ---------------------- | ------- | ------------------------------------------------------------ |
| `threads/[id]/reopen`  | POST    | `apps/web/src/server/handlers/threads/[id]/reopen/route.ts`  |
| `threads/[id]/resolve` | POST    | `apps/web/src/server/handlers/threads/[id]/resolve/route.ts` |

### threshold (1)

| Route       | Methods   | Handler                                           |
| ----------- | --------- | ------------------------------------------------- |
| `threshold` | GET, POST | `apps/web/src/server/handlers/threshold/route.ts` |

### timeline (1)

| Route      | Methods | Handler                                          |
| ---------- | ------- | ------------------------------------------------ |
| `timeline` | GET     | `apps/web/src/server/handlers/timeline/route.ts` |

### update (1)

| Route          | Methods | Handler                                              |
| -------------- | ------- | ---------------------------------------------------- |
| `update/notes` | GET     | `apps/web/src/server/handlers/update/notes/route.ts` |

### usage (1)

| Route   | Methods | Handler                                       |
| ------- | ------- | --------------------------------------------- |
| `usage` | GET     | `apps/web/src/server/handlers/usage/route.ts` |

### vault (13)

| Route                        | Methods            | Handler                                                            |
| ---------------------------- | ------------------ | ------------------------------------------------------------------ |
| `vault/canvases`             | GET, POST          | `apps/web/src/server/handlers/vault/canvases/route.ts`             |
| `vault/canvases/[id]`        | DELETE, GET, PATCH | `apps/web/src/server/handlers/vault/canvases/[id]/route.ts`        |
| `vault/canvases/[id]/export` | GET                | `apps/web/src/server/handlers/vault/canvases/[id]/export/route.ts` |
| `vault/canvases/import`      | POST               | `apps/web/src/server/handlers/vault/canvases/import/route.ts`      |
| `vault/export`               | GET                | `apps/web/src/server/handlers/vault/export/route.ts`               |
| `vault/files`                | GET, POST          | `apps/web/src/server/handlers/vault/files/route.ts`                |
| `vault/files/[id]`           | DELETE, GET, PATCH | `apps/web/src/server/handlers/vault/files/[id]/route.ts`           |
| `vault/health/marks`         | GET, POST          | `apps/web/src/server/handlers/vault/health/marks/route.ts`         |
| `vault/import`               | POST               | `apps/web/src/server/handlers/vault/import/route.ts`               |
| `vault/log-policy`           | GET                | `apps/web/src/server/handlers/vault/log-policy/route.ts`           |
| `vault/metadata-policy`      | GET                | `apps/web/src/server/handlers/vault/metadata-policy/route.ts`      |
| `vault/runs`                 | GET                | `apps/web/src/server/handlers/vault/runs/route.ts`                 |
| `vault/runs/[id]`            | DELETE             | `apps/web/src/server/handlers/vault/runs/[id]/route.ts`            |

### webhooks (1)

| Route      | Methods   | Handler                                          |
| ---------- | --------- | ------------------------------------------------ |
| `webhooks` | GET, POST | `apps/web/src/server/handlers/webhooks/route.ts` |

### weekly (1)

| Route    | Methods | Handler                                        |
| -------- | ------- | ---------------------------------------------- |
| `weekly` | GET     | `apps/web/src/server/handlers/weekly/route.ts` |

### workload (1)

| Route      | Methods | Handler                                          |
| ---------- | ------- | ------------------------------------------------ |
| `workload` | POST    | `apps/web/src/server/handlers/workload/route.ts` |

### workspace (1)

| Route              | Methods | Handler                                                  |
| ------------------ | ------- | -------------------------------------------------------- |
| `workspace/region` | GET     | `apps/web/src/server/handlers/workspace/region/route.ts` |

### zpd (1)

| Route | Methods   | Handler                                     |
| ----- | --------- | ------------------------------------------- |
| `zpd` | GET, POST | `apps/web/src/server/handlers/zpd/route.ts` |

## `allowMember` routes: where the seat is checked

`requirePrincipal(req, { allowMember: true })` does not admit a member by itself. It says the route may
serve a member session; the route still has to check a seat in the workspace it names. Grepping for
`allowMember` next to `requireWorkspaceMember` gets this wrong in both directions: a route whose seat
check sits one helper away reads as a hole, and a route that checks nothing reads as fine when the
check is on a line the grep did not look at.

This section is the result of walking every `allowMember: true` site on every branch (1563 branches,
578 distinct handler trees, 36 distinct allowMember surfaces), following the enclosing function, every
local helper it calls to depth 4, and relative imports resolved inside the same tree. It was done with
the TypeScript compiler API, not with grep. A check counted when the chain reached
`requireWorkspaceMember`, `pageScope`, `requirePageAccess`, `requireWorkspaceOwner`, `requireWorkspace`
or `assertMemberClaim`.

Numbers on `origin/main`: **81 files, 121 sites. 79 of the 81 reach the seat through one helper.**

### The helper that carries the surface

`pageScope` (`apps/web/src/server/handlers/pages/route.ts:72`) is the seat for 79 of the 81 files:

```ts
const principal = requirePrincipal(req, { allowMember: true })
const id = url.searchParams.get('workspaceId')
if (!id || !/^[0-9A-HJKMNP-TV-Z]{26}$/.test(id))
  throw new ApiError(400, 'A valid workspaceId is required')
requireWorkspaceMember(principal, id)
requirePageAccess(principal.actorId, id, pageIdFromPath(url.pathname), need)
```

- `requireWorkspaceMember` (`apps/web/src/lib/auth.ts:168`) refuses a key pinned to another workspace
  and a principal that neither owns nor belongs to the workspace.
- `requirePageAccess` (`:122`) adds the page: it resolves the page inside that workspace and answers
  the same 404 a missing page answers. With no page in the path (a collection route) it falls back to
  the workspace role.
- `requireWorkspaceOwner` (`:163`) is the stronger sibling for whole-workspace reads: the audit log,
  the workspace backup, the vault export.

Every page, comment, permission, guest, history, block, link, access-request, bookmark, note property,
graph, review and collab route goes through `pageScope`. `scopedPage`
(`apps/web/src/server/handlers/pages/_collab.ts:35`) is the second pin for a page id that arrives in the
body or query rather than the path: it is `getStoredPage(pageId, workspaceId)`, so a page from another
workspace answers 404. `links/*` pins the same way inside the store call.

### The two on main that do not

| Route                         | Why it is not a seat                                                                                                                                        |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `invites/accept` (POST)       | the workspace comes from the invite token, not from the request                                                                                             |
| `threads/[id]/resolve` (POST) | `requirePrincipal(allowMember)` then `routeId`; the repo's predicate is the thread id alone, with no workspace or page check. Tracked by the comments lane. |

A new route in the second shape is a bug, not a pattern to copy. The rule for a new `allowMember`
route: call `pageScope` with the need the route actually requires, or `requireWorkspaceMember` plus the
page pin. A page id that arrives in a body or a query is not covered by `pageScope`'s path parse and
needs `scopedPage` as well.

Per-branch comparison of all 36 surfaces found no branch version of a main route that drops the seat.
`requireWorkspaceMember` is called at three sites on main (`databases/route.ts:102`,
`me/access/route.ts:128`, and inside `pageScope`), so the check was never missing from the vocabulary;
it was concentrated in one helper.
