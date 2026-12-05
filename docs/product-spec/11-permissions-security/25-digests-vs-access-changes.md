# 11.25 Digests versus access changes

A digest is a batch, and a batch can be wrong in a way a single message cannot. These entries set what may be batched, what must be immediate, and what a digest does when access moved underneath it.

### PRM-290 What may be batched

- **Parent / sub-features:** children PRM-291 (immediate), PRM-292 (stale), PRM-295 (ordering)
- **What it does:** A digest carries only items the recipient can still open when it is built, and each item is re-checked at build time rather than at the time it was queued.
- **Rules and edge cases:**
  - 1. Batched kinds: mentions, comments, page edits by others, and new items in a followed folder.
  - 2. Each queued entry stores the item id and the event kind, not the title, so the title is resolved at build time.
  - 3. At build time each entry is resolved against current access, and an entry the recipient can no longer open is dropped and counted.
  - 4. The dropped count appears in the digest as a single line with no titles.
  - 5. An entry whose item was deleted is dropped and not counted, since a deletion is not a missed message.
  - 6. A digest with no surviving entries is not sent at all.
- **Data:** `notification_queue` (new): `person_id`, `item_id`, `kind`, `queued_at`, `digest_id`.
- **API and events:** the digest builder runs per person at the chosen hour.
- **UI:** The digest email and the in-app equivalent.
- **Repo placement:** `packages/core/src/notifications/digest.ts` (new), `apps/web/src/app/(settings)/notifications/`.
- **Dependencies:** PRM-180, PRM-183, PRM-188.
- **Acceptance:**
  - [ ] Four batched kinds.
  - [ ] Only ids and kinds are queued.
  - [ ] Access is re-checked at build.
  - [ ] Dropped entries are counted without titles.
  - [ ] Deleted items are dropped silently.
  - [ ] An empty digest is not sent.
- **Test plan:** integration test with a revoked grant between queue and build, manual script (receive a digest after losing access).
- **Sources:** our design.
- **Baseline:** `[ ]` no digest queue.
- **Arabic and RTL:** The dropped-count line uses the Arabic plural form and no title text.

### PRM-291 What must be immediate

- **Parent / sub-features:** children PRM-291.1 (list), PRM-291.2 (no digest), PRM-291.3 (repeat)
- **What it does:** Access changes, security events and anything a person must act on now are sent immediately and never folded into a digest.
- **Rules and edge cases:**
  - 1. Immediate kinds: access revoked, role changed, removed from a workspace, guest removed, policy change, new device sign-in, password change, two-factor change.
  - 2. An immediate kind is never queued, and the queue writer refuses it with a typed error so a future caller cannot batch it by mistake.
  - 3. An immediate notice is not repeated in the next digest, even if the same item had a batched mention, and the digest line says the access changed.
  - 4. Quiet hours do not hold an immediate kind (PRM-188).
  - 5. A failure to deliver an immediate notice is retried per PRM-189 and appears in the person's delivery view.
  - 6. A test asserts that every immediate kind is refused by the queue writer.
- **Data:** `notifications`, `notification_queue`.
- **API and events:** the queue writer validates the kind.
- **UI:** The immediate notice and the digest line about the access change.
- **Repo placement:** `packages/core/src/notifications/digest.ts`, `packages/core/src/notifications/access.ts`.
- **Dependencies:** PRM-290, PRM-183, PRM-188.
- **Acceptance:**
  - [ ] Eight immediate kinds.
  - [ ] The queue writer refuses them.
  - [ ] No repeat in the digest.
  - [ ] Quiet hours do not hold them.
  - [ ] Failures are retried and visible.
  - [ ] The refusal test exists.
- **Test plan:** the refusal test in CI, manual script (revoke a grant and check the digest).
- **Sources:** our design.
- **Baseline:** `[ ]` no split.
- **Arabic and RTL:** The digest line about an access change is one Arabic sentence.

### PRM-292 A digest built on stale access

