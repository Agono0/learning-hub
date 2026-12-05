# 07.03 Design marketplace: publishing trust, moderation and abuse

**Status:** reachable - `packages/core/src/design-systems/schema.ts` exists and the import graph reaches it; `packages/core/tests/online-license.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/worker/src/index.ts` (community library routes, signed publish, 512 KB cap, `filterContentSafety`), `apps/worker/src/signed-request.ts`, `packages/core/src/online/index.ts` (`communityItemSchema` limited to deck and course). Entries below are our design unless a Sources line says otherwise.

## Publishing trust

### MKT-200 Signed publish and device attribution

- **Parent / sub-features:** child of MKT-021, children MKT-200.1 (signature), MKT-200.2 (attribution), MKT-200.3 (unpublish)
- **What it does:** Every publish, update and unpublish is a request signed by the publishing device key, so the server can attribute authorship and refuse changes from another key.
- **Rules and edge cases:**
  - 1. The signature covers method, path, body hash, timestamp and a nonce; a request older than 5 minutes or a reused nonce is rejected.
  - 2. The device key id is the author identity; a display name is a label, not an identity.
  - 3. Only the signing key can unpublish or publish a new version of an item; an admin takedown is a separate path (MKT-205).
  - 4. A key that has been revoked cannot publish, and existing items stay published until a takedown.
  - 5. The server stores the body hash with the item so a later update can be checked against what was published.
  - 6. Signature failures return one generic error, so a client cannot probe which part failed.
  - 7. Publish responses include the item id and version, and the client shows them so a user can quote them in a report.
- **Data:** `library_items(id, author_key, version, body_hash, created_at, updated_at, state)`; existing worker table extended, migration `0002` in `apps/worker/migrations`.
- **API and events:** `POST /library/publish`, `POST /library/unpublish`; events `library.published`, `library.unpublished`.
- **UI:** the publish dialog shows the device key label and a sentence that the item is attributed to this device.
- **Repo placement:** worker `apps/worker/src/signed-request.ts` (extended), route `apps/worker/src/index.ts`, core `packages/core/src/online/publish.ts` (new client signer).
- **Dependencies:** MKT-021, 27 encryption area (device identity).
- **Acceptance:**
  - [ ] Replayed or stale requests are rejected.
  - [ ] Only the signing key can update or unpublish.
  - [ ] Errors do not reveal which check failed.
  - [ ] Body hash is stored and comparable.
- **Test plan:** unit (signature and nonce window), handler (replay, wrong key, revoked key), manual script (publish from two devices).
- **Sources:** our design; existing signed publish in `apps/worker/src/signed-request.ts`.
- **Baseline:** `[~]` signed publish exists for the community library; item types are limited to deck and course.
- **Arabic and RTL:** The dialog and errors are translated; key labels and item ids stay LTR.

### MKT-201 Server and client validation parity

- **Parent / sub-features:** child of MKT-020, children MKT-201.1 (shared schema), MKT-201.2 (error paths), MKT-201.3 (fuzz corpus)
- **What it does:** The worker validates a published design with the same schema module the client uses, so a document that passes locally cannot be stored in a shape the client will later refuse.
- **Rules and edge cases:**
  - 1. The schema lives in the core package and is imported by the worker; no copy exists in the worker.
  - 2. Validation errors return the JSON path of the first failure, and the client shows that path next to the offending control.
  - 3. The worker recomputes the contrast report and refuses a document whose stored report disagrees with the computed one.
  - 4. Both sides run the same fuzz corpus in CI, with the corpus checked in as fixtures.
  - 5. Unknown top level keys are rejected on publish and preserved on load, so a newer client can round trip a document an older server accepted.
  - 6. A schema version bump requires a migration note in the spec and a fixture for the previous version.
- **Data:** schema `designSystemSchema` in `packages/core/src/design-systems/schema.ts`; corpus in `packages/core/tests/fixtures/design-fuzz/`.
- **API and events:** publish returns 422 with `{ path, message }`.
- **UI:** publish errors highlight the field and keep the dialog open with the payload intact.
- **Repo placement:** core `packages/core/src/design-systems/schema.ts` (new), worker import in `apps/worker/src/index.ts`, tests on both sides.
- **Dependencies:** MKT-001, MKT-020.
- **Acceptance:**
  - [ ] Worker imports the shared schema, with a test that fails on a local copy.
  - [ ] Error paths point at a real field.
  - [ ] Recomputing the contrast report matches.
  - [ ] Fuzz corpus runs on both sides.
