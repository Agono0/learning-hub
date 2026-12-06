# 13.192 Remote content display in notes (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RMU-001, RMU-002, RMU-003, RMU-004, RMU-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RMU block: how notes handle remote content (linked images and embeds), the loading choices, privacy behavior and offline display. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RMU-001 Remote content loading choices

- **Parent / sub-features:** Parent surface: Settings -> Privacy -> Remote content.
- **What it does:** notes can reference remote images and embeds; the learner chooses when remote content loads: always, on Wi-Fi only, or never.
- **Rules and edge cases:**
  1. Choices: always load, Wi-Fi only, never load; default Wi-Fi only, documented.
  2. The choice applies app-wide to note content; per-item override is out of scope, stated.
  3. The setting lives beside other privacy choices and explains the tracking risk in one plain line.
  4. The choice persists per device and can sync with settings sync (SYN rules).
  5. Changes apply to content rendered after the change; already-loaded items stay, stated.
- **Data:** Per-device loading choice.
- **API and events:** Local persistence; sync.
- **UI:** Loading picker.
- **Repo placement:** Settings -> Privacy -> Remote content.
- **Dependencies:** STG-001, SYN-001, and the privacy section rules.
- **Acceptance:**
  - [ ] Choice application (UI test).
  - [ ] Persistence (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design; platform web-content knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Picker strings localize.

### RMU-002 Blocked content placeholders

- **Parent / sub-features:** Parent surface: Settings -> Privacy -> Remote content.
- **What it does:** when remote content is blocked, the note shows a labeled placeholder that can load the item on demand.
- **Rules and edge cases:**
  1. The placeholder shows the content type and host domain, never a broken-image icon alone, tested.
  2. Tapping the placeholder offers to load just that item; the global choice stays unchanged (RMU-001), tested.
  3. Placeholders never auto-load on scroll or hover, enforced.
  4. The placeholder states why the content is blocked in one line, localized.
  5. Layout reserves the item's space where dimensions are known, avoiding jumps, tested.
- **Data:** None.
- **API and events:** None.
- **UI:** Placeholders.
- **Repo placement:** Note reading view.
- **Dependencies:** RMU-001.
- **Acceptance:**
  - [ ] Placeholder rendering (UI test).
  - [ ] On-demand load (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Placeholder text localizes; domain text stays LTR.

### RMU-003 Privacy behavior of remote loads

- **Parent / sub-features:** Parent surface: Settings -> Privacy -> Remote content.
- **What it does:** loading remote content contacts the host server; the docs state what the host can learn and how the app limits it.
- **Rules and edge cases:**
  1. The help article states plainly: loading remote content tells the host the content was viewed, and when.
  2. The app sends no account identifiers with remote content requests, enforced at the network layer.
  3. Remote content loads over secure connections only; insecure URLs block with a note, tested.
  4. No remote content loads while the learner is in the locked section (LCK rules), enforced.
  5. The docs note that blocking remote content is the only way to avoid the host learning of the view, stated plainly.
- **Data:** None.
- **API and events:** Network layer.
- **UI:** Help article.
- **Repo placement:** Settings -> Privacy -> Remote content; help.
- **Dependencies:** LCK-001, RMU-001.
- **Acceptance:**
  - [ ] No identifiers (code review check).
  - [ ] Insecure blocking (unit test).
- **Test plan:** Code review; unit.
- **Sources:** Platform web-content knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help article localizes in both locales.

### RMU-004 Remote content offline

- **Parent / sub-features:** Parent surface: Settings -> Privacy -> Remote content.
- **What it does:** remote items never cache for offline unless the learner explicitly saves them; offline notes show placeholders for unsaved remote items.
- **Rules and edge cases:**
  1. Remote content renders from the network only; viewing does not store it, documented.
  2. A save-offline action on a loaded item stores a local copy with its origin host labeled, tested.
  3. Saved copies sync per the media sync rules (MED) and count in storage displays, documented.
  4. Offline, unsaved remote items show the RMU-002 placeholder with an offline reason line, tested.
  5. Saved copies remain until the learner deletes them; clearing data removes them (RCL rules).
- **Data:** Saved copies (explicit only).
- **API and events:** Local persistence; sync.
- **UI:** Save action; offline placeholders.
- **Repo placement:** Note reading view; offline area.
- **Dependencies:** MED-001, RCL-002, RMU-001, RMU-002.
- **Acceptance:**
  - [ ] No implicit caching (code review check).
  - [ ] Offline placeholder (UI test).
- **Test plan:** Code review; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Offline reason line localizes.

### RMU-005 Remote content in exports

- **Parent / sub-features:** Parent surface: Settings -> Privacy -> Remote content.
- **What it does:** exports never bundle remote content silently; links export as links, and only explicitly saved copies embed.
- **Rules and edge cases:**
  1. Markdown and HTML exports reference remote items by URL, never fetch-and-embed, documented.
  2. PDF and print exports embed only items saved offline (RMU-004); others render the placeholder label, tested.
  3. The export preview lists which items will embed and which will link, tested.
  4. The export never fires remote loads just to complete an export, enforced.
  5. The behaviors list in the export help article.
- **Data:** None.
- **API and events:** Export routes.
- **UI:** Export preview.
- **Repo placement:** Export flows; print.
- **Dependencies:** RMU-001, RMU-004.
- **Acceptance:**
  - [ ] No export-time loads (code review check).
  - [ ] Preview listing (UI test).
- **Test plan:** Code review; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Preview labels localize.
