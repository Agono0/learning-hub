# 13.5 Settings registry and individual settings (detailed entries)

**Status:** reachable - `apps/web/app/settings/page.tsx` exists and the import graph reaches it; `apps/web/tests/settings-page-anchors.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. This file upgrades the short SET-001..007 from `01-settings-rtl-arabic-calendars.md` and adds per-setting entries. The older short entries stay as the id list. Baseline facts: `apps/web/app/settings/page.tsx` is one page; `DEVICE_LOCAL_TABLES` exists; there is no typed settings registry.

Baseline re-checked at commit 68a0b66a on 2026-12-05 by `scripts/spec-13-manifest.py`: no mark was raised to [x]; a [ ] became [~] only where the cited module exists, because existence is not proof that the behavior was driven.

### SET-001 Settings sections and routing

- **Parent / sub-features:** SET (settings). Children: SET-002 search, SET-003 registry.
- **What it does:** settings split from one long page into routed sections (Account, Appearance, Language and region, Study, Notifications, Sync and backup, Integrations, AI, Privacy, Advanced), each with a stable URL.
- **Rules and edge cases:**
  1. Each section has its own route under `apps/web/app/settings/<section>/page.tsx` (new) so help and support links can point at it.
  2. The section list is driven by the settings registry (SET-003), not hardcoded, so a new setting appears without page edits.
  3. The legacy single page redirects to the default section so old links keep working.
  4. Deep links open the section scrolled to the setting, with the row highlighted for 2 seconds (`proposal`).
- **Data:** No schema change; routes only.
- **API and events:** None new.
- **UI:** Left section list, content pane; mobile collapses to a drill-in list. States: unknown section id shows a not-found state with the section list.
- **Repo placement:** `apps/web/app/settings/` (existing page, split). Tests in `apps/web/tests/` (new settings-routing test).
- **Dependencies:** SET-003.
- **Acceptance:**
  - [ ] Every registry section renders at its route.
  - [ ] The old /settings URL redirects.
  - [ ] A deep link highlights the target row.
- **Test plan:** UI routing tests; manual deep-link check.
- **Sources:** Repo code (verified single page).
- **Baseline:** [~] at 68a0b66a `apps/web/app/settings`, `apps/web/tests` exist; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Section names are catalog strings; the section list sits at inline-start in RTL (LAN-002).

### SET-002 Settings search

- **Parent / sub-features:** SET-001.
- **What it does:** a search box in settings matches setting labels and descriptions and jumps to the setting.
- **Rules and edge cases:**
  1. The index is built from the registry (SET-003), never from rendered DOM, so hidden or lazy sections still match.
  2. Matching covers the label, description and declared keywords in both English and Arabic once I18N-001 lands.
  3. Arabic queries match through the shared normalizer (ARB-001): a query without diacritics matches a label with them.
  4. No result shows a 'no setting named X' state with a link to send feedback.
  5. Search runs locally; no query leaves the device.
- **Data:** Registry entries gain `keywords: string[]` per locale.
- **API and events:** None; local index.
- **UI:** Search box atop the section list; results list with section breadcrumbs.
- **Repo placement:** `apps/web/src/lib/settings-search.ts` (new).
- **Dependencies:** SET-003, ARB-001, I18N-001.
- **Acceptance:**
  - [ ] A keyword match in Arabic finds the setting with diacritics folded.
  - [ ] DOM changes that do not touch the registry do not change results (test).
- **Test plan:** Unit over a fixture registry; UI test.
- **Sources:** Our design.
- **Baseline:** [~] at 68a0b66a the cited path is missing; `packages/core/src/i18n/settings-search.ts` has the same file name. (kept from the 37105ab pass)
- **Arabic and RTL:** Arabic keyword matching per ARB-001.

### SET-003 Typed settings registry

- **Parent / sub-features:** SET-001. Children: SET-004.
- **What it does:** every setting is declared once in a typed registry: id, section, type, default, scope, sync flag, validation and reload flag. UI, storage and sync all read the same declaration.
- **Rules and edge cases:**
  1. Scope is one of device, account, workspace; a setting without a scope fails the build.
  2. A setting without a default fails the build.
  3. Validation runs on load: a stored value outside the allowed set falls back to default and logs once, never crashes.
  4. The registry declares whether a change applies live, needs a reload (SET-006), or affects other people (SET-007).
  5. Sync reads the registry: device-scope settings are excluded from sync payloads by construction (SET-004).
- **Data:** Registry module `packages/core/src/settings/registry.ts` (new); stored values stay in `user_settings` JSON where they live today (`unknown`: confirm the exact column set before migration).
- **API and events:** Settings routes read and write through the registry.
- **UI:** All settings screens bind to registry entries.
- **Repo placement:** Core registry; web bindings under `apps/web/src/lib/` (new); tests `packages/core/tests/settings-registry.test.ts` (new).
- **Dependencies:** SET-004, SET-006, SET-007.
- **Acceptance:**
  - [ ] A build test fails on a registry entry missing default, scope or section.
  - [ ] Loading a corrupt value logs and falls back (test).
  - [ ] Sync payload contains no device-scope key (test).
- **Test plan:** Unit table over the registry; load-fallback test.
- **Sources:** Our design; `user_settings` JSON prefs exist (verified for notification prefs).
- **Baseline:** [~] at 68a0b66a `packages/core/src/settings/registry.ts`, `apps/web/src/lib`, `packages/core/tests/settings-registry.test.ts` exist; the entry cites its own test `packages/core/tests/settings-registry.test.ts`, not run. (kept from the 37105ab pass)
- **Arabic and RTL:** Registry labels are keys into the message catalog, not literals (I18N-001).

### SET-004 Device-local settings never sync

- **Parent / sub-features:** SET-003.
- **What it does:** settings that belong to one device (window layout, last zoom, hardware choices) are marked device scope, excluded from sync, and labeled 'this device only' in the UI.
- **Rules and edge cases:**
  1. The sync layer filters device-scope keys using the registry, so a new device setting cannot leak by forgetfulness.
  2. The UI badge 'this device only' renders from the registry scope, not from a hand-maintained list.
  3. Export my data (ACC-012) includes device settings in a separate section labeled per device.
  4. Clearing app data warns that device settings reset; account settings are unaffected.
- **Data:** Registry scope field; storage uses `DEVICE_LOCAL_TABLES` (verified to exist) or the equivalent JSON key partition.
- **API and events:** Sync payload builder applies the filter.
- **UI:** Badge on the row; warning copy on clear-data.
- **Repo placement:** Registry; sync in `packages/db/src/sync.ts` (existing).
- **Dependencies:** SET-003, ACC-012.
- **Acceptance:**
  - [ ] Sync payload test: no device-scope key present.
  - [ ] Badge renders for every device-scope row (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (`DEVICE_LOCAL_TABLES` verified).
- **Baseline:** [~] at 68a0b66a `packages/db/src/sync.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Badge string is a catalog entry.

