# 04.13 Workspace switcher and first run

**Status:** reachable - `apps/web/app/api/import/route.ts` exists and the import graph reaches it; `apps/web/tests/settings-page-anchors.test.ts` imports it; not driven in a browser.

Moving between workspaces and starting in one for the first time. PGS-007 owns the workspace entity, PGS-120 the settings surface, PGS-130 the danger actions and PGS-034 the settings store. This file specifies the switcher, the first run flow, the empty states and the starter content. Roles and access control belong to the permissions lane and are only referenced here.

Research: `../research/notion-inventory-04-sharing.md` (workspace switcher and membership surfaces), `../research/craft-inventory-01-documents-sharing-dailynotes.md` (document home and first run), `../research/appflowy-inventory-11-settings.md` (workspace settings and switcher), `../research/obsidian-inventory-15-importer.md` (import as a first run step). Behavior sources only; no vendor member or workspace limit is adopted.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- There is no workspace entity in `packages/db/src/schema.ts`. `notes` (line 40) has no workspace column, and `apps/web/app/settings/page.tsx` holds app settings only.
- `apps/web/src/components/AppShell.tsx` renders one navigation set from `nav.ts`; there is no switcher and no per workspace state.
- There is no first run flow, no onboarding surface and no starter content. The app opens on its default route.

### PGS-220 [ ] Workspace switcher surface

- **Parent / sub-features:** parent PGS-007. Children PGS-220.1 switcher list, PGS-220.2 current workspace, PGS-220.3 switch behavior.
- **What it does:** A switcher at the top of the sidebar lists the workspaces a person belongs to, shows which one is current, and switches with one action. The switch keeps the current page when that page exists in the target workspace and otherwise opens that workspace's home.
- **Rules and edge cases:**
  1. The switcher shows the workspace name, its icon and its sync state, and the current one is marked with `aria-current`.
  2. A switch never reloads the whole app; the shell, the sidebar and the page area update in place, and an in flight editor save is completed or held before the switch.
  3. A switch with unsaved editor changes asks once, naming the page, and offers save and switch, discard and switch, or cancel.
  4. The target workspace opens on the same page when the page id exists there (a shared page), otherwise on the workspace home, and the rule is stated in the switcher menu.
  5. A workspace the person can no longer access disappears from the list on the next load, and a switch attempt to it shows a removed state with the reason.
  6. The switcher lists at most 10 workspaces before a search field appears, and the search matches workspace names in their own script.
  7. Switching is keyboard operable: the switcher opens with Enter, arrows move, Enter switches and Escape closes with focus returned.
  8. The last used workspace is remembered per device and is the one that opens on launch, and a workspace that was deleted is skipped.
- **Data:** `workspaces(id, name, icon_kind, icon_value, accent_token, created_at)`; `workspace_members(workspace_id, user_id, role)` owned by the permissions lane. New migration, number assigned at implementation.
- **API and events:** `GET /api/workspaces`, `POST /api/workspaces/[id]/switch`; emits `workspace.switched` with the from and to ids.
- **UI:** a switcher button at the top of the sidebar, a list with icon, name and sync state, a search field over 10 workspaces, and an unsaved changes prompt.
- **Repo placement:** `packages/core/src/workspaces/switcher.ts` (new), `packages/db/src/repos/workspaces.ts` (new), handler `apps/web/src/server/handlers/workspaces/route.ts` (new), component `apps/web/src/components/WorkspaceSwitcher.tsx` (new), tests `packages/core/tests/workspace-switcher.test.ts` (new).
- **Dependencies:** PGS-007, PGS-034, PGS-162.
- **Acceptance:**
  - [ ] The current workspace is marked and the others are one action away.
  - [ ] A switch with unsaved changes asks once and names the page.
  - [ ] A switch to a workspace where the page does not exist opens its home.
  - [ ] A removed workspace shows a removed state with the reason.
