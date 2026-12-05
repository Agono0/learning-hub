# 06.07 Page designer: widget settings panels

**Status:** reachable - `apps/web/src/components/dashboard/widgets.tsx` exists and the import graph reaches it; `packages/core/tests/designer-config-io.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/components/dashboard/widgets.tsx` (widgets have no settings panel today) and `apps/web/src/ui/index.ts` (shared form controls: toggle, select, text field). Entries below are our design unless a Sources line says otherwise.

### DSG-600 Settings form generated from a schema

- **Parent / sub-features:** child of DSG-006, children DSG-600.1 (field mapping), DSG-600.2 (layout), DSG-600.3 (groups)
- **What it does:** A widget declares a config schema and the designer generates its settings panel: one row per field, grouped by section, with the control type chosen from the schema.
- **Rules and edge cases:**
  - 1. Field types map to controls: boolean to a switch, enum to a select or segmented control, number to a stepper with bounds, string to a text field, color to a token picker, date to a date field.
  - 2. Field order follows the schema declaration order, and a `section` key groups fields under a heading.
  - 3. Labels and help text come from the widget's string table with an Arabic entry required for every label.
  - 4. A field marked `advanced` sits under a collapsed "Advanced" group, closed by default.
  - 5. Bounds from the schema become control limits and are also validated on save.
  - 6. A field with a default shows a reset arrow when changed from the default.
  - 7. A schema with an unsupported field type fails registration with the field name, rather than rendering a raw text box.
- **Data:** `configSchema` per widget; no table.
- **API and events:** none.
- **UI:** a right side panel with sections, 8 px row rhythm and inline help as a question mark with a tooltip.
- **Repo placement:** core `packages/core/src/designer/forms.ts` (new), component `apps/web/src/components/designer/SettingsForm.tsx` (new), test `packages/core/tests/designer-forms.test.ts` (new).
- **Dependencies:** DSG-006, DSG-005.
- **Acceptance:**
  - [ ] Every supported field type renders the right control.
  - [ ] Unsupported types fail registration with the field name.
  - [ ] Bounds appear in the control and in validation.
  - [ ] Reset per field works.
- **Test plan:** unit (schema to field mapping), UI (a widget with eight field types), visual (panel at three widths).
- **Sources:** our design.
- **Baseline:** `[ ]` no settings panels exist.
- **Arabic and RTL:** Every label and help text has an Arabic entry; the panel sits on the left in RTL and control order mirrors.

### DSG-601 Pickers for databases, views and properties

- **Parent / sub-features:** child of DSG-600, children DSG-601.1 (database), DSG-601.2 (view), DSG-601.3 (property)
- **What it does:** Settings fields that need a database, a view or a property open a picker scoped to what the user can read, with search and recent choices.
- **Rules and edge cases:**
  - 1. The database picker lists databases and pages the user can read, with a type badge, and searches names in both languages.
  - 2. The view picker is limited to views of the chosen database and includes the default table view.
  - 3. The property picker is limited to properties whose type matches the field (a date field for a date setting) and marks computed properties as read only.
  - 4. Recent choices appear first per user and are stored locally.
  - 5. A deleted or unreadable choice shows as "unavailable" in the field with a Rechoose action, rather than an empty select.
  - 6. Pickers never create a database or a property as a side effect.
  - 7. A picker with more than 200 options switches to server side search with the same ordering.
- **Data:** none.
- **API and events:** list routes for databases, views and properties; no writes.
- **UI:** a searchable popover with keyboard navigation, type badges and a footer showing the current selection.
- **Repo placement:** component `apps/web/src/components/designer/EntityPicker.tsx` (new), tests `apps/web/tests/entity-picker.test.tsx` (new).
- **Dependencies:** DSG-501, DBS-003.
- **Acceptance:**
  - [ ] Pickers list only readable entities.
  - [ ] Property types are filtered.
  - [ ] Unavailable choices are explained.
  - [ ] No side effect writes.
- **Test plan:** UI (each picker, keyboard), handler (read permission), manual script (delete a view after choosing it).
- **Sources:** our design.
- **Baseline:** `[ ]` no pickers.
- **Arabic and RTL:** Names render in their own direction; the popover mirrors and search accepts Arabic.

### DSG-602 Validation and error display in settings

- **Parent / sub-features:** child of DSG-600, children DSG-602.1 (field errors), DSG-602.2 (cross field), DSG-602.3 (save blocking)
- **What it does:** Invalid settings are shown at the field that caused them, with a short reason, and a save with any invalid field is blocked with focus moved to the first problem.
- **Rules and edge cases:**
  - 1. A field validates on blur and on change after the first error, never on first keystroke.
  - 2. Cross field rules (a minimum above a maximum, a date range reversed) attach the error to the second field and name the first.
  - 3. Save is disabled while any field is invalid, and the disabled reason lists the count of problems.
  - 4. Server side validation errors map back to the field by path; an unmatched path shows in a summary at the top.
  - 5. Errors never clear the user's typed value; the value stays for correction.
  - 6. Error text is one sentence with a fix, for example "Minimum must be 1 or more and below the maximum of 12".
  - 7. Error messages have a stable code so tests and support can match them.
