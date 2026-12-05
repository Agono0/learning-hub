# 07.12 Design marketplace: tools for building a theme

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/design-tokens/index.ts` (OKLab conversion, `contrastRatio`, `assertAA`, `parseCssCustomProperties`), `apps/web/app/globals.css` (palette families) and `apps/web/app/settings` (theme selection). Everything below is our design unless a Sources line says otherwise. The editor is local and free; nothing here assumes a paid design tool or service.

### MKT-1100 Theme editor basics

- **Parent / sub-features:** child of MKT-002, children MKT-1100.1 (editing model), MKT-1100.2 (scope), MKT-1100.3 (validation)
- **What it does:** The in app theme editor lets a user change the tokens of a theme, preview it on real surfaces and save it as a personal theme or a publishable package.
- **Rules and edge cases:**
  - 1. Editing is token by token from the known families; there is no raw CSS box.
  - 2. Each token row shows the current value, the inherited value and where it is used in the app.
  - 3. Editing starts from a copy of an existing theme or from the neutral default, never from a blank document.
  - 4. Validation runs on every change with the same checks as publish, so the editor cannot save something that would fail later.
  - 5. A personal theme can be saved without publishing and is stored locally plus synced.
  - 6. Publishing opens the package flow (MKT-700) with the current draft, and a draft never publishes itself.
  - 7. The editor works offline; publishing is the only step that needs a connection.
- **Data:** draft theme document.
- **API and events:** events `theme.draft.saved`.
- **UI:** token list with color swatches, a value field and a usage count.
- **Repo placement:** theme editor screen, `packages/core/src/design-tokens/index.ts` (parsing reused).
- **Dependencies:** MKT-002, MKT-100.
- **Acceptance:**
  - [ ] No raw CSS input exists.
  - [ ] Validation matches publish.
  - [ ] Drafts never publish themselves.
  - [ ] Editor works offline.
- **Test plan:** UI (edit, save draft, reopen), unit (validation parity with publish).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/design-tokens/index.ts` exposes `parseCssCustomProperties` and contrast helpers the editor can reuse; an editor screen does not exist.
- **Arabic and RTL:** The editor previews both directions side by side; token names stay as code identifiers.

### MKT-1101 Token diff view

- **Parent / sub-features:** child of MKT-1100, children MKT-1101.1 (diff), MKT-1101.2 (classification), MKT-1101.3 (preview)
- **What it does:** Before publishing, the editor shows exactly which tokens changed, added or were removed, with a before and after swatch and the version bump that follows.
- **Rules and edge cases:**
  - 1. The diff lists changed, added and removed tokens grouped by family, with counts per group.
  - 2. Each changed row shows both swatches, the contrast ratio before and after, and the usage count in the app.
  - 3. The diff classifies the change as patch, minor or major using the same rules as MKT-701, and explains the classification in one line.
  - 4. A change that breaks contrast on a used pair is flagged at the top of the diff, not buried.
  - 5. Removed tokens are shown with the pages that would fall back to neutral, by count only.
  - 6. The diff is read only; editing happens in the token list.
  - 7. The diff can be copied as text for a changelog, with token names and values only.
- **Data:** diff object computed from the previous version.
- **API and events:** none.
- **UI:** a diff panel with grouped rows and a bump badge.
- **Repo placement:** theme editor screen, core diff module.
- **Dependencies:** MKT-1100, MKT-701, MKT-004.
- **Acceptance:**
  - [ ] Grouped with counts.
  - [ ] Contrast before and after per row.
  - [ ] Classification matches the publish check.
  - [ ] Copy as text works.
- **Test plan:** unit (diff on fixtures), UI (contrast breaking change), manual script (copy the changelog).
- **Sources:** our design.
- **Baseline:** `[ ]` no diff view.
- **Arabic and RTL:** Diff labels are translated; token names and hex values stay left to right.

### MKT-1102 Palette generation from one seed

