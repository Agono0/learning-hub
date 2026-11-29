# 04.09 Direction and accessibility index for the page lane

An index over the entries in `04-pages-workspace`. Every entry carries its own Arabic and RTL line and its own accessibility surface; this page is the contract those lines share, the classes they fall into, and the test matrix a reviewer runs before calling the lane done. It adds no feature and no entry id, and it is not counted as an entry.

Read it with `00-entry-template.md`. Where an entry's own line is more specific than a rule here, the entry wins; where the two disagree, the disagreement is a bug in the entry.

## Part 1. The contract

1. Direction comes from one place: the interface direction setting (`ltr` or `rtl`) applied as `dir` on the document, plus a per-value direction on user text. A component never decides direction from the language of its content.
2. User text (page titles, property values, tag names, workspace names, file names, search queries) renders in its own direction with an isolating element, inside a panel that follows the interface direction. An Arabic title inside a Latin sidebar is the normal case, not an edge case.
3. Mixed-direction sentences keep punctuation attached to the right run: a title at the end of a Latin sentence is isolated so the full stop does not jump to the front.
4. Layout mirrors, geometry does not. Sidebar, drawer, split panes, indentation, drag handles, chevrons and breadcrumb separators mirror. A timeline axis, a chart axis and a minimap corner are decided per entry and are not mirrored by default.
5. Icons split into three lists held in one module: mirrored (back, forward, chevron, indent, send), not mirrored (search, trash, lock, clock, settings, star), and direction-free (shapes, pen, plus). An icon is added to a list when it is created, not judged per screen.
6. Numerals follow the interface numeral setting (`latn` or `arab`), and a value that is Latin by nature (a URL, a version, a code, an identifier, a keyboard shortcut) keeps Latin digits in both settings.
7. Dates follow the interface calendar setting (Gregorian or Hijri) and the week start setting, and a date inside a user-authored string is not reformatted.
8. Keyboard shortcuts use physical key positions, not letters, so Ctrl+K is the same physical key on an Arabic layout.
9. Focus order follows the visual order in both directions, and a test asserts the two agree after a direction switch.
10. Every state has a word, not only a color or an icon: locked, trashed, syncing, failed, offline, denied, unsaved. The word is in the accessible name.
11. Every pointer gesture has a keyboard equivalent: swipe, long press, drag to reorder, drag to resize. A gesture-only action is a defect.
12. Touch and pointer targets are at least 44 by 44 px, and two actions in one row are separate elements with separate names.
13. Live regions announce state changes that happen without a navigation: save failed, sync returned, lock arrived, import finished, result count changed. One announcement per change, polite unless it is an error.
14. Dialogs move focus in and restore it to the opener, trap focus, close on Escape, and name themselves from their heading.
15. Text zoom to 200 percent reflows without horizontal scrolling and without clipping a control. A wide table scrolls inside its own container, never the page.
16. Reduced motion is honored: no parallax, no auto-scrolling list, no animated spinner without a static progress label.

## Part 2. Surfaces by file

| File                                                      | Direction class                                                                  | Accessibility surface                                                                                       |
| --------------------------------------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `01-pages-and-tree.md`                                    | Tree indentation mirrors, title text own direction, breadcrumb separators mirror | Tree role with roving tabindex, expanded state announced, drag reorder has a keyboard alternative           |
| `02-search-tags-navigation.md`                            | Query text own direction, snippets isolated, tag chips mirror padding only       | Combobox with a live result count, saved searches as a list, operators documented in a help dialog          |
| `03-tasks-and-planner-links.md`                           | Dates follow the calendar setting, task titles own direction                     | Status changes announced, undo toast reachable by keyboard, conflict list navigable                         |
| `04-command-palette-and-quick-switcher.md`                | Palette follows interface direction, result titles isolated                      | Combobox pattern, active option announced, mode switch announced                                            |
| `05-navigation-history-and-deep-links.md`                 | Back and forward icons mirror, history list follows direction                    | Nav landmarks, current page marked `aria-current`, session restore announced                                |
| `06-page-import-export-and-print.md`                      | Printed page direction from the page setting, file names own direction           | Import progress announced, errors listed in the page not only toasted, print preview readable at zoom       |
| `07-workspace-settings-templates-and-inline-databases.md` | Setting values own direction, scope labels localized                             | Settings grouped in fieldsets, unsaved marker announced, typed confirmation error announced                 |
| `08-page-properties-locks-sidebar-trash-mobile.md`        | Property strip mirrors, drawer and swipe mirror, numerals follow the setting     | Property rows with roving tabindex, lock reason in the accessible name, swipe actions have menu equivalents |