- **Test plan:** switch test with two workspaces and a shared page; unsaved changes test; removed workspace test; keyboard test.
- **Sources:** `../research/notion-inventory-04-sharing.md` and `../research/appflowy-inventory-11-settings.md` (switcher surfaces, behavior only); our unsaved changes rule.
- **Baseline:** [ ] no workspace entity and no switcher exist.
- **Arabic and RTL:** The switcher sits at the inline start, so it is on the right in RTL. Workspace names render in their own direction inside the list, and the sync state uses a word plus an icon.

### PGS-221 [ ] Create a workspace from the switcher

- **Parent / sub-features:** parent PGS-220. Children PGS-221.1 create flow, PGS-221.2 first workspace defaults, PGS-221.3 naming rules.
- **What it does:** The switcher offers "New workspace", which asks for a name, an icon and a starting point, then creates the workspace and opens it. The new workspace gets the same defaults a first workspace gets, so the two paths do not diverge.
- **Rules and edge cases:**
  1. The create form asks for a name only, and the icon and the starting content are optional with visible defaults.
  2. A name is required, trimmed, capped at 80 characters, and a duplicate name in the person's own list is allowed with a hint, because two workspaces may legitimately share a name.
  3. The starting point offers empty, a small starter set, or an import, and the chosen option is recorded so the onboarding checklist can adapt.
  4. Creation is atomic: either the workspace, its default folder and its first page exist, or nothing does, and a failure leaves the form open with the typed name.
  5. A person limited by a workspace count limit sees the count and the limit in the create form before submitting, not after a failure.
  6. The new workspace opens on its home page and the switcher shows it as current, with no reload.
  7. Creating a workspace while offline is refused with a clear reason, because a workspace needs a server identity before it can sync.
- **Data:** reuse `workspaces`; add `workspaces.start_mode` with values `empty`, `starter`, `import`. New migration, number assigned at implementation.
- **API and events:** `POST /api/workspaces` with `{name, icon, startMode}`; emits `workspace.created`.
- **UI:** a create dialog with a name field, an icon picker, a start mode radio group, a limit line and an offline reason.
- **Repo placement:** `packages/core/src/workspaces/create.ts` (new), handler `apps/web/src/server/handlers/workspaces/create/route.ts` (new), component `apps/web/src/components/WorkspaceCreateDialog.tsx` (new), tests `packages/core/tests/workspace-create.test.ts` (new).
- **Dependencies:** PGS-220, PGS-121, PGS-225.
- **Acceptance:**
  - [ ] A duplicate name is allowed with a hint.
  - [ ] Creation is atomic and a failure keeps the typed name.
  - [ ] The workspace limit is shown before submitting.
  - [ ] Creation offline is refused with a reason.
- **Test plan:** atomicity test with a stubbed folder failure; duplicate name test; limit test at the boundary; offline test.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (workspace creation surface only); our atomicity rule.
- **Arabic and RTL:** The name field isolates its own direction, the 80 character cap counts grapheme clusters, and the dialog follows the interface direction.

### PGS-222 [ ] Workspace name, icon and accent from the switcher

- **Parent / sub-features:** parent PGS-220. Children PGS-222.1 rename, PGS-222.2 icon, PGS-222.3 accent and its reach.
- **What it does:** The workspace name, icon and accent can be changed from the switcher without opening settings, and the change appears everywhere the workspace is named: the switcher, the page title bar, share previews and exports.
- **Rules and edge cases:**
  1. Rename is available to an owner or admin only, and a member sees the row read only with the reason.
  2. A rename updates the switcher, the document title and the share preview, and it does not rename any page or folder.
  3. The workspace icon uses the same picker as a page icon (PGS-182) and is stored with the same kind and value fields.
  4. The accent token drives the workspace mark in share previews and the active row in the switcher, and it never overrides a page accent.
  5. A change saves on explicit confirm in the row, and the row shows a saving and a saved state, with a failed state that keeps the typed name.
  6. A workspace with no icon shows its first letter in the accent color, the same default a page uses.
  7. A rename to an empty string is refused, and the row returns to the stored name with a message.
