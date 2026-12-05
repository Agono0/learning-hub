# 12.42 History of a shared link's permissions

**Status:** reachable - `apps/web/src/server/handlers/graph/presets/[id]/scope/route.ts` exists and the import graph reaches it; `packages/core/tests/pages-audit-log.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 9e1c04be4 (origin/main, read 02:07:17 EET, 2026-12-02) against `pagePermissionSettings` (`packages/db/src/schema.ts:4681`: `inheritPermissions`, `linkState`, `linkLevel`, `linkAddress`, `updatedAt`), `pageShareGrants` (`:4706`: pageId, principalId, level, createdAt, primary key over page and principal), `pageAuditLog` (`:5446`) and the `AuditAction` union with `auditActionFor` (`packages/core/src/pages/audit.ts:6` and :20), the grants route (`apps/web/src/server/handlers/pages/[id]/grants/route.ts`, which calls `setPageGrant` and `removePageGrant` and writes no audit row) and the only writer of the `share` action (`apps/web/src/server/handlers/graph/presets/[id]/scope/route.ts:29`, about graph presets), `packages/core/src/share-channels/{engine,collections}.ts`, HIS-320 to HIS-325 (link history), COL-220 to COL-225 (sharing outside the workspace), COL-034 (invite link security). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A shared link carries a permission: what a reader may do and for how long. Changing that permission changes who could see what, and nothing records it. These entries state the permission history for links.

### HIS-480 Every link permission change is recorded

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-480.1 to HIS-480.3
- **What it does:** Records each change to a link's permission, its scope and its expiry.
- **Rules and edge cases:**
  1. A change records the old and new permission, the scope (page, deck, workspace), the new expiry and the actor.
  2. Creating a link records its first permission as the initial row.
  3. Revoking a link records a row of kind revoked.
  4. A change that only extends the expiry records the old and new expiry.
  5. A no-op save with the same values records nothing.
  6. A test asserts the initial row, the revoke row and the no-op rule.
- **Data:** link permission history rows; no new table.
- **API and events:** link update path; event `link.permission_changed`.
- **UI:** a permission history list on the link settings panel.
- **Repo placement:** `packages/core/src/history/link-permissions.ts` (new).
- **Dependencies:** HIS-320, COL-220, COL-223.
- **Acceptance:**
  - [ ] Five fields per row.
  - [ ] Creation writes the first row.
  - [ ] Revoking writes a row.
  - [ ] A no-op save writes nothing.
- **Test plan:** unit tests per rule; a no-op test.
- **Sources:** none external.
- **Baseline:** [ ] Link permissions are current values with no history, and the write path records nothing at all. `pagePermissionSettings` (`packages/db/src/schema.ts:4681`) holds `linkState`, `linkLevel`, `linkAddress` and `updatedAt`, one row per page. `pageShareGrants` (`:4706`) holds one row per person with `level` and `createdAt`. The grants route (`apps/web/src/server/handlers/pages/[id]/grants/route.ts`) calls `setPageGrant` and `removePageGrant` and writes no audit row, and the `share` action in `AuditAction` (`packages/core/src/pages/audit.ts:6`) is produced by exactly one route, `apps/web/src/server/handlers/graph/presets/[id]/scope/route.ts:29`, which is about graph presets. So a link permission change leaves no record anywhere.
- **Arabic and RTL:** Permission names are Arabic-ready.

### HIS-481 What the record says about readers

- **Parent / sub-features:** parent HIS-480, children HIS-481.1 to HIS-481.2
- **What it does:** States whether the record holds reader identities and what it holds when it does not.
- **Rules and edge cases:**
  1. For a link with named recipients, the record holds the recipient count and the added and removed names (COL-224).
  2. For an open link, the record holds the number of distinct readers per day, not their names.
  3. A reader's identity is never stored for an open link.
  4. A named recipient removed from a link keeps their name as text in the record.
  5. The record never holds an email address or IP address.
  6. A test asserts the no-identity rule for open links and the kept name for removed recipients.
- **Data:** none.
- **API and events:** read path; no new event.
- **UI:** the record shows counts and, for named links, names.
- **Repo placement:** `packages/core/src/history/link-readers.ts` (new).
- **Dependencies:** HIS-480, COL-224, COL-222.
- **Acceptance:**
  - [ ] Named links record names and counts.
  - [ ] Open links record counts only.
  - [ ] No address or IP is stored.
  - [ ] A removed recipient's name stays as text.
- **Test plan:** unit tests per rule; an open-link identity test.
- **Sources:** none external.
- **Baseline:** [ ] No reader record exists for links. There is no table for a visit, a viewer or a link open: a grep for `LinkVisit|PageView|Viewer|LinkAccess` table declarations over `packages/db/src/schema.ts` returns nothing (control: the same grep shape finds `pageShareGrants` at :4706). `pageShareGrants` records who was granted what, and `accessRequests` records who asked, not who read.
- **Arabic and RTL:** Names keep their own direction; counts use Western digits.

### HIS-482 Widening a link that was already opened

- **Parent / sub-features:** parent HIS-480, children HIS-482.1 to HIS-482.2
- **What it does:** States what happens when a link's permission is widened after someone opened it under the old permission.
- **Rules and edge cases:**
  1. A widening applies from the change and does not change what a reader saw before.
  2. The record states the change time so a reader's earlier access can be judged.
  3. A reader who opened under a narrower permission is not told about the widening.
  4. A widening to a whole workspace states the member count at that moment.
  5. A widening never restores a revoked link; a revoked link stays revoked (COL-223).
  6. A test asserts the time-stamped widening and the revoked case.
- **Data:** none.
- **API and events:** link update path; no new event.
- **UI:** the record shows the widening with its time.
- **Repo placement:** `packages/core/src/history/link-widen.ts` (new).
- **Dependencies:** HIS-480, COL-223, COL-222.
- **Acceptance:**
  - [ ] Widening applies forward only.
  - [ ] The change time is recorded.
  - [ ] No notice goes to earlier readers.
  - [ ] A revoked link is not restored.
- **Test plan:** unit tests per rule; a revoked test.
- **Sources:** none external.
- **Baseline:** [ ] No rule exists for widening after access, and nothing could apply one: with no reader record (see the previous entry) there is no way to know a link was opened before its permission widened.
- **Arabic and RTL:** The record time uses Western digits.

### HIS-483 A link's expiry history

- **Parent / sub-features:** parent HIS-480, children HIS-483.1 to HIS-483.2
- **What it does:** Records each expiry change and states what an expired link shows.
- **Rules and edge cases:**
  1. Each expiry change records the old and new expiry.
  2. An expiry set to never is recorded as a distinct value.
  3. An expired link shows an expiry message, not a not-found page.
  4. Extending an expired link within 30 days restores access without a new link (proposal).
  5. Extending after 30 days requires a new link and the old id is never reused.
  6. A test asserts the never value and the 30-day window.
- **Data:** none.
- **API and events:** link update path; no new event.
- **UI:** the expiry row in the record and the expiry message.
- **Repo placement:** `packages/core/src/history/link-expiry.ts` (new).
- **Dependencies:** HIS-480, COL-220, COL-034.
- **Acceptance:**
  - [ ] Expiry changes record both values.
  - [ ] Never is a distinct value.
  - [ ] An expired link shows an expiry message.
  - [ ] Extension within 30 days restores access.
- **Test plan:** unit tests per rule; an extension test.
- **Sources:** none external; the 30-day window is our proposal.
- **Baseline:** [ ] Expiry has no history because it has no column. Neither `pagePermissionSettings` (`packages/db/src/schema.ts:4681`) nor `pageShareGrants` (`:4706`) carries an expiry field; the only time value on a link permission is `updatedAt` on the settings row and `createdAt` on a grant.
- **Arabic and RTL:** Dates use Western digits.

### HIS-484 A link permission changed by someone who left

- **Parent / sub-features:** parent HIS-480, children HIS-484.1 to HIS-484.2
- **What it does:** States how the record reads when the actor is no longer a member.
- **Rules and edge cases:**
  1. The actor's name stays as text (HIS-431).
  2. The row states the actor's role at the time of the change.
  3. A change made by an actor whose account was deleted keeps the name and no link (HIS-430).
  4. A reader of the record cannot open the former actor's profile.
  5. A change made by a guest is recorded with the guest label, not a member name (COL-032).
  6. A test asserts the role-at-the-time field and the guest label.
- **Data:** role-at-the-time column; no new table.
- **API and events:** none.
- **UI:** the record shows the role and the plain name.
- **Repo placement:** `packages/core/src/history/link-actor.ts` (new).
- **Dependencies:** HIS-480, HIS-431, HIS-430, COL-032.
- **Acceptance:**
  - [ ] Names stay as text.
  - [ ] The role at the time is stored.
  - [ ] No profile link remains.
  - [ ] Guest changes carry a guest label.
- **Test plan:** unit tests per rule; a deleted-actor test.
- **Sources:** none external.
- **Baseline:** [~] An actor is recorded for the audit rows that exist and no row exists for a link permission change. `pageAuditLog` (`packages/db/src/schema.ts:5446`) carries `actorId`, defaulted to `local`, so the shape is there; the grants route writes none of these rows, so there is no actor rule to state for link permissions.
- **Arabic and RTL:** The guest label is Arabic-ready.

### HIS-485 The permission record in export and in audit

- **Parent / sub-features:** parent HIS-480, children HIS-485.1 to HIS-485.2
- **What it does:** States where the link permission record travels.
- **Rules and edge cases:**
  1. The record is included in the workspace bundle's sidecar (COL-440).
  2. It is included in an owner's audit view with filters by link and by actor.
  3. It is not included in an own-contributions export (HIS-290).
  4. It is kept for 2 years after the link is revoked (proposal).
  5. It is deleted with the workspace and stated in the deletion summary (COL-184).
  6. A test asserts the bundle inclusion, the contributions exclusion and the retention.
- **Data:** none.
- **API and events:** export and audit read paths; no new event.
- **UI:** the audit view with two filters.
- **Repo placement:** `packages/core/src/history/link-export.ts` (new).
- **Dependencies:** HIS-480, COL-440, HIS-290, COL-184.
- **Acceptance:**
  - [ ] The bundle sidecar includes it.
  - [ ] The audit view filters by link and actor.
  - [ ] Contributions export excludes it.
  - [ ] Rows last 2 years after revocation.
- **Test plan:** unit tests per rule; a retention test.
- **Sources:** none external; the 2-year retention is our proposal.
- **Baseline:** [ ] No link permission record exists, so nothing can travel with an export. The permission lives as current values in `pagePermissionSettings` (`packages/db/src/schema.ts:4681`) and `pageShareGrants` (`:4706`), and an export would carry the present state, not its changes.
- **Arabic and RTL:** Exported rows keep names in their own direction.