## Part 3. Direction classes per entry group

- Mirror layout and geometry: PGS-002, PGS-086, PGS-087, PGS-088, PGS-089, PGS-140 to PGS-142, PGS-145 to PGS-150.
- Own-direction text only, no mirroring: PGS-001, PGS-003, PGS-004, PGS-005, PGS-010, PGS-011, PGS-020 to PGS-022, PGS-040 to PGS-042, PGS-050 to PGS-052, PGS-060 to PGS-072, PGS-080 to PGS-085, PGS-090 to PGS-092, PGS-100 to PGS-110, PGS-120 to PGS-130, PGS-143, PGS-144.
- Numeral and calendar rules decide the display: PGS-030 to PGS-034, PGS-083, PGS-084, PGS-091, PGS-103, PGS-148.
- Contract entries that restate this page for their file: PGS-012, PGS-073, PGS-093, PGS-111, PGS-131, PGS-151.

## Part 4. Test matrix

| Task                      | Keyboard path                                               | Announcement                                    | Pass condition                                      |
| ------------------------- | ----------------------------------------------------------- | ----------------------------------------------- | --------------------------------------------------- |
| Open a page from the tree | Tab to tree, arrows to row, Enter                           | Row name, level, expanded state                 | Focus stays in the tree until Enter                 |
| Search and open a result  | Ctrl+K, type, arrows, Enter                                 | Result count on each change, active option name | No focus loss when results refresh                  |
| Set a property value      | Tab to panel, arrows to row, Enter to edit, Escape to leave | Saving, saved, failed per row                   | Escape never discards a typed value silently        |
| Lock a page               | Menu, lock, confirm                                         | Lock level and blocked actions                  | Blocked control names include the reason            |
| Restore from trash        | Trash page, row action, confirm                             | Restored, placement                             | Placement notice names the trashed parent when used |
| Reorder a sidebar section | Focus handle, arrow keys                                    | New position and total                          | Order persists after reload                         |
| Import a file             | Import dialog, file picker, confirm                         | Progress, then result counts                    | Errors are listed in the page, not only toasted     |
| Print a page              | Print dialog                                                | none                                            | Direction and numerals match the page setting       |

Each row runs twice, once in `ltr` with a Latin interface and once in `rtl` with an Arabic interface and Arabic-Indic numerals, and a third time at 200 percent zoom. A row passes only when all three pass.

## Part 5. Review checklist

- [ ] Every entry in the lane has an Arabic and RTL line that says something specific, or says "no direction-specific behavior" with a reason.
- [ ] Every entry with a pointer gesture names its keyboard equivalent.
- [ ] Every entry with a state names the word that carries the state.
- [ ] No entry relies on color alone for a state or a validation result.
- [ ] Every icon used by the lane is on one of the three icon lists.
- [ ] Every date and every count in the lane names its numeral or calendar rule.
- [ ] The test matrix passes in both directions and at 200 percent zoom.

## Baseline

[~] `apps/web/app/layout.tsx` sets `lang="en"` and no `dir`, and `packages/core/src/a11y/wcag.ts` holds an accessibility checklist. There is no direction setting, no numeral setting and no calendar setting to read, so every rule above is a target rather than a description of current behavior.

## Sources

Our design. `../research/obsidian-inventory-12-tags-navigation.md` and `../research/obsidian-inventory-17-mobile.md` describe navigation and mobile surfaces only and are not support for any direction or accessibility rule here.

## Arabic and RTL

This page is about direction, so its own rule is the one it applies to every other page: Arabic labels keep their own direction inside a Latin sentence, numbers follow the numeral setting, and the mirrored lists above are the single source of truth for what flips.
