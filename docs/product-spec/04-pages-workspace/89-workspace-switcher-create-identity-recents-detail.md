# 04.89 State and error detail for the workspace switcher, workspace creation, workspace identity and recent workspaces

**Status:** reachable - `packages/core/src/workspaces/identity.ts` exists and the import graph reaches it; `packages/core/tests/workspace-identity.test.ts` imports it; not driven in a browser.

Per state and per error detail that deepens PGS-220, PGS-221, PGS-222 and PGS-223. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/appflowy-inventory-11-settings.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-220 to 223 give the main rules; unsaved switch, atomic create, rename failure and hide states are not written out.

### PGS-1030 [ ] Switch flow states

- **Parent / sub-features:** deepens PGS-220. Children .1 rules, .2 states, .3 errors.
- **What it does:** A switch never reloads the app and an in flight save completes or is held first, per PGS-220 rule 2.
- **Rules and edge cases:**
  1. A switch never reloads the app and an in flight save completes or is held first, per PGS-220 rule 2.
  2. A switch with unsaved changes asks once naming the page with save and switch, discard and switch or cancel, per rule 3.
  3. The target opens on the same page when the id exists there and otherwise on the home and the menu states the rule, per rule 4.
  4. A save that fails during a switch keeps the user in the current workspace with the error.
  5. Cancel keeps focus in the editor.
  6. The switch shows a working state after 300 ms as a proposal.
  7. A switch during a sync conflict warns once.
  8. The previous workspace state is kept in memory for the session.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/workspace-switch.ts` (new).
- **Dependencies:** PGS-220
- **Acceptance:**
  - [ ] No reload.
  - [ ] Unsaved asks once.
  - [ ] Failed save stays.
- **Test plan:** switch tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1031 [ ] List, access and keyboard

- **Parent / sub-features:** deepens PGS-220. Children .1 rules, .2 states, .3 errors.
- **What it does:** The switcher shows name, icon and sync state and marks the current with aria-current, per PGS-220 rule 1.
- **Rules and edge cases:**
  1. The switcher shows name, icon and sync state and marks the current with aria-current, per PGS-220 rule 1.
  2. A lost workspace leaves the list on next load and a switch attempt shows a removed state with the reason, per rule 5.
  3. More than 10 workspaces adds a search field matching names in their own script, per rule 6.
  4. Enter opens, arrows move, Enter switches and Escape closes with focus returned, per rule 7.
  5. The last used workspace opens on launch and a deleted one is skipped, per rule 8.
  6. An empty search shows no match.
  7. Search ignores Arabic diacritics.
  8. A removed row is not selectable.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/workspace/switcher-list.ts` (new).
- **Dependencies:** PGS-220
- **Acceptance:**
  - [ ] Search above 10.
  - [ ] Removed state with reason.
  - [ ] Deleted skipped on launch.
- **Test plan:** switcher list tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1032 [ ] Create form validation

- **Parent / sub-features:** deepens PGS-221. Children .1 rules, .2 states, .3 errors.
- **What it does:** The create form asks for a name only and icon and starting content are optional with visible defaults, per PGS-221 rule 1.
- **Rules and edge cases:**
  1. The create form asks for a name only and icon and starting content are optional with visible defaults, per PGS-221 rule 1.
  2. A name is required, trimmed and capped at 80 characters and a duplicate is allowed with a hint, per rule 2.
  3. A person at the workspace count limit sees count and limit in the form before submitting, per rule 5.
  4. An empty name keeps the form open with the reason.
  5. The hint for a duplicate shows the count.
  6. The counter shows characters left.
  7. Pasted names with line breaks join with spaces.
  8. The limit message links to the limit setting.
- **Data:** none new.
- **API and events:** workspace endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/workspaces/create-form.ts` (new).
- **Dependencies:** PGS-221
- **Acceptance:**
  - [ ] Name only required.
  - [ ] Limit shown before submit.
  - [ ] Duplicate allowed.
- **Test plan:** form tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1033 [ ] Atomic create, start and offline

- **Parent / sub-features:** deepens PGS-221. Children .1 rules, .2 states, .3 errors.
- **What it does:** Starting points are empty, starter set or import and the choice is recorded for onboarding, per PGS-221 rule 3.
- **Rules and edge cases:**
  1. Starting points are empty, starter set or import and the choice is recorded for onboarding, per PGS-221 rule 3.
  2. Creation is atomic so the workspace, default folder and first page exist or nothing does and the form stays with the name, per rule 4.
  3. The new workspace opens on its home with no reload, per rule 6.
  4. Creation offline is refused with the reason, per rule 7.
  5. A failure after the workspace row but before the first page rolls back.
  6. An import start continues into the import flow after creation.
  7. A retry never makes two workspaces.
  8. The refusal offline has no retry until online.
- **Data:** none new.
- **API and events:** workspace endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/workspaces/create.ts` (new).
- **Dependencies:** PGS-221
- **Acceptance:**
  - [ ] Atomic.
  - [ ] Offline refused.
  - [ ] No duplicate on retry.
