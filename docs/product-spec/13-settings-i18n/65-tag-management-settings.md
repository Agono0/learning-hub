# 13.65 Tag management settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TAG-001, TAG-002, TAG-003, TAG-004, TAG-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TAG-001 Tag rename and merge

- **Parent / sub-features:** SET-001.
- **What it does:** tags rename globally and merge into another tag, with per-scope counts shown before committing.
- **Rules and edge cases:**
  1. Rename preview shows affected card, note and task counts separately.
  2. Merge moves all uses to the target tag and deletes the source, reporting final counts.
  3. Both operations sync and work offline as queued writes (OFF-005).
  4. Merge is undoable within the session via the operation log (EDT block).
  5. Case-only renames are allowed and do not create duplicates.
- **Data:** Tag rows with operation ids.
- **API and events:** Tag routes.
- **UI:** Rename and merge flows.
- **Repo placement:** Settings; tags.
- **Dependencies:** EDT-001, OFF-005, SET-001.
- **Acceptance:**
  - [ ] Merge counts match post-state (handler test).
  - [ ] Case-only rename dedupes (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (cards verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic case rules are identity; normalization follows ARB rules for matching.

### TAG-002 Tag color and grouping

- **Parent / sub-features:** TAG-001.
- **What it does:** tags get optional colors from the theme token palette and optional group prefixes (book::chapter style).
- **Rules and edge cases:**
  1. Colors come from design tokens (verified) so contrast stays valid; arbitrary colors are not offered.
  2. Group prefixes render as nested lists in pickers, collapsible.
  3. A tag's color never carries meaning alone (ARE-323 pattern); text always accompanies it.
  4. Color and grouping sync per account.
  5. Export includes colors as token names, not hex, so themes translate.
- **Data:** Tag metadata rows.
- **API and events:** Tag routes.
- **UI:** Tag editor.
- **Repo placement:** Settings; tags; pickers.
- **Dependencies:** ARE-323, TAG-001, THM-001.
- **Acceptance:**
  - [ ] Palette limited to tokens (unit test).
  - [ ] Export uses token names (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (design tokens verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Group separators render correctly in RTL.

### TAG-003 Unused tag cleanup

- **Parent / sub-features:** TAG-001.
- **What it does:** a cleanup screen lists tags with zero uses, last-used dates for the rest, and bulk delete with counts.
- **Rules and edge cases:**
  1. Zero-use tags list separately from used ones; bulk actions never mix the groups silently.
  2. Deletion confirms with the exact count and offers export of the list first (one CSV).
  3. Tags used only by archived decks (DEK-003) show as such, not as unused.
  4. Cleanup runs offline; results sync as normal writes.
  5. The screen recomputes after any action rather than trusting stale counts.
- **Data:** Computed from tag uses.
- **API and events:** Tag routes.
- **UI:** Cleanup screen.
- **Repo placement:** Settings; tags.
- **Dependencies:** DEK-003, TAG-001.
- **Acceptance:**
  - [ ] Archived-only tags excluded from zero-use (unit test).
  - [ ] Counts recompute after delete (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### TAG-004 Tag suggestions from content

- **Parent / sub-features:** TAG-001.
- **What it does:** the tag picker suggests existing tags ranked by relevance to the current content, locally computed.
- **Rules and edge cases:**
  1. Suggestions rank by co-occurrence and text overlap; no network calls (ANL-001 rules).
  2. Recently used tags pin above suggestions.
  3. Suggestions never auto-apply; every tag is an explicit pick.
  4. Arabic content matching uses the SRH-002 normalizers.
  5. The suggestion source is stated in a one-line why next to the row.
- **Data:** Computed locally.
- **API and events:** Local ranking.
- **UI:** Suggestion rows.
- **Repo placement:** Tag picker.
- **Dependencies:** ANL-001, SRH-002, TAG-001.
- **Acceptance:**
  - [ ] No network call during suggestion (manual check).
  - [ ] Arabic overlap matches normalized fixtures (unit test).
- **Test plan:** Manual; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic normalization applies per SRH-002.

### TAG-005 Tag-based study filters

- **Parent / sub-features:** TAG-001.
- **What it does:** review and practice sessions filter by tag sets (include, exclude), saved like SRH-003 filters.
- **Rules and edge cases:**
  1. Filters combine include and exclude lists; the effective count shows before starting.
  2. Saved tag filters appear in the saved filter bar (SRH-003) with their tag icon.
  3. A filter matching zero cards refuses to start with the reason.
  4. Filters never change scheduling; they select from the due set only.
  5. Exam practice (ARE-316) uses the same filter component.
- **Data:** Saved filter rows.
- **API and events:** Review module; search routes.
- **UI:** Filter editor.
- **Repo placement:** Review; stats; settings.
- **Dependencies:** ARE-316, SRH-003, TAG-001.
- **Acceptance:**
  - [ ] Zero-match filter refused (handler test).
  - [ ] Scheduling untouched by filters (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