- **Parent / sub-features:** children PRM-292.1 (race), PRM-292.2 (send anyway), PRM-292.3 (record)
- **What it does:** If access changes between the build and the send, the digest is rebuilt once, and a second change sends what survived rather than looping.
- **Rules and edge cases:**
  - 1. The build records the access version of each item, and the send re-checks them.
  - 2. A changed version triggers one rebuild, and a second change after the rebuild sends the surviving entries.
  - 3. A rebuild is limited to one per digest, so a busy workspace cannot starve the person's digest.
  - 4. The send records how many entries were dropped and whether a rebuild happened.
  - 5. A digest that loses every entry at send time is dropped entirely and nothing is sent.
  - 6. A test changes access during the send and asserts that no title of a revoked item appears in the email.
- **Data:** `notification_digest` (new): `id`, `person_id`, `built_at`, `sent_at`, `dropped_count`, `rebuilt`.
- **API and events:** the builder and sender.
- **UI:** none beyond the email.
- **Repo placement:** `packages/core/src/notifications/digest.ts`.
- **Dependencies:** PRM-290, PRM-183, PRM-043.
- **Acceptance:**
  - [ ] Access versions are recorded at build.
  - [ ] One rebuild maximum.
  - [ ] A second change sends survivors.
  - [ ] The record holds the dropped count and the rebuild flag.
  - [ ] An empty digest is dropped.
  - [ ] The race test exists.
- **Test plan:** the race test in CI, manual script (revoke during a send).
- **Sources:** our design.
- **Baseline:** `[ ]` no rebuild.
- **Arabic and RTL:** No interface text beyond the email body, which is Arabic.

### PRM-293 A digest after a person leaves a workspace

- **Parent / sub-features:** children PRM-293.1 (purge), PRM-293.2 (no titles), PRM-293.3 (check)
- **What it does:** Leaving a workspace purges that workspace's queued digest entries immediately, so a pending digest cannot arrive with content from a workspace the person left.
- **Rules and edge cases:**
  - 1. Leaving, removal and guest removal all purge the queue for that workspace in the same transaction as the state change.
  - 2. A digest already sent is not recalled, and the next digest carries nothing from that workspace.
  - 3. The purge count is recorded in the access event, so support can answer why a digest was short.
  - 4. A workspace deleted whole purges the same way (PRM-156).
  - 5. A person who rejoins starts with an empty queue and receives no backlog from before.
  - 6. A test asserts that a queued entry from a left workspace produces no email line.
- **Data:** `notification_queue`.
- **API and events:** the membership handlers purge.
- **UI:** none.
- **Repo placement:** `packages/core/src/notifications/digest.ts`, `packages/core/src/workspaces/membership.ts`.
- **Dependencies:** PRM-290, PRM-104, PRM-156.
- **Acceptance:**
  - [ ] Three state changes purge the queue.
  - [ ] Sent digests are not recalled.
  - [ ] The purge count is recorded.
  - [ ] Workspace deletion purges too.
  - [ ] Rejoining has no backlog.
  - [ ] The purge test exists.
- **Test plan:** the purge test in CI, manual script (queue mentions, leave, wait for the digest).
- **Sources:** our design.
- **Baseline:** `[ ]` no queue.
- **Arabic and RTL:** No interface text.

### PRM-294 Digest deduplication

- **Parent / sub-features:** children PRM-294.1 (key), PRM-294.2 (counts), PRM-294.3 (update)
- **What it does:** One item appears once per digest with a count of events, so a busy page does not produce twenty lines.
- **Rules and edge cases:**
  - 1. The dedupe key is the item id plus the kind, so a comment and an edit on one item appear as two lines at most.
  - 2. The line shows the event count and the latest actor, not the first.
  - 3. An item with more than 20 events shows `20+` and a link to the item's activity.
  - 4. Deduplication happens at build time, after access resolution, so a dropped entry does not leave a stale count.
  - 5. A mention line is never merged with a comment line, since a mention needs an answer and an edit does not.
  - 6. A test asserts that 50 events on one item produce one line with `20+`.
- **Data:** `notification_digest` lines.
- **API and events:** the builder.
- **UI:** The digest line with the count.
- **Repo placement:** `packages/core/src/notifications/digest.ts`.
- **Dependencies:** PRM-290, PRM-292, PRM-184.
- **Acceptance:**
  - [ ] The dedupe key is item plus kind.
  - [ ] The latest actor is shown.
  - [ ] The 20+ cap with a link.
  - [ ] Dedupe runs after access resolution.
  - [ ] Mentions are never merged with edits.
  - [ ] The 50-event test exists.
