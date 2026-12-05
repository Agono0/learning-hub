# 16.28 App lock and privacy controls

**Status:** reachable - `packages/core/src/privacy/lock.ts` exists and the import graph reaches it; `packages/core/tests/privacy-lock.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover app lock, privacy screen, locked items, security statement, sessions, clipboard and permissions. Core settings are 16.4.

### LKS-001 App lock with device authentication

- **Parent / sub-features:** LKS-000 privacy lock. Children LKS-002 to LKS-008.
- **What it does:** An optional lock asks for device authentication after the app is in the background for a chosen time.
- **Rules and edge cases:**
  1. Off by default.
  2. Delays: immediately, 1 minute, 5 minutes, 15 minutes (proposal).
  3. Uses the platform authentication prompt, never our own stored PIN.
  4. Failure falls back to the platform passcode flow.
  5. Lock hides content in the app switcher.
  6. Audio playback and reminders continue while locked.
- **Data:** `prefs.app_lock`.
- **API and events:** none.
- **UI:** a lock setting.
- **Repo placement:** `packages/core/src/privacy/lock.ts` (new), tests `packages/core/tests/lock.test.ts` (new)
- **Dependencies:** PRF-001
- **Acceptance:**
  - [ ] Off by default.
  - [ ] Platform prompt used.
  - [ ] Switcher hides content.
  - [ ] Audio continues.
- **Test plan:** manual on devices (unverified until run).
- **Sources:** platform authentication APIs (unverified, not fetched).
- **Baseline:** `[~]` the lock's decisions are now owned by `packages/core/src/privacy/lock.ts` (verified by running, 9 cases in `packages/core/tests/privacy-lock.test.ts`): `DEFAULT_LOCK_DELAY` is `off`; `LOCK_DELAYS` is off, immediately, one, five and fifteen minutes and never; `lockState` shows the lock once the app has been in the background past the delay and hides the content in the switcher; `authRoute` is always the platform prompt with the platform passcode as the fallback, never a PIN of our own; `continuesWhileLocked` keeps audio, reminders and a study timer running; and the choice is stored per device (`LOCK_SETTING_SCOPE`). The spec named `privacy/lock.ts` here and `time/lock.ts` in TMP-004 with the same test file name for both; one owner is built at this path and both baselines point at it. Still open: no setting screen calls it, and the platform prompt itself is unverified on devices.
- **Arabic and RTL:** no direction-specific behavior.

### LKS-002 Privacy screen and screenshots

- **Parent / sub-features:** LKS-001.
- **What it does:** Sensitive screens hide content in previews and can warn on screen recording where the platform allows.
- **Rules and edge cases:**
  1. Switcher preview shows a blank card when lock is on.
  2. Screenshot blocking is not used for study content.
  3. A notice appears only for exam mode where the platform reports recording.
  4. Notices state what is detected, not who.
  5. Settings explain the limits.
  6. No screen content is uploaded.
- **Data:** none.
- **API and events:** none.
- **UI:** a privacy section.
- **Repo placement:** `packages/core/src/privacy/screen.ts` (new), tests `packages/core/tests/screen.test.ts` (new)
- **Dependencies:** LKS-001
- **Acceptance:**
  - [ ] Blank preview with lock.
  - [ ] No blocking of study content.
  - [ ] Limits explained.
  - [ ] No upload.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LKS-003 Locked folders

- **Parent / sub-features:** LKS-001.
- **What it does:** A folder or notebook can require authentication each time it opens.
- **Rules and edge cases:**
  1. Lock is per item, set by the owner.
  2. Locked items are excluded from search results until opened.
  3. Locked items show a lock icon and the word locked.
  4. Sync stores the lock flag, not the key.
  5. Forgot access falls back to the platform flow.
  6. Shared items cannot be locked by others.
- **Data:** `locked` flag.
- **API and events:** event `privacy.locked_open`.
- **UI:** a lock toggle.
- **Repo placement:** `packages/core/src/privacy/locked-items.ts` (new), tests `packages/core/tests/locked-items.test.ts` (new)
- **Dependencies:** LKS-001, QRY-001
- **Acceptance:**
  - [ ] Per item lock.
  - [ ] Excluded from search.
  - [ ] Not color alone.
  - [ ] No key synced.
- **Test plan:** unit.
- **Sources:** our design; stronger encryption is out of scope here (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LKS-004 Data encryption statement

- **Parent / sub-features:** LKS-001.
- **What it does:** A page states plainly what is encrypted in transit and at rest and what is not.
- **Rules and edge cases:**
  1. Statements come from real configuration checked in the repo.
  2. Unknown items say unknown.
  3. No claim of end to end encryption unless built.
  4. The page is dated.
  5. It links to deletion and export.
  6. It is in both languages.
- **Data:** static.
- **API and events:** none.
- **UI:** a security page.
- **Repo placement:** `packages/core/src/privacy/statement.ts` (new), tests `packages/core/tests/statement.test.ts` (new)
- **Dependencies:** CLN-006
- **Acceptance:**
  - [ ] Only verified claims.
  - [ ] Unknown is stated.
  - [ ] Dated.
  - [ ] Both languages.
- **Test plan:** content review.
- **Sources:** claims to be verified against infra config before release (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LKS-005 Session and device list

- **Parent / sub-features:** LKS-001.
- **What it does:** A list shows signed in devices with last use and a sign out button for each.
- **Rules and edge cases:**
  1. Shows device name, platform and last active date.
  2. Current device is marked.
  3. Sign out of another device takes effect within a minute.
  4. Sign out of all is available.
  5. No location is stored beyond country level.
  6. Notifications for new devices follow settings.
- **Data:** `sessions`.
- **API and events:** `DELETE /api/sessions/:id`.
- **UI:** a device list.
- **Repo placement:** `packages/core/src/privacy/sessions.ts` (new), tests `packages/core/tests/sessions.test.ts` (new)
- **Dependencies:** ONM-007
- **Acceptance:**
  - [ ] List shows devices.
  - [ ] Remote sign out works.
  - [ ] Current marked.
  - [ ] Country level only.
- **Test plan:** handler test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LKS-006 Clipboard and paste privacy

- **Parent / sub-features:** LKS-001.
- **What it does:** The app reads the clipboard only on user action and never in the background.
- **Rules and edge cases:**
  1. Paste is explicit.
  2. Capture suggestions from the clipboard need a tap.
  3. The platform paste notice is not suppressed.
  4. Copy actions say what was copied.
  5. Sensitive copies expire from the app clipboard history in 60 seconds (proposal).
  6. A setting turns off clipboard suggestions.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a suggestion chip.
- **Repo placement:** `packages/core/src/privacy/clipboard.ts` (new), tests `packages/core/tests/clipboard.test.ts` (new)
- **Dependencies:** CLP-001
- **Acceptance:**
  - [ ] Explicit read only.
  - [ ] No background read.
  - [ ] Setting exists.
  - [ ] Copy states content.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LKS-007 Permissions review page

- **Parent / sub-features:** LKS-001.
- **What it does:** A page lists permissions the app uses with state and a link to system settings.
- **Rules and edge cases:**
  1. States: allowed, denied, not asked.
  2. Each item states why it is used.
  3. Links open the OS page.
  4. The list is generated from capabilities.
  5. Unused permissions are not requested.
  6. The page is accessible.
- **Data:** none.
- **API and events:** none.
- **UI:** a permissions list.
- **Repo placement:** `packages/core/src/privacy/permissions.ts` (new), tests `packages/core/tests/permissions.test.ts` (new)
- **Dependencies:** CLN-007
- **Acceptance:**
  - [ ] States shown.
  - [ ] Reasons shown.
  - [ ] Generated list.
  - [ ] Accessible.
- **Test plan:** manual.
- **Sources:** `apps/native/src-tauri/capabilities/default.json` (verified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LKS-008 Privacy review checklist

- **Parent / sub-features:** LKS-001.
- **What it does:** Each release runs a ten item privacy checklist with recorded results.
- **Rules and edge cases:**
  1. Items: logs, analytics absence, permissions, locks, sharing, deletion.
  2. Results stored with the release.
  3. Failures block the label.
  4. Only run checks are recorded.
  5. Owner is a role.
  6. Checklist is in `docs/privacy/`.
- **Data:** files.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/privacy/checklist.ts` (new), tests `packages/core/tests/checklist.test.ts` (new)
- **Dependencies:** AXR-008
- **Acceptance:**
  - [ ] Ten items.
  - [ ] Stored.
  - [ ] Failures block.
  - [ ] Honest.
- **Test plan:** dry run.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