- **Data:** reuse `workspaces`; no new table.
- **API and events:** `PATCH /api/workspaces/[id]` with `{name, icon, accent}`; emits `workspace.updated`.
- **UI:** an edit row in the switcher menu with a name field, an icon picker and an accent row, with saving, saved and failed states.
- **Repo placement:** `apps/web/src/components/WorkspaceSwitcher.tsx` (new), handler `apps/web/src/server/handlers/workspaces/[id]/route.ts` (new), tests `apps/web/tests/workspace-rename.test.ts` (new).
- **Dependencies:** PGS-220, PGS-182, PGS-121.
- **Acceptance:**
  - [ ] A member sees the edit row read only with a reason.
  - [ ] A rename updates the switcher, the document title and the share preview.
  - [ ] A page accent is never overridden by the workspace accent.
  - [ ] An empty name is refused and the stored name returns.
- **Test plan:** permission test; rename propagation test; accent precedence test; empty name test.
- **Sources:** our design; `../research/notion-inventory-04-sharing.md` for workspace identity surfaces only.
- **Arabic and RTL:** The name renders in its own direction in every surface that shows it, the default letter comes from the first grapheme, and the accent row follows the interface direction.

### PGS-223 [ ] Recent and pinned workspaces

- **Parent / sub-features:** parent PGS-220. Children PGS-223.1 recent order, PGS-223.2 pin, PGS-223.3 hidden workspace.
- **What it does:** The switcher orders workspaces by recent use, allows pinning up to three to the top, and allows hiding one the person does not want to see. Pinned and hidden choices are per person and per device.
- **Rules and edge cases:**
  1. Recent order is by last opened time per device, and the current workspace is always first regardless of the order.
  2. Pinning is capped at three, and a fourth attempt states the cap and offers to unpin one.
  3. A hidden workspace leaves the list but stays reachable through the settings page, so hiding is not a way to lose access.
  4. Hiding the current workspace is refused, because a user would lose the surface they are looking at.
  5. Recent order does not sync across devices, and the switcher says so in its menu footer, because a device used for one project should not reorder another device.
  6. A workspace removed from the person's membership is removed from recent and pinned lists on the next load, with no stale entry.
  7. A pinned workspace that fails to sync still shows in the list with its failure state, because a pinned entry is a deliberate shortcut.
- **Data:** device local `workspace_prefs(recentOrder, pinned[], hidden[])`; no table.
- **API and events:** none new.
- **UI:** a recent section, a pinned section, a hide action per row, a cap message, and a footer line about per device order.
- **Repo placement:** `apps/web/src/lib/workspace-prefs.ts` (new), tests `apps/web/tests/workspace-prefs.test.ts` (new).
- **Dependencies:** PGS-220, PGS-091.
- **Acceptance:**
  - [ ] The current workspace is always first.
  - [ ] Pinning is capped at three with a cap message.
  - [ ] A hidden workspace stays reachable from settings.
  - [ ] Hiding the current workspace is refused.
- **Test plan:** recent order test across three workspaces; pin cap test; hide and reach test; removal from membership test.
- **Sources:** our design; `../research/appflowy-inventory-11-settings.md` for the switcher list only.
- **Baseline:** [ ] no switcher and no preference store exist.
- **Arabic and RTL:** The list follows the interface direction, names keep their own direction, and the cap message uses the interface numerals.

### PGS-224 [ ] Per workspace sync and offline availability

- **Parent / sub-features:** parent PGS-220. Children PGS-224.1 sync state per workspace, PGS-224.2 offline availability, PGS-224.3 conflict scope.
- **What it does:** Each workspace has its own sync state, and the switcher shows it before a person switches, so nobody opens a workspace expecting current pages and finds a stale copy.
- **Rules and edge cases:**
  1. The switcher shows one of five states per workspace: current, syncing, synced, offline copy, and failed, each as a word plus an icon.
  2. A workspace that has never been synced on this device is marked as not available offline, and opening it offline shows a clear unavailable state rather than an empty workspace.
  3. A conflict is reported inside the workspace that owns the pages, and the switcher shows a conflict count badge for that workspace only.
  4. Switching to a workspace that is mid sync is allowed and shows its progress in the page area, without blocking the switch.
  5. A failed sync offers a retry from the switcher row without opening the workspace, and the retry result updates the row.
  6. Offline availability is chosen per workspace (available offline or online only) and the choice is stated in the row's menu, because a large workspace on a small device is a real constraint.
  7. The workspace that is online only never writes a local copy, and the switcher says so before the person relies on it in a tunnel.