- **Data:** none.
- **API and events:** save returns field errors as `{ path, code, message }`.
- **UI:** red text under the field, a summary at the top of the panel, and focus moved to the first error on save.
- **Repo placement:** core `packages/core/src/designer/validation.ts` (new), tests `packages/core/tests/designer-validation.test.ts` (new).
- **Dependencies:** DSG-600, DSG-504.
- **Acceptance:**
  - [ ] Errors appear at the right field with a code.
  - [ ] Cross field errors name both fields.
  - [ ] Save is blocked and focus moves.
  - [ ] Typed values are never cleared.
- **Test plan:** unit (rules and codes), UI (blur and save paths), accessibility check (error association).
- **Sources:** our design.
- **Baseline:** `[ ]` no settings validation.
- **Arabic and RTL:** Messages are translated and read as whole sentences in Arabic; codes stay LTR.

### DSG-603 Live preview and reset in settings

- **Parent / sub-features:** child of DSG-600, children DSG-603.1 (preview), DSG-603.2 (debounce), DSG-603.3 (reset all)
- **What it does:** Settings changes preview on the widget in place before they are committed, with a short debounce, and the panel offers Reset to defaults for the whole widget.
- **Rules and edge cases:**
  - 1. The preview applies to the single widget being edited, not the whole layout, and never saves.
  - 2. Preview updates debounce at 200 ms for text fields and are immediate for switches and selects.
  - 3. Closing the panel without saving restores the last saved config, including after a preview that fetched data.
  - 4. Reset to defaults asks once and is one undoable step.
  - 5. A preview that would fetch remote data for a binding the user just chose waits until the panel is saved, so typing a search does not fire requests.
  - 6. A widget that cannot preview safely (heavy 3D) shows a static placeholder and a note.
  - 7. The panel header shows "Unsaved changes" while a preview differs from the saved config.
- **Data:** none.
- **API and events:** none.
- **UI:** panel footer with Save, Cancel and Reset; the widget shows a subtle outline while previewing.
- **Repo placement:** `apps/web/src/components/designer/SettingsPanelFooter.tsx` (new), hook `apps/web/src/components/designer/useConfigDraft.ts` (new).
- **Dependencies:** DSG-600, DSG-502.
- **Acceptance:**
  - [ ] Preview never saves.
  - [ ] Cancel restores the saved config exactly.
  - [ ] Reset is undoable.
  - [ ] Binding changes do not fetch while typing.
- **Test plan:** unit (draft reducer), UI (preview and cancel), manual script (cancel after a preview).
- **Sources:** our design.
- **Baseline:** `[ ]` no settings panel.
- **Arabic and RTL:** Footer actions mirror with Save leading; the outline color meets contrast in both modes.

### DSG-604 Finding a setting across widgets

- **Parent / sub-features:** child of DSG-600, children DSG-604.1 (search), DSG-604.2 (jump), DSG-604.3 (scope)
- **What it does:** A search field in the designer finds a setting by name across the current layout's widgets and opens that widget's panel at the field.
- **Rules and edge cases:**
  - 1. Search matches field labels, section names and widget titles in English and Arabic.
  - 2. Results list the widget, the section and the field, and selecting one selects the widget and scrolls the field into view with focus.
  - 3. Scope is the current layout only; a separate action searches all layouts and lists matches without opening them.
  - 4. A search with no results suggests the closest label by edit distance and shows it as "did you mean".
  - 5. Search never changes a setting and never opens a panel in edit mode if the layout is read only.
  - 6. The field is highlighted for 2 seconds after the jump, without animation under reduced motion.
  - 7. Search history stays local and is cleared on sign out.
- **Data:** none.
- **API and events:** none.
- **UI:** a search field in the designer toolbar with a result list grouped by widget.
- **Repo placement:** component `apps/web/src/components/designer/SettingsSearch.tsx` (new), core `packages/core/src/designer/settings-index.ts` (new).
- **Dependencies:** DSG-600, DSG-102.
- **Acceptance:**
  - [ ] Search covers labels, sections and widget titles in both languages.
  - [ ] Jump selects the widget and focuses the field.
  - [ ] Read only layouts do not open panels.
  - [ ] No results offers a suggestion.
- **Test plan:** unit (index and fuzzy match), UI (jump path), accessibility check (focus after jump).
- **Sources:** our design.
- **Baseline:** `[ ]` no settings search.
- **Arabic and RTL:** Arabic labels are indexed with their own normalization (alef forms and taa marbuta) so a plain typed query matches.

### DSG-605 Config inspection and import