### SET-005 Reset to default per setting and per section

- **Parent / sub-features:** SET-003.
- **What it does:** every setting row offers reset to its default, and every section offers reset-all with a confirm.
- **Rules and edge cases:**
  1. Per-row reset writes the registry default and applies the setting's normal change path (including reload when flagged).
  2. Section reset lists how many settings will change and asks once.
  3. Reset of a synced setting propagates like any change; there is no 'local only reset' surprise.
  4. Reset is undoable for 10 seconds via the toast action (`proposal`).
- **Data:** None new.
- **API and events:** Settings write route with the reset value.
- **UI:** Row action and section action; undo toast.
- **Repo placement:** Settings pages; registry.
- **Dependencies:** SET-003, SET-006.
- **Acceptance:**
  - [ ] Reset applies through the same code path as a manual change (code check).
  - [ ] Undo restores the previous value.
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Confirm and toast strings are catalog entries.

### SET-006 Reload-required settings

- **Parent / sub-features:** SET-003.
- **What it does:** a setting that cannot apply live says so before applying and offers 'reload now' or 'later'.
- **Rules and edge cases:**
  1. The registry flags these settings; the UI shows the consequence before the change commits.
  2. 'Later' leaves a visible pending badge until the next reload.
  3. Only genuinely load-time settings carry the flag (locale bundle swap, font stack); everything else must apply live.
- **Data:** Registry flag `requiresReload`.
- **API and events:** None new.
- **UI:** Confirm-on-change with the two choices; pending badge on the section.
- **Repo placement:** Registry; settings pages.
- **Dependencies:** SET-003.
- **Acceptance:**
  - [ ] Flagged settings show the warning (UI test).
  - [ ] Pending badge clears after reload.
- **Test plan:** UI; manual.
- **Sources:** Our design.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Strings are catalog entries.

### SET-007 Settings that affect other people

- **Parent / sub-features:** SET-003.
- **What it does:** settings whose effect other users see (display name, avatar, workspace defaults) say who sees the change before it is saved.
- **Rules and edge cases:**
  1. The registry marks these with an `audience` note rendered under the control.
  2. Changing a workspace default states that it applies to all members and takes effect for new content only, unless the setting says otherwise.
  3. No setting silently changes what was already shared; retroactive effects need their own confirm.
- **Data:** Registry field `audienceNote` (catalog key).
- **API and events:** None new.
- **UI:** Note row under the control; confirm for retroactive cases.
- **Repo placement:** Registry; settings pages.
- **Dependencies:** SET-003, PRM-012.
- **Acceptance:**
  - [ ] Every audience-marked setting shows its note (UI test over the registry).
- **Test plan:** UI; manual.
- **Sources:** Our design.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Notes are catalog entries with Arabic translations.

### SET-020 Theme setting

- **Parent / sub-features:** SET-003 registry. Section per the control named in UI.
- **What it does:** light, dark, system, and the atelier palette family, applied to editor and chrome.
- **Rules and edge cases:**
  1. Default is system; type is enum (light, dark, system, plus palette ids).
  2. Scope: account; syncs; a device may hold a device-scope override row later, out of scope here.
  3. Validation on load: unknown palette id falls back to system; invalid values never crash the app (SET-003).
  4. Change application: applies live through CSS variables.
  5. Every palette passes the locked WCAG AA contrast tests in both light and dark before it can be listed.
  6. System follows the OS setting and re-reads it on OS change without a reload.
