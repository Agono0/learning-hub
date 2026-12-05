# 04.100 State and error detail for the published reader, take down and expiry, the shortcut registry and rebinding

Per state and per error detail that deepens PGS-294, PGS-295, PGS-300 and PGS-301. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/notion-inventory-04-sharing.md`. Behavior only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-294, 295, 300 and 301 give the main rules; report limits, expiry timing, scope shadowing and rebind conflict states are not written out.

### PGS-1140 [ ] Reader behavior and privacy

- **Parent / sub-features:** deepens PGS-294. Children .1 rules, .2 states, .3 errors.
- **What it does:** The reader follows the system theme with a toggle remembered in a local setting without cookies, per PGS-294 rule 1.
- **Rules and edge cases:**
  1. The reader follows the system theme with a toggle remembered in a local setting without cookies, per PGS-294 rule 1.
  2. The reader loads without any account cookie and sets no tracking cookie, per rule 6.
  3. A visitor cannot see which other pages exist and the sidebar tree is hidden unless the page is in a published site, per rule 5.
  4. There are no editing affordances and no login prompt except a footer link when enabled, per rule 4.
  5. A visitor with scripts off still reads the page.
  6. The theme toggle has a text name.
  7. A local setting that cannot be stored falls back to the system theme.
  8. The reader sends no analytics beacon.
- **Data:** none new.
- **API and events:** public reader.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/app/published/reader.ts` (new).
- **Dependencies:** PGS-294
- **Acceptance:**
  - [ ] No cookies.
  - [ ] Tree hidden.
  - [ ] Theme remembered locally.
- **Test plan:** reader tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); `../research/appflowy-inventory-11-settings.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1141 [ ] Headings, print and reports

- **Parent / sub-features:** deepens PGS-294. Children .1 rules, .2 states, .3 errors.
- **What it does:** A visitor can copy a link to any heading and the link scrolls to it, per PGS-294 rule 2.
- **Rules and edge cases:**
  1. A visitor can copy a link to any heading and the link scrolls to it, per PGS-294 rule 2.
  2. Print uses the print layout of PGS-109 and hides the toggle and footer, per rule 3.
  3. Text size follows browser zoom and a keyboard can navigate headings, per rule 7.
  4. A report form goes to the workspace owners limited to 3 reports per hour per address, per rule 8.
  5. A fourth report in an hour shows the limit and when to retry.
  6. A report carries the page address and a reason and no visitor identity beyond the rate key.
  7. The rate key is hashed and expires after an hour.
  8. A report on an unpublished page says the page is gone.
- **Data:** none new.
- **API and events:** public reader.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/app/published/reader-actions.ts` (new).
- **Dependencies:** PGS-294
- **Acceptance:**
  - [ ] Heading links scroll.
  - [ ] 3 reports per hour.
  - [ ] Print hides toggle.
- **Test plan:** reader action tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); `../research/appflowy-inventory-11-settings.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1142 [ ] Expiry and reminders

- **Parent / sub-features:** deepens PGS-295. Children .1 rules, .2 states, .3 errors.
- **What it does:** An optional expiry unpublishes at 00:00 in the workspace time zone on that date, per PGS-295 rule 1.
- **Rules and edge cases:**
  1. An optional expiry unpublishes at 00:00 in the workspace time zone on that date, per PGS-295 rule 1.
  2. A reminder goes to the publisher 3 days before expiry once, per rule 2.
  3. Changing the expiry date to later cancels the old reminder and schedules a new one.
  4. An expiry in the past is refused with the example.
  5. An expiry set within 3 days sends no reminder and says so.
  6. The expiry time is shown with its zone.
  7. A page with expiry shows the date in the dialog.
  8. Removing the expiry removes the reminder.
- **Data:** none new.
- **API and events:** publish endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/publish/expiry.ts` (new).
- **Dependencies:** PGS-295
- **Acceptance:**
  - [ ] Midnight workspace zone.
  - [ ] One reminder.
  - [ ] Past refused.
- **Test plan:** expiry tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); `../research/appflowy-inventory-11-settings.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1143 [ ] Take down paths and restore

- **Parent / sub-features:** deepens PGS-295. Children .1 rules, .2 states, .3 errors.
- **What it does:** An administrator can unpublish any page and the publisher is told who and when, per PGS-295 rule 3.
- **Rules and edge cases:**
  1. An administrator can unpublish any page and the publisher is told who and when, per PGS-295 rule 3.
  2. A removed page shows a neutral gone message and no title, per rule 4.
  3. Deleting a page unpublishes it before trash and restoring does not republish, per rules 5 and 6.
  4. A takedown is logged with actor, reason and time, per rule 8.
  5. Changing the owner does not change the published state, per rule 7.
  6. A takedown without a reason is refused for admins.
  7. The publisher notice names the reason.
  8. A restored page shows a notice that it is not published.
- **Data:** none new.
- **API and events:** publish endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/publish/takedown.ts` (new).
- **Dependencies:** PGS-295
- **Acceptance:**
  - [ ] Neutral gone message.
  - [ ] Restore does not republish.
  - [ ] Logged with reason.
