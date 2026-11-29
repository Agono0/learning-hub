# 04.39 Page change digest and what changed

Telling a person what changed on pages they care about while they were away: a per page summary, a workspace digest, and a catch up view. Notification delivery is PGS-390 to 395; history is PGS-330 to 335. This file owns the summaries and their rules.

Research: `../research/notion-inventory-04-sharing.md` (page updates), `../research/appflowy-inventory-07-collaboration-sharing.md` (activity), `../research/capacities-inventory-04-ai.md` (summaries, behavior only; no model is required here). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- Page events are specified in PGS-371. No summary of changes since a person last looked exists.

### PGS-500 [ ] Since you last viewed summary

- **Parent / sub-features:** parent PGS-500. Children .1 baseline, .2 content, .3 dismiss.
- **What it does:** A banner on a page says what changed since the person last opened it.
- **Rules and edge cases:**
  1. The baseline is the last time the person viewed the page for over 3 seconds.
  2. The banner shows counts: blocks added, changed and removed, and the number of people who edited.
  3. The banner appears only if at least 3 blocks changed or a heading changed.
  4. A Show changes action opens the compare view against the baseline version.
  5. Dismiss hides the banner until the next change.
  6. The banner never shows text from private blocks.
  7. It is computed from version metadata, not by reading all text.
  8. A first view shows no banner.
- **Data:** uses `page_views.last_viewed_at`.
- **API and events:** `GET /api/pages/[id]/changes-since`.
- **UI:** a banner.
- **Repo placement:** `apps/web/src/components/pages/ChangeBanner.tsx` (new).
- **Dependencies:** PGS-372, PGS-331.
- **Acceptance:**
  - [ ] 3 block threshold.
  - [ ] First view shows none.
  - [ ] Private text is excluded.
- **Test plan:** threshold test; first view test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our summary rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Counts use the digit setting.

### PGS-501 [ ] Workspace digest

- **Parent / sub-features:** parent PGS-500. Children .1 scope, .2 schedule, .3 content.
- **What it does:** A periodic digest lists changed pages the person follows.
- **Rules and edge cases:**
  1. The digest covers followed pages and pages the person owns.
  2. Frequencies are off, daily and weekly; default off.
  3. A digest lists up to 20 pages with the change counts and who changed them.
  4. It never lists pages the person cannot read.
  5. It ends with a link to the inbox.
  6. Delivery uses the person's quiet hours.
  7. A digest with no changes is not sent.
  8. The digest text is built from counts and titles only, never from page text.
- **Data:** uses `notification_settings`.
- **API and events:** `GET /api/digest/preview`.
- **UI:** a digest settings form and preview.
- **Repo placement:** `packages/core/src/notifications/digest.ts` (new).
- **Dependencies:** PGS-500, PGS-393.
- **Acceptance:**
  - [ ] Default is off.
  - [ ] Empty digests are not sent.
  - [ ] No page text.
- **Test plan:** digest fixtures.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our summary rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Digest is translated and mirrors.

### PGS-502 [ ] Catch up view

- **Parent / sub-features:** parent PGS-500. Children .1 list, .2 order, .3 mark read.
- **What it does:** One view lists pages changed since the person's last visit to the workspace.
- **Rules and edge cases:**
  1. The list sorts by most changes first, with the last editor and time.
  2. Each row opens the page with the change banner.
  3. A Mark all seen action sets the baseline to now for the listed pages.
  4. A filter limits to followed pages, owned pages or all readable.
  5. The list shows 30 rows with Load more.
  6. The view is available offline from the last synced state.
  7. A page edited only by the person is excluded.
  8. The view keeps its filter for the session.
- **Data:** none new.
- **API and events:** `GET /api/catch-up?filter=`.
- **UI:** a catch up page.
- **Repo placement:** `apps/web/src/components/pages/CatchUp.tsx` (new).
- **Dependencies:** PGS-500.
- **Acceptance:**
  - [ ] Own edits are excluded.
  - [ ] Mark all seen asks nothing but is undoable.
  - [ ] Offline works.
- **Test plan:** list fixtures.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our summary rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Rows mirror.

### PGS-503 [ ] Change summary text

- **Parent / sub-features:** parent PGS-500. Children .1 templates, .2 rules, .3 length.
- **What it does:** A summary sentence is built from a fixed template.
- **Rules and edge cases:**
  1. Templates are Added N blocks, Edited N blocks, Removed N blocks, Renamed to, Moved to.
  2. A sentence lists at most 3 clauses and then and more.
  3. A rename or move clause names the new title or parent.
  4. Names are the display names of at most 2 editors, then a count.
  5. A summary is at most 140 characters.
  6. Summaries are not machine generated from text.
  7. Templates are translated with variables.
  8. A test checks each template in two languages.
- **Data:** none.
- **API and events:** none.
- **UI:** summary text.
- **Repo placement:** `packages/core/src/pages/change-summary.ts` (new).
- **Dependencies:** PGS-500.
- **Acceptance:**
  - [ ] No machine text.
  - [ ] 140 character cap.
  - [ ] Templates tested in two languages.
- **Test plan:** template test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our summary rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Arabic plural forms follow the six plural categories.

### PGS-504 [ ] Digest privacy and opt out

- **Parent / sub-features:** parent PGS-500. Children .1 opt out, .2 admin, .3 logs.
- **What it does:** Digests are private and optional.
- **Rules and edge cases:**
  1. A person can turn off digests and banners separately.
  2. An admin can turn digests off for the workspace.
  3. Digests are not shared with other people.
  4. Digest sends are logged with counts and no content.
  5. A digest to a person who lost access to a page omits it.
  6. Digest links require sign in.
  7. Unsubscribe is one click from the digest and from settings.
  8. Opt out is honored within 1 hour.
- **Data:** `notification_settings.digest_frequency`.
- **API and events:** settings patch.
- **UI:** settings.
- **Repo placement:** `apps/web/src/components/settings/DigestSettings.tsx` (new).
- **Dependencies:** PGS-500.
- **Acceptance:**
  - [ ] Separate switches.
  - [ ] Logs have no content.
  - [ ] Opt out within 1 hour.
- **Test plan:** opt out test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our summary rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Settings are translated.

### PGS-505 [ ] Change counting rules

- **Parent / sub-features:** parent PGS-500. Children .1 blocks, .2 properties, .3 noise.
- **What it does:** What counts as a change is exact.
- **Rules and edge cases:**
  1. A block change is a text edit of at least 5 characters or a structure change.
  2. Formatting only edits count as 1 change per block per hour.
  3. A property change counts as 1.
  4. Moving a block counts as 1 for the block and 0 for others.
  5. Auto saved identical content counts as 0.
  6. Edits by a bot are counted separately and labeled.
  7. Counts are stored per version, not recomputed from text.
  8. A test checks each rule.
- **Data:** `page_versions.change_counts`. New migration, number assigned at implementation.
- **API and events:** part of version create.
- **UI:** none.
- **Repo placement:** `packages/core/src/pages/change-count.ts` (new).
- **Dependencies:** PGS-500.
- **Acceptance:**
  - [ ] 5 character threshold.
  - [ ] Identical saves count 0.
  - [ ] Bots are separate.
- **Test plan:** rule tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our summary rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Character counts use code points.
