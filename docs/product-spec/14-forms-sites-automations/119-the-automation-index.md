# 14.119 The automation index

Header: repo read at branch head `db32704b` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the one page that lists every automation in the workspace, whatever form it hangs on: status, health and the way to the rule itself. A rule's definition and runs are `05-automation-engine.md` (AUE-001's family); a failing rule's notification is `108-notifying-the-owner-of-a-failing-automation.md` (AFN-001); the forms list is `03-form-publishing-and-responses.md`'s family.

Read in the tree before writing:

- AUE-008's run history (the per-rule record the index summarizes)

### AIX-001 Every automation in the workspace is listed in one place, with its state and its health

- **Parent / sub-features:** AUE-001's family.
- **What it does:** A workspace-level index lists each automation with its form, trigger, state (active, paused, failing) and last run, sorted so the ones needing attention rise to the top.
- **Rules and edge cases:**
  - 1. Failing and paused-with-failures rules sort first, because an index that hides trouble under alphabetical order is a filing cabinet, not a tool.
  - 2. Each row names the form the rule belongs to and links both the rule and the form, because the owner thinks "the welcome mail on the signup form," not in ids.
  - 3. A rule on an archived or paused form shows its inherited state (85's family: "paused with the form"), never a bare "active," because the status lie rule applies here too.
  - 4. The index is a view, not a new truth: state changes happen on the rule itself, and the index refreshes from AUE-008's record, because two writable states are how the silent-overwrite bugs return (TEO-001's discipline).
  - 5. The index respects roles: a member sees the rules their role lets them see (PRM-003), and a broad API key on a viewer role reads nothing more (07's family).
  - 6. An empty workspace's index says so and links to creating a first automation, because an empty table with no words is a bug report waiting to be filed.
  - 7. A test covers ordering, inherited state and role filtering.
- **Data:** none; the view reads AUE-008's record and the forms' states.
- **API and events:** `GET /api/automations` (workspace-scoped, `new`).
- **UI:** the index page with state chips and per-row links.
- **Repo placement:** the route and page (`apps/web`, `new`), reading existing stores.
- **Dependencies:** AUE-008; AFN-001; 85's family; PRM-003.
- **Acceptance:**
  - [ ] Trouble sorts first; inherited states read honestly; roles hold.
- **Test plan:** the three cases.
- **Sources:** our design.
- **Baseline:** [ ] no workspace-level automation listing exists.
- **Arabic and RTL:** the list mirrors; state chips localize.

### AIX-002 The index names silent risks, not just loud failures

- **Parent / sub-features:** AIX-001.
- **What it does:** Beyond failures, the index flags the rules that are running but pointless: a rule whose form closed months ago, a rule that has never fired, a rule whose destination was deleted, each with a one-line reason.
- **Rules and edge cases:**
  - 1. A never-fired rule carries "no runs yet" rather than a green "healthy," because silence is not success and the owner set the rule expecting it to matter.
  - 2. A rule whose email destination or webhook endpoint was removed shows "destination gone" with a link to fix it, because a rule firing into a void is a failure that happens to return success (WNX-001's catalog boundary keeps the check to our own objects).
  - 3. The flags are advisory and never pause anything by themselves; automation that edits automation is how an index becomes a sorcerer's apprentice, stated here as a refusal.
  - 4. A test covers the never-fired and destination-gone flags.
- **Data:** none.
- **API and events:** none.
- **UI:** the advisory flags on the rows.
- **Repo placement:** with AIX-001.
- **Dependencies:** AIX-001; WNX-001's boundary.
- **Acceptance:**
  - [ ] Silent risks are flagged; nothing auto-pauses.
- **Test plan:** the two cases.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the flags localize.
