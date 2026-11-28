# 15. Plans, limits, admin and data export

Acceptance criteria for our own product. Research input: `../research/gap9-plan-limits-admin-export.md` (docs only, nothing tested; no prices taken from it). `[ ]` not built, `[unverified]` not backed by research. The repo has no billing, plan or admin code at commit 37105ab.

## 15.1 Plans and limits

- **PLN-001** The free tier keeps every local feature. A paid plan sells hosted services only (sync storage, hosted publishing, cloud AI quota, team features).
  - [ ] Turning off a plan never locks local data. A user on a lapsed plan can still open, edit and export everything stored on their devices.
- **PLN-002** Every limit is a named, typed value in one table in `packages/core` with the plan it applies to.
  - [ ] The UI reads the same table. A test fails if a limit shown in the UI is not in the table.
- **PLN-003** The UI shows usage against each limit before it is reached, and states what happens at the limit (blocked write, read-only, or throttle).
- **PLN-004** Downgrade is documented and tested: what becomes read-only, what is kept, and for how long hosted data is kept after non-renewal.
  - [ ] Hosted data stays for a stated period after non-renewal and the user is told the date. `[unverified]` period.
  - [ ] A refund or account deletion removes hosted data, and the UI says so before confirming.
- **PLN-005** Pricing is not written in the spec. Prices live in the billing system and the UI reads them. Do not copy competitor prices.
- **PLN-006** Storage limits count attachments and version history. The usage screen breaks them down and offers cleanup.
- **PLN-007** AI quota is per user per month, shown in the UI, and resets on a stated date. Behavior at quota: AI actions are disabled with a message, nothing else degrades.

## 15.2 Admin and team

- **ADM-001** Admins can list members, change roles (PRM-003), remove members and see pending invites.
- **ADM-002** Removing a member transfers or archives their private pages by an explicit admin choice. Nothing is deleted by default.
- **ADM-003** Admins can see usage per member and workspace storage. They cannot read private pages.
- **ADM-004** Domain-based sign-up restriction and single sign-on are later items. `[unverified]` demand.
- **ADM-005** Admin actions land in the audit log (PRM-040).
- **ADM-006** Workspace export and workspace delete are owner-only (PRM-003).

## 15.3 Data export

- **EXP-001** Export covers pages, databases, rows, cards, review history, settings (not secrets) and attachments.
  - [ ] The export manifest lists every object type included and every type excluded, with a reason.
  - [ ] An export listing is not proof of recovery. A CI test restores an export into an empty workspace and compares counts and a content hash per type.
- **EXP-002** Formats: a lossless native archive (JSON plus assets) for recovery, and readable formats (Markdown, CSV, PDF) for portability. The readable formats state what they lose.
  - [ ] Markdown export maps blocks that have no Markdown form to a documented fallback.
  - [ ] CSV export of a database writes one file per database with a header row and a documented encoding (UTF-8 with a marker for spreadsheet compatibility with Arabic).
- **EXP-003** Export is asynchronous for large workspaces, emails or shows a download link that expires, and never includes another user's private pages.
- **EXP-004** Per-user export (GDPR style) is separate from workspace export and includes personal stats and the audit entries about the user.
- **EXP-005** Export of a shared workspace respects roles: a non-admin exports only what they can read.
- **EXP-006** Import from the native archive reverses EXP-001 and rejects archives from a newer format version with a clear message (see HIS-051).
- **EXP-007** Exports carry a version and a checksum.
