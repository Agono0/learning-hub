# 16.27 Settings search and registry

**Status:** reachable - `packages/core/src/settings/registry.ts` exists and the import graph reaches it; `packages/core/tests/settings-registry-checks.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover settings search, registry, reset, scope, history and the accessibility hub. Core preferences are 16.4.

### STL-001 Settings search

- **Parent / sub-features:** STL-000 settings. Children STL-002 to STL-008.
- **What it does:** One search box finds any setting by name or keyword and jumps to it.
- **Rules and edge cases:**
  1. Search is local over setting names and keywords.
  2. Results show the section path.
  3. Arabic and English names both match.
  4. Jump highlights the setting once, with reduced motion respected.
  5. No result shows suggested sections.
  6. Every setting has keywords in the registry.
- **Data:** settings registry.
- **API and events:** none.
- **UI:** a search box.
- **Repo placement:** `packages/core/src/settings/search.ts` (new), tests `packages/core/tests/search.test.ts` (new)
- **Dependencies:** PRF-001
- **Acceptance:**
  - [ ] Search matches names and keywords.
  - [ ] Path shown.
  - [ ] Both languages.
  - [ ] Highlight respects motion.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Arabic search uses the shared fold.

### STL-002 Settings registry

- **Parent / sub-features:** STL-001.
- **What it does:** All settings come from one typed registry with default, scope and sync flag.
- **Rules and edge cases:**
  1. Each entry has id, type, default, scope and sync.
  2. Scope is device or account.
  3. Unknown stored keys are kept, not dropped.
  4. Defaults live only in the registry.
  5. The settings page is generated from it.
  6. A test finds settings without a label.
- **Data:** `settings` table by key.
- **API and events:** `GET /api/settings`.
- **UI:** generated pages.
- **Repo placement:** `packages/core/src/settings/registry.ts` (new), tests `packages/core/tests/registry.test.ts` (new)
- **Dependencies:** PRF-001
- **Acceptance:**
  - [ ] Typed entries.
  - [ ] Scope field.
  - [ ] Unknown keys kept.
  - [ ] Label test.
- **Test plan:** unit.
- **Sources:** `packages/core/src` has settings code (to read before build; unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### STL-003 Reset and export settings

- **Parent / sub-features:** STL-001.
- **What it does:** Users can reset one section or all settings and export them as a file.
- **Rules and edge cases:**
  1. Reset asks first and names what changes.
  2. Reset never touches content.
  3. Export is JSON with a version.
  4. Import validates and shows a diff first.
  5. Device scoped settings import only on request.
  6. Secrets are never in the file.
- **Data:** none.
- **API and events:** none.
- **UI:** a reset menu.
- **Repo placement:** `packages/core/src/settings/reset.ts` (new), tests `packages/core/tests/reset.test.ts` (new)
- **Dependencies:** STL-002
- **Acceptance:**
  - [ ] Reset names changes.
  - [ ] Content untouched.
  - [ ] Import shows diff.
  - [ ] No secrets.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### STL-004 Per device and per account settings

- **Parent / sub-features:** STL-001.
- **What it does:** The UI marks which settings apply to this device only and which sync.
- **Rules and edge cases:**
  1. Each setting shows a device or account label.
  2. Scope is fixed by the registry.
  3. Account settings sync within a minute.
  4. Device settings never sync.
  5. A new device starts with defaults.
  6. Labels are text.
- **Data:** flag.
- **API and events:** none.
- **UI:** scope labels.
- **Repo placement:** `packages/core/src/settings/scope.ts` (new), tests `packages/core/tests/scope.test.ts` (new)
- **Dependencies:** STL-002
- **Acceptance:**
  - [ ] Labels shown.
  - [ ] Scope fixed.
  - [ ] Device settings never sync.
  - [ ] New device defaults.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### STL-005 Settings change history

- **Parent / sub-features:** STL-001.
- **What it does:** A local list shows the last 50 setting changes with undo for each.
- **Rules and edge cases:**
  1. Entries show setting, old value and time.
  2. Undo restores the old value.
  3. History is local.
  4. Sensitive settings are listed without values.
  5. Clear history is one action.
  6. History survives restart.
- **Data:** local table.
- **API and events:** none.
- **UI:** a history list.
- **Repo placement:** `packages/core/src/settings/history.ts` (new), tests `packages/core/tests/history.test.ts` (new)
- **Dependencies:** STL-002
- **Acceptance:**
  - [ ] 50 entries.
  - [ ] Undo works.
  - [ ] Local.
  - [ ] Sensitive hidden.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### STL-006 Accessibility settings hub

- **Parent / sub-features:** STL-001.
- **What it does:** One page gathers all accessibility settings from 16.19 to 16.24.
- **Rules and edge cases:**
  1. Sections: vision, motion, input, sound, reading.
  2. Each item links to its detail.
  3. Changes apply live.
  4. The hub is reachable in one step from the main settings.
  5. It remembers the last section.
  6. OS settings are shown as the starting point.
- **Data:** none.
- **API and events:** none.
- **UI:** a hub page.
- **Repo placement:** `packages/core/src/settings/a11y-hub.ts` (new), tests `packages/core/tests/a11y-hub.test.ts` (new)
- **Dependencies:** MAG-001, SWC-001, HFB-001
- **Acceptance:**
  - [ ] Five sections.
  - [ ] Live apply.
  - [ ] One step access.
  - [ ] OS values shown.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### STL-007 Language and region settings

- **Parent / sub-features:** STL-001.
- **What it does:** Language, calendar, digits and first day of week are set apart from the OS when the user wants.
- **Rules and edge cases:**
  1. Default follows the OS.
  2. Languages: Arabic and English at first.
  3. Digits: Latin or Arabic Indic option.
  4. Calendar: Gregorian first, Hijri display as an option (proposal).
  5. First day of week is a setting.
  6. Changes apply with no restart.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a region page.
- **Repo placement:** `packages/core/src/settings/region.ts` (new), tests `packages/core/tests/region.test.ts` (new)
- **Dependencies:** AXR-007
- **Acceptance:**
  - [ ] Follows OS by default.
  - [ ] Digit option.
  - [ ] Hijri display option.
  - [ ] No restart.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Arabic is a first class language; Hijri display needs a verified conversion library (unverified).

### STL-008 Settings help text and defaults rationale

- **Parent / sub-features:** STL-001.
- **What it does:** Every setting has one line of help and a stated default reason in the spec.
- **Rules and edge cases:**
  1. Help text is one sentence.
  2. The default reason is in the registry doc, not the UI.
  3. Risky settings show a warning line.
  4. Help is translated.
  5. A test checks every setting has help.
  6. Help never promises outcomes.
- **Data:** registry fields.
- **API and events:** none.
- **UI:** help lines.
- **Repo placement:** `packages/core/src/settings/help.ts` (new), tests `packages/core/tests/help.test.ts` (new)
- **Dependencies:** STL-002
- **Acceptance:**
  - [ ] Help for all.
  - [ ] Reasons documented.
  - [ ] Warnings on risky.
  - [ ] Translated.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