- **Data:** One key in the settings store, declared in the registry with the type, default and scope above (`unknown`: confirm the exact storage column before writing).
- **API and events:** Settings read and write routes (SET-003).
- **UI:** Segmented control plus palette grid; the grid hides palettes that fail contrast. States follow the section page (SET-001).
- **Repo placement:** Registry entry in `packages/core/src/settings/registry.ts` (new); control in the matching settings section page (new).
- **Dependencies:** SET-001, SET-003, SET-004.
- **Acceptance:**
  - [ ] Registry entry exists with default, scope and validation.
  - [ ] Invalid stored value falls back as specified (test).
  - [ ] Control renders and writes through the registry (UI test).
- **Test plan:** Registry unit test; UI test; manual toggle pass.
- **Sources:** Our design; repo anchors per entry as verified above.
- **Baseline:** [x] at 68a0b66a `packages/core/src/settings/registry.ts` exists. Not driven. (kept from the 37105ab pass)
- **Arabic and RTL:** Palette names stay in English as proper names; the control labels are catalog strings.

### SET-021 Font size scale

- **Parent / sub-features:** SET-003 registry. Section per the control named in UI.
- **What it does:** small, default, large, extra large, applied to editor and chrome.
- **Rules and edge cases:**
  1. Default is default; type is enum (small, default, large, extra large).
  2. Scope: account; syncs.
  3. Validation on load: unknown value falls back to default; invalid values never crash the app (SET-003).
  4. Change application: applies live.
  5. The scale multiplies a root token; components never set their own absolute sizes for body text.
  6. Extra large still passes the no-overlap check at 200 percent zoom (ACC-006).
- **Data:** One key in the settings store, declared in the registry with the type, default and scope above (`unknown`: confirm the exact storage column before writing).
- **API and events:** Settings read and write routes (SET-003).
- **UI:** Four-step control with a live sample line in the current locale. States follow the section page (SET-001).
- **Repo placement:** Registry entry in `packages/core/src/settings/registry.ts` (new); control in the matching settings section page (new).
- **Dependencies:** SET-001, SET-003, SET-004.
- **Acceptance:**
  - [ ] Registry entry exists with default, scope and validation.
  - [ ] Invalid stored value falls back as specified (test).
  - [ ] Control renders and writes through the registry (UI test).
- **Test plan:** Registry unit test; UI test; manual toggle pass.
- **Sources:** Our design; repo anchors per entry as verified above.
- **Baseline:** [~] at 68a0b66a `packages/core/src/settings/registry.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** The sample line renders in Arabic when the locale is Arabic, with the Arabic line-height rule (I18N-003).

### SET-022 Editor width

- **Parent / sub-features:** SET-003 registry. Section per the control named in UI.
- **What it does:** narrow, default, wide, full: the max line width of the editor canvas.
- **Rules and edge cases:**
  1. Default is default; type is enum (narrow, default, wide, full).
  2. Scope: device; device-local, never syncs, shows the device badge (SET-004).
  3. Validation on load: unknown value falls back to default; invalid values never crash the app (SET-003).
  4. Change application: applies live.
  5. Full width keeps a minimum inline padding so text never touches the viewport edge.
  6. The choice does not affect print or export layout, which use their own widths.
- **Data:** One key in the settings store, declared in the registry with the type, default and scope above (`unknown`: confirm the exact storage column before writing).
- **API and events:** Settings read and write routes (SET-003).
- **UI:** Four-option segmented control in Appearance. States follow the section page (SET-001).
- **Repo placement:** Registry entry in `packages/core/src/settings/registry.ts` (new); control in the matching settings section page (new).
- **Dependencies:** SET-001, SET-003, SET-004.
- **Acceptance:**
  - [ ] Registry entry exists with default, scope and validation.
  - [ ] Invalid stored value falls back as specified (test).
  - [ ] Control renders and writes through the registry (UI test).
- **Test plan:** Registry unit test; UI test; manual toggle pass.
- **Sources:** Our design; repo anchors per entry as verified above.
- **Baseline:** [~] at 68a0b66a `packages/core/src/settings/registry.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Padding uses logical properties so the rule holds in RTL (LAN-002).

### SET-023 Accent color

- **Parent / sub-features:** SET-003 registry. Section per the control named in UI.
- **What it does:** accent color for interactive elements, limited to the passing palette set.
- **Rules and edge cases:**
  1. Default is the default palette accent; type is enum (accent ids).
  2. Scope: account; syncs.
  3. Validation on load: unknown id falls back to the default accent; invalid values never crash the app (SET-003).
  4. Change application: applies live.
  5. No free color picker on text-bearing surfaces; custom accents are a design-marketplace feature (folder 07) and still must pass contrast.
  6. Accent applies to focus rings, which must keep passing contrast with it (ACC-001).
