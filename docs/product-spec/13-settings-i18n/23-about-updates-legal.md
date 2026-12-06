# 13.23 About, updates and legal settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: ABT-001, ABT-002, ABT-003, ABT-004, ABT-005, ABT-006, ABT-007. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### ABT-001 Version and build display

- **Parent / sub-features:** 13/01 general area.
- **What it does:** the about screen shows version, build identifier, platform (verified `platformSchema` set) and the data schema version in one copyable block.
- **Rules and edge cases:**
  1. The block copies with one action for support reports; it never includes account identifiers.
  2. Version comparison uses the verified `compareVersions`; update banners rely on it.
  3. The schema version links to what a migration means in plain words.
  4. All values render in the UI locale; version strings stay LTR (ARB-004).
- **Data:** Build metadata (existing).
- **API and events:** Local info endpoint.
- **UI:** About screen; copy action.
- **Repo placement:** `compareVersions` and `platformSchema` in `packages/core/src/update/index.ts` (existing). Nothing else for this entry is built.
- **Dependencies:** ARB-004.
- **Acceptance:**
  - [ ] The copied block contains exactly the four fields (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (verified module).
- **Baseline:** [x] update module exists; [ ] about screen.
- **Arabic and RTL:** Labels are catalog entries; values stay LTR.

### ABT-002 Update channel choice

- **Parent / sub-features:** ABT-001.
- **What it does:** the user picks the update channel from the verified set (stable default, beta, nightly) with plain descriptions of each.
- **Rules and edge cases:**
  1. Switching to nightly or beta shows what that means (more frequent updates, possible breakage) in plain words.
  2. Channel changes apply to the next update check; no immediate forced download.
  3. Update metadata loads only over HTTPS (verified `assertHttps`).
  4. The current channel shows on the about screen.
- **Data:** Channel setting (verified schema).
- **API and events:** Update routes (existing).
- **UI:** Channel picker.
- **Repo placement:** `parseUpdatePointer` and `rolloutBucket` in `packages/core/src/update/index.ts` and `canApplyUpdate` in `packages/core/src/platform-updater/index.ts` (existing), with the channel policy in `packages/core/src/platform-policy/updates.ts`.
- **Dependencies:** ABT-001.
- **Acceptance:**
  - [ ] A non-HTTPS manifest URL is refused (unit test, verified `assertHttps`).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (verified schema and guard).
- **Baseline:** [x] channel model exists; [ ] picker surface.
- **Arabic and RTL:** Channel descriptions are catalog entries.

### ABT-003 Update prompts and deferral

- **Parent / sub-features:** ABT-002.
- **What it does:** update prompts state the version and size and allow later or skip-this-version, with security updates marked distinctly.
- **Rules and edge cases:**
  1. Later re-prompts after 3 days (`proposal`); skip-this-version never re-prompts for that version.
  2. Security updates say so in plain words without inventing severity claims.
  3. Download happens only on the user's connection policy (SYN-004).
  4. The prompt renders fully in the UI locale before any download starts.
- **Data:** Prompt state per version.
- **API and events:** Update routes.
- **UI:** Update prompt sheet.
- **Repo placement:** `update/` module (existing); settings.
- **Dependencies:** ABT-002, SYN-004.
- **Acceptance:**
  - [ ] Skipped versions do not re-prompt (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (update module verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Prompt strings are catalog entries.

### ABT-004 Changelog display

- **Parent / sub-features:** ABT-002.
- **What it does:** each update ships a short changelog shown before updating and archived in settings, in the UI locale when a translation exists.
- **Rules and edge cases:**
  1. The changelog lists user-visible changes only, written in plain words; entries without translations fall back per TWF-004 with the fallback marked.
  2. The archive keeps the last 20 versions (`proposal`).
  3. Changelog entries link the matching settings pages when a change adds one.
  4. Machine-translated entries carry the TWF-005 mark.
- **Data:** Changelog content (catalog-backed).
- **API and events:** Update routes; catalog.
- **UI:** Changelog sheet; archive list.
- **Repo placement:** `update/` module; translation workflow.
- **Dependencies:** ABT-002, TWF-004, TWF-005.
- **Acceptance:**
  - [ ] An untranslated entry shows the fallback mark (UI test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (update module).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic changelog entries are part of the translation workflow (TWF block).

### ABT-005 License and notices page

- **Parent / sub-features:** ABT-001.
- **What it does:** the about section carries the project license and third-party notices, viewable offline.
- **Rules and edge cases:**
  1. The license text ships with the app and renders from a local file, never a network fetch.
  2. Third-party notices list each component with its license name; the list is generated at build time.
  3. The page states the license name plainly without legal advice wording.
  4. Texts render in their original language; only the section labels translate.
- **Data:** Bundled license files.
- **API and events:** None.
- **UI:** License page; notices list.
- **Repo placement:** App shell; build pipeline.
- **Dependencies:** ABT-001.
- **Acceptance:**
  - [ ] The page renders with network off (manual check).
- **Test plan:** Manual; CI (notices generated).
- **Sources:** Repo license files.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Labels translate; license text stays original.

### ABT-006 Support report composer

- **Parent / sub-features:** BAK-007.
- **What it does:** a help action composes a support report: the ABT-001 block, diagnostics state, recent sync errors (SYN-006) and an optional user note.
- **Rules and edge cases:**
  1. The report previews fully before sending; the user edits or deletes any section.
  2. Content never includes card text, deck names or keys (AIF-003 rule).
  3. Sending routes through the user's own mail client or a copy action; nothing sends silently.
  4. The composer states where the report goes.
- **Data:** Report assembled on demand.
- **API and events:** Local aggregation.
- **UI:** Composer sheet with preview.
- **Repo placement:** Settings; help area.
- **Dependencies:** ABT-001, AIF-003, BAK-007, SYN-006.
- **Acceptance:**
  - [ ] The preview contains no content fields (snapshot test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Composer strings are catalog entries.

### ABT-007 Feature flags visibility

- **Parent / sub-features:** ABT-001.
- **What it does:** when a build carries experimental flags, the about screen lists which are on, in plain names, with links to their settings.
- **Rules and edge cases:**
  1. Flags list only when the build has any; stable builds show none.
  2. Each flag names its owner area and links the controlling setting where one exists.
  3. Flags are per device and never sync.
  4. The list states that flags can change or vanish between versions.
- **Data:** Flag states per device.
- **API and events:** Local store.
- **UI:** Flags list.
- **Repo placement:** App shell; settings.
- **Dependencies:** ABT-001, SYN-005.
- **Acceptance:**
  - [ ] A stable build renders no flag section (UI test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Flag display names are catalog entries.