- **Test plan:** the dedupe test in CI, manual script (edit one page many times and read the digest).
- **Sources:** our design.
- **Baseline:** `[ ]` no dedupe.
- **Arabic and RTL:** The count and the `20+` marker use the app's digit style.

### PRM-295 Ordering inside a digest

- **Parent / sub-features:** children PRM-295.1 (order), PRM-295.2 (grouping), PRM-295.3 (links)
- **What it does:** A digest orders lines by workspace, then by whether they need an action, then by time, so the first thing a person sees is the thing that needs them.
- **Rules and edge cases:**
  - 1. Grouping is by workspace, with the workspace name as a heading, per PRM-186.
  - 2. Within a group, mentions and direct questions come first, then comments, then edits.
  - 3. Within a kind, the newest is first.
  - 4. Each line links to the item and, for a comment, to the comment anchor.
  - 5. A workspace with no surviving entries gets no heading.
  - 6. A test asserts the order with a fixture of three kinds across two workspaces.
- **Data:** digest lines.
- **API and events:** the builder.
- **UI:** The email and in-app digest.
- **Repo placement:** `packages/core/src/notifications/digest.ts`.
- **Dependencies:** PRM-294, PRM-186, PRM-184.
- **Acceptance:**
  - [ ] Workspace grouping.
  - [ ] Action first, then comments, then edits.
  - [ ] Newest first within a kind.
  - [ ] Comment anchors are linked.
  - [ ] No empty headings.
  - [ ] The order test exists.
- **Test plan:** the order test in CI, manual script (read a digest with two workspaces).
- **Sources:** our design.
- **Baseline:** `[ ]` no ordering rule.
- **Arabic and RTL:** Headings are workspace names as authored, with Arabic labels above each group.

### PRM-296 The digest is not a record

- **Parent / sub-features:** children PRM-296.1 (statement), PRM-296.2 (source), PRM-296.3 (retention)
- **What it does:** A digest is a convenience view, and the item's own activity and the audit log are the record of what happened.
- **Rules and edge cases:**
  - 1. The digest states in its footer that it is a summary and the item history is the record.
  - 2. A missed digest does not lose information, since the item's activity is unchanged by it.
  - 3. Digest rows are deleted 30 days after sending, like notification records (PRM-185).
  - 4. The digest is not part of the audit log and never claims to be.
  - 5. A support answer about a missing digest points at the item history first.
  - 6. The footer line is reviewed with the security copy rule.
- **Data:** `notification_digest`.
- **API and events:** the retention job.
- **UI:** The footer line.
- **Repo placement:** `packages/core/src/notifications/digest.ts`, `apps/web/src/i18n/`.
- **Dependencies:** PRM-185, PRM-040, PRM-089.
- **Acceptance:**
  - [ ] The footer line exists in both languages.
  - [ ] A missed digest loses nothing.
  - [ ] Rows are deleted after 30 days.
  - [ ] The digest is not in the audit log.
  - [ ] Support points at item history.
  - [ ] The line is reviewed.
- **Test plan:** the retention test in CI, manual script (read a digest footer).
- **Sources:** our design.
- **Baseline:** `[ ]` no footer.
- **Arabic and RTL:** The footer is one Arabic sentence kept under 100 characters.

### PRM-297 Turning the digest off and on

- **Parent / sub-features:** children PRM-297.1 (off), PRM-297.2 (on), PRM-297.3 (immediate kinds)
- **What it does:** A person can turn the digest off without turning off notifications, and turning it back on does not deliver a backlog.
- **Rules and edge cases:**
  - 1. Turning the digest off keeps in-app notifications and immediate notices, and the setting row says which remain.
  - 2. While off, batched entries are not queued at all, so no backlog accumulates.
  - 3. Turning it on starts from the next event and the first digest covers the next period.
  - 4. Immediate kinds are unaffected in both directions.
  - 5. The change is recorded with the time so support can explain a quiet week.
  - 6. A test asserts that a person with the digest off for a month receives no email on the day it is turned on.