- **Data:** `workspace_sync_state(workspace_id, device_id, state, last_synced_at, conflict_count, offline_enabled)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/workspaces/[id]/sync`, `PATCH /api/workspaces/[id]/offline`; emits `workspace.sync.state`.
- **UI:** a state line per switcher row, a conflict count badge, a retry action, and an offline availability toggle per workspace.
- **Repo placement:** `packages/core/src/workspaces/sync-state.ts` (new), handler `apps/web/src/server/handlers/workspaces/sync/route.ts` (new), tests `packages/core/tests/workspace-sync-state.test.ts` (new).
- **Dependencies:** PGS-220, PGS-031, PGS-030, PGS-032.
- **Acceptance:**
  - [ ] The switcher shows one of five named states per workspace.
  - [ ] A workspace never synced on this device is marked unavailable offline.
  - [ ] A conflict badge appears only on the owning workspace.
  - [ ] A retry from the switcher updates the row.
- **Test plan:** state table test with five states; offline open test; conflict scope test with two workspaces; retry test.
- **Sources:** our design; `../research/obsidian-inventory-05-sync.md` for per vault sync surfaces only.
- **Baseline:** [ ] no workspace entity and no per workspace sync state exist.
- **Arabic and RTL:** State words follow the interface language, the row keeps the name in its own direction, and the conflict count uses the interface numerals.

### PGS-225 [ ] First run: welcome and setup choices

- **Parent / sub-features:** parent PGS-007. Children PGS-225.1 welcome step, PGS-225.2 setup choices, PGS-225.3 skip.
- **What it does:** A first run shows three short steps: a welcome that states what the app is, a setup step with four choices (start empty, start from a starter set, import, or join an existing workspace), and a done step that opens the workspace home. Every step can be skipped.
- **Rules and edge cases:**
  1. The flow is three steps and no more, and each step fits one screen at 375 px width without scrolling a primary action out of view.
  2. The welcome step states three things the app does and one thing it does not, so the first impression is honest rather than promotional.
  3. The setup step records the choice and routes to the matching path, and the back action keeps earlier answers.
  4. Skip is available on every step and lands on an empty workspace with the checklist visible, so skipping does not hide the next steps.
  5. The flow appears once per person, and its completion is stored with the person rather than the device, so a second device does not replay it.
  6. A person who arrives through an invitation link skips the setup step and lands in the workspace they were invited to, with the invitation state shown.
  7. The flow never asks for a paid plan, a card or an email address beyond the account already in use, and it names no price.
  8. A step that fails to save its answer keeps the answer in the form and offers a retry, and never advances silently.
- **Data:** `onboarding_state(user_id, completed_steps, choice, completed_at)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/onboarding`, `POST /api/onboarding/step`; emits `onboarding.step.completed`, `onboarding.completed`.
- **UI:** a three step flow with a progress line, a skip action on each step, a setup choice list with four options, and a done step with one primary action.
- **Repo placement:** `apps/web/app/onboarding/page.tsx` (new), `packages/core/src/onboarding/steps.ts` (new), handler `apps/web/src/server/handlers/onboarding/route.ts` (new), tests `packages/core/tests/onboarding.test.ts` (new).
- **Dependencies:** PGS-007, PGS-221, PGS-227.
- **Acceptance:**
  - [ ] The flow is three steps and fits one screen at 375 px.
  - [ ] Skip is on every step and lands on the checklist, not on a blank page.
  - [ ] Completion is stored per person and does not replay on a second device.
  - [ ] No step asks for payment or a price.