- **Test plan:** unit (schema), handler (422 shape), CI check for a duplicated schema file.
- **Sources:** our design.
- **Baseline:** `[~]` `communityItemSchema` is shared for deck and course; designs are not covered.
- **Arabic and RTL:** Error messages are translated; JSON paths stay LTR.

### MKT-202 Report reasons and moderation queue

- **Parent / sub-features:** child of MKT-023, children MKT-202.1 (reasons), MKT-202.2 (auto hide), MKT-202.3 (review queue)
- **What it does:** Users can report an item with a reason. Independent reports hide an item pending review, and reviewers work from a queue with the evidence attached.
- **Rules and edge cases:**
  - 1. Reasons are a fixed list: broken preview, offensive content, impersonation, stolen design, misleading description, other with a short note.
  - 2. A report requires a signed request and records the reporting key, so one key counts once per item.
  - 3. An item hides automatically after 5 independent reports from keys that have each installed or viewed the item at least once.
  - 4. Hidden items stay downloadable for users who already installed them and cannot be newly installed.
  - 5. The queue shows the report reasons, the item, the author key label and a preview, and supports hide, restore and remove with a note.
  - 6. Review actions are logged with the reviewer, time and reason, and are visible to the author as a short notice without the reporter identity.
  - 7. Reports expire after 90 days if no action is taken and do not accumulate forever against an item.
- **Data:** `library_reports(id, item_id, reporter_key, reason, note, created_at)`, `library_actions(id, item_id, action, note, actor, created_at)`.
- **API and events:** `POST /library/report`, `POST /library/moderate`; events `library.reported`, `library.hidden`, `library.restored`.
- **UI:** report dialog with reasons and a note field; an author notice banner on their own item page.
- **Repo placement:** worker routes in `apps/worker/src/index.ts`, core `packages/core/src/online/reports.ts` (new), admin page `apps/web/app/admin/moderation/page.tsx` (new, not linked from the public app).
- **Dependencies:** MKT-021, MKT-023, PRM-080.
- **Acceptance:**
  - [ ] One key counts once per item.
  - [ ] Auto hide needs 5 independent reporters with prior engagement.
  - [ ] Hidden items stay installed for existing users.
  - [ ] Every review action is logged.
- **Test plan:** handler (duplicate reports, threshold, restore), UI (report flow, author notice), manual script (queue review).
- **Sources:** our design.
- **Baseline:** `[ ]` no report path for library items.
- **Arabic and RTL:** Reason labels and the note field are localized; the note accepts Arabic and is stored as text with its direction detected on display.

### MKT-203 Ratings that resist manipulation

- **Parent / sub-features:** child of MKT-023, children MKT-203.1 (one vote per key), MKT-203.2 (install gate), MKT-203.3 (aggregation)
- **What it does:** Ratings are one per device key per item, only from keys that installed the item, changeable, and aggregated with a method that limits the effect of a burst.
- **Rules and edge cases:**
  - 1. A rating requires a prior install of the same item by the same key.
  - 2. Ratings are integers 1 to 5; changing a rating replaces the previous one and keeps a timestamp.
  - 3. An author cannot rate their own item, and a key that published an item cannot rate a remix of it.
  - 4. The displayed score is a Bayesian average with a prior mean of 3.5 and a weight of 10, so a new item with two 5 star ratings does not outrank a 4.6 item with 200.
  - 5. Ratings older than 2 years are excluded from the score but kept in history.
  - 6. A sudden burst of ratings from keys created in the last 24 hours is recorded and flagged for review, not silently dropped.
  - 7. The item page shows the count and the distribution, not only the average.