- **Data:** `notification_prefs`.
- **API and events:** `PATCH /api/notifications/prefs`.
- **UI:** The digest toggle with the note about what remains.
- **Repo placement:** `packages/core/src/notifications/prefs.ts`, `apps/web/src/app/(settings)/notifications/`.
- **Dependencies:** PRM-187, PRM-290, PRM-291.
- **Acceptance:**
  - [ ] Off keeps in-app and immediate.
  - [ ] Nothing is queued while off.
  - [ ] Turning on starts from the next event.
  - [ ] Immediate kinds are unaffected.
  - [ ] The change is recorded with a time.
  - [ ] The no-backlog test exists.
- **Test plan:** the no-backlog test in CI, manual script (toggle off and on).
- **Sources:** our design.
- **Baseline:** `[ ]` no toggle.
- **Arabic and RTL:** The note is one Arabic sentence listing the two kinds that remain.

### PRM-298 A digest for a person with many workspaces

- **Parent / sub-features:** children PRM-298.1 (cap), PRM-298.2 (overflow), PRM-298.3 (counts)
- **What it does:** A digest covers at most 50 lines across workspaces and the rest is summarized with a link, so one busy workspace cannot bury the others.
- **Rules and edge cases:**
  - 1. The cap is 50 lines total and 15 per workspace, applied before ordering.
  - 2. Overflow per workspace becomes one summary line with a count and a link to that workspace's notifications.
  - 3. The cap applies after access resolution and dedupe, so the visible count is honest.
  - 4. A person in more than 20 workspaces gets a line at the top naming the number of workspaces with activity.
  - 5. The cap is a constant in the code and not a per-person setting.
  - 6. A test asserts that a fixture with 30 lines in one workspace produces 15 lines and one summary.
- **Data:** digest lines.
- **API and events:** the builder.
- **UI:** The summary lines and the top line.
- **Repo placement:** `packages/core/src/notifications/digest.ts`.
- **Dependencies:** PRM-295, PRM-186, PRM-294.
- **Acceptance:**
  - [ ] 50 total and 15 per workspace.
  - [ ] Overflow becomes one summary line with a link.
  - [ ] Caps apply after dedupe.
  - [ ] The 20-workspace line exists.
  - [ ] The cap is a constant.
  - [ ] The overflow test exists.
- **Test plan:** the overflow test in CI, manual script (seed a busy workspace).
- **Sources:** our design.
- **Baseline:** `[ ]` no caps.
- **Arabic and RTL:** Summary counts use the Arabic plural form.

### PRM-299 The digest preview

- **Parent / sub-features:** children PRM-299.1 (preview), PRM-299.2 (no send), PRM-299.3 (check)
- **What it does:** A person can preview what their next digest would contain without triggering a send or consuming the queued entries.
- **Rules and edge cases:**
  - 1. The preview builds from the current queue with the same rules and shows it in the app only, never by email.
  - 2. The preview does not mark entries as sent and does not clear the queue.
  - 3. The preview is rate limited to 5 per hour per person (PRM-161).
  - 4. The preview is subject to the same access resolution, so it cannot show an item the person cannot open.
  - 5. The preview states the send time it is previewing for.
  - 6. A test asserts that previewing twice leaves the queue unchanged.
- **Data:** `notification_queue`.
- **API and events:** `POST /api/notifications/digest/preview`.
- **UI:** The in-app preview with the send time.
- **Repo placement:** `packages/core/src/notifications/digest.ts`, `apps/web/src/app/(settings)/notifications/`.
- **Dependencies:** PRM-290, PRM-292, PRM-188.
- **Acceptance:**
  - [ ] In-app only.
  - [ ] Nothing is marked sent.
  - [ ] 5 per hour.
  - [ ] Access resolution applies.
  - [ ] The send time is shown.
  - [ ] The queue-unchanged test exists.
- **Test plan:** the queue test in CI, manual script (preview twice).
- **Sources:** our design.
- **Baseline:** `[ ]` no preview.
- **Arabic and RTL:** The send time uses the app's digit style with the Arabic day period word.