- **Test plan:** step routing test for the four choices; skip test; second device test; 375 px visual check.
- **Sources:** `../research/craft-inventory-01-documents-sharing-dailynotes.md` (first run surface only); our three step limit.
- **Baseline:** [ ] no onboarding exists.
- **Arabic and RTL:** The flow follows the interface direction, the progress line runs inline start to end, and the step numbers use the interface numerals.

### PGS-226 [ ] Empty workspace states and starter content

- **Parent / sub-features:** parent PGS-007. Children PGS-226.1 empty home, PGS-226.2 starter set, PGS-226.3 remove starter content.
- **What it does:** A workspace with no pages shows a home that explains what to do next with three actions, and the starter set adds a small set of pages a person can keep, edit or delete as one action.
- **Rules and edge cases:**
  1. The empty home shows three actions: create a page, import, and open the starter set, and it does not show a fake page list.
  2. The starter set is at most 8 pages in 3 folders, each page short and editable, and the exact contents are listed before it is added.
  3. Starter pages carry a marker so they can be removed together in one action, and removing them is one undo step.
  4. Removing starter content never removes a page the user edited after it was added, unless the user confirms the edited pages by title.
  5. The empty state appears again if every page is trashed, with a line explaining that trashed pages are recoverable, not a "start over" prompt.
  6. A workspace that is empty because of a failed load shows an error state with a retry, never the empty home, because an empty home invites creating content that already exists.
  7. The starter set is available again later from the create menu, so choosing empty first is not a permanent decision.
- **Data:** `starter_pages(workspace_id, page_id, added_at)`; no new page type. New migration, number assigned at implementation.
- **API and events:** `POST /api/workspaces/[id]/starter`, `DELETE /api/workspaces/[id]/starter`; emits `workspace.starter.added`, `workspace.starter.removed`.
- **UI:** an empty home with three actions, a starter contents list before adding, a marker on starter pages, and a remove action with edited page confirmation.
- **Repo placement:** `packages/core/src/workspaces/starter.ts` (new), handler `apps/web/src/server/handlers/workspaces/starter/route.ts` (new), component `apps/web/src/components/workspaces/EmptyHome.tsx` (new), tests `packages/core/tests/starter.test.ts` (new).
- **Dependencies:** PGS-225, PGS-160, PGS-147.
- **Acceptance:**
  - [ ] The empty home shows three actions and no fake list.
  - [ ] The starter set is listed before it is added and is at most 8 pages.
  - [ ] Removing starter content skips edited pages unless confirmed by title.
  - [ ] A failed load shows an error state, never the empty home.
- **Test plan:** empty home test; starter add and remove round trip; edited page protection test; failed load test.
- **Sources:** our design; `../research/craft-inventory-01-documents-sharing-dailynotes.md` for the home surface only.
- **Baseline:** [ ] no empty home and no starter content exist.
- **Arabic and RTL:** The empty home follows the interface direction, starter page titles are localized in the interface language at add time and are editable afterwards, and counts use the interface numerals.

### PGS-227 [ ] First run import prompt

- **Parent / sub-features:** parent PGS-225. Children PGS-227.1 import entry, PGS-227.2 format guidance, PGS-227.3 import as the first content.
- **What it does:** Choosing import in the first run opens the import flow with the supported formats named, a size expectation, and a plain statement of what will and will not carry over.
- **Rules and edge cases:**
  1. The prompt lists the accepted formats with one line each, and marks the ones that carry links and properties as better than the ones that do not.
  2. The prompt states what does not carry over (for example comments, some embeds) before the file is chosen, so a surprise comes early.
  3. The import runs as a job with progress and a report, and the person can keep using the workspace while it runs.
  4. A failed import leaves the workspace as it was, with no partial folder, and the report names the file and the reason.
  5. The prompt offers a sample file for each format so a person can test the path with three pages before committing a large vault.
  6. An import larger than 2,000 files asks for confirmation with the count and an estimate, and it can be cancelled with a resume note.
  7. After the import, the done step shows the created page count and links to the import report.
