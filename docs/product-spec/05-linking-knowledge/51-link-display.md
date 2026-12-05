# 05.51 Link text and display options

**Status:** reachable - `packages/core/src/knowledge/link-display.ts` exists and the import graph reaches it; `packages/core/tests/link-display.test.ts` imports it; not driven in a browser.

How a link looks in text: title, alias, custom text, or card.

Research: `../research/obsidian-inventory-04-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- Links show the target title; display variants are not specified.

### KNW-640 [ ] Display modes

- **Parent / sub-features:** parent KNW-640. Children .1 rules, .2 states, .3 errors.
- **What it does:** Modes are title, alias, custom text and card.
- **Rules and edge cases:**
  1. Modes are title, alias, custom text and card.
  2. Default is title.
  3. Custom text is up to 120 characters.
  4. A renamed target updates title mode links only.
  5. Card mode shows icon, title and one line.
  6. Mode is stored per link.
  7. Switching mode keeps the target.
  8. Plain markdown export writes the pipe form for custom text.
- **Data:** link attributes in note content.
- **API and events:** none.
- **UI:** link menu with display choice.
- **Repo placement:** `packages/editor/src/link-display.ts` (new).
- **Dependencies:** wiki link syntax (05.14)
- **Acceptance:**
  - [ ] Custom over 120 is refused.
  - [ ] Rename updates title mode only.
  - [ ] Export keeps custom text.
- **Test plan:** display tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [x] rules 1 to 8 in `packages/core/src/knowledge/link-display.ts`: `DISPLAY_MODES` is the closed list of title, alias, custom text and card with title as the default (rules 1 and 2), `setCustomText` refuses text over 120 characters and text that is only spaces instead of cutting it (rule 3), `afterRename` updates a title mode link and leaves alias, custom and card links on the text the writer chose (rule 4), `cardParts` returns icon, title and one line (rule 5), the mode is a value on the link and `setMode` changes only the mode so the target is kept (rules 6 and 7), and `toMarkdown` writes the pipe form for custom and alias text (rule 8). The spec names `packages/editor/src/link-display.ts`, but this repo has no `packages/editor` package, so the module lives in core with the other pure helpers. Labels are in the lane A4 catalog in EN and AR. [ ] the link menu that switches modes is not built.
- **Arabic and RTL:** Link text keeps its own direction.

### KNW-641 [ ] Missing and private targets

- **Parent / sub-features:** parent KNW-640. Children .1 rules, .2 states, .3 errors.
- **What it does:** A missing target shows the title text in a broken style.
- **Rules and edge cases:**
  1. A missing target shows the title text in a broken style.
  2. A private target shows Private note with a lock.
  3. Neither leaks the real title.
  4. Card mode degrades to inline for these.
  5. A fix action offers creating the note.
  6. The broken style is not color only.
  7. Screen readers read broken link.
  8. The state clears when the target appears.
- **Data:** none.
- **API and events:** none.
- **UI:** states in editor.
- **Repo placement:** `packages/editor/src/link-states.ts` (new).
- **Dependencies:** knowledge integrity (05.28)
- **Acceptance:**
  - [ ] No title leak.
  - [ ] Not color only.
  - [ ] State clears on create.
- **Test plan:** state tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [x] rules 1, 2, 3, 4, 6 and 7 in `packages/core/src/knowledge/link-states.ts`: `targetView` marks a missing target broken and keeps the text the writer typed, shows a private target as the translated private label with a lock and never the real title (rules 1, 2 and 3), `cardAllowed` is false for both so card mode degrades to inline (rule 4), `offersFix` is true for a missing target and false for a private one (rule 5), the broken state carries a word and a screen reader key rather than colour alone (rule 6 and the screen reader rule), and `stateAfterTargetAppears` clears it when the target resolves (rule 8). [ ] the editor rendering and the create-note action are not built.
- **Arabic and RTL:** Lock icon on inline start.

### KNW-642 [ ] Link style settings

- **Parent / sub-features:** parent KNW-640. Children .1 rules, .2 states, .3 errors.
- **What it does:** Style options are plain, underline and chip.
- **Rules and edge cases:**
  1. Style options are plain, underline and chip.
  2. Link color follows theme tokens with 4.5 to 1 contrast.
  3. Visited style is optional.
  4. External links get a small icon.
  5. Style is a per person setting.
  6. Reading mode can override.
  7. Print uses underline.
  8. Settings apply without reload.
- **Data:** `user_settings.link_style`.
- **API and events:** settings patch.
- **UI:** settings select.
- **Repo placement:** `apps/web/src/lib/link-style.ts` (new).
- **Dependencies:** reading modes (04.14)
- **Acceptance:**
  - [ ] Contrast tests pass.
  - [ ] Print is underlined.
  - [ ] No reload needed.
- **Test plan:** style tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Icons flip with direction.

### KNW-643 [ ] Copy and paste of links

- **Parent / sub-features:** parent KNW-640. Children .1 rules, .2 states, .3 errors.
- **What it does:** Copy keeps the link with display mode.
- **Rules and edge cases:**
  1. Copy keeps the link with display mode.
  2. Paste into another workspace keeps text but not target.
  3. Paste of a plain URL to a note in this app becomes a wiki link when chosen.
  4. Paste of a note URL from another workspace becomes a cross workspace link.
  5. Undo reverts the conversion.
  6. Conversion shows a small prompt first time.
  7. Large paste of 200 links converts in one step.
  8. Failures keep the original text.
- **Data:** none.
- **API and events:** none.
- **UI:** paste prompt.
- **Repo placement:** `packages/editor/src/link-paste.ts` (new).
- **Dependencies:** cross workspace links (KNW-450)
- **Acceptance:**
  - [ ] Cross workspace paste keeps text only.
  - [ ] Undo reverts conversion.
  - [ ] Failure keeps text.
- **Test plan:** paste tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.

### KNW-644 [ ] Link tooltips and titles

- **Parent / sub-features:** parent KNW-640. Children .1 rules, .2 states, .3 errors.
- **What it does:** Hover shows the preview card, not a native tooltip.
- **Rules and edge cases:**
  1. Hover shows the preview card, not a native tooltip.
  2. Touch long press shows the card.
  3. The accessible name is the display text plus target kind.
  4. An external link names the domain.
  5. Tooltips never contain private titles.
  6. Keyboard users get the card on focus after 400 ms.
  7. Cards close with Escape.
  8. Behavior matches KNW-570 timing.
- **Data:** none.
- **API and events:** none.
- **UI:** card trigger.
- **Repo placement:** `apps/web/src/components/knowledge/LinkLabel.tsx` (new).
- **Dependencies:** link hover previews (KNW-570)
- **Acceptance:**
  - [ ] Accessible name includes kind.
  - [ ] No private titles.
  - [ ] Escape closes.
- **Test plan:** label tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Names are translated.
