# 0006. Deprecate the `presentation` half of the course adaptation record

- Status: Accepted
- Date: 2026-12-07

## Context

A course's teaching adaptation was stored as two halves in one JSON column
(`course_teaching_adaptations.adaptations`): `teaching`, the fields the session pipeline reads, and
`presentation`, a record of unknown shape.

Nothing ever read the presentation half. On 7 December 2026 (issue #2238) the only references to it
in the repository were its own round-trip:

- `apps/web/src/server/handlers/courses/teaching/route.ts` wrote it from the request body,
- `packages/db/src/repos/teaching-systems.ts` read it back out of the column and wrote it again,
- `apps/web/src/components/CourseTeachingSystemPanel.tsx` echoed the stored value back in the next
  request it sent.

No session code, no renderer and no export consumed it. A field that is written and echoed but read
by nothing is worse than an absent one: it looks like a setting the app honours, it travels into
backups and shares, and the next person to touch the screen has to prove a negative to find out that
it does nothing.

AGENTS.md rule 4 forbids dropping a stored column without an ADR, and dropping it in the same change
that discovers it is dead would be a migration decided on one reading of the code.

## Decision

Deprecate the presentation half. Do not drop it yet.

- The panel no longer sends a `presentation` value, and there is no input that collects one.
- The route no longer writes one. It still accepts `presentation` in the body and ignores it, so a
  client built before this change does not fail validation.
- The repository keeps whatever is stored: a write that does not name `presentation` carries the
  stored value forward instead of blanking it, so an existing row survives a save untouched.
- The column stays as it is. Dropping it is a later migration, taken once nothing has written the
  field for a release.

## Consequences

- No behaviour changes for any learner: the half never affected a session.
- The API response still carries `presentation` for as long as the column holds one. A reader that
  wants it gone should read `teaching`.
- The drop is deferred, not cancelled: the migration that removes the key from the stored JSON, and
  then the field from `TeachingAdaptationRecord`, is a follow-up issue. That issue needs a release
  where no code path writes the field, which this ADR starts.
- Backups taken before this date may still carry the field; a restore keeps it, and it stays inert.