- **Data:** One key in the settings store, declared in the registry with the type, default and scope above (`unknown`: confirm the exact storage column before writing).
- **API and events:** Settings read and write routes (SET-003).
- **UI:** Swatch row; failing swatches are not rendered at all. States follow the section page (SET-001).
- **Repo placement:** Registry entry in `packages/core/src/settings/registry.ts` (new); control in the matching settings section page (new).
- **Dependencies:** SET-001, SET-003, SET-004.
- **Acceptance:**
  - [ ] Registry entry exists with default, scope and validation.
  - [ ] Invalid stored value falls back as specified (test).
  - [ ] Control renders and writes through the registry (UI test).
- **Test plan:** Registry unit test; UI test; manual toggle pass.
- **Sources:** Our design; repo anchors per entry as verified above.
- **Baseline:** [~] at 68a0b66a `packages/core/src/settings/registry.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** No direction-specific behavior.

### SET-024 Reduced motion override

- **Parent / sub-features:** SET-003 registry. Section per the control named in UI.
- **What it does:** follow the OS reduced-motion setting, force reduce, or force allow, as an in-app override.
- **Rules and edge cases:**
  1. Default is system; type is enum (system, reduce, allow).
  2. Scope: device; device-local.
  3. Validation on load: unknown value falls back to system; invalid values never crash the app (SET-003).
  4. Change application: applies live; `motionOK()` and the CSS kill-switches read it.
  5. Force-allow still respects safety caps on large motion (no parallax storms); it only lifts the kill-switch for component animations.
  6. JS animations check the same flag as CSS ones, per the exam-sim page's documented gating pattern.
- **Data:** One key in the settings store, declared in the registry with the type, default and scope above (`unknown`: confirm the exact storage column before writing).
- **API and events:** Settings read and write routes (SET-003).
- **UI:** Three-option control in Appearance with a one-line explanation. States follow the section page (SET-001).
- **Repo placement:** Registry entry in `packages/core/src/settings/registry.ts` (new); control in the matching settings section page (new).
- **Dependencies:** SET-001, SET-003, SET-004.
- **Acceptance:**
  - [ ] Registry entry exists with default, scope and validation.
  - [ ] Invalid stored value falls back as specified (test).
  - [ ] Control renders and writes through the registry (UI test).
- **Test plan:** Registry unit test; UI test; manual toggle pass.
- **Sources:** Our design; repo anchors per entry as verified above.
- **Baseline:** [~] at 68a0b66a `packages/core/src/settings/registry.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** No direction-specific behavior.

### SET-025 Reduced transparency

- **Parent / sub-features:** SET-003 registry. Section per the control named in UI.
- **What it does:** reduces backdrop blur and translucent surfaces for readability and performance.
- **Rules and edge cases:**
  1. Default is system (follow OS); type is enum (system, on, off).
  2. Scope: device; device-local.
  3. Validation on load: unknown value falls back to system; invalid values never crash the app (SET-003).
  4. Change application: applies live through a root class.
  5. On: sheets, sidebars and overlays use solid surfaces from the token set, so contrast stays locked.
  6. The setting exists because blur can fail contrast on busy backgrounds; demand is `[unverified]`.
- **Data:** One key in the settings store, declared in the registry with the type, default and scope above (`unknown`: confirm the exact storage column before writing).
- **API and events:** Settings read and write routes (SET-003).
- **UI:** Three-option control in Appearance. States follow the section page (SET-001).
- **Repo placement:** Registry entry in `packages/core/src/settings/registry.ts` (new); control in the matching settings section page (new).
- **Dependencies:** SET-001, SET-003, SET-004.
- **Acceptance:**
  - [ ] Registry entry exists with default, scope and validation.
  - [ ] Invalid stored value falls back as specified (test).
  - [ ] Control renders and writes through the registry (UI test).
- **Test plan:** Registry unit test; UI test; manual toggle pass.
- **Sources:** Our design; repo anchors per entry as verified above.
- **Baseline:** [~] at 68a0b66a `packages/core/src/settings/registry.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** No direction-specific behavior.

### SET-026 Increased contrast

- **Parent / sub-features:** SET-003 registry. Section per the control named in UI.
- **What it does:** raises text and border contrast beyond the default AA lock for low-vision users.
- **Rules and edge cases:**
  1. Default is system (follow OS); type is enum (system, on, off).
  2. Scope: device; device-local.
  3. Validation on load: unknown value falls back to system; invalid values never crash the app (SET-003).
  4. Change application: applies live.
  5. Uses the high-contrast token variants that the contrast test suite already locks; no ad hoc color overrides in components.
  6. Chart and heatmap encodings gain patterns or outlines so they stay color-independent (ACC-003).
  7. Text gains weight, not only darker color: body text moves one weight step up where the font has the cut, and a visual test compares a fixture paragraph in both modes.
  8. Focus rings grow from 2 to 3 pixels and keep their contrast pair, so keyboard users gain the most (ACC-001).
  9. The setting combines with SET-025 without conflict: the matrix of both flags renders in a visual test because high-contrast tokens assume solid surfaces.
- **Data:** One key in the settings store, declared in the registry with the type, default and scope above (`unknown`: confirm the exact storage column before writing).
- **API and events:** Settings read and write routes (SET-003).
- **UI:** Three-option control in Appearance. States follow the section page (SET-001).
- **Repo placement:** Registry entry in `packages/core/src/settings/registry.ts` (new); control in the matching settings section page (new).
- **Dependencies:** SET-001, SET-003, SET-004.
- **Acceptance:**
  - [ ] Registry entry exists with default, scope and validation.
  - [ ] Invalid stored value falls back as specified (test).
  - [ ] Control renders and writes through the registry (UI test).
- **Test plan:** Registry unit test; UI test; manual toggle pass.
- **Sources:** Our design; repo anchors per entry as verified above.
- **Baseline:** [~] at 68a0b66a `packages/core/src/settings/registry.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** No direction-specific behavior.

