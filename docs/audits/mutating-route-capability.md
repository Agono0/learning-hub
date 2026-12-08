# Mutating route capability: a measurement of the access surface

Status: 2026-12-08, measured on the tree at `f0c9d5af2b`. Re-runnable as a command, not a rediscovery: `node scripts/check-mutating-route-capability.mjs` prints the numbers below, and `--list` prints every row with its verdict.

This is a measurement of what the code does, not a list of holes. The question it answers is narrow and checkable: for every route in `apps/web/src/lib/key-route-policy.json` that binds a capability and takes a mutating method, is a write reachable from the handler, and is a capability check anywhere on the path that reaches it?

## How it was measured

The policy is the row set: every route with a `POST`, `PUT`, `PATCH` or `DELETE` method and a `capability:` bound. For each row the route entry file under `apps/web/app` is read, the handler module it names is resolved, the method body is extracted, and the call graph from that body is walked breadth-first to three hops. A callee is followed whether it is imported or declared in the same module: `copyForm` builds its copy through `createForm` beside it, and stopping at imported names read those routes as writing nothing.

Two things are collected along the way. A write is an `.insert(` or `.update(`, a `.set(` or `.delete(` that is part of a query chain, or a `record*`, `purchase*` or `claim*` helper; `.set(` on a `Map` or a `Headers` is not a write, and neither is the bookkeeping inside the identity seam, so a call that is itself a capability check is a boundary the scan does not walk into. A capability check is `requirePrincipal`, `readCourseJson`, `formInScope`, the course actor helpers, the authority refusals, `requireOwnerHandle`, `assertMemberClaim`, or one of the seat and session helpers.

Every row gets one verdict: `gated` (a write within the bound and a check on the path), `ungated` (a write and no check anywhere on the path), `no-write` (no write within the bound), `no-body` (no method body found, even after following a re-export).

`ungated` is the failure, and so is `no-body`: a route whose handler cannot be read is a route nothing can say anything about. A `no-body` row is carried in `scripts/mutating-route-capability-exceptions.json` with the reason it is not a finding, and a listed row the scan no longer reports the same way fails as stale, so a reason cannot rot quietly. `no-write` is counted and named under `--list` rather than failing, because a route that reaches no write has nothing to gate. The limit that comes with that choice is stated below.

## The numbers at `f0c9d5af2b`

|                                                      | rows |
| ---------------------------------------------------- | ---- |
| mutating routes with a capability bound              | 690  |
| gated, write first reachable at hop 1                | 88   |
| gated, write first reachable at hop 2                | 486  |
| gated, write first reachable at hop 3                | 34   |
| no write within three hops                           | 82   |
| no method body in the handler                        | 0    |
| write reachable with no capability check on the path | 0    |

The finding is the last line: no mutating route that binds a capability reaches a write without a capability check on the path. Empty here is a measured empty, not a skipped question.

The 82 `no-write` rows are not a pass and they are not a finding. Most of the family computes over the body it is handed and never touches the database: the CSV import dry run (`POST /api/admin/members/import`) parses and returns a preview, `/api/zpd` and `/api/system-dynamics` compute analyses, `/api/themes/harness/run` runs a harness. The rest are routes whose write sits past the bound or behind a dispatch the scan cannot see, which is the limit below rather than a verdict.

Two earlier readings of this tree are superseded, and both are worth keeping because each was the instrument rather than the code. The first reported 422 rows with no write within three hops, because the body extractor was taking a destructured parameter or an object-literal return type for the function body, so repo functions came back empty. The second reported none at all, because `.set(` counted as a write wherever it appeared, which made `Map.set` in `apps/web/src/lib/api.ts` a write on nearly every path. Corrected for both, the same tree gives the table above.

## The one row that is carried

| row                                   | capability       | why it is not a finding                                                                                                                                                                                                                                                                         |
| ------------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/curriculum/learner-export` | `content.delete` | `exportLearnerRecord` in `packages/db/src/repos/learner-export.ts` reads a learner's record and returns it; the module holds no insert, update or delete and no query chain, so the route writes nothing. The capability it binds is the id the export is filed under, not a write it performs. |

`POST /api/social/moderation-log` used to be carried here too. It is not any more: `readSnapshot` calls `appendLog` in the same module, which appends the log entry, so the write is one same-module hop from the handler's call and the row is gated at hop 3.

## What this cannot decide

- **Presence, not dominance.** A check on the path is not a check that runs before the write. A handler that writes and then refuses passes this check. Dominance was measured separately, by hand, on the shallow pass; this check does not re-derive it.
- **Write tokens are syntactic.** `.update(` on an object that is not the database still counts. That direction can only add paths that already carry a check, so it cannot hide a finding, but it can make a `no-write` row look gated.
- **Dynamic dispatch is invisible.** A write behind a handler map, a table of callbacks or a call the resolver cannot tie to a named export lands in `no-write`. Those are the rows to hand-read when the `no-write` count moves.
- **The bound is a bound.** A write at four hops is not reached. That is a deliberate limit, and a route that writes past it is counted as `no-write` rather than chased.

## Known detector limitations

An earlier per-method pass flagged rows as "the gate is a read capability" whenever the capability id looked like a read. That flag is decided from the shape of the id, so it is wrong for a read-shaped id used as the authority for a write, and it is not to be re-litigated. Four ids:

- `study.state`: the focus, practice, cognitive, lessons and stages routes.
- `content.read`: lessons, stages, enrolments, grading and reading exposure.
- `audit.read`: the export schedule, export bundles and audit filters.
- `members.read`: the members import commit, with `members.invite` alongside it.

## The table is a floor, not a ceiling

`apps/web/src/lib/key-route-policy.json` names the capability a route asks for. Where a handler additionally requires more, the table understates the code, which is the safe direction. `POST /api/curriculum/accommodations` and `POST /api/courses/teaching` name `content.read` while the code additionally requires `role === 'publisher'` through `authorityRefusal`. Both are left alone. Nothing here should be read as "the table says the ceiling": a capability id that encodes a role is a vocabulary question, not a fix.

## Reading a new red

The check fails in three ways, and each names its row: a `FINDING` for a write with no check on the path, an `UNRESOLVED` for a handler the scan cannot read and the exception file does not carry, and a `STALE EXCEPTION` for a listed row whose verdict moved. A `STALE EXCEPTION` is not noise: it means the code changed under a hand-written reason, and the reason needs reading again before the row is re-listed.