- **Parent / sub-features:** child of MKT-1100, children MKT-1102.1 (seed), MKT-1102.2 (generation), MKT-1102.3 (manual override)
- **What it does:** A user can pick one seed color and get a full working palette generated in OKLab, then adjust individual tokens by hand.
- **Rules and edge cases:**
  - 1. Generation produces every required role for light and dark from the seed, preserving hue and varying lightness in even steps.
  - 2. Generated pairs are checked against contrast targets and nudged in lightness until they pass, with the nudge count reported.
  - 3. Generation never produces more than 12 hues; accent roles derive from the seed and one optional second hue.
  - 4. Any generated token can be overridden by hand and the override survives regeneration, marked as manual.
  - 5. Regenerating from a new seed keeps manual overrides and lists them.
  - 6. The generator is deterministic: the same seed and options produce the same palette every time.
  - 7. The generated palette is a starting point, not a publish shortcut; it still goes through validation.
- **Data:** `seedColor`, `manualOverrides` set.
- **API and events:** none.
- **UI:** a seed picker with a generated palette grid and per token manual edit.
- **Repo placement:** core `packages/core/src/design-tokens/generate.ts` (new), editor screen.
- **Dependencies:** MKT-1100, MKT-1002.
- **Acceptance:**
  - [ ] Deterministic output for a seed.
  - [ ] Contrast nudges are reported.
  - [ ] Manual overrides survive regeneration.
  - [ ] Validation still runs.
