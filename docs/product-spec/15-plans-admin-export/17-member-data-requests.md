# 15.17 A member's own data request

**Status:** reachable - `packages/db/src/backup.ts` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `d2183c01` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the case where the request comes from a member rather than the workspace owner: a member asking what the workspace holds about them, or asking to be erased while the workspace keeps its content. The workspace export is `05-export-and-archive.md` (XAR-001 and after); retention is `08-retention-and-data-lifecycle.md` (RET-001); removing a member and what happens to their work is `04-admin-and-workspace-controls.md` (ADX-003); the support view is `13-support-actions-catalogue.md`.

Read in the tree before writing:

- `packages/db/src/schema.ts` has no membership, attribution or request table, so the membership layer under every entry here is `[ ]` new with a migration placeholder.
- Nothing in the tree records authorship on content today: pages carry no author column, and `revlog` carries `cardId` and no person. Attribution arrives with the membership layer, which is why a member's request has to be answered from the membership records plus whatever the content rows gain.
- `packages/db/src/backup.ts` can produce a whole-database dump (`backupAll`) but has no per-person scope, so a member's request cannot be answered with the existing backup path.
- `04-admin-and-workspace-controls.md` ADX-003 rule 7 states that a removed member's review history and stats move with their pages on transfer or stay with the archive; this file states what happens when the person asks for their own data instead.

### MDR-001 A member can ask what the workspace holds about them, and gets a scoped answer

- **Parent / sub-features:** root of 15.17. Children MDR-002 (erasure), MDR-003 (who answers).
- **What it does:** A member can request their own record from a workspace: their membership, their attributed activity, and what the workspace keeps that names them, in a file they can read.
- **Rules and edge cases:**
  - 1. The request is made by the member from their own account, for their own identity, and cannot be made for another person.
  - 2. The answer is scoped to that workspace and that person: membership dates and role, content attributed to them, review history attributed to them, comments and messages they wrote, and the audit entries that name them as an actor.
  - 3. The answer never includes content authored by other members, even where the requester can read it in the app, because the request is about their own record.
  - 4. The answer states plainly what the workspace cannot attribute: anything written before attribution existed is reported as unattributed rather than guessed.
  - 5. The file is the same readable format as the workspace export where the same data appears (XAR-002), so two answers about the same rows do not disagree in shape.
  - 6. The member receives the file through their own account and not through an admin, so the request does not require telling an admin what the member is doing.
  - 7. The request is recorded with its date and its scope, and the record is visible to the member so they can see it was answered.
  - 8. A request from a person who is no longer a member is still answered for the period they were a member, within the retention window, and the answer says the period.
  - 9. A test requests as a member and asserts no other member's content appears in the file.
  - 10. A test asserts unattributed content is reported as unattributed.
  - 11. A test requests as a former member and asserts the period is stated.
- **Data:** `data_requests(id, workspace_id, principal_id, kind, scope, requested_at, completed_at, file_id)` (`new`).
- **API and events:** `POST /api/me/data-requests` (`new`). Events `data_request.created`, `data_request.completed`.
- **UI:** a request action in the member's own account settings, and the request's state.
- **Repo placement:** core `packages/core/src/privacy/member-request.ts` (`new`), tests (`new`).
- **Dependencies:** ADX-003, XAR-002, RET-001, PRM-040.
- **Acceptance:**
  - [ ] A request can only be made for the requester's own identity.
  - [ ] The answer is scoped to one workspace and one person.
  - [ ] No other member's content appears.
  - [ ] Unattributed content is reported as unattributed, not guessed.
  - [ ] The request is answered through the member's own account and recorded.
- **Test plan:** a scope test with two members' content; an unattributed-report test; a former-member period test; a file-shape comparison against XAR-002.
- **Sources:** our design.
- **Baseline:** `[ ]` no attribution, membership or request layer exists.
- **Arabic and RTL:** The file is UTF-8 and the screen is translated; a person's name keeps its own script.

### MDR-002 Erasure removes the person's attribution and keeps the workspace's content

