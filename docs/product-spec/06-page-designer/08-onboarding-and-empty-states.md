# 06.08 Page designer: first run, empty states and recovery

**Status:** reachable - `apps/web/app/page.tsx` exists and the import graph reaches it; `packages/core/tests/designer-levels.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/page.tsx` (Today dashboard), `apps/web/src/ui/index.ts` (EmptyState and Skeleton components) and `apps/web/src/components/dashboard/widgets.tsx`. Entries below are our design unless a Sources line says otherwise.

### DSG-700 First run on the dashboard

- **Parent / sub-features:** child of DSG-003, children DSG-700.1 (default layout), DSG-700.2 (tour), DSG-700.3 (dismissal)
- **What it does:** A new account opens on a working default dashboard, not an empty grid, and sees a short optional tour of three actions: add a widget, move one, save.
- **Rules and edge cases:**
  - 1. The default layout is a shipped `LayoutDoc` with the widgets that work with no data, each in an honest empty state.
  - 2. The tour is three steps, each attached to a real control, and can be skipped at any step.
  - 3. The tour never blocks interaction and never repeats after dismissal, which is stored per account.
  - 4. A returning user who deleted every widget sees the empty state (DSG-701), not the tour again.
  - 5. The tour does not run for users who arrive with imported data.
  - 6. Reduced motion removes the tour highlight animation but keeps the steps.
  - 7. The default layout can be restored at any time from the layout menu.
- **Data:** `user_prefs.tour_seen json`; the default layout ships in the app bundle.
- **API and events:** none.
- **UI:** a coach mark anchored to the Customize button, the catalog and the Save button.
- **Repo placement:** `apps/web/src/components/designer/FirstRunTour.tsx` (new), default layout in `packages/core/src/designer/defaults.ts` (new).
- **Dependencies:** DSG-003, DSG-004, DSG-008.
- **Acceptance:**
  - [ ] New accounts see a populated default dashboard.
  - [ ] The tour is skippable and never repeats.
  - [ ] Reduced motion keeps the steps without animation.
  - [ ] The default can be restored.
- **Test plan:** UI (first run on a fresh account), visual (default layout at three widths), manual script (skip the tour and reload).
- **Sources:** our design.
- **Baseline:** `[~]` the Today page renders a fixed widget list; there is no default layout document or tour.
- **Arabic and RTL:** The tour text is translated and coach marks anchor to mirrored controls; the first step points at the button on the reading side.

### DSG-701 Empty layout guidance

- **Parent / sub-features:** child of DSG-700, children DSG-701.1 (message), DSG-701.2 (suggestions), DSG-701.3 (shortcuts)
- **What it does:** An empty layout explains what a layout is for and offers three concrete starts: a template, a single recommended widget, or the catalog.
- **Rules and edge cases:**
  - 1. The message is two sentences at most and names the benefit, not the mechanism.
  - 2. The three suggestions are chosen by what the account actually has: no decks means no due cards suggestion.
  - 3. Each suggestion is one click and creates a valid layout with a working widget.
  - 4. The empty state appears only in edit mode or when the layout truly has zero placements; a layout with hidden widgets is not empty.
  - 5. A read-only viewer of an empty layout sees a short "nothing here yet" line without edit actions.
  - 6. The empty state is not shown while data is loading; the skeleton shows instead.
  - 7. Dismissing the empty state hides the suggestions but keeps the catalog button.
- **Data:** none.
- **API and events:** none.
- **UI:** a centred block with a title, one sentence, three buttons and a quieter link to the catalog.
- **Repo placement:** `apps/web/src/components/designer/EmptyLayout.tsx` (new), tests `apps/web/tests/designer-empty.test.tsx` (new).
- **Dependencies:** DSG-700, DSG-004, DSG-008.
- **Acceptance:**
  - [ ] Suggestions depend on account data.
  - [ ] Each suggestion produces a working layout.
  - [ ] Loading shows a skeleton, not the empty state.
  - [ ] Viewers see no edit actions.
- **Test plan:** UI (three account states), visual (empty state in both themes), manual script (dismiss and reload).
- **Sources:** our design.
- **Baseline:** `[~]` `EmptyState` exists in the UI kit; the designer does not use it.
- **Arabic and RTL:** Text is translated and short enough for Arabic at 320 px; buttons mirror.

### DSG-702 Template gallery states

- **Parent / sub-features:** child of DSG-008, children DSG-702.1 (loading), DSG-702.2 (empty), DSG-702.3 (error)
- **What it does:** The template gallery shows skeletons while loading, a clear empty state when a filter matches nothing, and an error state with retry when the built-in pack cannot load.
- **Rules and edge cases:**
  - 1. Skeletons match the final card size so the grid does not jump.
  - 2. An empty filter result names the filter and offers Clear filters.
  - 3. A built-in pack that fails to load shows a retry and a link to the marketplace for layouts.
  - 4. Each card shows name, a preview thumbnail and the number of pages it creates.
  - 5. Applying a template shows a preview of what will be created before writing.
  - 6. A template that needs prompts opens the prompt form (DSG-401) instead of applying directly.
  - 7. Offline, built-in templates still work; marketplace templates are hidden with a note.
- **Data:** none.
- **API and events:** none.
- **UI:** a grid of cards with a filter bar and a preview sheet.
- **Repo placement:** `apps/web/src/components/designer/TemplateGallery.tsx` (new).
- **Dependencies:** DSG-008, DSG-400, DSG-401.
- **Acceptance:**
  - [ ] Skeleton and card sizes match.
  - [ ] Empty and error states are distinct.
  - [ ] Preview precedes writing.
  - [ ] Offline shows built-in templates only.