- **Test plan:** unit (determinism, contrast targets), UI (regenerate with overrides).
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/design-tokens/index.ts` has OKLab math to build on; no generator exists.
- **Arabic and RTL:** Palette generation is script neutral; the preview grid shows Arabic sample text.

### MKT-1103 Contrast checker in the editor

- **Parent / sub-features:** child of MKT-1100, children MKT-1103.1 (checker), MKT-1103.2 (pairs), MKT-1103.3 (fix)
- **What it does:** The editor shows contrast ratios for the token pairs that matter as the user edits, and offers a one step fix that keeps the hue.
- **Rules and edge cases:**
  - 1. Checked pairs: body text on surface, muted text on surface, text on accent, text on card, borders on surface, focus ring on surface.
  - 2. Ratios are shown live with the threshold beside them and a pass or fail mark that is not color only.
  - 3. The fix action darkens or lightens the foreground in OKLab until it passes, moving in 2 percent lightness steps and stopping at the first pass.
  - 4. Fix never changes hue and never changes the background token.
  - 5. A fix that would need more than 8 steps is refused with a suggestion to change the background instead.
  - 6. The checker uses the same function as the app's own `contrastRatio`, so editor and runtime agree.
  - 7. Passing pairs are still listed, because a user may want to know the headroom.
- **Data:** none beyond the draft.
- **API and events:** none.
- **UI:** a pairs table with ratios, thresholds and a fix button per row.
- **Repo placement:** editor screen, reuse of `contrastRatio` from `packages/core/src/design-tokens/index.ts`.
- **Dependencies:** MKT-1100, MKT-004.
- **Acceptance:**
  - [ ] All six pairs checked.
  - [ ] Fix keeps hue and background.
  - [ ] Step limit enforced with a suggestion.
  - [ ] Same function as runtime.
- **Test plan:** unit (fix stepping, limits), UI (fail then fix a pair).
- **Sources:** our design.
- **Baseline:** `[x]` `contrastRatio` and `assertAA` exist in `packages/core/src/design-tokens/index.ts`; an editor checker does not.
- **Arabic and RTL:** Arabic sample text is used in the pair previews so shaping and weight are judged too.

### MKT-1104 Preview on real surfaces

- **Parent / sub-features:** child of MKT-1100, children MKT-1104.1 (surfaces), MKT-1104.2 (states), MKT-1104.3 (data)
- **What it does:** The editor previews the draft on real app surfaces with real sample data, so a palette is judged on a dashboard and a session screen, not on a swatch grid.
- **Rules and edge cases:**
  - 1. Preview surfaces: dashboard with widgets, a page with blocks, a session screen, the ambient screen and a printed document page.
  - 2. Each preview shows the states that matter: default, hover, focus, selected, disabled and error.
  - 3. Preview data is a fixed sample set, not the user's real content, so the preview is safe to share in a screenshot.
  - 4. Preview renders at three widths per surface with a breakpoint label.
  - 5. A surface the draft does not cover shows the neutral default with a note (MKT-1000).
  - 6. Preview updates within 100 ms of a token change.
  - 7. Preview never writes to the user's pages or settings.
- **Data:** fixed sample content per surface.
- **API and events:** none.
- **UI:** a surface switcher with a width control and a state toggle.
- **Repo placement:** editor preview components.
- **Dependencies:** MKT-1100, MKT-1000.
- **Acceptance:**
  - [ ] Five surfaces preview.
  - [ ] All six states visible.
  - [ ] Sample data only.
  - [ ] Uncovered surfaces show neutral with a note.
- **Test plan:** visual (each surface, light and dark), UI (update latency), handler check (no writes).
- **Sources:** our design.
- **Baseline:** `[ ]` no preview surfaces.
- **Arabic and RTL:** Each preview can be flipped to RTL with Arabic sample text.

### MKT-1105 Undo and history in the editor

- **Parent / sub-features:** child of MKT-1100, children MKT-1105.1 (undo), MKT-1105.2 (history), MKT-1105.3 (restore)
- **What it does:** Every token change is undoable, and a short local history lets the user step back to an earlier state of the draft.
- **Rules and edge cases:**
  - 1. Undo and redo cover at least 50 steps and are bound to the platform's usual shortcuts.
  - 2. A step is one token change or one batch (a palette generation counts as one step).
  - 3. History keeps the last 20 saved drafts locally with a timestamp and the change count.
  - 4. Restoring a draft asks once and keeps the current draft as a new history entry, so nothing is lost.
  - 5. History is local to the device and never synced or published.
  - 6. History entries older than 30 days are dropped at start.
  - 7. Closing the editor with unsaved changes asks once, and the draft autosaves every 10 seconds so the question is rare.
- **Data:** local history stack.
- **API and events:** none.
- **UI:** undo and redo buttons plus a history list in the editor menu.
- **Repo placement:** editor state module.
- **Dependencies:** MKT-1100.
- **Acceptance:**
  - [ ] 50 undo steps.
  - [ ] Palette generation is one step.
  - [ ] Restore keeps the current draft.
  - [ ] Autosave every 10 seconds.
- **Test plan:** UI (undo chain, restore), unit (history trimming).
- **Sources:** our design.
- **Baseline:** `[ ]` no editor history.
- **Arabic and RTL:** History entries show the token name only; labels are translated.

### MKT-1106 Drafts versus published versions

- **Parent / sub-features:** child of MKT-1100, children MKT-1106.1 (draft), MKT-1106.2 (publish), MKT-1106.3 (divergence)
- **What it does:** A theme can have a draft that differs from its published version, and the editor states clearly which one the user is looking at and what publishing will change.
- **Rules and edge cases:**
  - 1. The editor header names the state: draft with unsaved changes, draft saved, or published version.
  - 2. Publishing shows the diff (MKT-1101) and the version bump before confirming.
  - 3. A published theme edited locally creates a draft; the published version stays live for other users.
  - 4. Discarding a draft restores the published version exactly and says how many changes are lost.
  - 5. A draft can be exported as a package without publishing, for personal use.
  - 6. Only one draft exists per theme per user; opening the editor on another device with a draft asks which to keep.
  - 7. A draft never affects how the user's own app looks until they apply it, which is a separate action.
- **Data:** `draft` and `published` documents side by side.
- **API and events:** events `theme.draft.discarded`.
- **UI:** a state label in the header and publish, discard and apply actions.
- **Repo placement:** theme editor, theme store.
- **Dependencies:** MKT-1100, MKT-700.
- **Acceptance:**
  - [ ] State is always named.
  - [ ] Publishing shows diff and bump.
  - [ ] Discard restores exactly with a count.
  - [ ] Draft and applied theme are separate.
- **Test plan:** UI (publish, discard, apply), handler (two device draft conflict).
- **Sources:** our design.
- **Baseline:** `[ ]` no draft model.
- **Arabic and RTL:** State labels are translated; the header mirrors.
