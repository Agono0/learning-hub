# 04.42 Workspace usage and limits panel

A panel that shows how much of each limit a workspace has used: pages, storage, members, history and backups. Plan prices are lane 15; this file owns the usage figures, warnings and what happens at a limit. All limits are labeled proposals.

Research: `../research/notion-inventory-04-sharing.md` (plan limits shown in settings), `../research/appflowy-inventory-11-settings.md` (storage settings), `../research/gap9b-logseq-anki-wonderspace-limits.md` (limits of local first tools). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No usage figures are shown anywhere in settings.

### PGS-530 [ ] Usage figures

- **Parent / sub-features:** parent PGS-530. Children .1 pages, .2 storage, .3 members.
- **What it does:** The panel shows exact counts against each limit.
- **Rules and edge cases:**
  1. Figures are pages, blocks, attachments storage, members, guests, spaces, history storage and backup storage.
  2. Each figure shows used, limit and the percentage with one decimal.
  3. Counts are exact and computed on the server, with a refresh time shown.
  4. Storage counts each stored file once even if used in many pages.
  5. Archived pages count toward storage but not toward the page limit.
  6. Trashed pages count until purged.
  7. Figures refresh at most once per minute on request.
  8. A workspace with no limit shows Unlimited.
- **Data:** `usage_snapshots(workspace_id, key, used, at)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/workspaces/[id]/usage`.
- **UI:** a usage panel.
- **Repo placement:** `apps/web/src/components/settings/UsagePanel.tsx` (new).
- **Dependencies:** PGS-120.
- **Acceptance:**
  - [ ] Files count once.
  - [ ] Trashed count until purge.
  - [ ] Refresh is throttled.
- **Test plan:** count fixtures.
- **Sources:** `../research/gap9b-logseq-anki-wonderspace-limits.md` (behavior only); our figures.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Numbers use the digit setting; units are translated.

### PGS-531 [ ] Warnings and thresholds

- **Parent / sub-features:** parent PGS-530. Children .1 80, .2 95, .3 notify.
- **What it does:** Fixed thresholds warn before a limit blocks work.
- **Rules and edge cases:**
  1. A notice shows at 80 percent and a stronger one at 95 percent.
  2. Admins are notified once per threshold per figure.
  3. The notice names the figure, the numbers and one next step.
  4. Notices clear when usage falls below the threshold.
  5. Thresholds are constants.
  6. A notice is never shown to members without admin rights, who see only the blocked message at the limit.
  7. Notices are not repeated within 7 days.
  8. The settings page shows the notice history for 90 days.
- **Data:** `usage_notices(workspace_id, key, level, sent_at)`. New migration, number assigned at implementation.
- **API and events:** server side; emits `usage.threshold`.
- **UI:** notices.
- **Repo placement:** `packages/core/src/workspace/usage-thresholds.ts` (new).
- **Dependencies:** PGS-530.
- **Acceptance:**
  - [ ] Once per threshold.
  - [ ] Not repeated within 7 days.
  - [ ] Members see only blocks.
- **Test plan:** threshold test with a fake clock.
- **Sources:** `../research/gap9b-logseq-anki-wonderspace-limits.md` (behavior only); our figures.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Notices are translated.

### PGS-532 [ ] Behavior at a limit

- **Parent / sub-features:** parent PGS-530. Children .1 block, .2 grace, .3 read.
- **What it does:** What is blocked and what keeps working at a limit.
- **Rules and edge cases:**
  1. At the page limit new pages are refused; editing and reading continue.
  2. At the storage limit new uploads are refused; text editing continues.
  3. At the member limit invites are refused.
  4. A grace of 3 percent over the limit lets in-flight actions finish.
  5. A refusal names the limit and the next step.
  6. Offline created pages are queued and the person is told they may be refused on reconnect.
  7. Imports stop at the limit and report counts.
  8. Nothing is deleted automatically at a limit.