### SET-027 Default landing page

- **Parent / sub-features:** SET-003 registry. Section per the control named in UI.
- **What it does:** what the app opens on: today view, planner, last visited page, or a chosen page.
- **Rules and edge cases:**
  1. Default is today; type is enum (today, planner, last_visited, page) plus page id when page.
  2. Scope: account; syncs.
  3. Validation on load: a deleted target page falls back to today; invalid values never crash the app (SET-003).
  4. Change application: applies on next app open.
  5. Last visited is resolved at open time and never deep-links into a deleted or revoked page.
  6. On cold start with a notification deep link, the deep link wins over this setting (NTF-010).
- **Data:** One key in the settings store, declared in the registry with the type, default and scope above (`unknown`: confirm the exact storage column before writing).
- **API and events:** Settings read and write routes (SET-003).
- **UI:** Dropdown with a page picker shown only for the page option. States follow the section page (SET-001).
- **Repo placement:** Registry entry in `packages/core/src/settings/registry.ts` (new); control in the matching settings section page (new).
- **Dependencies:** SET-001, SET-003, SET-004.
- **Acceptance:**
  - [ ] Registry entry exists with default, scope and validation.
  - [ ] Invalid stored value falls back as specified (test).
  - [ ] Control renders and writes through the registry (UI test).
- **Test plan:** Registry unit test; UI test; manual toggle pass.
- **Sources:** Our design; repo anchors per entry as verified above.
- **Baseline:** [~] at 68a0b66a `packages/core/src/settings/registry.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Option labels are catalog strings.

### SET-028 Sidebar behavior

- **Parent / sub-features:** SET-003 registry. Section per the control named in UI.
- **What it does:** expanded, collapsed, or auto-hide; and whether the state is remembered per window size.
- **Rules and edge cases:**
  1. Default is expanded; type is enum (expanded, collapsed, auto) plus remembered boolean.
  2. Scope: device; device-local.
  3. Validation on load: unknown value falls back to expanded; invalid values never crash the app (SET-003).
  4. Change application: applies live.
  5. Auto-hide collapses under a width breakpoint and re-expands above it, without losing the manual choice made at that size.
  6. Keyboard focus moves into the sidebar when it opens via shortcut, and back on close (ACC-001).
- **Data:** One key in the settings store, declared in the registry with the type, default and scope above (`unknown`: confirm the exact storage column before writing).
- **API and events:** Settings read and write routes (SET-003).
- **UI:** Two controls in Appearance. States follow the section page (SET-001).
- **Repo placement:** Registry entry in `packages/core/src/settings/registry.ts` (new); control in the matching settings section page (new).
- **Dependencies:** SET-001, SET-003, SET-004.
- **Acceptance:**
  - [ ] Registry entry exists with default, scope and validation.
  - [ ] Invalid stored value falls back as specified (test).
  - [ ] Control renders and writes through the registry (UI test).
- **Test plan:** Registry unit test; UI test; manual toggle pass.
- **Sources:** Our design; repo anchors per entry as verified above.
- **Baseline:** [~] at 68a0b66a `packages/core/src/settings/registry.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Sidebar anchors at inline-start; in RTL it sits on the right (LAN-002).

### SET-029 Daily new-card limit

- **Parent / sub-features:** SET-003 registry. Section per the control named in UI.
- **What it does:** cap on new cards introduced per day across decks, with a per-deck override.
- **Rules and edge cases:**
  1. Default is 20 (`proposal`); type is integer 0..500.
  2. Scope: account; syncs.
  3. Validation on load: out-of-range stored value clamps into range and logs once; invalid values never crash the app (SET-003).
  4. Change application: applies live to the next queue build.
  5. Zero means no new cards, and the queue explains that instead of looking empty.
  6. The per-deck override can be lower or higher than the global cap and says which wins (the deck value wins).
- **Data:** One key in the settings store, declared in the registry with the type, default and scope above (`unknown`: confirm the exact storage column before writing).
- **API and events:** Settings read and write routes (SET-003).
- **UI:** Number input in Study with a link to deck overrides. States follow the section page (SET-001).
- **Repo placement:** Registry entry in `packages/core/src/settings/registry.ts` (new); control in the matching settings section page (new).
- **Dependencies:** SET-001, SET-003, SET-004.
- **Acceptance:**
  - [ ] Registry entry exists with default, scope and validation.
  - [ ] Invalid stored value falls back as specified (test).
  - [ ] Control renders and writes through the registry (UI test).
