# 12.72 History low storage

**Status:** reachable - `apps/web/public/sw.js` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against apps/web/public/sw.js and packages/db/src/sync.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Changes are never dropped silently.

### HIS-780 Low storage warning

- **Parent / sub-features:** parent HIS-001, children HIS-780.1 to HIS-780.2
- **What it does:** Warns a member before history fills the device.
- **Rules and edge cases:**
  1. The app warns at 80 percent of the storage quota the browser reports.
  2. A second warning shows at 95 percent.
  3. Warnings show at most once per day (proposal).
  4. The warning shows the biggest history items.
  5. The member can open cleanup from the warning.
  6. A test asserts the once per day limit.
- **Data:** none.
- **API and events:** none.
- **UI:** a warning banner.
- **Repo placement:** `packages/core/src/history/storage-warning.ts` (new)
- **Dependencies:** HIS-001
- **Acceptance:**
  - [ ] Thresholds hold.
  - [ ] Rate holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No storage warning exists; apps/web/public/sw.js caches assets only.
- **Arabic and RTL:** Sizes use locale digits.

### HIS-781 History cleanup choices

- **Parent / sub-features:** parent HIS-780, children HIS-781.1 to HIS-781.2
- **What it does:** Lets a member free space safely.
- **Rules and edge cases:**
  1. Cleanup lists old versions, caches and unsent exports.
  2. Named versions are never offered for cleanup.
  3. Items in the outbox are never offered.
  4. A preview shows space freed.
  5. Cleanup is one confirm and cannot be undone for local copies.
  6. A test asserts that named versions are excluded.
- **Data:** none.
- **API and events:** none.
- **UI:** a cleanup list.
- **Repo placement:** `packages/core/src/history/cleanup.ts` (new)
- **Dependencies:** HIS-780
- **Acceptance:**
  - [ ] Exclusions hold.
  - [ ] Preview right.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No cleanup exists.
- **Arabic and RTL:** Sizes use locale digits.

### HIS-782 Write failure on full storage

- **Parent / sub-features:** parent HIS-780, children HIS-782.1 to HIS-782.2
- **What it does:** Handles a refused write.
- **Rules and edge cases:**
  1. A refused write keeps the change in memory and retries after cleanup.
  2. The member is told the change is not saved.
  3. The app never drops the change silently.
  4. A held change is limited to 20 MB in memory (proposal).
  5. Over the limit new edits are blocked with a message.
  6. A test asserts that changes are never dropped silently.
- **Data:** none.
- **API and events:** none.
- **UI:** a not saved banner.
- **Repo placement:** `packages/core/src/history/write-failure.ts` (new)
- **Dependencies:** HIS-780
- **Acceptance:**
  - [ ] Notice shown.
  - [ ] No silent drop.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No write failure rule exists.
- **Arabic and RTL:** Banner text is translated.

### HIS-783 Quota check cadence

- **Parent / sub-features:** parent HIS-780, children HIS-783.1 to HIS-783.2
- **What it does:** Keeps the check cheap.
- **Rules and edge cases:**
  1. The check runs at start and every 10 minutes (proposal).
  2. It runs after any cleanup.
  3. It does not run while the tab is hidden.
  4. The result is cached for 1 minute.
  5. A browser without the quota API shows no warning and logs a note.
  6. A test asserts the hidden tab rule.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/history/quota-check.ts` (new)
- **Dependencies:** HIS-780
- **Acceptance:**
  - [ ] Cadence holds.
  - [ ] Fallback works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No quota check exists.
- **Arabic and RTL:** None.

### HIS-784 Persistent storage request

- **Parent / sub-features:** parent HIS-780, children HIS-784.1 to HIS-784.2
- **What it does:** Asks the browser to protect history.
- **Rules and edge cases:**
  1. The app asks for persistent storage after the first named version.
  2. The ask shows a short reason first.
  3. A refusal is remembered for 30 days (proposal).
  4. The state is shown in settings.
  5. Without persistence a note explains that the browser may clear data.
  6. A test asserts the 30 day memory.
- **Data:** ask state; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** none.
- **UI:** a settings row.
- **Repo placement:** `packages/core/src/history/persist.ts` (new)
- **Dependencies:** HIS-780, HIS-740
- **Acceptance:**
  - [ ] Ask shown once.
  - [ ] State visible.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No persist request exists.
- **Arabic and RTL:** Text is translated.

### HIS-785 Storage and mixed devices

- **Parent / sub-features:** parent HIS-780, children HIS-785.1 to HIS-785.2
- **What it does:** Handles a small device in a family of devices.
- **Rules and edge cases:**
  1. A device can choose to keep only recent history locally.
  2. Older history stays on the server.
  3. The device shows a fetch action for older items.
  4. The choice is per device.
  5. Named versions always stay local metadata.
  6. A test asserts that the choice is per device.
- **Data:** device setting; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** none.
- **UI:** a keep recent toggle.
- **Repo placement:** `packages/core/src/history/local-window.ts` (new)
- **Dependencies:** HIS-780
- **Acceptance:**
  - [ ] Per device.
  - [ ] Fetch works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No local window exists.
- **Arabic and RTL:** Toggle label is translated.