- **Data:** reuse the import job tables from PGS-104 and PGS-105; no new table.
- **API and events:** reuse `POST /api/import`; emits `import.started`, `import.completed`.
- **UI:** an import step with a format list, a carry-over table, a sample file link, a progress state, and a report link on the done step.
- **Repo placement:** `apps/web/app/import/page.tsx` (new), reuse of `apps/web/app/api/import/route.ts` (exists), tests `apps/web/tests/first-run-import.test.ts` (new).
- **Dependencies:** PGS-225, PGS-100 to PGS-105.
- **Acceptance:**
  - [ ] The prompt states what does not carry over before a file is chosen.
  - [ ] A failed import leaves no partial folder.
  - [ ] A sample file is offered for each format.
  - [ ] An import over 2,000 files asks for confirmation and can be cancelled.
- **Test plan:** format list test; failed import test with a bad file; sample file test; cancellation test.
- **Sources:** `../research/obsidian-inventory-15-importer.md` (import surfaces, behavior only); our carry-over table.
- **Baseline:** [~] `apps/web/app/api/import/route.ts` exists for imports; there is no first run prompt and no carry-over table.
- **Arabic and RTL:** Format names are not translated. The carry-over table follows the interface direction, and file names render in their own direction.

### PGS-228 [ ] Onboarding checklist and dismissal

- **Parent / sub-features:** parent PGS-225. Children PGS-228.1 checklist items, PGS-228.2 completion detection, PGS-228.3 dismiss and restore.
- **What it does:** A small checklist on the workspace home lists five things worth doing first, ticks them off when the person does them, and can be dismissed for good.
- **Rules and edge cases:**
  1. The five items are: create a page, add a property or a tag, make a link between two pages, import or capture something, and set the workspace name and icon.
  2. Completion is detected from state, not from a click on the item, so a person who does the thing without the checklist still gets the tick.
  3. The checklist shows progress as a count and hides itself when all five are done, with one line saying it is complete.
  4. Dismissal is permanent for the person and reversible from the settings page, and it never reappears after an update.
  5. The checklist never blocks the workspace and never covers the page area; it sits in the home column and collapses on a narrow viewport.
  6. An item that cannot be completed because the workspace is read only shows as unavailable with the reason, rather than staying forever unticked.
  7. The checklist is not shown to a person who joined an existing workspace with content, because the first steps there are different.