- **Parent / sub-features:** MDR-001. Children MDR-002.1 (what erasure does), MDR-002.2 (what it cannot do).
- **What it does:** A member can ask to be erased from a workspace: their identity and attribution are removed, and the content they contributed stays with the workspace, with the erasure stated where their name was.
- **Rules and edge cases:**
  - 1. Erasure removes the person's name, address and profile from the workspace, replaces their attribution with a stated placeholder, and ends their membership.
  - 2. Content they wrote stays, because deleting a page other members rely on is not something a departing member can do unilaterally; the request screen says this before the request is made.
  - 3. Review history attributed to them is either deleted or kept with the placeholder, and the choice is stated on the request screen rather than decided silently, because it changes the workspace's statistics.
  - 4. Audit entries that name them as an actor keep the action and replace the name with the placeholder, since an audit log with holes is worse than one with a placeholder.
  - 5. Erasure cannot remove something the workspace is required to keep for its own records, and the request screen lists what that is in plain words rather than citing a rule.
  - 6. The owner is told that an erasure happened, not why, and the notice names the placeholder so nobody is surprised by it.
  - 7. Erasure is irreversible for the person's identity in that workspace, and the confirmation says so with the exact scope.
  - 8. A person who is the workspace's only owner cannot be erased until ownership moves (ADX-004), and the refusal says that.
  - 9. A test erases a member and asserts their content remains with the placeholder and their name appears nowhere in the workspace.
  - 10. A test asserts the audit entries keep their actions and lose the name.
  - 11. A test asserts a sole owner's erasure is refused with the ownership reason.
- **Data:** an erasure record and the placeholder (`new`); attribution columns on content (`new`).
- **API and events:** `POST /api/me/data-requests` with kind `erasure` (`new`). Events `member.erased`.
- **UI:** the erasure request screen with its scope statement and confirmation.
- **Repo placement:** core `packages/core/src/privacy/erasure.ts` (`new`), tests (`new`).
- **Dependencies:** MDR-001, ADX-003, ADX-004, PRM-040, RET-001.
- **Acceptance:**
  - [ ] Erasure removes identity and attribution and keeps content.
  - [ ] The scope is stated before the request.
  - [ ] The review-history choice is stated, not silent.
  - [ ] Audit actions survive with a placeholder.
  - [ ] A sole owner's erasure is refused with the ownership reason.
- **Test plan:** an erasure-scope test; a placeholder-name-absent test; an audit-preserved test; a sole-owner test.
- **Sources:** our design. The audit placeholder is where erasure and an append-only record meet; it is stated rather than solved by deleting rows.
- **Baseline:** `[ ]` no attribution or erasure path exists.
- **Arabic and RTL:** The placeholder is a translated phrase, not an English word; the screen mirrors.

### MDR-003 The answer is produced by the app, and a person reads it before it goes out

- **Parent / sub-features:** MDR-001. Children MDR-003.1 (generation), MDR-003.2 (review).
- **What it does:** A data request is answered by a job that assembles the file from the records, and a person reviews the file before the member receives it, so an over-broad answer is caught before it leaves.
- **Rules and edge cases:**
  - 1. The job assembles the file from records only, with no manual editing of content, so the answer is reproducible.
  - 2. A reviewer sees the file's inventory before delivery: which record kinds it contains and how many rows of each, without reading every row.
  - 3. The reviewer can withhold a row only with a stated reason, and the withholding is recorded and shown to the member as "some items were withheld" without detail that would identify another person.
  - 4. The job has a stated time limit and reports progress, and a request that cannot finish inside it is reported as still running rather than failing silently.
  - 5. Delivery is to the member's own account, and the file expires on a stated schedule after delivery so a stale copy does not live in the workspace forever (RET-004).
  - 6. The job is idempotent: running it twice for the same request produces the same inventory, which a test asserts.
  - 7. The reviewer and the requester are different people, and the app refuses a request whose reviewer is the requester.
  - 8. A test runs the job twice and asserts an identical inventory.
  - 9. A test withholds a row and asserts the member sees the withheld notice without detail.
  - 10. A test asserts the reviewer cannot be the requester.
- **Data:** the request record (MDR-001) plus a job record (`new`) and an inventory (`new`).
- **API and events:** internal review actions (`new`). Events `data_request.reviewed`, `data_request.delivered`.
- **UI:** an internal review screen showing inventory and the withhold action.
- **Repo placement:** core `packages/core/src/privacy/request-job.ts` (`new`), tests (`new`).
- **Dependencies:** MDR-001, XAR-003, RET-004, SUP-001.
- **Acceptance:**
  - [ ] The file is assembled from records with no manual content editing.
  - [ ] The reviewer sees an inventory, not the whole file.
  - [ ] A withheld row is recorded and shown without identifying detail.
  - [ ] A slow request is reported as running, not failed.
  - [ ] The delivered file expires on a stated schedule.
  - [ ] The reviewer cannot be the requester.
- **Test plan:** an idempotent-inventory test; a withhold-notice test; a reviewer-difference test; an expiry test.
- **Sources:** our design.
- **Baseline:** `[ ]` no request job exists.
- **Arabic and RTL:** The member's notice is translated; the internal inventory uses stable identifiers.
