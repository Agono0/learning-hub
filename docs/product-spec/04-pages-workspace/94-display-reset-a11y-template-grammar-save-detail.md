# 04.94 State and error detail for display defaults and reset, display accessibility, template placeholders and saving a template

Per state and per error detail that deepens PGS-249, PGS-250, PGS-260 and PGS-261. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/notion-inventory-03-templates.md`. Behavior only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-249, 250, 260 and 261 give the main rules; partial reset, contrast, token expansion and save as template states are not written out.

### PGS-1080 [ ] Defaults and reset scope

- **Parent / sub-features:** deepens PGS-249. Children .1 rules, .2 states, .3 errors.
- **What it does:** Shipped defaults are named in settings so a reset has a known destination, per PGS-249 rule 1.
- **Rules and edge cases:**
  1. Shipped defaults are named in settings so a reset has a known destination, per PGS-249 rule 1.
  2. A person level reset changes every display row, reports the count and is one undo step, per rule 2.
  3. A reset never touches content, covers, icons, accents, reading positions or print settings and the confirmation lists them as untouched, per rule 3.
  4. A page reset removes only that page's overrides, per rule 4.
  5. The count excludes rows already at default.
  6. A reset with nothing to change says so.
  7. The default list is plain text.
  8. A reset event names the actor and the scope.
- **Data:** none new.
- **API and events:** display settings endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/display-reset-all.ts` (new).
- **Dependencies:** PGS-249
- **Acceptance:**
  - [ ] Defaults named.
  - [ ] Untouched list shown.
  - [ ] Page reset local.
- **Test plan:** reset all tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); `../research/appflowy-inventory-11-settings.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1081 [ ] Reset timing, failure and offline

- **Parent / sub-features:** deepens PGS-249. Children .1 rules, .2 states, .3 errors.
- **What it does:** A reset while a page is open applies at once and keeps reading position, per PGS-249 rule 5.
- **Rules and edge cases:**
  1. A reset while a page is open applies at once and keeps reading position, per PGS-249 rule 5.
  2. A reset that fails partway reports changed and unchanged rows and offers retry for the rest, per rule 6.
  3. Reset works offline and syncs as one settings change, per rule 7.
  4. Two devices resetting keep one reset and report none replayed.
  5. A retry never doubles a change.
  6. The failed rows are listed by name.
  7. An undo after a partial failure reverts only changed rows.
  8. A synced reset shows a note on the other device.
- **Data:** none new.
- **API and events:** display settings endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/display-reset-sync.ts` (new).
- **Dependencies:** PGS-249
- **Acceptance:**
  - [ ] Partial reported.
  - [ ] One sync change.
  - [ ] Position kept.
- **Test plan:** reset sync tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); `../research/appflowy-inventory-11-settings.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1082 [ ] Preferences, contrast and zoom

- **Parent / sub-features:** deepens PGS-250. Children .1 rules, .2 states, .3 errors.
- **What it does:** The app respects system text size and reduced motion on first run and an override is named in the row, per PGS-250 rule 1.
- **Rules and edge cases:**
  1. The app respects system text size and reduced motion on first run and an override is named in the row, per PGS-250 rule 1.
  2. Body text keeps 4.5 to 1 at every step and both themes and headings 3 to 1, per rule 2.
  3. At 200 percent zoom the page is one column with a one row sticky header and no clipped control, per rule 3.
  4. A contrast failure at a step is a test failure.
  5. A system change while running is applied unless overridden.
  6. The override row has a reset.
  7. Reduced motion disables smooth scroll.
  8. Large text keeps touch targets at 44 px.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/display-prefs.ts` (new).
- **Dependencies:** PGS-250
- **Acceptance:**
  - [ ] System respected.
  - [ ] 4.5 to 1 at all steps.
  - [ ] No clipped control.
- **Test plan:** prefs tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); `../research/appflowy-inventory-11-settings.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1083 [ ] Arabic, direction and announcements

- **Parent / sub-features:** deepens PGS-250. Children .1 rules, .2 states, .3 errors.
- **What it does:** Arabic body text is tested for line height at each step so diacritics are not clipped and a diacritics page is in the visual set, per PGS-250 rule 4.
- **Rules and edge cases:**
  1. Arabic body text is tested for line height at each step so diacritics are not clipped and a diacritics page is in the visual set, per PGS-250 rule 4.
  2. Code and URLs stay left to right in an RTL page with the scrollbar on the correct side, per rule 5.
  3. Reading mode announces its change once and the toggle exposes pressed state, per rule 6.
  4. The position restore is announced once with the heading, per rule 7.
  5. Every display control is keyboard reachable with a visible focus ring and names its value, per rule 8.
  6. Focus rings are visible in both directions.
  7. The pressed state is text as well.
  8. A restore with no heading announces the position by block.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/pages/display-a11y.ts` (new).
- **Dependencies:** PGS-250
- **Acceptance:**
  - [ ] Diacritics not clipped.
  - [ ] Code stays LTR.
  - [ ] Restore announced once.
