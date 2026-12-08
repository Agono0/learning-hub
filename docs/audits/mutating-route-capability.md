# Mutating route capability: a measurement of the access surface

Status: 2026-12-08, measured on the tree at `f0c9d5af2b` with the changes on this branch. Re-runnable as a command, not a rediscovery: `node scripts/check-mutating-route-capability.mjs` prints the numbers below, and `--list` prints every row with its verdict.

This is a measurement of what the code does, not a list of holes. The question it answers is narrow and checkable: for every route in `apps/web/src/lib/key-route-policy.json` that binds a capability and takes a mutating method, is a write reachable from the handler, and is a capability check anywhere on the path that reaches it?

## How it was measured

The policy is the row set: every route with a `POST`, `PUT`, `PATCH` or `DELETE` method and a `capability:` bound. For each row the route entry file under `apps/web/app` is read, the handler module it names is resolved, the method body is extracted, and the call graph from that body is walked breadth-first to three hops. A callee is followed whether it is imported or declared in the same module: `copyForm` builds its copy through `createForm` beside it, and stopping at imported names read those routes as writing nothing. A name a module only re-exports is followed through `export ... from` and `export *` to the module that declares the body, so a barrel between the handler and the write is a hop rather than a dead end.

Two things are collected along the way. A write is an `.insert(` or `.update(`, a `.set(` or `.delete(` that is part of a query chain, a statement issued as prepared SQL (`client.prepare(` with an `INSERT INTO`, `UPDATE ... SET` or `DELETE FROM` in the string), or a `record*`, `purchase*` or `claim*` helper; `.set(` on a `Map` or a `Headers` is not a write, and neither is the bookkeeping inside the identity seam, so a call that is itself a capability check is a boundary the scan does not walk into. A capability check is `requirePrincipal`, `readCourseJson`, `formInScope`, the course actor helpers, the authority refusals, `requireOwnerHandle`, `assertMemberClaim`, or one of the seat and session helpers.

Every row gets one verdict: `gated` (a write within the bound and a check on the path), `ungated` (a write and no check anywhere on the path), `no-write` (no write within the bound), `no-body` (no method body found, even after following a re-export).

`ungated` is the failure, and so is `no-body`: a route whose handler cannot be read is a route nothing can say anything about. A `no-body` row is carried in `scripts/mutating-route-capability-exceptions.json` with the reason it is not a finding, and a listed row the scan no longer reports the same way fails as stale, so a reason cannot rot quietly.

`no-write` does not fail on its own, because a route that reaches no write has nothing to gate, but it does not pass silently either: every `no-write` row carries a written reason in `scripts/mutating-route-capability-no-write.json`, and a `no-write` row that is missing from that file fails as `UNRESOLVED` with `no reason`. A line there the scan no longer reports as `no-write` fails as `STALE REASON`. The count stays visible, the file stays reviewable, and the route that appears next week without a reason stops the gate.

## The numbers at `f0c9d5af2b`

|                                                      | rows |
| ---------------------------------------------------- | ---- |
| mutating routes with a capability bound              | 690  |
| gated, write first reachable at hop 1                | 88   |
| gated, write first reachable at hop 2                | 493  |
| gated, write first reachable at hop 3                | 36   |
| no write within three hops                           | 73   |
| no method body in the handler                        | 0    |
| write reachable with no capability check on the path | 0    |

The finding is the last line: no mutating route that binds a capability reaches a write without a capability check on the path. Empty here is a measured empty, not a skipped question.

The 73 `no-write` rows are not a pass and they are not a finding. Most of the family computes over the body it is handed and never touches the database: the CSV import dry run (`POST /api/admin/members/import`) parses and returns a preview, `/api/zpd` and `/api/system-dynamics` compute analyses, `/api/themes/harness/run` runs a harness. The rest are routes whose write sits past the bound or behind a module the scan cannot follow, and each of those says so in its own line in the file rather than being folded into the count.

Two earlier readings of this tree are superseded, and both are worth keeping because each was the instrument rather than the code. The first reported 422 rows with no write within three hops, because the body extractor was taking a destructured parameter or an object-literal return type for the function body, so repo functions came back empty. The second reported none at all, because `.set(` counted as a write wherever it appeared, which made `Map.set` in `apps/web/src/lib/api.ts` a write on nearly every path. Corrected for both, the same tree gives the table above.

## The file of rows the scan cannot decide

`scripts/mutating-route-capability-no-write.json` holds one line per `no-write` route: the method, the route, and why it is filed there. It is the same shape as the exceptions file, and it exists because the alternative readings were both wrong. A gate that fails on 73 rows nobody will ever clear is noise. A gate that silently counts them as `no-write` is a blind spot that hides the one route that matters. The file is what keeps the limit from becoming a hiding place: a human reads the reason, and a route that arrives with no reason stops the gate.