- **Test plan:** takedown tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); `../research/appflowy-inventory-11-settings.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1144 [ ] Registry entries and scopes

- **Parent / sub-features:** deepens PGS-300. Children .1 rules, .2 states, .3 errors.
- **What it does:** Each entry has a stable id, label key, scope global, page, editor or dialog and a default per platform, per PGS-300 rule 1.
- **Rules and edge cases:**
  1. Each entry has a stable id, label key, scope global, page, editor or dialog and a default per platform, per PGS-300 rule 1.
  2. Components read bindings from the registry and never hard code a key, per rule 2.
  3. A narrower scope shadows a broader one while active, per rule 5.
  4. Dialogs set the dialog scope and block page scope shortcuts except Escape, per rule 6.
  5. A registry entry without a label key fails a test.
  6. An entry with an unknown scope fails a test.
  7. The platform is read once at start.
  8. Scope changes are announced to nobody and only affect handling.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/shortcuts/registry.ts` (existing).
- **Dependencies:** PGS-300
- **Acceptance:**
  - [ ] Stable ids.
  - [ ] Narrow scope shadows.
  - [ ] Dialog blocks page scope.
- **Test plan:** registry tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); `../research/appflowy-inventory-11-settings.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1145 [ ] Conflicts, data form and removal

- **Parent / sub-features:** deepens PGS-300. Children .1 rules, .2 states, .3 errors.
- **What it does:** Two entries in one scope with the same default fail a unit test, per PGS-300 rule 4.
- **Rules and edge cases:**
  1. Two entries in one scope with the same default fail a unit test, per PGS-300 rule 4.
  2. The registry is plain data so tests and docs can list it, per rule 7.
  3. Removing an id needs a deprecation entry for one release so saved rebinds migrate, per rule 8.
  4. A saved rebind for a removed id is dropped with a note after the release.
  5. The same id can differ per platform, per rule 3.
  6. A deprecation entry names the replacement id if any.
  7. A docs list is generated from the registry.
  8. A test lists ids with no default.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/tests/shortcut-registry.test.ts` (new).
- **Dependencies:** PGS-300
- **Acceptance:**
  - [ ] Conflicts fail build.
  - [ ] Deprecation one release.
  - [ ] Plain data.
- **Test plan:** registry data tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); `../research/appflowy-inventory-11-settings.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1146 [ ] Recording and conflicts

- **Parent / sub-features:** deepens PGS-301. Children .1 rules, .2 states, .3 errors.
- **What it does:** Rebinding records the next chord with Escape to cancel and Backspace to clear, per PGS-301 rule 1.
- **Rules and edge cases:**
  1. Rebinding records the next chord with Escape to cancel and Backspace to clear, per PGS-301 rule 1.
  2. A same scope conflict shows the conflicting action and offers swap, cancel or keep both disabled, per rule 2.
  3. A reserved chord is refused with a reason, per rule 3.
  4. A single printable key without a modifier is refused in the editor scope, per rule 4.
  5. A chord recorded while a modifier is held alone waits for the key.
  6. A swap is one undo step.
  7. A refusal is announced as an alert.
  8. Recording times out after 10 seconds as a proposal.
- **Data:** none new.
- **API and events:** settings endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/settings/rebind.ts` (new).
- **Dependencies:** PGS-301
- **Acceptance:**
  - [ ] Escape cancels.
  - [ ] Conflict offers swap.
  - [ ] Reserved refused.
- **Test plan:** rebind tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); `../research/appflowy-inventory-11-settings.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1147 [ ] Reset, sync and export

- **Parent / sub-features:** deepens PGS-301. Children .1 rules, .2 states, .3 errors.
- **What it does:** Reset one restores the default and reset all asks for confirmation naming the count, per PGS-301 rule 5.
- **Rules and edge cases:**
  1. Reset one restores the default and reset all asks for confirmation naming the count, per PGS-301 rule 5.
  2. Rebinds are stored per person and synced across devices of the same platform family, per rule 6.
  3. A binding with a modifier missing on the platform shows unavailable and falls back, per rule 7.
  4. Exports include rebinds as id and chord pairs, per rule 8.
  5. An import with an unknown id skips it and reports.
  6. A sync conflict keeps the later rebind.
  7. A reset all is one undo step.
  8. The count in the confirmation excludes defaults.
- **Data:** none new.
- **API and events:** settings endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/shortcuts/rebind-store.ts` (new).
- **Dependencies:** PGS-301
- **Acceptance:**
  - [ ] Reset all confirms count.
  - [ ] Platform family sync.
  - [ ] Export pairs.
- **Test plan:** rebind store tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); `../research/appflowy-inventory-11-settings.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