- **Test plan:** Registry unit test; UI test; manual toggle pass.
- **Sources:** Our design; repo anchors per entry as verified above.
- **Baseline:** [~] at 68a0b66a `packages/core/src/settings/registry.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Numeric input accepts both numeral families (LAN-006).

### SET-030 Daily review cap

- **Parent / sub-features:** SET-003 registry. Section per the control named in UI.
- **What it does:** cap on due reviews served per day.
- **Rules and edge cases:**
  1. Default is 200 (`proposal`); type is integer 0..2000.
  2. Scope: account; syncs.
  3. Validation on load: clamps like SET-029; invalid values never crash the app (SET-003).
  4. Change application: applies live.
  5. Reaching the cap shows a done state with the number held for tomorrow, never a silent stop.
  6. The cap does not apply to a cram or exam-prep session the user started explicitly; the session says so.
- **Data:** One key in the settings store, declared in the registry with the type, default and scope above (`unknown`: confirm the exact storage column before writing).
- **API and events:** Settings read and write routes (SET-003).
- **UI:** Number input in Study. States follow the section page (SET-001).
- **Repo placement:** Registry entry in `packages/core/src/settings/registry.ts` (new); control in the matching settings section page (new).
- **Dependencies:** SET-001, SET-003, SET-004.
- **Acceptance:**
  - [ ] Registry entry exists with default, scope and validation.
  - [ ] Invalid stored value falls back as specified (test).
  - [ ] Control renders and writes through the registry (UI test).
- **Test plan:** Registry unit test; UI test; manual toggle pass.
- **Sources:** Our design; repo anchors per entry as verified above.
- **Baseline:** [~] at 68a0b66a `packages/core/src/settings/registry.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** The held-count message is plural-sensitive (I18N-005).

### SET-031 Desired retention

- **Parent / sub-features:** SET-003 registry. Section per the control named in UI.
- **What it does:** the FSRS target recall the scheduler plans around.
- **Rules and edge cases:**
  1. Default is 0.9 (`proposal`); type is number 0.7..0.99.
  2. Scope: account; syncs.
  3. Validation on load: out-of-range clamps; a non-number falls back to default; invalid values never crash the app (SET-003).
  4. Change application: applies to future scheduling decisions, not retroactively.
  5. The UI shows the tradeoff in one plain sentence: higher retention means more reviews.
  6. The same value feeds the exam-prep planner (`desiredRetention` in PrepOptions, verified) unless the plan overrides it per exam.
- **Data:** One key in the settings store, declared in the registry with the type, default and scope above (`unknown`: confirm the exact storage column before writing).
- **API and events:** Settings read and write routes (SET-003).
- **UI:** Slider with the retention percent and the tradeoff sentence. States follow the section page (SET-001).
- **Repo placement:** Registry entry in `packages/core/src/settings/registry.ts` (new); control in the matching settings section page (new).
- **Dependencies:** SET-001, SET-003, SET-004.
- **Acceptance:**
  - [ ] Registry entry exists with default, scope and validation.
  - [ ] Invalid stored value falls back as specified (test).
  - [ ] Control renders and writes through the registry (UI test).
- **Test plan:** Registry unit test; UI test; manual toggle pass.
- **Sources:** Our design; repo anchors per entry as verified above.
- **Baseline:** [~] at 68a0b66a `packages/core/src/settings/registry.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Percent formatting follows the numeral setting (I18N-005).

### SET-032 Card audio autoplay

- **Parent / sub-features:** SET-003 registry. Section per the control named in UI.
- **What it does:** whether card faces with audio or TTS play automatically on reveal.
- **Rules and edge cases:**
  1. Default is off; type is boolean.
  2. Scope: device; device-local.
  3. Validation on load: non-boolean falls back to off; invalid values never crash the app (SET-003).
  4. Change application: applies live.
  5. Autoplay never fires while the OS reports silent or do-not-disturb mode where the platform exposes it.
  6. TTS uses on-device voices; no paid voice service is required (lane rule 8).
- **Data:** One key in the settings store, declared in the registry with the type, default and scope above (`unknown`: confirm the exact storage column before writing).
- **API and events:** Settings read and write routes (SET-003).
- **UI:** Toggle in Study. States follow the section page (SET-001).
- **Repo placement:** Registry entry in `packages/core/src/settings/registry.ts` (new); control in the matching settings section page (new).
- **Dependencies:** SET-001, SET-003, SET-004.
- **Acceptance:**
  - [ ] Registry entry exists with default, scope and validation.
  - [ ] Invalid stored value falls back as specified (test).
  - [ ] Control renders and writes through the registry (UI test).
- **Test plan:** Registry unit test; UI test; manual toggle pass.
- **Sources:** Our design; repo anchors per entry as verified above.
- **Baseline:** [~] at 68a0b66a `packages/core/src/settings/registry.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Arabic TTS voice selection is per content language, not UI locale.

### SET-033 Keyboard shortcuts master switch