Most lines read the same way, because most of the family does the same thing: what the handler computes, then that no insert, update, delete or prepared-SQL write is reachable from it within three hops. Where that is not the whole story the line says so. `POST /api/ai/chat/summary`, `/api/ai/rubric`, `/api/cards/from-text`, `/api/ideas/brainwrite` and `/api/search/nl` trigger plan metering that writes in `packages/db/src/repos/plans-usage.ts` five hops out, past the bound. `POST /api/online/library/ratings` writes a rating in `packages/db/src/repos/online.ts` and `POST /api/reader/documents/[id]/text-layers` writes text layers in `packages/db/src/repos/page-text-layers.ts`, both four hops out. `DELETE /api/study-plan` writes through the `deleteStudyPlan` helper and `POST /api/images` writes through the `ImageStore` port, and each of those two lines says it is a detector gap rather than a route that stores nothing. `POST /api/courses/shared/[token]/enrol` is filed with what it does: it reads the share link row and answers for it, and no write is reachable below it.

`POST /api/curriculum/learner-export` is filed here for the same reason it was carried in the exceptions file before: `exportLearnerRecord` in `packages/db/src/repos/learner-export.ts` reads a learner's record and returns it, the module holds no insert, update or delete and no query chain, and the capability it binds, `content.delete`, is the id the export is filed under rather than a write it performs.

`POST /api/social/moderation-log` is not filed at all: `readSnapshot` calls `appendLog` in the same module, which appends the log entry, so the write is one same-module hop from the handler's call and the row is gated at hop 3.

## What this cannot decide

- **Presence, not dominance.** A check on the path is not a check that runs before the write. A handler that writes and then refuses passes this check. Dominance was measured separately, by hand, on the shallow pass; this check does not re-derive it.
- **Write tokens are syntactic.** `.update(` on an object that is not the database still counts. That direction can only add paths that already carry a check, so it cannot hide a finding, but it can make a `no-write` row look gated.
- **Dynamic dispatch is invisible.** A write behind a handler map, a table of callbacks or a call the resolver cannot tie to a named export lands in `no-write`. Those are the rows to hand-read when the `no-write` count moves.
- **The bound is a bound.** A write at four hops is not reached. That is a deliberate limit, and a route that writes past it is counted as `no-write` rather than chased, with the reason in the file naming where the write actually sits.
- **A re-export is followed; a callee handed over as a value is not.** The scan follows a name through `export ... from` to the module that declares it, so a barrel is no longer a wall: `PUT /api/sync`, `POST /api/skills`, `POST /api/cognitive/interleaving` and `POST /api/implementation-intentions` left this file when that was added. What it still cannot see is a function passed as a value: a callback in an options object, a helper handed to a core module, or a method read off an interface. A row whose write goes that way lands in the file with the reason saying so.
- **A port is a wall.** `POST /api/images` hands its bytes to the `ImageStore` port, and the write lives in the implementation the port names. The scan sees the call and not the store, so the row is filed with that reason.
- **Prepared SQL is a token, not a guarantee.** `client.prepare('INSERT INTO ...')` counts as a write now, which is what moved five rows out of this file. A statement assembled in a way the pattern cannot read still lands in `no-write`, which is why the file asks for a reason rather than trusting the count.

## Known detector limitations

An earlier per-method pass flagged rows as "the gate is a read capability" whenever the capability id looked like a read. That flag is decided from the shape of the id, so it is wrong for a read-shaped id used as the authority for a write, and it is not to be re-litigated. Four ids:

- `study.state`: the focus, practice, cognitive, lessons and stages routes.
- `content.read`: lessons, stages, enrolments, grading and reading exposure.
- `audit.read`: the export schedule, export bundles and audit filters.
- `members.read`: the members import commit, with `members.invite` alongside it.

## The table is a floor, not a ceiling

`apps/web/src/lib/key-route-policy.json` names the capability a route asks for. Where a handler additionally requires more, the table understates the code, which is the safe direction. `POST /api/curriculum/accommodations` and `POST /api/courses/teaching` name `content.read` while the code additionally requires `role === 'publisher'` through `authorityRefusal`. Both are left alone. Nothing here should be read as "the table says the ceiling": a capability id that encodes a role is a vocabulary question, not a fix.

## Reading a new red

The check fails in four ways, and each names its row: a `FINDING` for a write with no check on the path, an `UNRESOLVED` for a handler the scan cannot read and the exception file does not carry, an `UNRESOLVED ... no reason` for a `no-write` row that is missing from the no-write file, and a `STALE EXCEPTION` or `STALE REASON` for a filed row whose verdict moved. Neither stale case is noise: it means the code changed under a hand-written reason, and the reason needs reading again before the row is re-filed.