- **Test plan:** UI (loading, empty, error, offline), visual (grid at three widths).
- **Sources:** our design.
- **Baseline:** `[ ]` no template gallery for layouts.
- **Arabic and RTL:** Template names and descriptions are translated; cards mirror and previews render in the template's own direction.

### DSG-703 Progressive disclosure of advanced controls

- **Parent / sub-features:** child of DSG-003, children DSG-703.1 (levels), DSG-703.2 (reveal), DSG-703.3 (reset)
- **What it does:** Basic editing shows only the controls most people need, and advanced controls (alignment, tidy up, config JSON, per breakpoint positions) appear after the user turns them on or uses the related action once.
- **Rules and edge cases:**
  - 1. Levels are basic, standard and advanced, chosen by the user and remembered per device.
  - 2. Basic shows add, move, resize, settings and save; standard adds alignment, distribute and tidy up; advanced adds per breakpoint positions and config inspection.
  - 3. Using an action that lives at a higher level once offers to raise the level, with a one click accept.
  - 4. The level never hides a control that is the only way to fix a blocking accessibility issue (DSG-306).
  - 5. Raising and lowering the level never changes the layout.
  - 6. The setting is discoverable in the edit bar menu and documented in the help sheet.
  - 7. A shared layout opened by a viewer uses the owner's level for display only; the viewer's own level applies to their own layouts.
- **Data:** `lh.designer.level` in local storage.
- **API and events:** none.
- **UI:** an edit bar menu entry with three radio options and a one line explanation each.
- **Repo placement:** `apps/web/src/components/designer/LevelControl.tsx` (new), `packages/core/src/designer/levels.ts` (new).
- **Dependencies:** DSG-003, DSG-102, DSG-306.
- **Acceptance:**
  - [ ] Each level shows exactly its listed controls.
  - [ ] Blocking accessibility fixes are always reachable.
  - [ ] Changing the level never edits the layout.
  - [ ] The setting is documented in help.
- **Test plan:** UI (each level), accessibility check (fix reachable at basic), manual script (raise level from an action).
- **Sources:** our design.
- **Baseline:** `[ ]` no level model.
- **Arabic and RTL:** Level names and explanations are translated; the menu mirrors.

### DSG-704 Inline help and documentation links

- **Parent / sub-features:** child of DSG-102, children DSG-704.1 (help sheet), DSG-704.2 (context help), DSG-704.3 (offline)
- **What it does:** Help is available inside the designer: a shortcut sheet, a short explanation per control and links to the token documentation (MKT-406) and layout format reference.
- **Rules and edge cases:**
  - 1. Every settings field can carry a help text of at most 200 characters, shown in a tooltip and in the sheet.
  - 2. The help sheet is searchable and lists shortcuts, concepts and links.
  - 3. Help content ships with the app and works offline; external links are marked as external and open in a new tab.
  - 4. Help never covers the control it explains and is dismissible with Escape.
  - 5. Tooltips appear on focus as well as hover, so keyboard users get them.
  - 6. The sheet lists the app version so a user can report against it.
  - 7. A missing help text is a build warning for first party widgets, not a runtime error.
- **Data:** help strings in the i18n bundle.
- **API and events:** none.
- **UI:** a question mark button in the panel header and a help sheet opened with `?`.
- **Repo placement:** `apps/web/src/components/designer/HelpSheet.tsx` (new), help strings in the i18n bundle.
- **Dependencies:** DSG-600, DSG-102, MKT-406.
- **Acceptance:**
  - [ ] Tooltips appear on focus.
  - [ ] Help works offline.
  - [ ] Missing help text warns at build.
  - [ ] The sheet shows the app version.
- **Test plan:** UI (tooltip on focus), accessibility audit, manual script (open help offline).
- **Sources:** our design.
- **Baseline:** `[ ]` no in app designer help.
- **Arabic and RTL:** Help text is translated; the sheet mirrors and the tooltip follows the pointer in both directions.

### DSG-705 Recovering a broken layout

- **Parent / sub-features:** child of DSG-404, children DSG-705.1 (detection), DSG-705.2 (safe mode), DSG-705.3 (repair)
- **What it does:** If a layout cannot render or a design makes the app unusable, the user can reach a safe mode that loads the default layout and offers to repair the broken one.
- **Rules and edge cases:**
  - 1. Safe mode is reachable from the URL flag `?safe=1`, from the error banner and from Settings, Appearance, Reset layout.
  - 2. Safe mode loads the shipped default layout and the default theme, regardless of stored settings.
  - 3. The broken layout is kept, not deleted, and listed for repair with the parse error summary.
  - 4. Repair offers: remove unsupported widgets, reset widget configs to defaults, or delete the layout.
  - 5. Repair actions are listed with what they will remove before applying.
  - 6. After a repair the user returns to the layout with a short summary of what changed.
  - 7. Safe mode works offline and does not require sign in state beyond the local session.
- **Data:** none.
- **API and events:** event `layout.safe_mode.entered`.
- **UI:** a plain page with a short explanation, the repair list and a link back.
- **Repo placement:** page `apps/web/app/safe/page.tsx` (new), `apps/web/src/lib/safe-mode.ts` (new).
- **Dependencies:** DSG-404, MKT-003.
- **Acceptance:**
  - [ ] Safe mode is reachable without a working layout.
  - [ ] Nothing is deleted without confirmation.
  - [ ] Repair lists what it removes.
  - [ ] Safe mode works offline.
- **Test plan:** UI (broken layout fixtures), manual script (corrupt stored layout and open `?safe=1`).
- **Sources:** our design.
- **Baseline:** `[ ]` no safe mode.
- **Arabic and RTL:** The page is translated and mirrors; the flag and identifiers stay LTR.