- **Parent / sub-features:** SET-003 registry. Section per the control named in UI.
- **What it does:** enables or disables the app's keyboard shortcut layer.
- **Rules and edge cases:**
  1. Default is on; type is boolean.
  2. Scope: device; device-local.
  3. Validation on load: non-boolean falls back to on; invalid values never crash the app (SET-003).
  4. Change application: applies live.
  5. Off keeps only navigation essentials (tab order, focus) so the app stays operable (ACC-001).
  6. The shortcut help sheet stays reachable when shortcuts are off, and says they are off.
  7. The switch exists for kiosk-style shared devices and for users whose screen-reader or IME keymaps collide with app shortcuts; the help sheet names this reason.
  8. Single-key shortcuts (like 'e' to edit) are the first class disabled; modifier chords (Ctrl or Cmd based) can be kept via a second sub-toggle, because single keys collide with typing in fields that failed to grab focus.
  9. A per-shortcut conflict log lists which shortcuts were suppressed by an active IME during a session, visible in Advanced, so collisions are diagnosable.
- **Data:** One key in the settings store, declared in the registry with the type, default and scope above (`unknown`: confirm the exact storage column before writing).
- **API and events:** Settings read and write routes (SET-003).
- **UI:** Toggle in Advanced. States follow the section page (SET-001).
- **Repo placement:** Registry entry in `packages/core/src/settings/registry.ts` (new); control in the matching settings section page (new).
- **Dependencies:** SET-001, SET-003, SET-004.
- **Acceptance:**
  - [ ] Registry entry exists with default, scope and validation.
  - [ ] Invalid stored value falls back as specified (test).
  - [ ] Control renders and writes through the registry (UI test).
- **Test plan:** Registry unit test; UI test; manual toggle pass.
- **Sources:** Our design; repo anchors per entry as verified above.
- **Baseline:** [~] at 68a0b66a `packages/core/src/settings/registry.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Shortcut glyphs follow LAN-005 (same physical keys, labeled per layout).

### SET-034 Haptics

- **Parent / sub-features:** SET-003 registry. Section per the control named in UI.
- **What it does:** haptic feedback on supported devices for actions like exam submit and streak events.
- **Rules and edge cases:**
  1. Default is on; type is boolean.
  2. Scope: device; device-local.
  3. Validation on load: non-boolean falls back to on; invalid values never crash the app (SET-003).
  4. Change application: applies live.
  5. The haptic helpers (`hapticLight`, `hapticHeavy`, verified in exam-sim imports) no-op when the setting is off or the platform lacks haptics.
  6. No haptic fires on every keystroke or answer; only the cataloged events.
  7. The event catalog is fixed in code: exam submit, exam time warning, streak milestone, review session complete, destructive-action confirm. A new event needs a registry entry, not an ad hoc call.
  8. Each cataloged event maps to exactly one intensity (light or heavy) in the registry, and a test asserts no event fires both.
  9. Haptics never fire while the device reports silent mode where the platform exposes it; the helpers check both gates in one place so callers cannot forget.
- **Data:** One key in the settings store, declared in the registry with the type, default and scope above (`unknown`: confirm the exact storage column before writing).
- **API and events:** Settings read and write routes (SET-003).
- **UI:** Toggle in Advanced. States follow the section page (SET-001).
- **Repo placement:** Registry entry in `packages/core/src/settings/registry.ts` (new); control in the matching settings section page (new).
- **Dependencies:** SET-001, SET-003, SET-004.
- **Acceptance:**
  - [ ] Registry entry exists with default, scope and validation.
  - [ ] Invalid stored value falls back as specified (test).
  - [ ] Control renders and writes through the registry (UI test).
- **Test plan:** Registry unit test; UI test; manual toggle pass.
- **Sources:** Our design; repo anchors per entry as verified above.
- **Baseline:** [~] at 68a0b66a `packages/core/src/settings/registry.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** No direction-specific behavior.

### SET-035 Telemetry opt-in

- **Parent / sub-features:** SET-003 registry. Section per the control named in UI.
- **What it does:** anonymous usage telemetry, off by default, with a plain list of what is collected.
- **Rules and edge cases:**
  1. Default is off; type is boolean.
  2. Scope: device; device-local; the choice itself is never reported.
  3. Validation on load: non-boolean falls back to off; invalid values never crash the app (SET-003).
  4. Change application: applies live; turning off stops the queue and deletes queued events.
  5. The list of collected events lives next to the toggle and in the privacy page (ACC-012).
  6. No content, no free text, no identifiers leave the device; the events are counts and durations.
- **Data:** One key in the settings store, declared in the registry with the type, default and scope above (`unknown`: confirm the exact storage column before writing).
- **API and events:** Settings read and write routes (SET-003).
- **UI:** Toggle plus the collection list in Privacy. States follow the section page (SET-001).
- **Repo placement:** Registry entry in `packages/core/src/settings/registry.ts` (new); control in the matching settings section page (new).
- **Dependencies:** SET-001, SET-003, SET-004.
- **Acceptance:**
  - [ ] Registry entry exists with default, scope and validation.
  - [ ] Invalid stored value falls back as specified (test).
  - [ ] Control renders and writes through the registry (UI test).
