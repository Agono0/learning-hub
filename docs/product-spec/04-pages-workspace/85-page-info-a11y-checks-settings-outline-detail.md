# 04.85 State and error detail for page information, accessibility checks, settings store and outline

Per state and per error detail that deepens PGS-011, PGS-012, PGS-034 and PGS-052. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-12-tags-navigation.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-011, 012, 034 and 052 give the main rules; counting, finding limits, write failure and heading edge states are not written out.

### PGS-990 [ ] Counts and reading time

- **Parent / sub-features:** deepens PGS-011. Children .1 rules, .2 states, .3 errors.
- **What it does:** Counts use grapheme and word segmentation that handles Arabic, CJK and emoji, per PGS-011 rule 1.
- **Rules and edge cases:**
  1. Counts use grapheme and word segmentation that handles Arabic, CJK and emoji, per PGS-011 rule 1.
  2. Reading time uses 200 words per minute for Latin and 150 for Arabic and the panel states the rate, per rule 2.
  3. A page of mixed scripts sums each script at its own rate.
  4. An empty page shows zero and no reading time.
  5. Counts exclude code blocks only when the setting says so and the panel states it.
  6. Counts update within one second of a pause in typing.
  7. A page over 200,000 words shows a computed in background state.
  8. The reading time rounds up to whole minutes.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/page-stats.ts` (new).
- **Dependencies:** PGS-011
- **Acceptance:**
  - [ ] Arabic not counted by spaces.
  - [ ] Rate stated.
  - [ ] Mixed scripts summed.
- **Test plan:** stats tests.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` (behavior only); `../research/appflowy-inventory-11-settings.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-991 [ ] Panel times, backlinks and outline

- **Parent / sub-features:** deepens PGS-011. Children .1 rules, .2 states, .3 errors.
- **What it does:** Times show absolute on hover and relative in the row in the user's calendar, per PGS-011 rule 4.
- **Rules and edge cases:**
  1. Times show absolute on hover and relative in the row in the user's calendar, per PGS-011 rule 4.
  2. The panel lists the first ten backlinks with a link to the full panel, per rule 5.
  3. The panel is read only, per rule 6.
  4. A page with no headings shows an empty outline with a hint, per rule 7.
  5. The outline lists three levels and clicking scrolls with a highlight, per rule 3.
  6. A time in the future shows the absolute time only.
  7. A page with no backlinks says so.
  8. A failed backlink read shows retry and keeps the other fields.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/pages/info-panel.ts` (new).
- **Dependencies:** PGS-011
- **Acceptance:**
  - [ ] First ten backlinks.
  - [ ] Read only.
  - [ ] Empty outline hint.
- **Test plan:** panel tests.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` (behavior only); `../research/appflowy-inventory-11-settings.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-992 [ ] Checker scope and findings

- **Parent / sub-features:** deepens PGS-012. Children .1 rules, .2 states, .3 errors.
- **What it does:** Each rule has a fixture and a stable id and the panel groups findings by rule, per PGS-012 rule 1.
- **Rules and edge cases:**
  1. Each rule has a fixture and a stable id and the panel groups findings by rule, per PGS-012 rule 1.
  2. Results are advisory and never block saving, per rule 2.
  3. The checker ignores code blocks and hidden sections of a locked page, per rule 5.
  4. A finding jumps to and selects the block, per rule 3.
  5. A fixed finding disappears on the next run.
  6. A rule can be muted per page and the mute is listed.
  7. A removed block makes its finding stale and drops it.
  8. Rule ids never change meaning.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/a11y-checker.ts` (new).
- **Dependencies:** PGS-012
- **Acceptance:**
  - [ ] Advisory only.
  - [ ] Code ignored.
  - [ ] Jump selects block.
- **Test plan:** checker tests.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` (behavior only); `../research/appflowy-inventory-11-settings.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-993 [ ] Contrast, volume and privacy

- **Parent / sub-features:** deepens PGS-012. Children .1 rules, .2 states, .3 errors.
- **What it does:** Contrast is computed against the effective background including nested callouts, per PGS-012 rule 4.
- **Rules and edge cases:**
  1. Contrast is computed against the effective background including nested callouts, per PGS-012 rule 4.
  2. With more than 500 findings the first 100 show grouped by rule with a total, per rule 6.
  3. The checker never sends page content anywhere and runs locally and synchronously, per rule 7.
  4. A background that cannot be resolved reports unknown and not a pass.
  5. The check on a very large page yields to input every 50 ms as a proposal.
  6. Findings are not stored in the page.
  7. The total count is exact even when only 100 show.
  8. A theme change reruns contrast findings.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/a11y-contrast.ts` (new).
- **Dependencies:** PGS-012
- **Acceptance:**
  - [ ] Nested background used.
  - [ ] First 100 shown.
  - [ ] No network.