- **Test plan:** display a11y tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); `../research/appflowy-inventory-11-settings.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1084 [ ] Token grammar and errors

- **Parent / sub-features:** deepens PGS-260. Children .1 rules, .2 states, .3 errors.
- **What it does:** A token is {{name}} or {{name:format}} with a name from the closed list date, time, title, user, workspace, uuid, cursor, per PGS-260 rule 1.
- **Rules and edge cases:**
  1. A token is {{name}} or {{name:format}} with a name from the closed list date, time, title, user, workspace, uuid, cursor, per PGS-260 rule 1.
  2. The date token takes a named format iso, short, long or weekday and never a free pattern, per rule 2.
  3. An unknown token stays literal and the editor flags it, per rule 4.
  4. A literal double brace is written with a backslash and shown as plain text, per rule 5.
  5. A named format that is not in the list is flagged like an unknown token.
  6. The editor lists the known tokens in a help line.
  7. A token with extra spaces inside braces is read after trimming.
  8. Token names are lower case only.
- **Data:** none new.
- **API and events:** template editor.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/templates/grammar.ts` (new).
- **Dependencies:** PGS-260
- **Acceptance:**
  - [ ] Closed list.
  - [ ] Unknown flagged.
  - [ ] Escape works.
- **Test plan:** grammar tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); `../research/appflowy-inventory-11-settings.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1085 [ ] Expansion rules

- **Parent / sub-features:** deepens PGS-260. Children .1 rules, .2 states, .3 errors.
- **What it does:** The first cursor token counts and later ones are removed, per PGS-260 rule 3.
- **Rules and edge cases:**
  1. The first cursor token counts and later ones are removed, per PGS-260 rule 3.
  2. Tokens expand in text, headings, list items, property values and link text and never in code, per rule 6.
  3. Expansion uses the owner's timezone and the first day of week setting from the apply request, per rule 7.
  4. Applying twice expands only newly inserted content, per rule 8.
  5. A missing timezone on the request falls back to the owner's setting.
  6. The uuid token gives a new value on each expansion.
  7. The user token gives the display name only.
  8. An expansion failure leaves the token text and reports it.
- **Data:** none new.
- **API and events:** apply endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/templates/expand.ts` (new).
- **Dependencies:** PGS-260
- **Acceptance:**
  - [ ] Not in code.
  - [ ] Request zone used.
  - [ ] Second apply only new content.
- **Test plan:** expand tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); `../research/appflowy-inventory-11-settings.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1086 [ ] What a saved template keeps

- **Parent / sub-features:** deepens PGS-261. Children .1 rules, .2 states, .3 errors.
- **What it does:** Save as template copies blocks, properties, icon and cover and records the source id for reference only, per PGS-261 rule 1.
- **Rules and edge cases:**
  1. Save as template copies blocks, properties, icon and cover and records the source id for reference only, per PGS-261 rule 1.
  2. The copy drops comments, suggestions, share links, lock state, history and backlinks and the dialog lists them as a fixed sentence, per rule 2.
  3. A property value is kept only when marked reusable and person and date values are cleared unless they hold a token, per rule 3.
  4. Saving does not change the source and later edits do not flow, per rule 5.
  5. A save that fails leaves no template.
  6. A property marked reusable is shown in the dialog.
  7. A cover asset is referenced, not copied bytes.
  8. The dropped list is complete.
- **Data:** none new.
- **API and events:** template endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/templates/save-from-page.ts` (new).
- **Dependencies:** PGS-261
- **Acceptance:**
  - [ ] Fixed drop sentence.
  - [ ] Person dates cleared.
  - [ ] Source unchanged.
- **Test plan:** save template tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); `../research/appflowy-inventory-11-settings.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1087 [ ] Name, workspace, undo and size

- **Parent / sub-features:** deepens PGS-261. Children .1 rules, .2 states, .3 errors.
- **What it does:** The name defaults to the page title plus Template and a collision gets a numeric suffix, per PGS-261 rule 4.
- **Rules and edge cases:**
  1. The name defaults to the page title plus Template and a collision gets a numeric suffix, per PGS-261 rule 4.
  2. A template lives in its workspace and moving copies it with a note of origin, per rule 6.
  3. Undo within 10 seconds removes the new template and after that it must be deleted from the list, per rule 7.
  4. A page over 500 blocks can be saved with a warning that apply will be slower, per rule 8.
  5. The undo is shown as a visible action with the countdown.
  6. A name over 80 characters is cut.
  7. A move to a workspace the user cannot write to is refused.
  8. The origin note is read only.
- **Data:** none new.
- **API and events:** template endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/templates/save-meta.ts` (new).
- **Dependencies:** PGS-261
- **Acceptance:**
  - [ ] Suffix on collision.
  - [ ] Undo window 10 seconds.
  - [ ] Warning over 500 blocks.
- **Test plan:** save meta tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); `../research/appflowy-inventory-11-settings.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