- **Test plan:** Registry unit test; UI test; manual toggle pass.
- **Sources:** Our design; repo anchors per entry as verified above.
- **Baseline:** [~] at 68a0b66a `packages/core/src/settings/registry.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** The collection list is fully translated (I18N-001).

### SET-036 Date format preference

- **Parent / sub-features:** SET-003 registry. Section per the control named in UI.
- **What it does:** short date display style: locale default, ISO (2026-11-29), or explicit day-first and month-first patterns.
- **Rules and edge cases:**
  1. Default is locale default; type is enum (locale, iso, dmy, mdy).
  2. Scope: account; syncs.
  3. Validation on load: unknown value falls back to locale; invalid values never crash the app (SET-003).
  4. Change application: applies live.
  5. Stored dates stay ISO; this is display only.
  6. When Hijri display is on (CAL-003), the Hijri label follows the same ordering rule.
- **Data:** One key in the settings store, declared in the registry with the type, default and scope above (`unknown`: confirm the exact storage column before writing).
- **API and events:** Settings read and write routes (SET-003).
- **UI:** Dropdown with live examples in the current locale and numerals. States follow the section page (SET-001).
- **Repo placement:** Registry entry in `packages/core/src/settings/registry.ts` (new); control in the matching settings section page (new).
- **Dependencies:** SET-001, SET-003, SET-004.
- **Acceptance:**
  - [ ] Registry entry exists with default, scope and validation.
  - [ ] Invalid stored value falls back as specified (test).
  - [ ] Control renders and writes through the registry (UI test).
- **Test plan:** Registry unit test; UI test; manual toggle pass.
- **Sources:** Our design; repo anchors per entry as verified above.
- **Baseline:** [~] at 68a0b66a `packages/core/src/settings/registry.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Examples render with Arabic-Indic digits when LAN-006 says so.

### SET-037 Time format 12 or 24 hour

- **Parent / sub-features:** SET-003 registry. Section per the control named in UI.
- **What it does:** clock display across timers, reminders and schedules.
- **Rules and edge cases:**
  1. Default is locale default; type is enum (locale, h12, h24).
  2. Scope: account; syncs.
  3. Validation on load: unknown value falls back to locale; invalid values never crash the app (SET-003).
  4. Change application: applies live.
  5. Arabic day-period markers (ص/م) come from CLDR data through Intl, never hand-written strings; the exact marker set is `[unverified]` from fetched research.
  6. Timers always count down in hours:minutes:seconds regardless of this display setting.
- **Data:** One key in the settings store, declared in the registry with the type, default and scope above (`unknown`: confirm the exact storage column before writing).
- **API and events:** Settings read and write routes (SET-003).
- **UI:** Dropdown with live examples. States follow the section page (SET-001).
- **Repo placement:** Registry entry in `packages/core/src/settings/registry.ts` (new); control in the matching settings section page (new).
- **Dependencies:** SET-001, SET-003, SET-004.
- **Acceptance:**
  - [ ] Registry entry exists with default, scope and validation.
  - [ ] Invalid stored value falls back as specified (test).
  - [ ] Control renders and writes through the registry (UI test).
- **Test plan:** Registry unit test; UI test; manual toggle pass.
- **Sources:** Our design; repo anchors per entry as verified above.
- **Baseline:** [~] at 68a0b66a `packages/core/src/settings/registry.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Day-period markers come from CLDR via Intl (research `cldr-arabic-numbers-dates-bidi-04.md` lists day periods as an open item).

### SET-038 Backup reminders

- **Parent / sub-features:** SET-003 registry. Section per the control named in UI.
- **What it does:** nudge to export a backup when none exists recently.
- **Rules and edge cases:**
  1. Default is on, every 30 days (`proposal`); type is boolean plus interval days 7..180.
  2. Scope: account; syncs.
  3. Validation on load: interval clamps into range; invalid values never crash the app (SET-003).
  4. Change application: applies live.
  5. The nudge is a normal notification through the gate (NTF-001), never a blocking modal.
  6. A completed backup resets the interval; the nudge states the date of the last backup.
- **Data:** One key in the settings store, declared in the registry with the type, default and scope above (`unknown`: confirm the exact storage column before writing).
- **API and events:** Settings read and write routes (SET-003).
- **UI:** Toggle plus interval in Sync and backup. States follow the section page (SET-001).
- **Repo placement:** Registry entry in `packages/core/src/settings/registry.ts` (new); control in the matching settings section page (new).
- **Dependencies:** SET-001, SET-003, SET-004.
- **Acceptance:**
  - [ ] Registry entry exists with default, scope and validation.
  - [ ] Invalid stored value falls back as specified (test).
  - [ ] Control renders and writes through the registry (UI test).
- **Test plan:** Registry unit test; UI test; manual toggle pass.
- **Sources:** Our design; repo anchors per entry as verified above.
- **Baseline:** [~] at 68a0b66a `packages/core/src/settings/registry.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Nudge text is a plural-sensitive catalog string.