- **Test plan:** create tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1034 [ ] Rename permission and effects

- **Parent / sub-features:** deepens PGS-222. Children .1 rules, .2 states, .3 errors.
- **What it does:** Rename is for an owner or admin and a member sees the row read only with the reason, per PGS-222 rule 1.
- **Rules and edge cases:**
  1. Rename is for an owner or admin and a member sees the row read only with the reason, per PGS-222 rule 1.
  2. A rename updates switcher, document title and share preview and renames no page or folder, per rule 2.
  3. A rename to an empty string is refused and the row returns to the stored name, per rule 7.
  4. A name over 80 characters is refused with the cap.
  5. A rename by two admins keeps the later one.
  6. A rename event names the actor.
  7. A rename while offline is queued with a pending marker.
  8. The document title updates without reload.
- **Data:** none new.
- **API and events:** workspace endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/workspaces/rename.ts` (new).
- **Dependencies:** PGS-222
- **Acceptance:**
  - [ ] Member read only with reason.
  - [ ] No page rename.
  - [ ] Empty refused.
- **Test plan:** rename tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1035 [ ] Icon, accent and save states

- **Parent / sub-features:** deepens PGS-222. Children .1 rules, .2 states, .3 errors.
- **What it does:** The icon uses the page icon picker and the same kind and value fields, per PGS-222 rule 3.
- **Rules and edge cases:**
  1. The icon uses the page icon picker and the same kind and value fields, per PGS-222 rule 3.
  2. The accent drives the workspace mark and active row and never overrides a page accent, per rule 4.
  3. A change saves on explicit confirm with saving, saved and failed states and failed keeps the typed name, per rule 5.
  4. A workspace with no icon shows its first letter in the accent color, per rule 6.
  5. An unknown accent token falls back to no accent.
  6. The saved state is announced politely.
  7. An icon change is one undo step within the row.
  8. The failed state has a retry.
- **Data:** none new.
- **API and events:** workspace endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/workspaces/identity.ts` (new).
- **Dependencies:** PGS-222
- **Acceptance:**
  - [ ] Accent never overrides page.
  - [ ] Failed keeps name.
  - [ ] Default letter.
- **Test plan:** identity tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1036 [ ] Recent order and pins

- **Parent / sub-features:** deepens PGS-223. Children .1 rules, .2 states, .3 errors.
- **What it does:** Recent order is by last opened per device and the current is always first, per PGS-223 rule 1.
- **Rules and edge cases:**
  1. Recent order is by last opened per device and the current is always first, per PGS-223 rule 1.
  2. Pinning is capped at three and a fourth attempt states the cap and offers to unpin one, per rule 2.
  3. Recent order does not sync and the menu footer says so, per rule 5.
  4. A pinned workspace that fails to sync still shows with its failure state, per rule 7.
  5. Unpinning one to pin another is one action.
  6. Pin order is the order pinned.
  7. A pin on a device does not appear on another.
  8. The cap message names the pinned workspaces.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/workspace-recents.ts` (new).
- **Dependencies:** PGS-223
- **Acceptance:**
  - [ ] Cap three.
  - [ ] Current first.
  - [ ] Failure state shown.
- **Test plan:** recent tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1037 [ ] Hide and removal

- **Parent / sub-features:** deepens PGS-223. Children .1 rules, .2 states, .3 errors.
- **What it does:** A hidden workspace leaves the list and stays reachable from settings, per PGS-223 rule 3.
- **Rules and edge cases:**
  1. A hidden workspace leaves the list and stays reachable from settings, per PGS-223 rule 3.
  2. Hiding the current workspace is refused, per rule 4.
  3. A removed membership leaves recent and pinned lists on next load, per rule 6.
  4. Unhiding returns it to its recent position.
  5. A hidden workspace still counts toward the workspace count.
  6. The settings page lists hidden workspaces with an unhide action.
  7. A refusal names why the current cannot be hidden.
  8. Hidden state is per device.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/workspace-hide.ts` (new).
- **Dependencies:** PGS-223
- **Acceptance:**
  - [ ] Current not hideable.
  - [ ] Reachable from settings.
  - [ ] No stale entry.
- **Test plan:** hide tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