- **Test plan:** contrast tests.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` (behavior only); `../research/appflowy-inventory-11-settings.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-994 [ ] Keys, defaults and clear cache

- **Parent / sub-features:** deepens PGS-034. Children .1 rules, .2 states, .3 errors.
- **What it does:** Each key has a default, a scope and a migration and an unknown stored key is kept and ignored, per PGS-034 rule 1.
- **Rules and edge cases:**
  1. Each key has a default, a scope and a migration and an unknown stored key is kept and ignored, per PGS-034 rule 1.
  2. Clear cache removes only regenerable data and lists what first and never touches content, recordings, assets or backups, per rule 2.
  3. Storage location is read only unless a migration is tested on a throwaway profile, per rule 3.
  4. A migration failure keeps the old value.
  5. Clear cache reports the bytes freed.
  6. A key with a wrong type falls back to its default with a log line.
  7. Clear cache is refused while a sync is writing.
  8. The list shown before clearing is complete.
- **Data:** none new.
- **API and events:** settings endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/settings/keys.ts` (new).
- **Dependencies:** PGS-034
- **Acceptance:**
  - [ ] Unknown key kept.
  - [ ] Content untouched.
  - [ ] Wrong type defaults.
- **Test plan:** key tests.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` (behavior only); `../research/appflowy-inventory-11-settings.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-995 [ ] Sync, week start and shortcuts

- **Parent / sub-features:** deepens PGS-034. Children .1 rules, .2 states, .3 errors.
- **What it does:** A synced key change reaches other devices on the next sync and never overwrites a device scoped key, per PGS-034 rule 4.
- **Rules and edge cases:**
  1. A synced key change reaches other devices on the next sync and never overwrites a device scoped key, per PGS-034 rule 4.
  2. Week start supports Saturday and affects calendars, planners and recurrence, per rule 5.
  3. A shortcut conflict is reported and the losing binding is shown, per rule 6.
  4. A write is debounced at 300 ms and a failed write keeps the local value with a pending marker, per rule 7.
  5. Two devices changing one key keep the later change and the sync report names it.
  6. A pending marker is text.
  7. A week start change shows the pages and plans it affects.
  8. A shortcut reset restores defaults and reports conflicts cleared.
- **Data:** none new.
- **API and events:** settings endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/settings/sync.ts` (new).
- **Dependencies:** PGS-034
- **Acceptance:**
  - [ ] Device key kept.
  - [ ] Saturday supported.
  - [ ] Pending marker.
- **Test plan:** sync tests.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` (behavior only); `../research/appflowy-inventory-11-settings.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-996 [ ] Heading structure states

- **Parent / sub-features:** deepens PGS-052. Children .1 rules, .2 states, .3 errors.
- **What it does:** Skipped levels nest correctly and an empty heading is listed with its level, per PGS-052 rule 1.
- **Rules and edge cases:**
  1. Skipped levels nest correctly and an empty heading is listed with its level, per PGS-052 rule 1.
  2. Folding a heading hides descendants in the outline only, per rule 4.
  3. A page with over 500 headings renders the first level and loads deeper levels on expand, per rule 5.
  4. A heading edited while folded keeps the fold.
  5. A deleted heading leaves the fold list on the next read.
  6. A heading with only an emoji is listed as is.
  7. Duplicate heading text is listed twice with positions.
  8. The load of deeper levels shows a working state.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/pages/outline-tree.ts` (new).
- **Dependencies:** PGS-052
- **Acceptance:**
  - [ ] Skips nest.
  - [ ] Fold outline only.
  - [ ] Lazy levels over 500.
- **Test plan:** outline tree tests.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` (behavior only); `../research/appflowy-inventory-11-settings.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-997 [ ] Scroll, highlight and table of contents block

- **Parent / sub-features:** deepens PGS-052. Children .1 rules, .2 states, .3 errors.
- **What it does:** Highlighting uses an intersection observer, not a scroll handler, per PGS-052 rule 2.
- **Rules and edge cases:**
  1. Highlighting uses an intersection observer, not a scroll handler, per PGS-052 rule 2.
  2. Clicking scrolls with the sticky header offset, per rule 7.
  3. The table of contents block updates live and stores only its depth, per rule 6.
  4. Indentation mirrors in Arabic pages and the panel sits at the reading start, per rule 3.
  5. Reduced motion scrolls instantly.
  6. The current heading is announced when it changes.
  7. A depth change updates the block without reload.
  8. The block with no headings shows a hint.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/pages/outline-scroll.ts` (new).
- **Dependencies:** PGS-052
- **Acceptance:**
  - [ ] Observer used.
  - [ ] Header offset.
  - [ ] Stores depth only.
- **Test plan:** outline scroll tests.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` (behavior only); `../research/appflowy-inventory-11-settings.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
