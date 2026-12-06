# Course panels and mount-on-open

Status: superseded on main by `5bcc152f5` (2026-12-06), not landed.

`apps/web/src/components/MountOnOpen.tsx` mounts a panel the first time its disclosure is
opened, and keeps it mounted after that. `c8594ab86` put three panels behind it
(`CourseOutlinePanel`, `LearnerExportPanel`, `AuthoringLogSection`) so a panel nobody opened
would not cost its request: 15 mount requests to 12, 16 to 13 for staff, by that commit's
code reading.

Main then solved the same problem in a coarser shape. `5bcc152f5` wraps the manage panel and
five panels (`CourseOutline`, `CourseBankPin`, `PassMark`, `CompletionAudit`, `CourseLifecycle`,
`AuthoringLog`) in a `<details data-testid="course-tools">` whose children render only while
`toolsOpen` is true. Two of the three panels above are gated there already; only
`LearnerExportPanel` still fetches on mount, which is one request.

## Why this was not landed

Gating a learner's export panel behind its own click is a product decision on main's page, and
this branch's own reasoning refused that shape for the other learner-facing panels: a limit
before an exam, a retirement notice, a warning until read, and "export everything you have"
are things a learner should see on arrival. Main has since made its own choice, keeping
`LearnerExport` eager beside `Certificate`, `Recertification` and `LearnerRecord`.

## What the swap loses

Main's details renders `{toolsOpen && ...}`, so closing and reopening Course tools unmounts its
panels: they refetch, and anything typed inside is dropped. `MountOnOpen` kept a panel mounted
after its first open. If "the course tools panel reloads every time I open it" ever comes back
as a complaint, `5bcc152f5` is the cause, and the fix is the component on this branch.