- **Data:** `library_ratings(item_id, key_id, value, created_at, updated_at)`.
- **API and events:** `POST /library/rate`; events `library.rated`.
- **UI:** star control with the current value, and a distribution bar chart with counts.
- **Repo placement:** core `packages/core/src/online/ratings.ts` (new), worker route, test `packages/core/tests/online-ratings.test.ts` (new).
- **Dependencies:** MKT-022, MKT-023.
- **Acceptance:**
  - [ ] Rating requires a prior install.
  - [ ] Authors cannot rate their own item or its remix.
  - [ ] The score is the documented Bayesian average.
  - [ ] Bursts are flagged, not dropped.
- **Test plan:** unit (aggregation math), handler (gates), UI (distribution).
- **Sources:** our design.
- **Baseline:** `[ ]` a rating column exists in the library table; there is no rating flow.
- **Arabic and RTL:** Stars render on the reading side, numbers use locale digits, and the distribution labels are translated.

## Abuse limits and takedown

### MKT-204 Publish quotas and rate limits

- **Parent / sub-features:** child of MKT-021, children MKT-204.1 (per key quotas), MKT-204.2 (burst limits), MKT-204.3 (storage caps)
- **What it does:** Publishing is limited per key so one account cannot flood the library or use it as storage, with limits that are published in the UI before a user hits them.
- **Rules and edge cases:**
  - 1. At most 20 live items per key and 5 publishes per hour, counted per key across item types.
  - 2. At most 10 new versions per item per day.
  - 3. Total stored bytes per key are capped at 5 MB, with the current usage shown in the publish dialog.
  - 4. Exceeding a limit returns a specific code and the time when the limit resets.
  - 5. Limits apply to updates as well as new items, so repeated small updates count.
  - 6. A key that hits a burst limit three times in a day is paused for 24 hours and told why.
  - 7. Limits are enforced in the worker, not only in the client.
- **Data:** `library_quota(key_id, day, publishes, bytes)` counters, pruned after 30 days.
- **API and events:** publish returns 429 with `{ limit, resetAt }`.
- **UI:** quota line in the publish dialog: items used, bytes used, publishes left this hour.
- **Repo placement:** worker `apps/worker/src/quota.ts` (new), test `apps/worker/tests/quota.test.ts` (new).
- **Dependencies:** MKT-021, MKT-200.
- **Acceptance:**
  - [ ] All limits are enforced server side.
  - [ ] Reset times are accurate to the minute.
  - [ ] Updates count toward the hourly limit.
  - [ ] Quota usage is visible before publishing.
- **Test plan:** unit (counter windows), handler (each limit), UI (quota display).
- **Sources:** our design.
- **Baseline:** `[ ]` no quota code in the worker.
- **Arabic and RTL:** Quota text is translated and numbers use locale digits; reset times show the local time zone.

### MKT-205 Takedown, appeal and author notice

- **Parent / sub-features:** child of MKT-023, children MKT-205.1 (takedown), MKT-205.2 (appeal), MKT-205.3 (notice)
- **What it does:** A reviewer can remove an item for a policy breach, the author is told what happened and can appeal once, and the record of both stays in the moderation log.
- **Rules and edge cases:**
  - 1. Takedown requires a policy reason from the fixed list and a note of at least 20 characters.
  - 2. A takedown removes the item from search and detail pages immediately, and from installs at the next sync; installed copies keep working until the client next checks, then show a notice instead of an update.
  - 3. The author sees a notice on their item with the reason and an Appeal action, available for 30 days.
  - 4. An appeal is a single text field capped at 2,000 characters and goes to the same queue with the original decision attached.
  - 5. A second reviewer decides an appeal; the reviewer who took the item down cannot decide its appeal.
  - 6. A restored item keeps its id, ratings and installs.
  - 7. Takedowns and appeals are kept for 1 year for audit, then aggregated.
- **Data:** `library_actions` extended with `appeal_of`, `decision`, `decided_by`.
- **API and events:** `POST /library/appeal`, `POST /library/moderate`; events `library.taken_down`, `library.appealed`, `library.restored`.
- **UI:** author notice with reason, date and Appeal; appeal form with the original decision shown read only.
- **Repo placement:** worker routes, core `packages/core/src/online/moderation.ts` (new), admin page from MKT-202.
- **Dependencies:** MKT-202, MKT-023.
- **Acceptance:**
  - [ ] Takedown requires a reason and a note.
  - [ ] Author notice and one appeal are available.
  - [ ] A different reviewer decides the appeal.
  - [ ] Restoration preserves id, ratings and installs.