- **Data:** `onboarding_checklist(user_id, workspace_id, dismissed_at, completed_items)`; completion is derived and cached. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/onboarding/checklist` with `{dismissed}`; emits `onboarding.checklist.dismissed`.
- **UI:** a checklist card on the home with five items, a progress count, a completion line, and a dismiss action.
- **Repo placement:** `packages/core/src/onboarding/checklist.ts` (new), component `apps/web/src/components/workspaces/OnboardingChecklist.tsx` (new), tests `packages/core/tests/checklist.test.ts` (new).
- **Dependencies:** PGS-225, PGS-226, PGS-160.
- **Acceptance:**
  - [ ] Completion is derived from state, not from clicking an item.
  - [ ] The checklist hides itself when all five are done.
  - [ ] Dismissal is reversible from settings and never reappears on update.
  - [ ] A read only workspace shows items as unavailable with a reason.
- **Test plan:** derived completion test per item; dismiss and restore test; read only test; narrow viewport visual check.
- **Sources:** our design; no vendor onboarding flow is copied.
- **Baseline:** [ ] no checklist exists.
- **Arabic and RTL:** The card follows the interface direction, item text is localized, and the progress count uses the interface numerals.

### PGS-229 [ ] Switcher and first run failure states

- **Parent / sub-features:** parent PGS-220. Children PGS-229.1 load failure, PGS-229.2 denied switch, PGS-229.3 partial data.
- **What it does:** When the workspace list cannot load, when a switch is refused, or when one workspace's data is partial, each surface says what is wrong and what still works.
- **Rules and edge cases:**
  1. A failed workspace list shows a retry and keeps the current workspace open, because losing navigation is worse than a stale list.
  2. A refused switch names the rule (membership removed, workspace archived, offline only workspace while offline) and offers the one action that can change it.
  3. A workspace whose page list failed to load opens with an error panel and a retry, and the switcher marks that workspace with a warning until it loads.
  4. A partial load (some pages missing) shows a "showing what loaded" line with the count, and never presents a short list as complete.
  5. A retry that fails twice stops retrying automatically and offers a manual retry with the elapsed time.
  6. Every failure state keeps the switcher usable, so a person can leave a broken workspace for a working one.
  7. A failure never creates content: no empty page is created to fill a failed view.
- **Data:** none new.
- **API and events:** none new; the routes return typed reasons `membership_removed`, `archived`, `offline_unavailable`, `partial`.
- **UI:** a retry on the list, a refusal dialog with one action, a per workspace warning mark, a partial load line, and a manual retry with elapsed time.
- **Repo placement:** `apps/web/src/components/WorkspaceSwitcher.tsx` (new), reason mapping in `packages/core/src/workspaces/switcher.ts` (new), tests `apps/web/tests/switcher-failures.test.ts` (new).
- **Dependencies:** PGS-220, PGS-224, PGS-090.
- **Acceptance:**
  - [ ] A failed list keeps the current workspace open with a retry.
  - [ ] A refused switch names the rule and one action.
  - [ ] A partial load states its count and never presents as complete.
  - [ ] A failure never creates a page.
- **Test plan:** list failure test; each of four refusal reasons; partial load test; double retry test.
- **Sources:** our design; `../research/notion-inventory-04-sharing.md` for membership removal surfaces only.
- **Baseline:** [ ] no switcher exists.
- **Arabic and RTL:** Reason sentences follow the interface language, workspace names inside them are isolated, and counts use the interface numerals.

### PGS-230 [ ] Switcher and onboarding accessibility and RTL

- **Parent / sub-features:** parent PGS-012. Children PGS-230.1 switcher, PGS-230.2 first run, PGS-230.3 empty and checklist.
- **What it does:** The switcher, the first run flow, the empty home and the checklist are operable by keyboard and readable by a screen reader in both directions, and their Arabic text and numerals are correct.
- **Rules and edge cases:**
  1. The switcher is a button with `aria-haspopup` and `aria-expanded`, and its list is a menu with roving tabindex and `aria-current` on the current workspace.
  2. Opening the switcher moves focus to the current row, and closing it returns focus to the button.
  3. The first run flow announces each step change once, and its progress line exposes "step 2 of 3" as text.
  4. The setup choices are a radio group with a description per option, and choosing one does not submit until the continue action.
  5. The empty home's three actions are buttons in reading order, and the starter contents list is a list with a count.
  6. The checklist items are a list with each item's state in its accessible name, and the dismiss action is a labelled button with an undo path described in its description.
  7. Every surface keeps its direction rules: the switcher at the inline start, workspace names isolated, numerals per the interface setting.
  8. At 200 percent zoom the switcher list scrolls inside its panel and the first run steps reflow to one column with the primary action visible.
- **Data:** none.
- **API and events:** none.
- **UI:** menu and radio group semantics, a step announcement, a text progress line, and reflow rules.
- **Repo placement:** `apps/web/src/components/WorkspaceSwitcher.tsx` and `apps/web/src/components/workspaces/` (new), tests `apps/web/tests/switcher-a11y.test.ts` (new).
- **Dependencies:** PGS-220 to PGS-229, PGS-012.
- **Acceptance:**
  - [ ] The switcher is operable with the keyboard and marks the current workspace.
  - [ ] A step change is announced once with "step N of 3".
  - [ ] The setup choices are a radio group and do not submit on choice.
  - [ ] At 200 percent zoom the steps reflow with the primary action visible.
- **Test plan:** keyboard script for switcher and first run; axe run on each surface; screen reader step announcement check; zoom check.
- **Sources:** our design; `../research/appflowy-inventory-11-settings.md` for the surfaces only.
- **Baseline:** [~] `packages/core/src/a11y/wcag.ts` holds a checklist; none of these surfaces exist.
- **Arabic and RTL:** The switcher and first run follow the interface direction, workspace names and page titles are isolated, and step numbers and counts use the interface numerals.