- **Data:** none.
- **API and events:** errors from create routes.
- **UI:** messages.
- **Repo placement:** `packages/core/src/workspace/limits.ts` (new).
- **Dependencies:** PGS-530.
- **Acceptance:**
  - [ ] Reading never stops.
  - [ ] Nothing is auto deleted.
  - [ ] Offline queue warns.
- **Test plan:** limit fixtures.
- **Sources:** `../research/gap9b-logseq-anki-wonderspace-limits.md` (behavior only); our figures.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated.

### PGS-533 [ ] Reclaim space actions

- **Parent / sub-features:** parent PGS-530. Children .1 find, .2 apply, .3 estimate.
- **What it does:** The panel offers safe ways to free space.
- **Rules and edge cases:**
  1. Actions are empty trash, delete unused files (KNW-423), prune old versions and delete old backups.
  2. Each action shows an estimate of space freed before running.
  3. Pruning versions keeps named versions and the last 10 versions of each page.
  4. Old backups are deleted only down to the keep count.
  5. Each action needs a typed confirm over 100 MB.
  6. The result shows space actually freed.
  7. Actions are logged.
  8. None runs automatically.
- **Data:** none new.
- **API and events:** `POST /api/workspaces/[id]/reclaim`.
- **UI:** action rows.
- **Repo placement:** `packages/core/src/workspace/reclaim.ts` (new).
- **Dependencies:** PGS-530, KNW-423.
- **Acceptance:**
  - [ ] Named versions are kept.
  - [ ] Estimate before run.
  - [ ] Nothing automatic.
- **Test plan:** reclaim tests.
- **Sources:** `../research/gap9b-logseq-anki-wonderspace-limits.md` (behavior only); our figures.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Typed confirm uses normalized text.

### PGS-534 [ ] Per space and per person usage

- **Parent / sub-features:** parent PGS-530. Children .1 space, .2 person, .3 privacy.
- **What it does:** Admins can see where usage comes from.
- **Rules and edge cases:**
  1. A table lists spaces by storage and page count, sorted by storage.
  2. A table lists members by storage of files they uploaded.
  3. Member usage is hidden unless the workspace setting shows it to admins.
  4. Counts never reveal page titles.
  5. Tables load 50 rows at a time.
  6. Export is CSV.
  7. Guests are grouped as one row.
  8. Figures are as of the shown time.
- **Data:** none new.
- **API and events:** `GET /api/workspaces/[id]/usage/breakdown`.
- **UI:** tables.
- **Repo placement:** `apps/web/src/components/settings/UsageBreakdown.tsx` (new).
- **Dependencies:** PGS-530.
- **Acceptance:**
  - [ ] No titles shown.
  - [ ] Person view is opt in.
  - [ ] CSV works.
- **Test plan:** breakdown tests.
- **Sources:** `../research/gap9b-logseq-anki-wonderspace-limits.md` (behavior only); our figures.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** CSV has a byte order mark.

### PGS-535 [ ] Limits as constants and tests

- **Parent / sub-features:** parent PGS-530. Children .1 file, .2 test, .3 docs.
- **What it does:** Every numeric limit in the pages lanes lives in one file.
- **Rules and edge cases:**
  1. Limits for tabs, favorites, recents, pins, bookmarks, templates and tree depth are named constants in one module.
  2. Each constant has a comment pointing to its entry id.
  3. A test fails if a limit named in a spec entry has no constant.
  4. Constants are exposed to the usage panel for display.
  5. A change to a constant needs an update to its entry in the same commit.
  6. Limits are labeled proposals until a decision record accepts them.
  7. The file is read only at start.
  8. A list of all limits can be printed from a script.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/limits/index.ts` (new).
- **Dependencies:** PGS-530.
- **Acceptance:**
  - [ ] One module.
  - [ ] Test covers entry ids.
  - [ ] Printable list.
- **Test plan:** coverage test.
- **Sources:** `../research/gap9b-logseq-anki-wonderspace-limits.md` (behavior only); our figures.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.