- **Test plan:** handler (takedown, appeal, second decision), UI (author notice), manual script (appeal path end to end).
- **Sources:** our design.
- **Baseline:** `[ ]` no moderation actions exist.
- **Arabic and RTL:** Notices and reasons are translated; the author's Arabic text is displayed in its own direction inside the notice.

### MKT-206 Provenance, license and remix credit

- **Parent / sub-features:** child of MKT-021, children MKT-206.1 (license field), MKT-206.2 (derived from), MKT-206.3 (credit display)
- **What it does:** Every item declares a license, remixes record what they came from, and credit is shown wherever the item appears, so a design system can be shared without losing its origin.
- **Rules and edge cases:**
  - 1. Licenses offered are CC0, CC BY 4.0, CC BY-SA 4.0 and all rights reserved; the choice is required at publish.
  - 2. A remix stores `derivedFrom` with the origin item id and version, and cannot change license to a more restrictive one than the origin allows.
  - 3. An all rights reserved item cannot be remixed or republished; the client offers "duplicate locally" instead, which never publishes.
  - 4. Credit appears on the detail page, in the installed item list and in the export file metadata.
  - 5. Removing an origin item leaves remixes published with a note that the origin is unavailable.
  - 6. A license change on a published item applies to future versions only and is recorded in the version history.
- **Data:** `library_items.license`, `library_items.derived_from`, `library_items.origin_version`.
- **API and events:** publish and update carry license and derived fields; event `library.license.changed`.
- **UI:** license picker with plain language summaries and a link to the full text, and a credit line component reused on every surface.
- **Repo placement:** core `packages/core/src/online/license.ts` (new), component `apps/web/src/components/library/CreditLine.tsx` (new).
- **Dependencies:** MKT-021, MKT-024.
- **Acceptance:**
  - [ ] License is required and validated against the list.
  - [ ] Restrictive origins block remix publishing.
  - [ ] Credit renders on every surface that shows the item.
  - [ ] Origin removal does not orphan a remix silently.
- **Test plan:** unit (license compatibility matrix), UI (credit line in three places), manual script (remix an all rights item).
- **Sources:** our design.
- **Baseline:** `[ ]` no license field for library items.
- **Arabic and RTL:** License summaries are translated; license names and links stay as published, and the credit line mirrors.

### MKT-207 Degraded mode and marketplace kill switch

- **Parent / sub-features:** child of MKT-040, children MKT-207.1 (flag), MKT-207.2 (client behavior), MKT-207.3 (recovery)
- **What it does:** The marketplace can be turned off server side without a client release. When it is off, installed items keep working, browsing and publishing are hidden with one clear message, and no data is lost.
- **Rules and edge cases:**
  - 1. The flag is a worker setting read on every library route, and it returns 503 with a reason code.
  - 2. Clients cache the flag for 5 minutes and stop retrying after two failures.
  - 3. Installed designs, layouts and templates continue to apply offline; the marketplace tab shows a notice instead of an error.
  - 4. Publishing in progress fails at the next request with the payload kept locally so the user can retry later.
  - 5. Re-enabling the flag restores routes without a client restart; caches refresh on the next request.
  - 6. The flag state is shown in the admin page with who changed it and when.
  - 7. The client never deletes installed items because the marketplace is off.
- **Data:** `worker_settings(key, value, updated_by, updated_at)`.
- **API and events:** `GET /library/status` returns `{ enabled, reason }`; events `library.disabled`, `library.enabled`.
- **UI:** a notice panel with the reason in plain words and a link to the user's installed items.
- **Repo placement:** worker `apps/worker/src/settings.ts` (new), client `apps/web/src/lib/library-status.ts` (new).
- **Dependencies:** MKT-022, MKT-040.
- **Acceptance:**
  - [ ] Kill switch takes effect on the next request.
  - [ ] Installed items keep working.
  - [ ] No installed data is removed.
  - [ ] Admin page shows the change record.
- **Test plan:** handler (503 and status), UI (marketplace off with items installed), manual script (toggle while publishing).
- **Sources:** our design.
- **Baseline:** `[ ]` no kill switch.
- **Arabic and RTL:** The notice is translated; the reason code stays LTR for support.