- **Parent / sub-features:** child of DSG-600, children DSG-605.1 (view), DSG-605.2 (import), DSG-605.3 (safety)
- **What it does:** An advanced user can view a widget's config as JSON and paste a replacement, with validation and no way to inject code.
- **Rules and edge cases:**
  - 1. The view is read only and pretty printed, capped at 64 KB with a note when truncated.
  - 2. Import parses, validates with the widget schema and the config version migration, then shows a diff of changed keys before applying.
  - 3. JSON containing functions, `__proto__`, `constructor` or prototype keys is refused.
  - 4. Import is one undoable step and never touches other widgets.
  - 5. The feature is behind an advanced toggle that is off by default and remembered per device.
  - 6. Errors name the JSON path and the expected type.
  - 7. Exporting the config writes a file only when the user asks, and it never includes fetched data.
- **Data:** none.
- **API and events:** none.
- **UI:** a dialog with a code area, a validate action and a diff view.
- **Repo placement:** component `apps/web/src/components/designer/ConfigInspector.tsx` (new), core `packages/core/src/designer/config-io.ts` (new).
- **Dependencies:** DSG-504, DSG-602.
- **Acceptance:**
  - [ ] Prototype keys are refused.
  - [ ] Import shows a diff before applying.
  - [ ] Import is undoable.
  - [ ] Export contains no fetched data.
- **Test plan:** unit (hostile JSON fixtures), UI (import and diff), manual script (import an old version config).
- **Sources:** our design.
- **Baseline:** `[ ]` no config inspector.
- **Arabic and RTL:** The dialog mirrors but the code area stays LTR with a monospace font.

### DSG-606 Settings panel accessibility

- **Parent / sub-features:** child of DSG-600, children DSG-606.1 (structure), DSG-606.2 (announcements), DSG-606.3 (focus return)
- **What it does:** The settings panel is a labelled dialog region with grouped fields, announced errors, and focus that returns to the widget when the panel closes.
- **Rules and edge cases:**
  - 1. The panel is a complementary region with an accessible name of the widget title plus "settings".
  - 2. Sections are fieldsets with legends; each control has a label associated by id, not by placeholder.
  - 3. Errors are announced when they appear and are referenced by the control through `aria-describedby`.
  - 4. Closing the panel returns focus to the widget that opened it; if that widget was removed, focus goes to the nearest surviving widget.
  - 5. The panel traps focus only while it is modal on narrow screens; on wide screens it is non modal and Tab continues into the layout.
  - 6. Every control is reachable and operable with the keyboard, including the color picker, which also accepts typed values.
  - 7. The panel scrolls independently and keeps the focused control visible.
- **Data:** none.
- **API and events:** none.
- **UI:** a panel with a header, sections and a footer; a close button with an accessible name.
- **Repo placement:** component `apps/web/src/components/designer/SettingsPanel.tsx` (new), tests `apps/web/tests/settings-panel-a11y.test.tsx` (new).
- **Dependencies:** DSG-600, DSG-300, DSG-602.
- **Acceptance:**
  - [ ] Panel has an accessible name and grouped sections.
  - [ ] Errors are announced and described by the control.
  - [ ] Focus returns on close.
  - [ ] Modal behavior only on narrow screens.
- **Test plan:** keyboard script, screen reader walk, accessibility audit.
- **Sources:** our design.
- **Baseline:** `[ ]` no settings panel.
- **Arabic and RTL:** The panel mirrors; labels and errors are translated and read as full Arabic sentences.

### DSG-607 Undo for settings changes

- **Parent / sub-features:** child of DSG-104, children DSG-607.1 (entry), DSG-607.2 (grouping), DSG-607.3 (announcement)
- **What it does:** Each saved settings change is one history entry, so a wrong setting is one undo away, with an announcement naming the widget and the field.
- **Rules and edge cases:**
  - 1. A save creates one entry covering every field changed in that panel session, not one per field.
  - 2. Undo restores the previous config exactly, including fields that were reset to defaults.
  - 3. A settings entry is labelled with the widget title and the number of fields changed.
  - 4. Undo after a panel close works from the edit bar and the keyboard shortcut, with the same 50 entry cap as other edits.
  - 5. Redo after an undo of settings restores the new config, and a later edit clears the redo branch.
  - 6. The announcement is polite and says what was undone, for example "Undid settings for Due cards, 3 fields".
  - 7. Undo never fires a data refetch for a binding that did not change.
- **Data:** history entries from DSG-104 with kind `config`.
- **API and events:** none.
- **UI:** undo and redo entries show the settings label in the history list.
- **Repo placement:** hook `apps/web/src/components/designer/use-designer-history.ts` (extended), test `packages/core/tests/designer-history-config.test.ts` (new).
- **Dependencies:** DSG-104, DSG-600.
- **Acceptance:**
  - [ ] One entry per save session.
  - [ ] Undo restores exactly.
  - [ ] Labels name the widget and field count.
  - [ ] No refetch for unchanged bindings.
- **Test plan:** unit (entry grouping), UI (undo and redo), accessibility check (announcement).
- **Sources:** our design.
- **Baseline:** `[ ]` no settings history.
- **Arabic and RTL:** Announcements and history labels are translated with locale digits for the field count.
