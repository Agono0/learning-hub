# 13.161 Migration and what's-new banners (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MGB-001, MGB-002, MGB-003, MGB-004, MGB-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the MGB block: post-update surfaces (what's-new banners, migration notices) and how the learner controls them. Upgrade mechanics live in `update/index.ts`; this file covers presentation. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MGB-001 What's-new banner behavior

- **Parent / sub-features:** Parent surface: Settings -> General -> Updates.
- **What it does:** after an update, a what's-new banner offers the highlights; the learner chooses its prominence or disables it.
- **Rules and edge cases:**
  1. Choices: banner on home, badge only on Settings, or off; default banner once.
  2. The banner appears once per version, dismissible, and never reappears for that version.
  3. Highlights come from the app's release notes data, localized per locale.
  4. The banner never covers primary surfaces; it renders in the documented banner slot.
  5. Disabling stops banners but keeps the release notes reachable in Settings, stated.
- **Data:** Per-device banner state per version.
- **API and events:** Reads release notes data from the update flow.
- **UI:** Banner; chooser.
- **Repo placement:** Settings -> General -> Updates; home surface.
- **Dependencies:** OVL-001, UPG-001.
- **Acceptance:**
  - [ ] Once-per-version (unit test).
  - [ ] Reachable notes (UI test).
- **Test plan:** Unit; UI.
- **Sources:** update/index.ts anchor.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Release notes localize; untranslated notes mark as such.

### MGB-002 Migration notice content rules

- **Parent / sub-features:** Parent surface: Settings -> General -> Updates.
- **What it does:** when an update runs data migrations, the notice states what migrated in plain categories (settings, library, history), never technical detail.
- **Rules and edge cases:**
  1. The notice lists migrated categories with counts where meaningful (records, settings keys).
  2. Failures surface with the recovery path (DTA rules), never silent.
  3. The notice renders after completion, not as a blocking progress screen, per SPN-002.
  4. The notice persists in the updates history surface with its version.
  5. The docs state migration details live in diagnostics for those who want them (DGN block).
- **Data:** Migration result rows.
- **API and events:** Reads migration results.
- **UI:** Migration notice.
- **Repo placement:** Settings -> General -> Updates; diagnostics.
- **Dependencies:** DTA-002, DGN-001, SPN-002.
- **Acceptance:**
  - [ ] Category copy (copy check).
  - [ ] Failure recovery path (handler test).
- **Test plan:** Copy check; handler.
- **Sources:** migration 012 anchor.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### MGB-003 Feature-retirement notices

- **Parent / sub-features:** Parent surface: Settings -> General -> Updates.
- **What it does:** when a version retires a feature, the notice states what is retiring, when, and what replaces it, with a longer lead time than routine notes.
- **Rules and edge cases:**
  1. Retirement notices appear from the version that announces the retirement, not only the version that removes it, documented.
  2. The notice states data effects (what happens to records using the feature), per DTA rules.
  3. The notice offers the migration path where one exists.
  4. Retirement notices cannot be fully disabled; they narrow to a Settings badge at minimum, stated.
  5. The notice links the help article with details (HLP block).
- **Data:** Notice rows per version.
- **API and events:** Reads release notes data.
- **UI:** Retirement notice.
- **Repo placement:** Settings -> General -> Updates; affected surfaces.
- **Dependencies:** DTA-001, HLP-003, MGB-001.
- **Acceptance:**
  - [ ] Lead-time behavior (unit test).
  - [ ] Non-disableable floor (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### MGB-004 Update history surface

- **Parent / sub-features:** Parent surface: Settings -> General -> Updates.
- **What it does:** a history surface lists past updates with their notes and migration outcomes; the learner controls nothing here, it is a record.
- **Rules and edge cases:**
  1. The list shows version, date installed (DTM formats), and a notes link.
  2. Migration outcomes render per MGB-002 categories.
  3. The list is per device, stating that other devices update independently.
  4. The list never shows download sizes or internal channel data, only version and date, documented.
  5. The surface exports as a simple document for support contexts.
- **Data:** Read-only update records.
- **API and events:** Reads update history.
- **UI:** History list.
- **Repo placement:** Settings -> General -> Updates.
- **Dependencies:** DTM-001, MGB-002, UPG-002.
- **Acceptance:**
  - [ ] Per-device scoping (unit test).
  - [ ] Export content (unit test).
- **Test plan:** Unit.
- **Sources:** update/index.ts anchor.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### MGB-005 Banner quiet hours and focus interaction

- **Parent / sub-features:** Parent surface: Settings -> General -> Updates.
- **What it does:** update banners respect quiet hours and focus suppression; they queue rather than interrupt.
- **Rules and edge cases:**
  1. Banners never render during focus sessions (FCS rules); they queue for session end.
  2. Quiet hours (NTF block) defer banners to the next active period.
  3. Queued banners coalesce per version; the learner sees one banner, not a backlog.
  4. The behavior documents in both Updates and Focus settings.
  5. Critical security notices follow the security lane's policy, which can override; the copy states this possibility without detail.
- **Data:** Banner queue state.
- **API and events:** Local state.
- **UI:** Queue behavior.
- **Repo placement:** Settings -> General -> Updates; Settings -> Focus.
- **Dependencies:** FCS-002, MGB-001, NTF-004.
- **Acceptance:**
  - [ ] Queuing behavior (unit test).
  - [ ] Coalescing (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
