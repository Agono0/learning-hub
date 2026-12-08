# Mutating route capability: a measurement of the access surface

Status: 2026-12-08, measured on the tree at `de1a287801`. Re-runnable as a command, not a rediscovery: `node scripts/check-mutating-route-capability.mjs` prints the numbers below, and `--list` prints every row with its verdict.

This is a measurement of what the code does, not a list of holes. The question it answers is narrow and checkable: for every route in `apps/web/src/lib/key-route-policy.json` that binds a capability and takes a mutating method, is a write reachable from the handler, and is a capability check anywhere on the path that reaches it?

## How it was measured

The policy is the row set: every route with a `POST`, `PUT`, `PATCH` or `DELETE` method and a `capability:` bound. For each row the route entry file under `apps/web/app` is read, the handler module it names is resolved, the method body is extracted, and the call graph from that body is walked breadth-first to three hops. Two things are collected along the way: a write (an `insert`, `update`, `delete` or `set` call, or a `record*`, `purchase*` or `claim*` helper) and a capability check (`requirePrincipal`, `readCourseJson`, `courseActor` and `bindCourseActor`, the authority refusals, `requireOwnerHandle`, `assertMemberClaim`, the seat and session helpers). A handler that re-exports its method is followed to the module that declares it.

Every row gets one verdict: `gated` (a write within the bound and a check on the path), `ungated` (a write and no check anywhere on the path), `no-write` (no write within the bound), `no-body` (no method body found, even after following a re-export). `no-write` and `no-body` are unresolved rather than passes: they are where a finding could hide past the bound. Each one is carried in `scripts/mutating-route-capability-exceptions.json` with the reason it is not a finding, and the check fails on an unresolved row that is not listed, and on a listed row the scan no longer reports the same way.

## The numbers at `de1a287801`

|                                                      | rows |
| ---------------------------------------------------- | ---- |
| mutating routes with a capability bound              | 687  |
| gated, write first reachable at hop 1                | 90   |
| gated, write first reachable at hop 2                | 490  |
| gated, write first reachable at hop 3                | 105  |
| no write within three hops                           | 2    |
| no method body in the handler                        | 0    |
| write reachable with no capability check on the path | 0    |

The finding is the last line: every mutating route that binds a capability reaches a check and a write, at some point within three hops. Empty here is a measured empty, not a skipped question.

An earlier pass at the same tree reported 422 rows with no write within three hops. That figure was the scanner, not the code: the body extractor was taking a destructured parameter or an object-literal return type for the function body, so repo functions came back empty. Corrected, the same tree gives 2. A number in a document like this is a measurement on one tree, and the command is what makes it repeatable.

## The two rows the bound does not reach

| row                                   | capability       | why it is not a finding                                                                                                                                                                                                                                                           |
| ------------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/curriculum/learner-export` | `content.delete` | `exportLearnerRecord` in `packages/db/src/repos/learner-export.ts` reads a learner's record and returns it; the module holds no insert, update, delete or set, so the route writes nothing. The capability it binds is the id the export is filed under, not a write it performs. |
| `POST /api/social/moderation-log`     | `courses.staff`  | The write is one hop past the bound: `readSnapshot` calls `appendLog`, which appends the log entry. The path checks authority before it writes, `callerRefusal` then `guildCan(role, 'remove_message')`.                                                                          |

## What this cannot decide

- **Presence, not dominance.** A check on the path is not a check that runs before the write. A handler that writes and then refuses passes this check. Dominance was measured separately, by hand, on the shallow pass; this check does not re-derive it.
- **Write tokens are syntactic.** `.set(` and `.update(` on an object that is not the database count as writes, `apps/web/src/lib/request-principal.ts` among them. That direction can only add paths that already carry a check, so it cannot hide a finding, but it can make a `no-write` row look gated.
- **Dynamic dispatch is invisible.** A write behind a handler map, a table of callbacks or a call the resolver cannot tie to a named export lands in `no-write`. Those rows are the ones to hand-read when the exception list grows.
- **The bound is a bound.** A write at four hops is not reached. That is a deliberate limit, and the exception file is where a row past it is written down rather than chased.

## Known detector limitations

The earlier per-method pass flagged rows as "the gate is a read capability" whenever the capability id looked like a read. That flag is decided from the shape of the id, so it is wrong for a read-shaped id used as the authority for a write, and it is not to be re-litigated. Four ids:

- `study.state`: the focus, practice, cognitive, lessons and stages routes.
- `content.read`: lessons, stages, enrolments, grading and reading exposure.
- `audit.read`: the export schedule, export bundles and audit filters.
- `members.read`: the members import commit, with `members.invite` alongside it.

## The table is a floor, not a ceiling

`apps/web/src/lib/key-route-policy.json` names the capability a route asks for. Where a handler additionally requires more, the table understates the code, which is the safe direction. `POST /api/curriculum/accommodations` and `POST /api/courses/teaching` name `content.read` while the code additionally requires `role === 'publisher'` through `authorityRefusal`. Both are left alone. Nothing here should be read as "the table says the ceiling": a capability id that encodes a role is a vocabulary question, not a fix.

## Reading a new red

The check fails in three ways, and each names its row: a `FINDING` for a write with no check on the path, an `UNRESOLVED` for a row the scan cannot decide and the exception file does not carry, and a `STALE EXCEPTION` for a listed row whose verdict moved. A `STALE EXCEPTION` is not noise: it means the code changed under a hand-written reason, and the reason needs reading again before the row is re-listed.
