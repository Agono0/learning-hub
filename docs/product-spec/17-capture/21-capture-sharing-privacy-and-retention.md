# 17.21 Capture sharing, privacy and retention

**Status:** reachable - `packages/core/src/capture/permissions.ts` exists and the import graph reaches it; `packages/core/tests/permissions.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover sharing, local only items, secrets guard, sync conflicts, retention and deletion. Core capture is 17.1 to 17.16.

### CLN-001 Sharing a capture

- **Parent / sub-features:** CLN-000 sharing and privacy. Children CLN-002 to CLN-008.
- **What it does:** A capture can be shared as a read only link to named people, never public by default.
- **Rules and edge cases:**
  1. Sharing needs a named person or a link with an expiry.
  2. Link expiry defaults to 7 days (proposal).
  3. Attachments are shared only if ticked.
  4. The owner sees who opened it.
  5. Revoke is immediate.
  6. Shared captures never show other private items.
- **Data:** `capture_shares`, migration `068` (placeholder).
- **API and events:** `POST /api/capture/:id/share`.
- **UI:** a share sheet.
- **Repo placement:** `packages/core/src/capture/share.ts` (new), tests `packages/core/tests/share.test.ts` (new)
- **Dependencies:** PRM-001
- **Acceptance:**
  - [ ] Named or expiring links.
  - [ ] Revoke is immediate.
  - [ ] Attachments opt in.
  - [ ] Opens are visible.
- **Test plan:** handler test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** the share sheet follows interface direction.

### CLN-002 Private by default and local only items

- **Parent / sub-features:** CLN-001.
- **What it does:** A capture can be marked local only so it never syncs or shares.
- **Rules and edge cases:**
  1. Local only items stay on one device.
  2. They are excluded from sync, share and export by default.
  3. A lost device means the item is lost; the UI says this.
  4. Converting to synced is explicit.
  5. The mark is shown by text and an icon.
  6. Backups follow the user's device rules.
- **Data:** flag.
- **API and events:** none.
- **UI:** a local only toggle.
- **Repo placement:** `packages/core/src/capture/local-only.ts` (new), tests `packages/core/tests/local-only.test.ts` (new)
- **Dependencies:** CLN-001
- **Acceptance:**
  - [ ] Local items never sync.
  - [ ] Loss warning shown.
  - [ ] Explicit convert.
  - [ ] Marked in text.
- **Test plan:** sync test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLN-003 Sensitive content guard

- **Parent / sub-features:** CLN-001.
- **What it does:** Captures that look like secrets get a warning before sync or share.
- **Rules and edge cases:**
  1. Patterns: long key like strings and card like numbers (proposal).
  2. The warning offers local only.
  3. Nothing is blocked.
  4. Detection is local with no service.
  5. The user can turn it off.
  6. False positives can be dismissed per item.
- **Data:** flag.
- **API and events:** none.
- **UI:** a warning chip.
- **Repo placement:** `packages/core/src/capture/sensitive.ts` (new), tests `packages/core/tests/sensitive.test.ts` (new)
- **Dependencies:** CLN-002
- **Acceptance:**
  - [ ] Warning appears.
  - [ ] Detection is local.
  - [ ] Can be turned off.
  - [ ] Dismiss per item.
- **Test plan:** unit with samples.
- **Sources:** our design; patterns are proposals and may miss secrets.
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLN-004 Capture sync and conflict rules

- **Parent / sub-features:** CLN-001.
- **What it does:** Captures sync with the same conflict rules as notes, with both versions kept when text differs.
- **Rules and edge cases:**
  1. Text conflicts keep both and mark conflict.
  2. Tag changes merge as sets.
  3. Deletes win over edits only after a prompt.
  4. Offline edits show pending.
  5. Conflicts are listed in one place.
  6. Resolution is one action.
- **Data:** conflict rows.
- **API and events:** event `capture.conflict`.
- **UI:** a conflict list.
- **Repo placement:** `packages/core/src/capture/sync.ts` (new), tests `packages/core/tests/sync.test.ts` (new)
- **Dependencies:** HND-004
- **Acceptance:**
  - [ ] Both versions kept.
  - [ ] Tags merge.
  - [ ] Delete asks.
  - [ ] Conflicts listed.
- **Test plan:** two device test.
- **Sources:** `packages/db/src/sync.ts` (verified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLN-005 Retention and auto cleanup

- **Parent / sub-features:** CLN-001.
- **What it does:** Optional rules remove old inbox items after a chosen time, with a trash step.
- **Rules and edge cases:**
  1. Off by default.
  2. Choices: 30, 90, 365 days.
  3. Pinned and filed items are exempt.
  4. A notice precedes the first cleanup.
  5. Items go to trash first.
  6. The rule is shown in settings.
- **Data:** prefs.
- **API and events:** event `capture.auto_cleanup`.
- **UI:** a retention setting.
- **Repo placement:** `packages/core/src/capture/retention.ts` (new), tests `packages/core/tests/retention.test.ts` (new)
- **Dependencies:** CHR-004
- **Acceptance:**
  - [ ] Off by default.
  - [ ] Exempt pinned.
  - [ ] Notice first.
  - [ ] Trash step.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLN-006 Account deletion and capture data

- **Parent / sub-features:** CLN-001.
- **What it does:** Deleting the account removes captures, files and shares, and says what remains in backups and for how long.
- **Rules and edge cases:**
  1. Deletion is confirmed twice.
  2. A data export is offered first.
  3. Shares end at once.
  4. Backup retention is stated (value open, unverified).
  5. A receipt lists what was removed.
  6. Deletion covers audio and images.
- **Data:** jobs.
- **API and events:** event `account.deleted`.
- **UI:** a delete flow.
- **Repo placement:** `packages/core/src/capture/delete-account.ts` (new), tests `packages/core/tests/delete-account.test.ts` (new)
- **Dependencies:** CLN-001
- **Acceptance:**
  - [ ] Export offered first.
  - [ ] Shares end at once.
  - [ ] Receipt lists removals.
  - [ ] Backup time stated.
- **Test plan:** manual.
- **Sources:** legal wording not reviewed (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLN-007 Permissions for capture sources

- **Parent / sub-features:** CLN-001.
- **What it does:** Each capture source asks for its OS permission at first use with a reason, and works without it where possible.
- **Rules and edge cases:**
  1. Camera, microphone, photos and clipboard ask in context.
  2. A denied permission leaves a how to enable link.
  3. The app works with other routes when denied.
  4. No permission is asked at launch.
  5. A permission page lists states.
  6. Reason text is translated.
- **Data:** none.
- **API and events:** none.
- **UI:** a permissions page.
- **Repo placement:** `packages/core/src/capture/permissions.ts` (new), tests `packages/core/tests/permissions.test.ts` (new)
- **Dependencies:** DPL-001, PRF-001
- **Acceptance:**
  - [ ] In context prompts.
  - [ ] Denied state helps.
  - [ ] No launch prompt.
  - [ ] State page exists.
- **Test plan:** manual.
- **Sources:** `packages/core/src/permissions/index.ts` (verified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLN-008 Capture privacy tests

- **Parent / sub-features:** CLN-001.
- **What it does:** Tests check that private captures never appear in shares, exports or logs of other users.
- **Rules and edge cases:**
  1. A fixture with two users runs on every build.
  2. Tests assert no leakage in API lists.
  3. Logs are searched for captured text.
  4. Failures block merge.
  5. Fixtures use fake data only.
  6. Test names list the checked routes.
- **Data:** tests.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/capture/privacy-tests.ts` (new), tests `packages/core/tests/privacy-tests.test.ts` (new)
- **Dependencies:** CLN-001
- **Acceptance:**
  - [ ] Two user fixture exists.
  - [ ] Logs checked.
  - [ ] Failures block merge.
  - [ ] Routes listed.
- **Test plan:** CI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
